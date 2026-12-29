import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMoviePlanarRegion,
  IAutoMovieRigidTransform,
  IAutoMovieSpaceLayer,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { pathNode } from "../path-tree/pathNode";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { partPlanarRegion } from "../planar-region/partPlanarRegion";
import {
  inverse,
  prepareCompose,
  preparePoint,
} from "../rigid-transforms/rigidTransform";
import { multiply, prepareAxisAngle } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IRoomFace } from "./IRoomFace";
import type { IWallRun } from "./IWallRun";
import { buildingLayer } from "./buildingLayer";
import { buildingRoofs } from "./buildingRoofs";
import { buildingStairs } from "./buildingStairs";
import { buildingWalls } from "./buildingWalls";
import { cutFace } from "./cutFace";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentPatch } from "./environmentPatch";
import { environmentSlab } from "./environmentSlab";
import { environmentSpan } from "./environmentSpan";
import { environmentWall } from "./environmentWall";
import { evaluateWallRelease } from "./evaluateWallRelease";
import { faceExcess } from "./faceExcess";
import { faceRectangle } from "./faceRectangle";
import { faceRing } from "./faceRing";
import { leafSweeps } from "./leafSweeps";
import { openingFill } from "./openingFill";
import { roomCells } from "./roomCells";
import { roomWallFaces } from "./roomWallFaces";
import { routeLink } from "./routeLink";
import { wallCorner } from "./wallCorner";

// Pascal Editor d1a23f1d packages/core/src/building/wall-openings.ts:413-459
// and wall-openings.test.ts:23-42. Measure each opening in its host plane.
// Storeys, rooms and openings that meet stand as declared, and an opening is cut to
// its wall. What has no size or no wall is left out by itself. A wall whose face and
// holes are rectangles is cut into boxes; any other is the prism over its face. What
// reaches an end of the wall is cut there with the neighbour.
/**
 * @reference [Pascal Editor](https://github.com/pascalorg/editor): the openings of a
 * wall
 */
