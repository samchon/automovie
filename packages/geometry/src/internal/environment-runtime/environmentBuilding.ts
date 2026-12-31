import type {
  IAutoMovieEnvironment,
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
import { weldDistance } from "../mesh-topology/weldDistance";
import { convexForm } from "../model-form/convexForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { pathNode } from "../path-tree/pathNode";
import { sumDoubledArea } from "../planar-area/sumDoubledArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { partPlanarRegion } from "../planar-region/partPlanarRegion";
import {
  inverse,
  prepareCompose,
  preparePoint,
} from "../rigid-transforms/rigidTransform";
import { multiply, prepareAxisAngle } from "../rotation/quaternion";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IRoomFace } from "./IRoomFace";
import type { IWallRun } from "./IWallRun";
import { buildingFloor } from "./buildingFloor";
import { buildingLayer } from "./buildingLayer";
import { buildingRoofs } from "./buildingRoofs";
import { buildingStairs } from "./buildingStairs";
import { buildingWalls } from "./buildingWalls";
import { cutFace } from "./cutFace";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentSolid } from "./environmentSolid";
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
import { openingSections } from "./openingSections";
import { outlineStations } from "./outlineStations";
import { planPieces } from "./planPieces";
import { releaseMass } from "./releaseMass";
import { roomCells } from "./roomCells";
import { roomCover } from "./roomCover";
import { roomWallFaces } from "./roomWallFaces";
import { routeLink } from "./routeLink";
import { slabReleases } from "./slabReleases";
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
    // Give inheritance its own identity even if an explicit floor reuses the same object.
    finish: { ...declared.finish },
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
  const levels: { level: IAutoMovieEnvironmentLevel; y: number; top: number;
    plan: ReturnType<typeof buildingWalls>; floors: Map<string, ReturnType<typeof buildingFloor>> }[] = [];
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
    const plan = buildingWalls(builder, id, body, level);
    const floors = new Map<string, ReturnType<typeof buildingFloor>>();
    for (const [room, rings] of plan.rooms)
      builder.attempt([...field, "rooms", room], () => floors.set(room, buildingFloor(plan, room, rings,
        (reason) => report(new EnvironmentFault([...field, "rooms", room], reason)))));
    top = y + level.height + (level.open ? 1 : 2) * slab;
    levels.push({ level, y, top: y + level.height + (level.open ? 0 : slab), plan, floors });
  }
  const lowest = levels.reduce((value, level) => Math.min(value, level.y), Infinity);
  type Piece = { cores: ReturnType<typeof prepareSeparationCore>[]; pose: IAutoMovieRigidTransform };
  const solids = new Map<string, Piece[]>();
  state.buildingFinish ??= new Map<string, true>();
  const inherited = state.buildingFinish;
  const flights = buildingStairs(builder, id, body, frame, levels, layer, bears);
  const flightsByTo = new Map<string, (typeof flights)[number][]>();
  const flightsByFrom = new Map<string, (typeof flights)[number][]>();
  for (const flight of flights) {
    let toBucket = flightsByTo.get(flight.to);
    if (!toBucket) flightsByTo.set(flight.to, (toBucket = []));
    toBucket.push(flight);
    let fromBucket = flightsByFrom.get(flight.from);
    if (!fromBucket) flightsByFrom.set(flight.from, (fromBucket = []));
    fromBucket.push(flight);
  }
  const lift = (ring: readonly IAutoMovieVector2[]): V[] => ring.map(({ x, y }) => ({ x, y: 0, z: y }));
  const split = (region: IAutoMoviePlanarRegion): V[][] => region.holes?.length
    ? planPieces(lift(region.outer), region.holes.map(lift)) : [lift(region.outer)];
  const footprint: { boundary: V[]; holes: V[][] }[] = [];
  for (const { level, y, plan, floors } of levels) {
    const indices = new Map(plan.walls.map((wall, index) => [wall, index]));
    const firstBoundary = layer.boundaries.length;
    const field = [...path, "levels", level.id];
    const patches: Map<string, IEnvironmentState.IPatch[]> = new Map();
    const cuts: Map<IWallRun, ICut[]> = new Map();
    const reaches = new Map<IWallRun, { left: number; right: number }>();
    if (level.openings?.length || plan.walls.some((wall) => wall.releases?.length)) for (const [room, floor] of floors) {
      const rings = plan.rooms.get(room)!;
      for (const [k, ring] of rings.entries()) for (const [i, a] of ring.entries()) {
        const j = (i + 1) % ring.length;
        for (const run of plan.along(room, a, ring[j]!)) {
          const at = (p: V): number => ((p.x - run.a.x) * (run.b.x - run.a.x) +
            (p.z - run.a.z) * (run.b.z - run.a.z)) / run.length;
          const u = at(floor.inner[k]![i]!);
          const v = at(floor.inner[k]![j]!);
          const reach = reaches.get(run) ?? { left: 0, right: run.length };
          reach.left = Math.max(reach.left, Math.min(u, v));
          reach.right = Math.min(reach.right, Math.max(u, v));
          reaches.set(run, reach);
        }
      }
    }
    /** The frames of the walls as they stand without their lean. */
    const upright: Map<IWallRun, IAutoMovieRigidTransform> = new Map();
    const pieces = (side: "floor" | "ceiling") => {
      const declared = level[side]?.releases;
      if (!declared?.length) return;
      const hosts = side === "ceiling" && level.open ? [] : [...floors.values()].flatMap((floor) => floor.clear);
      const flights = side === "floor" ? flightsByTo : flightsByFrom;
      const stairs = [...floors.keys()].flatMap((room) =>
        (flights.get(level.id + "/" + room) ?? []).flatMap((flight) => flight.cut));
      return slabReleases(declared, hosts, stairs, slab, [...field, side], report);
    };
    const floorPieces = pieces("floor");
    const ceilingPieces = pieces("ceiling");
    for (const [room, rings] of plan.rooms) builder.attempt([...field, "rooms", room], () => {
      const local: string = level.id + "/" + room;
      const key: Path = [id, level.id, room];
      const roomId: string = qualify(key);
      const xs: number[] = rings[0]!.map((p) => p.x);
      const zs: number[] = rings[0]!.map((p) => p.z);
      const center: V = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
      publish(key, world(environmentFrame(center)));
      const floorPlan = floors.get(room);
      if (!floorPlan) return;
      const { original, clear } = floorPlan;
      const cut = (regions: IAutoMoviePlanarRegion[], holes: IAutoMoviePlanarRegion[]): IAutoMoviePlanarRegion[] => {
        if (!holes.length || !regions.length) return regions;
        const rest = combinePlanarRegions(regions, holes, "difference");
        if (!rest.success) report(new EnvironmentFault([...field, "rooms", room], rest.errors[0]!.reason));
        return rest.value ?? [];
      };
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
      const lower = (flightsByTo.get(local) ?? []).flatMap((f) => f.cut);
      const upper = (flightsByFrom.get(local) ?? []).flatMap((f) => f.cut);
      const support = cut(clear, lower);
      if (support.length) {
        const interior = support.length === 1
          ? [lift(support[0]!.outer), ...(support[0]!.holes ?? []).map(lift)]
          : [rings[0]!, ...cut([{ outer: original.outer }], support).flatMap(split)];
        builder.rooms.set(roomId, interior.map((ring) => ring.map((p) =>
          ({ x: p.x - center.x, y: 0, z: p.z - center.z }))));
        builder.landings.set(roomId, roomId);
      }
      const floor = body.floor ?? body.finish;
      const hatches = floorPieces ? clear.flatMap((face) => floorPieces.get(face) ?? []) : [];
      const rows: IEnvironmentState.IPatch[] = bears ? cut(support, hatches).map(({ outer, holes }, i) => ({
        ...environmentPatch(owner, roomId, {
          id: local + "/floor" + (i ? "/" + i : ""), kind: "floor",
          height: { kind: "constant", value: center.y }, polygon: lift(outer),
          holes: (holes ?? []).map(lift), material: floor.material,
        }, frame, true, false, undefined, builder.layerFrame),
        headroom: level.height, depth: slab,
      })) : [];
      patches.set(room, rows);
      if (y === lowest)
        footprint.push({
          boundary: plan.inset(room, rings[0]!, -1).map(point),
          holes: rings.slice(1).map((ring) => plan.inset(room, ring, -1).map(point)),
        });
      emit.push(() => {
        builder.space(roomId, key, rows);
        surfaces.push(...rows.map(({ support }) => support.surfaceId));
      });
      for (
        const side of
        level.open ? ["floor"] as const : ["floor", "ceiling"] as const
      ) {
        const selected = side === "floor" ? floorPieces : ceilingPieces;
        const holes = side === "floor" ? lower : upper;
        const panels = side === "floor" ? hatches : selected ? clear.flatMap((face) => selected.get(face) ?? []) : [];
        const parts = cut([original], panels.length ? [...holes, ...panels] : holes);
        if (panels.length) for (const [index, face] of clear.entries()) {
          for (const panel of selected!.get(face) ?? []) {
            const own: Path = [...key, side, "releases", panel.id];
            const bottom = side === "floor" ? y - slab : y + level.height;
            const finish = side === "floor" ? floor : body.finish;
            if (bears && side === "floor") rows.push({
              ...environmentPatch(qualify(own), roomId, {
                id: "top", kind: "floor", height: { kind: "constant", value: y },
                polygon: lift(panel.outer), material: finish.material,
              }, frame, true, false, undefined, builder.layerFrame),
              headroom: level.height, depth: slab,
            });
            panelSolid(own, side, local, finish, panel.outer.map(({ x, y: z }) =>
              ({ x, z, low: bottom, high: bottom + slab })), level.id,
              roomId, local + "/" + side + (index ? "/" + index : ""), panel.massKg);
          }
        }
        for (const [i, part] of parts.entries())
          solid([...key, side, ...(i ? [String(i)] : [])], side, local,
            world(environmentFrame({ x: 0, y: side === "floor" ? y - slab : y + level.height, z: 0 })),
            { type: "polygon", vertices: lift(part.outer), holes: (part.holes ?? []).map(lift) },
            slab, side === "floor" ? floor : body.finish,
            crossed ? undefined : (reason) => report(new EnvironmentFault([...field, "rooms", room], reason)));
      }
    });
    // The faces toward the room, whose outer rings run against the clock from above.
    function enclose(room: string, rings: V[][]): void {
      const name: string = level.id + "/" + room;
      const space = (to: string | null): string | null => to === null
        ? null
        : qualify([id, level.id, to]);
      const floorPlan = floors.get(room)!;
      const inner = floorPlan.inner.map((ring) => ring.map((p) => ({ ...p, y })));
      const slabFace = (kind: "floor" | "ceiling", region: IAutoMoviePlanarRegion, index: number): IRoomFace => {
        const up: boolean = kind === "floor";
        const laid = (ring: readonly V[], turned: boolean): V[] => {
          const row: V[] = ring.map((p) => ({
            x: p.x,
            y: up ? y : y + level.height,
            z: p.z,
          }));
          return turned ? row.reverse() : row;
        };
        const oriented = (ring: V[], hole = false): V[] =>
          laid(ring, (sumDoubledArea(ring, "x", "z") > 0) === (up !== hole));
        return {
          id: name + "/" + kind + (index ? "/" + index : ""), kind, normal: { x: 0, y: up ? 1 : -1, z: 0 }, behind: null,
          material: (up ? (body.floor ?? body.finish) : body.finish).material ?? null,
          outline: oriented(lift(region.outer)), holes: (region.holes ?? []).map((ring) => oriented(lift(ring), true)),
          openings: ((up ? flightsByTo.get(name) : flightsByFrom.get(name)) ?? []).flatMap((f) => {
            const opening = combinePlanarRegions([region], f.cut, "intersection");
            return (opening.value ?? []).flatMap(split).map((ring) => ({
              id: f.id, outline: oriented(ring), to: up ? f.spaces.from : f.spaces.to, placement: null,
            }));
          }),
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
                id: level.id + "/walls/" + indices.get(wall),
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
      const flat = floorPlan.clear.flatMap((region, index) => level.open
        ? [slabFace("floor", region, index)]
        : [slabFace("floor", region, index), slabFace("ceiling", region, index)]);
      const cover = level.open ? roomCover(floorPlan.clear, walls, roofs.get(level) ?? [], y + level.height, name,
        (reason) => report(new EnvironmentFault([...field, "rooms", room], reason))) : { faces: [], sky: [] };
      const faces = [...flat, ...walls, ...cover.faces].map((face) => ({
        ...face,
        normal: rotateVector(frame.rotation, face.normal),
        outline: face.outline.map(point),
        holes: face.holes.map((ring) => ring.map(point)),
        openings: face.openings.map((opening) => ({
          ...opening,
          outline: opening.outline.map(point),
        })),
      }));
      const openSides = cover.sky.map((side) => ({ ...side, outline: side.outline!.map(point) }));
      state.rooms.push({ spaceId: qualify([id, level.id, room]), faces, ...(openSides.length ? { openSides } : {}) });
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
      // Subdividing one straight wall needs no edge. Turning a corner does.
      const joined: boolean = walls.every((run, i) => {
        if (!i) return true;
        const { a, b } = walls[i - 1]!;
        return b.x === run.a.x && b.z === run.a.z &&
          (opening.wall.edge !== undefined || (opening.wall.to !== null &&
            !orientSolidChart([a.x, a.z], [b.x, b.z], [run.b.x, run.b.z])));
      });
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
      const path: Path = [id, level.id, opening.id];
      const poseKey = JSON.stringify([level.id, opening.id]);
      const fill = openingFill(builder, id, opening.fill, [...at, "fill"], (base) =>
        builder.poseAt?.(path, base) ?? base.poses?.get(poseKey));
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
      const boundaryOf = (run: IWallRun) => layer.boundaries[firstBoundary + indices.get(run)!]!;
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
      const excess: number = Math.max(...ring.map((p) => {
        const run: number = runAt(p.x);
        return faceExcess(runs[run]!.outline, { x: p.x - starts[run]!, y: p.y });
      }));
      if (excess > 0)
        report(new EnvironmentFault(at, "Opening exceeds wall by " + excess + " m"));
      const pieces = runs.flatMap((run, i) => cutFace(run.outline, onto(i)).map((
        part,
      ) => ({ run, part, start: starts[i]! })));
      if (!excess && parted.success) {
        const asked = Math.abs(sumDoubledArea(ring, "x", "y"));
        const used = pieces.reduce((sum, p) => sum + Math.abs(sumDoubledArea(p.part, "x", "y")), 0);
        const missing = (asked - used) / 2;
        if (missing > Number.EPSILON * (ring.length + pieces.length) * asked)
          report(new EnvironmentFault(at, "Opening exceeds wall by " + missing + " m²"));
      }
      // The piece in the wall that holds what fills the opening comes first.
      pieces.sort((a, b) => Number(b.run === wall) - Number(a.run === wall));
      const cut: boolean = pieces.length > 0;
      const key = qualify(path);
      // An installation is drawn by its parent, even when it has no moving joints.
      const installed = builder.installations?.get(key);
      const filled = model !== undefined || installed !== undefined;
      // bindOpeningSizes has already combined a part's cut and slot limits.
      // Other model sources have no slot and use the measured frame here.
      if (
        opening.fill.type === "model" &&
        model !== undefined &&
        !installed &&
        !(
          typeof opening.fill.model === "object" &&
          opening.fill.model !== null &&
          "part" in opening.fill.model
        ) &&
        shape
      ) {
        const cutBox = faceRectangle(shape);
        const cutWidth: number = cutBox.right - cutBox.left;
        const cutHeight: number = cutBox.top - cutBox.bottom;
        const rounding: number = weldDistance(Math.max(
          Math.abs(cutBox.left), Math.abs(cutBox.right), Math.abs(cutBox.bottom), Math.abs(cutBox.top), width, height,
        ));
        const wide: boolean = width > cutWidth + rounding;
        const tall: boolean = height > cutHeight + rounding;
        if (wide || tall) {
          const reason: string = wide && tall
            ? `Opening fill frame (${width} by ${height} m) exceeds outline size (${cutWidth} by ${cutHeight} m)`
            : wide
              ? `Opening fill frame width (${width} m) exceeds outline width (${cutWidth} m)`
              : `Opening fill frame height (${height} m) exceeds outline height (${cutHeight} m)`;
          report(new EnvironmentFault([...at, "fill"], reason));
        }
      }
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
        group.push({ ...own, ring: part, name, placement: filled ? key : null });
      }
      const centre = typeof opening.wall.edge === "string" ? plan.centres.get(opening.wall.edge) : undefined;
      let tangent = 0;
      if (centre) {
        const dx = wall.b.x - wall.a.x;
        const dz = wall.b.z - wall.a.z;
        const along = (centre.x - wall.a.x) * dx + (centre.z - wall.a.z) * dz - x * wall.length;
        const normal = (centre.z - wall.a.z) * dx - (centre.x - wall.a.x) * dz;
        tangent = atan2Binary64(along * Math.sign(normal), Math.abs(normal)) * 180 / Math.PI;
      }
      const base = prepareCompose({ position: face.origin, rotation: face.rotation })(
        environmentFrame({ x, y: bottom, z: 0 }, tangent + (reverse ? 180 : 0)));
      const local = prepareCompose(base);
      const from = level.id + "/" + opening.wall.from;
      const spaceId = qualify([id, level.id, opening.wall.from]);
      publish(path, base);
      pathNode(state.hosts, path).value = wall.thickness;
      if (model && !installed) {
        const staged = builder.poseAt?.(path, model) ?? model.poses?.get(poseKey) ?? model;
        builder.sites(path, base, staged);
        emit.push(() => {
          builder.place(path, base, staged);
          const within: string[] = runs.map((run) => qualify([id, level.id, "walls", String(indices.get(run))]));
          for (const leaf of leafSweeps(leaves, local))
            state.sweeps.leaves.push({ placement: key, within, ...leaf });
        });
      }
      if (filled) layer.elements.push({ id: name, kind: opening.kind, space: from });
      // Beside its wall it stands there and cuts nothing.
      for (
        const [i, { run, part }] of
        (cut ? pieces : [{ run: wall, part: onto(middle) }]).entries()
      )
        layer.openings.push({ id: i ? name + "/" + (i + 1) : name, kind: opening.kind, boundary: boundaryOf(run).id,
          fill: filled && !i ? name : null, profile: { outline: part } });
      const fixture = pathNode(state.fixtures, path);
      fixture.value = { id: key, entryId: key, frame: base, passageWidth: 0,
        jointIds: installed ?? leaves.map((leaf) => leaf.id), stops: null };
      if (!clear || !cut) return;
      const sign = reverse ? -1 : 1;
      const center = across + sign * clear.z;
      const sections = pieces.flatMap(({ run, part, start }) => {
        const reach = reaches.get(run);
        if (!reach) return [];
        const left = Math.max(reach.left, center - clear.x / 2 - start);
        const right = Math.min(reach.right, center + clear.x / 2 - start);
        return openingSections(part, left, right, bottom, clear.y).map((size) => ({ run, size, start }));
      });
      // A collinear subdivision does not split a clear passage.
      sections.sort((a, b) => a.start - b.start || a.size.z - b.size.z);
      for (let i = sections.length - 1; i > 0; --i) {
        const a = sections[i - 1]!;
        const b = sections[i]!;
        if (a.run.b.x !== b.run.a.x || a.run.b.z !== b.run.a.z ||
          a.run.thickness !== b.run.thickness || a.run.lean !== b.run.lean ||
          (a.run.b.x - a.run.a.x) * (b.run.b.z - b.run.a.z) !== (a.run.b.z - a.run.a.z) * (b.run.b.x - b.run.a.x) ||
          a.size.z + a.size.x / 2 < a.run.length || b.size.z - b.size.x / 2 > 0) continue;
        a.size.z += b.size.x / 2;
        a.size.x += b.size.x;
        sections.splice(i, 1);
      }
      sections.sort((a, b) => b.size.x - a.size.x);
      if (!sections.length) return;
      const primary = sections[0]!;
      const centered = prepareCompose(upright.get(primary.run)!)(environmentFrame({
        x: primary.size.z, y: bottom, z: 0,
      }, reverse ? 180 : 0));
      for (const side of ["left", "right", "head"] as const)
        publish([...path, "clear", side], prepareCompose(centered)(environmentFrame({
          x: side === "head" ? 0 : side === "left" ? -primary.size.x / 2 : primary.size.x / 2,
          y: side === "head" ? primary.size.y : 0, z: 0,
        })));
      const passage = fill.passage;
      if (bottom || !bears || !passage) return;
      const other = opening.wall.to;
      let connected = false;
      for (const [i, { run, size, start }] of sections.entries()) {
        const offset = sign * (across - start - size.z) + passage.z;
        const left = Math.max(-size.x / 2, offset - passage.x / 2);
        const right = Math.min(size.x / 2, offset + passage.x / 2);
        if (right <= left) continue;
        // A centre-line crossing needs the same clearance on both sides.
        const width = 2 * Math.max(0, Math.min(-left, right));
        if (i === 0) {
          // The deck fits at the wall anchor. The threshold crosses at the cut centre.
          const pivot: number = sign * (across - start - size.z);
          fixture.value = { ...fixture.value, passageWidth: 2 * Math.max(0, Math.min(pivot - left, right - pivot)) };
        }
        if (!connected) {
          connected = true;
          builder.landings.set(key, spaceId);
          if (other) layer.connectors.push({ id: name, kind: "passage", spaces: [from, level.id + "/" + other],
            elements: filled ? [name] : [] });
        }
        const half = run.thickness / 2;
        const suffix = i ? "/" + (i + 1) : "";
        const threshold = name + "/threshold" + suffix;
        const uprightBase = prepareCompose(upright.get(run)!)(environmentFrame({ x: size.z, y: 0, z: 0 }, reverse ? 180 : 0));
        const leveled = prepareCompose(uprightBase);
        const portal = (side: "from" | "to", spaceId: string): Portal => ({
          id: key + suffix + "/" + side, kind: "opening", spaceId, width: size.x, height: size.y,
          frame: leveled(environmentFrame({ x: 0, y: 0, z: side === "from" ? -half : half })),
        });
        const a = portal("from", spaceId);
        const polygon = rect(left, right, -half, half).map((p) => ({ x: p.x, y: 0, z: p.y }));
        const patch = environmentPatch(owner, spaceId, { id: threshold, kind: "floor", polygon,
          height: { kind: "constant", value: 0 }, material: (body.floor ?? body.finish).material },
          uprightBase, true, false, undefined, builder.layerFrame);
        patches.get(opening.wall.from)?.push({ ...patch, headroom: size.y, depth: slab });
        if (!other) {
          emit.push(() => state.portals.push(a));
          continue;
        }
        const b = portal("to", qualify([id, level.id, other]));
        const points = [a.frame.position, b.frame.position] as const;
        emit.push(() => routeLink(state, key, a, b, [{
          kind: "level", points, width, height: size.y, spaceId,
          surfaceId: width > 0 ? patch.support.surfaceId : null, availableStart: null,
        }], "both", installed?.length || leaves.length ? key : null));
      }
    });
    // A room that is left out above has its finding.
    for (const [room, rings] of plan.rooms) if (patches.has(room))
      emit.push(() => builder.attempt([...field, "rooms", room], () => enclose(room, rings)));
    for (const [index, wall] of plan.walls.entries()) {
      const boundary = layer.boundaries[firstBoundary + index]!;
      const face = boundary.face!;
      // A releasable panel still fills its wall at rest. Only the wall solid loses its volume.
      const openings = cuts.get(wall)!;
      const group = wall.releases?.length ? [...openings] : openings;
      if (!wall.thickness) continue;
      const inFace = prepareCompose({
        position: face.origin,
        rotation: face.rotation,
      });

      // Evaluate any declared releasable pieces on this wall (#8818): refuse crossings with
      // openings naming both ids, build each accepted piece as a solid of its own placement, and
      // cut it from the rest of the wall. A body that replaces the placement takes its picture
      // and its obstacle, as for any other placement.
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
        for (const { releaseId, outline, massKg, thicknessMeters: thickness } of evaluated.pieces) {
          const own: Path = [id, level.id, "walls", String(index), "releases", releaseId];
          const { left, right, bottom, top, exact } = faceRectangle(outline);
          const center = { x: (left + right) / 2, y: (bottom + top) / 2 };
          const reach = reaches.get(wall);
          const crossings = bears && reach && bottom === 0 && !wall.lean
            ? openingSections(outline, reach.left, reach.right, 0, top)
            : [];
          const box = exact && outline.every(({ x, y }) =>
            [-thickness / 2, thickness / 2].every((z) => wallCorner(wall, { x, y, z }) === x));
          boundary.elements.push(own.slice(1).join("/"));
          raise(own, "wall", null, inFace(environmentFrame({ ...center, z: 0 })), wall.finish,
            (key) => box ? environmentSolid(key, wall.finish, [
              primitiveForm({ type: "box", width: right - left, height: top - bottom, depth: thickness }),
            ], environmentFrame()) : environmentWall(key, wall.finish, { ...wall, thickness }, { outer: [...outline] }, center),
            level.id, {
              layer: owner, boundary: boundary.id, outline, massKg,
              from: qualify([id, level.id, wall.from]),
              to: wall.to === null ? null : qualify([id, level.id, wall.to]),
              crossings: crossings.map(({ x, y, z }) => ({ center: z, width: x, height: y })),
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
  const byLevel = new Map(levels.map((row) => [row.level, row]));
  const roofs = buildingRoofs(builder, id, body, levels, (path, kind, finish, corners, carrier, panel) => {
    if (carrier) {
      const storey = byLevel.get(carrier)!;
      for (const { high } of corners) storey.top = Math.max(storey.top, high);
    }
    if (panel) panelSolid(path, "roof", owner, finish, corners, carrier?.id, null, panel.face, panel.massKg);
    else raise(path, kind, owner, frame, finish, (key) => environmentSlab(key, finish, corners), carrier?.id);
  });
  // The lower bound is the underside of the floor slab. A carried roof and
  // the walls reaching it can extend the upper bound beyond the ceiling.
  const overlaps = levels.flatMap((level, i) => levels.slice(0, i).flatMap((prior) =>
    Math.min(level.top, prior.top) > Math.max(level.y, prior.y) - slab
      ? [[level.level.id, prior.level.id] as const] : []));
  const candidates = new Set(overlaps.flat());
  builder.footprints.set(id, footprint);
  return () => {
    for (const build of [...emit, ...flights.map((flight) => flight.emit)])
      builder.attempt(path, build);
    state.layers.push(layer);
    for (const [level, prior] of overlaps) {
      const hosts = solids.get(prior) ?? [];
      for (const { cores, pose } of solids.get(level) ?? []) {
        const gap = outlineStations.solidSeparation(cores, pose, hosts);
        // Independently placed faces can differ by rounding at contact.
        if (gap >= 0 || cores.some((core) => -gap <= weldDistance(core.reach))) continue;
        report(new EnvironmentFault([...path, "levels", level, "elevation"],
          "Storeys " + prior + " and " + level + " overlap by " + (-gap) + " m"));
        break;
      }
    }
  };

  function solid(path: Path, kind: string, space: string | null, frame: IAutoMovieRigidTransform,
    outline: IAutoMovieEnvironmentOutline, height: number, finish: IAutoMovieEnvironmentFinish,
    tell?: (reason: string) => void): void {
    if (height)
      raise(path, kind, space, frame, finish, (key) => environmentMass(key, { type: "mass", height, outline, finish }, tell));
  }

  /** Keep all convex parts of a cut in one centred placement, even on a pitched roof. */
  function panelSolid(path: Path, type: IAutoMovieEnvironment.ISlabRelease["type"], space: string,
    finish: IAutoMovieEnvironmentFinish, corners: Parameters<typeof environmentSlab>[2],
    level: string | undefined, spaceId: string | null, face: string, massKg: number | null): void {
    const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
    const center = {
      x: middle(corners.map((p) => p.x)), y: middle(corners.flatMap((p) => [p.low, p.high])),
      z: middle(corners.map((p) => p.z)),
    };
    const thickness = corners[0]!.high - corners[0]!.low;
    const points = corners.map(({ x, z, low }) => ({ x: x - center.x, z: z - center.z, y: low - center.y }));
    const local = planPieces(points);
    raise(path, type, space, world(environmentFrame(center)), finish, (key) =>
      environmentSolid(key, finish, local.map((part) => convexForm(part.flatMap((p) =>
        [p, { ...p, y: p.y + thickness }]))), environmentFrame()), level, {
        type, layer: owner, spaceId, face, massKg,
        outline: points.map(({ x, z }) => ({ x, y: z })),
        heights: points.map((p) => type === "floor" ? p.y + thickness : p.y),
      });
  }

  /** Build a solid and enter it in the layer. */
  function raise(path: Path, kind: string, space: string | null, frame: IAutoMovieRigidTransform,
    finish: IAutoMovieEnvironmentFinish, make: (
      key: string,
    ) => ReturnType<typeof environmentMass>, level: string = path[1]!, release?: IAutoMovieEnvironment.IPlacement["release"]): void {
    emit.push(() => {
      const { scene, shapes, forms } = make(qualify(path));
      if (finish === body.finish) for (const material of scene.materials) inherited.set(material.id, true);
      builder.built(path, frame, scene, shapes, finish.material, release === undefined || release.massKg === null ? release :
        { ...release, mass: releaseMass(release.massKg, forms, shapes) });
      if (candidates.has(level)) {
        const row = solids.get(level) ?? [];
        row.push({ cores: shapes.map(prepareSeparationCore), pose: frame });
        solids.set(level, row);
      }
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