export function environmentBuilding(
  builder: IEnvironmentBuilder, id: string, declared: IAutoMovieEnvironmentBuilding, frame: IAutoMovieRigidTransform,
): () => void {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  type V = IAutoMovieVector3;
  type Portal = IAutoMovieEnvironmentRouteGraph.IPortal;
  interface ICut extends ReturnType<typeof faceRectangle> {
    ring: readonly IAutoMovieVector2[];
    name: string;
    placement: string | null;
  }
  const { state, publish, qualify, report } = builder;
  // A wall or a slab without a thickness bounds its rooms and has no body.
  const body: IAutoMovieEnvironmentBuilding = {
    ...declared,
    wallThickness: Math.max(0, declared.wallThickness),
    slabThickness: Math.max(0, declared.slabThickness),
  };
  const owner: string = qualify([id]);
  const layer: IAutoMovieSpaceLayer = buildingLayer(owner);
  const emit: (() => void)[] = [];
  const path = ["entries", id, "content"];
  const slab: number = body.slabThickness;
  // The building leans with its place (or enclosing turned layer). On its side or its roof its floors carry nobody.
  const relativeFrame: IAutoMovieRigidTransform = builder.layerFrame
    ? prepareCompose(inverse(builder.layerFrame))(frame)
    : frame;
  const bears: boolean = rotateVector(relativeFrame.rotation, { x: 0, y: 1, z: 0 }).y >
    0;
  if (!bears)
    report(new EnvironmentFault(path, "The building lies over, so nothing stands on its floors"));
  if (!body.levels.length)
    report(new EnvironmentFault([...path, "levels"], "A building needs a storey"));
  for (const key of ["wallThickness", "slabThickness"] as const)
    if (declared[key] <= 0)
      report(new EnvironmentFault([...path, key], "Expected positive thickness"));
  const world = prepareCompose(frame);
  const point = preparePoint(frame);
  let top: number = 0;
  const levels: { level: IAutoMovieEnvironmentLevel; y: number; plan: ReturnType<typeof buildingWalls> }[] = [];
  for (const level of body.levels) {
    const field = [...path, "levels", level.id];
    if (!level.id || (level.id === "stairs" &&
      body.stairs?.length) || (level.id === "roofs" &&
      body.roofs?.length) ||
      levels.some((l) => l.level.id === level.id)) {
      report(new EnvironmentFault(field, "Invalid storey name"));
      continue;
    }
    if (level.height <= 0) {
      report(
        new EnvironmentFault(
          [...field, "height"],
          "Expected positive storey height",
        ),
      );
      continue;
    }
    const y: number = level.elevation ?? top;
    if (levels.length && y < top)
      report(new EnvironmentFault([...field, "elevation"], "Storeys overlap by " + (top - y) + " m"));
    top = y + level.height + (level.open ? 1 : 2) * slab;
    levels.push({ level, y, plan: buildingWalls(builder, id, body, level) });
  }
  const flights = buildingStairs(builder, id, body, frame, levels, layer);
  const footprint: V[][] = [];
  for (const { level, y, plan } of levels) {
    const field = [...path, "levels", level.id];
    const patches: Map<string, IEnvironmentState.IPatch[]> = new Map();
    const cuts: Map<IWallRun, ICut[]> = new Map();
    /** The frames of the walls as they stand without their lean. */
    const upright: Map<IWallRun, IAutoMovieRigidTransform> = new Map();
    for (const [room, rings] of plan.rooms) builder.attempt([...field, "rooms", room], () => {
      const local: string = level.id + "/" + room;
      const key: Path = [id, level.id, room];
      const roomId: string = qualify(key);
      const xs: number[] = rings[0]!.map((p) => p.x);
      const zs: number[] = rings[0]!.map((p) => p.z);
      const center: V = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
      publish(key, world(environmentFrame(center)));
      const inside: V[][] = rings.map((ring) => plan.inset(room, ring).map((
        p,
      ) => ({ ...p, y })));
      // Architectural stations measure clearance from wall centrelines.
      // Walkable patches and furniture still use the inset floor.
      let crossed: boolean = false;
      const cells = roomCells(local, rings.map((ring) => ring.map((p) => ({ ...p, y }))), level.height, frame, (
        reason,
      ) => {
        crossed = true;
        report(new EnvironmentFault([...field, "rooms", room], reason));
      });
      const surfaces: string[] = [];
      layer.spaces.push({ id: local, kind: "room", parent: owner, cells, surfaces });
      const lower: V[][] = flights.filter((f) => f.to === local).map((f) => f.cut);
      const upper: V[][] = flights.filter((f) => f.from === local).map((f) => f.cut);
      const holes = [...inside.slice(1), ...flights.filter((f) => f.from === local || f.to === local).map((
        f,
      ) => f.full)];
      builder.rooms.set(roomId, [inside[0]!, ...holes].map((ring) => ring.map((
        p,
      ) =>
        ({ x: p.x - center.x, y: 0, z: p.z - center.z }))));
      builder.landings.set(roomId, roomId);
      const floor = body.floor ?? body.finish;
      const rows: IEnvironmentState.IPatch[] = bears ? [{ ...environmentPatch(owner, roomId, { id: local + "/floor", kind: "floor", height: { kind: "constant", value: center.y },
        polygon: inside[0]!, holes, material: floor.material }, frame, true, false, undefined, builder.layerFrame), headroom: level.height, depth: slab }] : [];
      patches.set(room, rows);
      if (level === levels[0]!.level)
        footprint.push(plan.inset(room, rings[0]!, -1).map(point));
      emit.push(() => {
        builder.space(roomId, key, rows);
        surfaces.push(...rows.map(({ support }) => support.surfaceId));
      });
      for (
        const side of
        level.open ? ["floor"] as const : ["floor", "ceiling"] as const
      ) {
        const holes = [...rings.slice(1), ...(side === "floor" ? lower : upper)];
        solid([...key, side], side, local, world(environmentFrame({ x: 0, y: side === "floor" ? y - slab : y + level.height, z: 0 })),
          { type: "polygon", vertices: rings[0]!, holes }, slab, side === "floor" ? floor : body.finish,
          crossed ? undefined : (reason) => report(new EnvironmentFault([...field, "rooms", room], reason)));
      }
    });
    // The faces toward the room, whose outer rings run against the clock from above.
    function enclose(room: string, rings: V[][]): IRoomFace[] {
      const name: string = level.id + "/" + room;
      const space = (to: string | null): string | null => to === null
        ? null
        : qualify([id, level.id, to]);
      const inner: V[][] = rings.map((ring) =>
        plan.inset(room, ring).map((p) => ({ ...p, y })),
      );
      const slabFace = (kind: "floor" | "ceiling"): IRoomFace => {
        const up: boolean = kind === "floor";
        const laid = (ring: readonly V[], turned: boolean): V[] => {
          const row: V[] = ring.map((p) => ({
            x: p.x,
            y: up ? y : y + level.height,
            z: p.z,
          }));
          return turned ? row.reverse() : row;
        };
        return {
          id: name + "/" + kind, kind, normal: { x: 0, y: up ? 1 : -1, z: 0 }, behind: null,
          material: (up ? (body.floor ?? body.finish) : body.finish).material ?? null,
          outline: laid(inner[0]!, !up), holes: inner.slice(1).map((ring) => laid(ring, !up)),
          // A flight's own ring runs with the clock from above.
          openings: flights.filter((f) => (up ? f.to : f.from) === name).map((
            f,
          ) =>
            ({ id: f.id, outline: laid(f.cut, up), to: up ? f.spaces.from : f.spaces.to, placement: null })),
        };
      };
      const walls: IRoomFace[] = rings.flatMap((ring, k) =>
        ring.flatMap((p, i) => {
          const next: number = (i + 1) % ring.length;
          return roomWallFaces(
            [p, ring[next]!],
            [inner[k]![i]!, inner[k]![next]!],
            plan.along(room, p, ring[next]!).map((wall) => {
              const behind: string | null = space(
                wall.from === room ? wall.to : wall.from,
              );
              return {
                id: level.id + "/walls/" + plan.walls.indexOf(wall),
                a: wall.a,
                b: wall.b,
                behind,
                material: wall.finish.material ?? null,
                length: wall.length,
                lean: wall.lean,
                outline: wall.outline,
                ends: wall.ends,
                openings: cuts.get(wall)!.map((cut) => ({
                  id: cut.name,
                  ring: cut.ring,
                  placement: cut.placement,
                  to: behind,
                })),
              };
            }),
          );
        }),
      );
      const flat = level.open
        ? [slabFace("floor")]
        : [slabFace("floor"), slabFace("ceiling")];
      return [...flat, ...walls].map((face) => ({
        ...face,
        normal: rotateVector(frame.rotation, face.normal),
        outline: face.outline.map(point),
        holes: face.holes.map((ring) => ring.map(point)),
        openings: face.openings.map((opening) => ({
          ...opening,
          outline: opening.outline.map(point),
        })),
      }));
    }
    for (const [index, wall] of plan.walls.entries()) {
      const name: string = level.id + "/walls/" + index;
      const heading: number = atan2Binary64(wall.a.z - wall.b.z, wall.b.x - wall.a.x) * 180 /
        Math.PI;
      const base = world(
        environmentFrame({ x: wall.a.x, y, z: wall.a.z }, heading),
      );
      const spaces: string[] = [level.id + "/" + wall.from];
      if (wall.to) spaces.push(level.id + "/" + wall.to);
      layer.boundaries.push({
        id: name,
        kind: "wall",
        spaces,
        elements: [],
        face: {
          origin: base.position,
          rotation: wall.lean
            ? multiply(
                base.rotation,
                prepareAxisAngle({ x: 1, y: 0, z: 0 })(wall.lean),
              )
            : base.rotation,
          thickness: wall.thickness,
          outline: [...wall.outline],
        },
      });
      cuts.set(wall, []);
      upright.set(wall, base);
    }
    const names = new Set(plan.rooms.keys());
    for (const opening of level.openings ??
      []) builder.attempt([...field, "openings", opening.id], () => {
      const name: string = level.id + "/" + opening.id;
      const at = [...field, "openings", opening.id];
      if (names.has(opening.id))
        throw new EnvironmentFault(at, "Duplicate room or opening id");
      names.add(opening.id);
      for (const side of ["from", "to"] as const) {
        const room = opening.wall[side];
        if (room !== null && !plan.rooms.has(room))
          throw new EnvironmentFault([...at, "wall", side], "Unknown room " + room);
      }
      const walls = plan.find(opening.wall);
      const ambiguous = new EnvironmentFault([...at, "wall"], "Name exactly one straight wall, or the ends of one chain of them");
      if (!walls.length) throw ambiguous;
      const joined: boolean = !!opening.wall.edge && walls.every((run, i) =>
        !i || (walls[i - 1]!.b.x === run.a.x && walls[i - 1]!.b.z === run.a.z));
      if (walls.length > 1 && !joined) report(ambiguous);
      const runs: readonly IWallRun[] = joined ? walls : walls.slice(0, 1);
      // Where each wall of a chain begins as the chain is laid flat.
      const starts: number[] = [];
      let total: number = 0;
      for (const run of runs) {
        starts.push(total);
        total += run.length;
      }
      const runAt = (x: number): number => starts.reduce(
        (last, start, i) => start <= x ? i : last,
        0,
      );
      const fill = openingFill(builder, id, opening.fill, [...at, "fill"], (
        { poses },
      ) => poses?.get(name));
      const { width, height, clear, model, leaves } = fill;
      if (width <= 0 || height <= 0)
        throw new EnvironmentFault(at, `An opening of ${width} by ${height} m has no size`);
      const bottom: number = opening.sill ?? 0;
      const along: number = environmentSpan(total, width, opening.along, (
        reason,
      ) =>
        report(new EnvironmentFault([...at, "along"], reason)));
      const reverse: boolean = opening.wall.from !== runs[0]!.from;
      const across: number = reverse ? total - along : along;
      const middle: number = runAt(across);
      const wall: IWallRun = runs[middle]!;
      const x: number = across - starts[middle]!;
      const boundaryOf = (run: IWallRun) => layer.boundaries.find((b) =>
        b.id === level.id + "/walls/" + plan.walls.indexOf(run))!;
      const face = boundaryOf(wall).face!;
      const shape = opening.outline && faceRing(opening.outline, reverse ? 0 : undefined);
      if (shape === null)
        report(new EnvironmentFault([...at, "outline"], "The outline of an opening needs an area"));
      const ring: readonly IAutoMovieVector2[] = (shape ?? rect(-width / 2, width / 2, 0, height)).map((
        p,
      ) =>
        ({ x: across + p.x, y: bottom + p.y }));
      const parted = partPlanarRegion({ outer: ring }, opening.id);
      if (shape && !parted.success)
        report(new EnvironmentFault([...at, "outline"], parted.errors[0]!.reason));
      const onto = (run: number): IAutoMovieVector2[] => ring.map((p) => ({ x: p.x - starts[run]!, y: p.y }));
      const excess: number = Math.max(...ring.map((p, i) => {
        const run: number = runAt(p.x);
        return faceExcess(runs[run]!.outline, onto(run)[i]!);
      }));
      if (excess > 0)
        report(new EnvironmentFault(at, "Opening exceeds wall by " + excess + " m"));
      const pieces = runs.flatMap((run, i) => cutFace(run.outline, onto(i)).map((
        part,
      ) => ({ run, part })));
      // The piece in the wall that holds what fills the opening comes first.
      pieces.sort((a, b) => Number(b.run === wall) - Number(a.run === wall));
      const cut: boolean = pieces.length > 0;
      const path: Path = [id, level.id, opening.id];
      const key = qualify(path);
      for (const { run, part } of pieces) {
        const own = faceRectangle(part);
        const group = cuts.get(run)!;
        for (const other of group) {
          const depth = Math.min(own.right - other.left, other.right - own.left, own.top - other.bottom, other.top - own.bottom);
          if (
            other.name !== name && depth > 0 && cutFace(other.ring, part).length
          )
            report(new EnvironmentFault(at, "Overlap with " + other.name + " by " + depth + " m"));
        }
        group.push({ ...own, ring: part, name, placement: model ? key : null });
      }
      const base = prepareCompose({ position: face.origin, rotation: face.rotation })(
        environmentFrame({ x, y: bottom, z: 0 }, reverse ? 180 : 0));
      // Floors and ways stay level where the wall leans.
      const leveled = prepareCompose({ position: base.position, rotation: prepareCompose(upright.get(wall)!)(
        environmentFrame(undefined, reverse ? 180 : 0)).rotation });
      const local = prepareCompose(base);
      const from = level.id + "/" + opening.wall.from;
      const spaceId = qualify([id, level.id, opening.wall.from]);
      publish(path, base);
      pathNode(state.hosts, path).value = wall.thickness;
      if (model) {
        const staged = model.poses?.get(name) ?? model;
        builder.sites(path, base, staged);
        emit.push(() => {
          builder.place(path, base, staged);
          const within: string[] = runs.map((run) => qualify([id, level.id, "walls", String(plan.walls.indexOf(run))]));
          for (const leaf of leafSweeps(leaves, local))
            state.sweeps.leaves.push({ placement: key, within, ...leaf });
        });
        layer.elements.push({ id: name, kind: opening.kind, space: from });
      }
      // Beside its wall it stands there and cuts nothing.
      for (
        const [i, { run, part }] of
        (cut ? pieces : [{ run: wall, part: onto(middle) }]).entries()
      )
        layer.openings.push({ id: i ? name + "/" + (i + 1) : name, kind: opening.kind, boundary: boundaryOf(run).id,
          fill: model && !i ? name : null, profile: { outline: part } });
      pathNode(state.fixtures, path).value = { id: key, entryId: key, frame: base,
        jointIds: leaves.map((leaf) => leaf.id), stops: null };
      if (!clear) return;
      for (const side of ["left", "right", "head"] as const)
        publish([...path, "clear", side], local(environmentFrame({
          x: clear.z + (side === "head" ? 0 : side === "left" ? -clear.x / 2 : clear.x / 2),
          y: side === "head" ? clear.y : 0, z: 0,
        })));
      if (bottom || !cut) return;
      builder.landings.set(key, spaceId);
      const half: number = wall.thickness / 2;
      const portal = (side: "from" | "to", spaceId: string): Portal => ({ id: key + "/" + side, kind: "opening",
        spaceId, width: clear.x, height: clear.y,
        frame: leveled(environmentFrame({ x: clear.z, y: 0, z: side === "from" ? -half : half })) });
      const a = portal("from", spaceId);
      const passage = bears ? fill.passage : null;
      if (passage) {
        const floor = body.floor ?? body.finish;
        const ring = rect(passage.z - passage.x / 2, passage.z + passage.x / 2, -half, half)
          .map((p) => ({ x: p.x, y: 0, z: p.y }));
        patches.get(opening.wall.from)?.push({ ...environmentPatch(owner, spaceId, { id: name + "/threshold",
          kind: "floor", polygon: ring, height: { kind: "constant", value: 0 }, material: floor.material }, leveled(environmentFrame()), true, false, undefined, builder.layerFrame), headroom: clear.y, depth: slab });
      }
      const other = opening.wall.to;
      if (!other) {
        emit.push(() => state.portals.push(a));
        return;
      }
      const b = portal("to", qualify([id, level.id, other]));
      const route = [a.frame.position, b.frame.position] as const;
      if (passage) layer.connectors.push({ id: name, kind: "passage", spaces: [from, level.id + "/" + other],
        elements: model ? [name] : [] });
      // The link runs through the middle of the whole opening, so a leaf beside it takes from both sides.
      const beside: number = passage ? passage.x - 2 * Math.abs(passage.z - clear.z) : 0;
      emit.push(() => routeLink(state, key, a, b, [{ kind: route[0].y === route[1].y ? "level" : "grade", points: route, width: beside > 0 ? beside : clear.x,
        height: clear.y, spaceId, surfaceId: beside > 0 ? key + "/threshold" : null, availableStart: null }],
        "both", leaves.length ? key : null));
    });
    // A room that is left out above has its finding.
    for (const [room, rings] of plan.rooms) if (patches.has(room)) builder.attempt([...field, "rooms", room], () => {
      const faces: IRoomFace[] = enclose(room, rings);
      emit.push(() => state.rooms.push({ spaceId: qualify([id, level.id, room]), faces }));
    });
    for (const [index, wall] of plan.walls.entries()) {
      const boundary = layer.boundaries.find(
        (b) => b.id === level.id + "/walls/" + index,
      )!;
      const face = boundary.face!;
      const group = cuts.get(wall)!;
      if (!wall.thickness) continue;
      const inFace = prepareCompose({
        position: face.origin,
        rotation: face.rotation,
      });

      // Evaluate any declared releasable pieces on this wall (#8818): refuse crossings with
      // openings naming both ids, record each accepted piece as a rest placement, and add
      // accepted piece cutouts to this wall's cuts so remaining wall volume stays exact.
      if (wall.releases?.length) {
        const wallId: string = qualify([id, level.id, "walls", String(index)]);
        const evaluated = evaluateWallRelease({
          wallId,
          wallFrame: inFace(environmentFrame()),
          wallOutline: wall.outline,
          wallThickness: wall.thickness,
          openings: group.map((c) => ({ id: c.name, ring: c.ring })),
          releases: wall.releases,
          basePath: [...field, "walls", index, "releases"],
        });
        for (const fault of evaluated.faults) report(fault);
        for (const accepted of evaluated.acceptedRings) {
          group.push({
            ...faceRectangle(accepted.ring),
            ring: accepted.ring,
            name: accepted.id,
            placement: null,
          });
        }
        for (const relPiece of evaluated.pieces) {
          const piecePath: Path = [id, level.id, "walls", String(index), "releases", relPiece.releaseId];
          emit.push(() => {
            state.releasedPieces?.push(relPiece);
            builder.record({
              id: relPiece.id,
              entryId: id,
              frame: relPiece.frame,
              path: piecePath,
              iterations: [],
              model: null,
              bounds: relPiece.bounds,
              anchored: true,
              anchoredParts: [],
            });
          });
        }
      }
      const { left, right, bottom: foot, top: head, exact } = faceRectangle(
        wall.outline,
      );
      if (!exact || group.some((cut) => !cut.exact)) {
        const whole: IAutoMoviePlanarRegion = { outer: [...wall.outline] };
        const own = partPlanarRegion(whole, "wall " + index);
        if (!own.success)
          report(new EnvironmentFault([...field, "walls", index], own.errors[0]!.reason));
        for (const stands of own.value) {
          const rest = group.length
            ? combinePlanarRegions(
                [stands],
                group.map(({ ring }) => ({ outer: [...ring] })),
                "difference",
              )
            : { success: true as const, value: [stands] };
          if (!rest.success)
            report(new EnvironmentFault([...field, "walls", index], "The openings cannot be cut out of the wall: " + rest.errors[0]!.reason));
          for (const region of rest.value ?? [stands]) piece(region);
        }
        continue;
      }
      const ends: number[] = [...new Set([left, right, ...group.flatMap((
        c,
      ) => [c.left, c.right])])].sort(
        (a, b) => a - b,
      );
      for (let i = 1; i < ends.length; ++i) {
        const a = ends[i - 1]!;
        const b = ends[i]!;
        let bottom: number = foot;
        for (
          const cut of
          group.filter((c) => c.left <= a && c.right >= b).sort(
            (c, d) => c.bottom - d.bottom,
          )
        ) {
          strip(bottom, cut.bottom);
          bottom = Math.max(bottom, cut.top);
        }
        strip(bottom, head);
        function strip(low: number, high: number): void {
          if (low >= high) return;
          const outer = rect(a, b, low, high);
          const half: number = wall.thickness / 2;
          if (
            outer.every(({ x, y }) => [-half, half].every((z) => wallCorner(wall, { x, y, z }) === x))
          )
            solid(part(), "wall", null, inFace(environmentFrame({ x: 0, y: low, z: 0 })), {
              type: "rectangle",
              x: a,
              z: -half,
              width: b - a,
              depth: wall.thickness,
            }, high - low, wall.finish);
          else piece({ outer });
        }
      }
      function piece(region: IAutoMoviePlanarRegion): void {
        raise(
          part(),
          "wall",
          null,
          inFace(environmentFrame()),
          wall.finish,
          (key) => environmentWall(key, wall.finish, wall, region),
        );
      }
      /** The path of the next piece of the wall, entered as one of its elements. */
      function part(): Path {
        const own: Path = [
          id,
          level.id,
          "walls",
          String(index),
          String(boundary.elements.length),
        ];
        boundary.elements.push(own.slice(1).join("/"));
        return own;
      }
    }
  }
  buildingRoofs(builder, id, body, levels, (path, kind, finish, corners) =>
    raise(path, kind, owner, frame, finish, (key) =>
      environmentSlab(key, finish, corners),
    ),
  );
  builder.footprints.set(id, footprint);
  return () => {
    for (const build of [...emit, ...flights.map((flight) => flight.emit)])
      builder.attempt(path, build);
    state.layers.push(layer);
  };

  function solid(path: Path, kind: string, space: string | null, frame: IAutoMovieRigidTransform,
    outline: IAutoMovieEnvironmentOutline, height: number, finish: IAutoMovieEnvironmentFinish,
    tell?: (reason: string) => void): void {
    if (height)
      raise(path, kind, space, frame, finish, (key) => environmentMass(key, { type: "mass", height, outline, finish }, tell));
  }

  /** Build a solid and enter it in the layer. */
  function raise(path: Path, kind: string, space: string | null, frame: IAutoMovieRigidTransform,
    finish: IAutoMovieEnvironmentFinish, make: (
      key: string,
    ) => ReturnType<typeof environmentMass>): void {
    emit.push(() => {
      const { scene, shapes } = make(qualify(path));
      builder.built(path, frame, scene, shapes, finish.material);
      layer.elements.push({ id: path.slice(1).join("/"), kind, space });
    });
  }

  function rect(left: number, right: number, low: number, high: number) {
    return [
      { x: left, y: low },
      { x: right, y: low },
      { x: right, y: high },
      { x: left, y: high },
    ];
  }
}
