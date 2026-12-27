import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRelation,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placedExtent } from "../family/placedExtent";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { partSolids } from "../model-relation/partSolids";
import { restExtent } from "../model-runtime/restExtent";
import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import {
  prepareCompose,
  preparePoint,
} from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IStandingBody } from "./IStandingBody";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import { environmentSpan } from "./environmentSpan";
import { furnitureOrigin } from "./furnitureOrigin";
import { furnitureRelations } from "./furnitureRelations";
import { planOverlap } from "./planOverlap";
import { planPieces } from "./planPieces";
import { standingBodies } from "./standingBodies";
import { supportArea } from "./supportArea";

// Holodeck 362b8ed9 ai2holodeck/generation/floor_objects.py:710-766.
// Author relations fix orientations. Only repeated groups enumerate slots.
// Pieces overlap where their solids do, so a stool may stand under a table. What stays
// free is an area of the floor. A piece that overlaps, leaves the room or fills a free
// space stands where it is declared, and is reported.
/**
 * @reference [Holodeck](https://github.com/allenai/Holodeck): the placing of furniture
 * by its relations
 */
export function environmentFurnishing(
  builder: IEnvironmentBuilder, entry: string, body: IAutoMovieEnvironmentFurnishing,
  frame: IAutoMovieRigidTransform, interior?: IAutoMovieVector3[][],
): () => void {
  type Piece = IAutoMovieEnvironmentPiece;
  type Box = IAutoMovieWorldBounds;
  type V = IAutoMovieVector3;
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  interface IZone {
    name: string;
    ring: V[];
    bounds: Box;
    owner?: string;
  }
  interface IItem extends IZone {
    piece: Piece;
    path: Path;
    pose: Frame;
    wall?: string;
    model: IEnvironmentInput.IModel;
    clear: IZone[];
    iterations: number[];
    exempt?: string;
  }
  const { room } = body;
  const { relations, pieces, rows, overrides } = furnitureRelations(
    builder,
    entry,
    body,
  );
  const field = ["entries", entry, "content"];
  /** Where each piece that is met is declared, by its name. */
  const places = new Map<string, readonly string[]>();
  /** The pieces that do not stand, by name. */
  const omitted = new Set<string>();
  const reported = new Set<string>();
  if (room.type === "size" && (room.width <= 0 ||
    room.depth <= 0)) throw new EnvironmentFault([...field, "room"],
    "A room needs a floor", undefined, undefined, undefined, undefined, true);
  if (room.type === "room" && !interior)
    throw new EnvironmentFault([...field, "room"], "The room has no floor");
  const outline = room.type === "size"
    ? rectangle(-room.width / 2, -room.depth / 2, room.width, room.depth)
    : interior![0]!;
  const limits = bounds(outline);
  const inside = prepareSurfaceContainsPoint(outline);
  const clips = planPieces(outline).map(prepareClipConvexPlan);
  const zones: IZone[] = [];
  const placed: IItem[] = [];
  const extents = new Map<IEnvironmentInput.IModel, Box>();
  const cores = new Map<IEnvironmentInput.IModel, readonly ISeparationCore[]>();
  const pairs = new Map<string, readonly [IStandingBody, IStandingBody]>();
  const world = prepareCompose(frame);
  const eps: number = placeWeldDistance([...outline, frame.position]);
  for (const hole of interior?.slice(1) ??
    []) for (
    const ring of
    planPieces(hole)
  )
    zones.push({ name: "flight or void", ring, bounds: bounds(ring) });
  for (const area of body.keepClear ??
    []) builder.attempt([...field, "keepClear", area.id], () => {
    const { boundary, holes } = environmentOutline(area.outline, environmentFrame());
    for (const ring of planPieces(boundary, holes, area.id, (reason) =>
      tell(new EnvironmentFault([...field, "keepClear", area.id, "outline"], reason)))) {
      if (!contained(ring)) tell(new EnvironmentFault([...field, "keepClear", area.id],
        'the area "' + area.id + '" reaches out of the room'));
      zones.push({ name: area.id, ring, bounds: bounds(ring) });
    }
  });
  const base = group(pieces, undefined, 0);
  admit(base);
  for (const row of rows) builder.attempt([...field, "rows", row.id], () => {
    const sample = group(row.pieces, row.id, 1, row.lead, true);
    if (!sample.length) return;
    const full = bounds(sample.flatMap((p) => [p.ring, ...p.clear.map((c) => c.ring)].flat()));
    const width = full.max.x - full.min.x;
    const depth = full.max.z - full.min.z;
    const dx = width + row.aisle;
    const dz = depth + row.aisle;
    const columns = Math.floor((limits.max.x - limits.min.x - row.aisle) / dx);
    const lines = Math.floor((limits.max.z - limits.min.z - row.aisle) / dz);
    // Row pitch sums dx + dz can overflow to Infinity.
    if (dx <= 0 || dz <= 0 || dx + dz === Infinity || !Number.isSafeInteger(columns) ||
      !Number.isSafeInteger(lines) || !Number.isSafeInteger(columns * lines))
      throw new RangeError("Row steps or grid capacity are not representable");
    const first = placed.length;
    const detached = new Map<number, IItem[]>();
    for (const key of overrides.keys()) {
      if (!key.startsWith(row.id + "-")) continue;
      const index = Number(key.slice(row.id.length + 1).split("/")[0]);
      if (!Number.isSafeInteger(index) || index < 1 || index > row.count || !row.pieces.some((
        p,
      ) =>
        row.id + "-" + index + (p.id === row.lead ? "" : "/" + p.id) === key)) continue;
      if (detached.has(index)) continue;
      const items = group(row.pieces, row.id, index, row.lead);
      const fixed = items.filter((p) => overrides.has(p.name) || p.piece.relation.type === "on" &&
        items.some((q) => q.piece.id === p.exempt && overrides.has(q.name)));
      detached.set(index, fixed);
      admit(fixed);
    }
    let count: number = 0;
    let slot: number = 0;
    while (count < row.count) {
      const index = count + 1;
      const items = group(row.pieces, row.id, index, row.lead)
        .filter((p) => !detached.get(index)?.some((q) => q.name === p.name));
      if (!items.length) { ++count; continue; }
      let found: boolean = false;
      while (columns > 0 && lines > 0 && slot < columns * lines) {
        const x = limits.min.x + row.aisle + slot % columns * dx - full.min.x;
        const advance: number = Math.floor(slot / columns) * dz;
        const z = row.startWall === "+z"
          ? limits.max.z - row.aisle - advance - full.max.z
          : limits.min.z + row.aisle + advance - full.min.z;
        ++slot;
        const candidate = items.map((p) => make(p.piece, p.path,
          prepareCompose(environmentFrame({ x, y: 0, z }))(p.pose), p.iterations, p.wall, p.exempt));
        if (candidate.some((p) => conflict(p, placed, true))) continue;
        admit(candidate);
        found = true;
        break;
      }
      if (!found) {
        tell(new EnvironmentFault([...field, "rows", row.id, "count"],
          "Only " + count + " groups fit in this room", !count ? undefined : { kind: "range", minimum: 1, maximum: count, whole: true,
            unit: "" }, "Reduce the count or enlarge the room.", row.count));
        break;
      }
      ++count;
    }
    if (detached.size) {
      const members = row.pieces.map((piece) => piece.id);
      const ordered = placed.splice(first).sort((a, b) => a.iterations[0]! - b.iterations[0]! ||
        members.indexOf(a.piece.id) - members.indexOf(b.piece.id));
      for (const item of ordered) placed.push(item);
    }
  });
  const names = new Set(placed.map((p) => p.name));
  // A piece that is left out has its own finding.
  for (const { id } of body.pieces ?? []) omitted.add(id);
  for (const key of overrides.keys()) if (!names.has(key) && !omitted.has(key))
    tell(new EnvironmentFault([...field, "overrides", key], 'no piece is named "' + key + '"',
      { kind: "alternatives", values: [...names] }));
  const ordered = placed.map((item) => {
    const stand = world(item.pose);
    builder.publish(item.path, stand);
    builder.sites(item.path, stand, item.model);
    return { item, stand };
  });
  return () => {
    for (const { item, stand } of ordered) {
      builder.place(
        item.path,
        stand,
        item.model,
        item.piece.prop,
        item.iterations,
      );
      if (item.wall) {
        const b = extent(item.piece);
        builder.state.mounts.push({
          node: builder.qualify(item.path),
          wall: builder.qualify([entry, "walls", item.wall]),
          point: preparePoint(stand)({
            x: (b.min.x + b.max.x) / 2,
            y: (b.min.y + b.max.y) / 2,
            z: b.min.z,
          }),
          normal: rotateVector(stand.rotation, { x: 0, y: 0, z: 1 }),
        });
      }
    }
  };

  /** Report a fault once, however many copies of a piece meet it. */
  function tell(fault: EnvironmentFault): void {
    const key: string = JSON.stringify([fault.segments, fault.message]);
    if (reported.has(key)) return;
    reported.add(key);
    builder.report(fault);
  }

  function extent(piece: Piece): Box {
    const model = builder.lookup(entry, piece.model);
    const known = extents.get(model);
    if (known) return known;
    const box = restExtent(model.scene.parts);
    extents.set(model, box);
    return box;
  }

  /** How deep two pieces stand in each other, metres. */
  function depthOf(a: IItem, b: IItem): number {
    const key: string = JSON.stringify([a.piece.model, b.piece.model]);
    let pair = pairs.get(key);
    if (!pair) {
      const [own, met] = standingBodies([solidsOf(a.model), solidsOf(b.model)]);
      pairs.set(key, pair = [own!, met!]);
    }
    return pair[0].depth(a.pose, pair[1], b.pose);
  }

  /** The solids of a model at rest. A model that declares none has the hulls of its parts. */
  function solidsOf(
    model: IEnvironmentInput.IModel,
  ): readonly ISeparationCore[] {
    let known = cores.get(model);
    if (known) return known;
    const { scene: { parts }, solids } = model;
    const built = parts.filter(
      ({ id }) => Object.hasOwn(solids, id) && solids[id]!.length,
    );
    known =
      (built.length ? built : parts).flatMap((part) => partSolids(part, solids).map(prepareSeparationCore));
    cores.set(model, known);
    return known;
  }

  function rectangle(
    x: number,
    z: number,
    width: number,
    depth: number,
    pose: Frame = environmentFrame(),
  ): V[] {
    return environmentOutline(
      { type: "rectangle", x, z, width, depth },
      pose,
    ).boundary;
  }

  function bounds(ring: V[]): Box {
    const xs = ring.map((p) => p.x);
    const zs = ring.map((p) => p.z);
    return {
      min: { x: Math.min(...xs), y: 0, z: Math.min(...zs) },
      max: { x: Math.max(...xs), y: 0, z: Math.max(...zs) },
    };
  }

  function make(
    piece: Piece,
    path: Path,
    pose: Frame,
    iterations: number[],
    wall?: string,
    exempt?: string,
  ): IItem {
    const name = path.slice(1).join("/");
    const box = extent(piece);
    const width = box.max.x - box.min.x;
    const depth = box.max.z - box.min.z;
    const ring = rectangle(box.min.x, box.min.z, width, depth, pose);
    const clear = (piece.clear ?? []).map((c): IZone => {
      const face = side(box, c.side);
      const w = c.width ?? Math.max(c.minimumWidth ?? 0, face.span);
      const start = environmentSpan(face.span, w, c.along, (reason) =>
        tell(new EnvironmentFault([...places.get(name)!, "clear", c.name, "along"], reason))) - (face.span + w) / 2;
      const area = rectangle(start, 0, w, c.depth, prepareCompose(pose)(face.frame));
      return { name: c.name, owner: name, ring: area, bounds: bounds(area) };
    });
    return {
      name,
      path,
      piece,
      model: builder.lookup(entry, piece.model),
      pose,
      wall,
      clear,
      iterations,
      exempt,
      ring,
      bounds: placedExtent(box, of(pose.position, pose.rotation)),
    };
  }

  function side(box: Box, which: "front" | "back" | "left" | "right") {
    const across = which === "front" || which === "back";
    const x = which === "left"
      ? box.max.x
      : which === "right"
        ? box.min.x
        : (box.max.x + box.min.x) / 2;
    const z = which === "front"
      ? box.max.z
      : which === "back"
        ? box.min.z
        : (box.max.z + box.min.z) / 2;
    const angle = which === "left"
      ? 90
      : which === "right"
        ? -90
        : which === "back"
          ? 180
          : 0;
    return {
      angle,
      span: across ? box.max.x - box.min.x : box.max.z - box.min.z,
      frame: environmentFrame({ x, y: 0, z }, angle),
    };
  }

  function group(
    list: readonly Piece[],
    row: string | undefined,
    ordinal: number,
    lead?: string,
    sample = false,
  ): IItem[] {
    const resolved = new Map<string, IItem>();
    const active = new Set<string>();
    const failed = new Map<string, EnvironmentFault>();
    const byName = new Map(list.map((p) => [p.id, p]));
    const prefix = row + "-" + ordinal;
    for (const { id } of list) {
      try {
        resolve(id);
      } catch (error) {
        if (!(error instanceof EnvironmentFault &&
        error.told))
        throw error;
      }
    }
    return list.flatMap(({ id }) => resolved.get(id) ?? []);

    /** @throws {EnvironmentFault} What is told already, where the piece does not stand. */
    function resolve(id: string): IItem {
      const known = resolved.get(id);
      if (known) return known;
      if (!failed.has(id)) {
        const piece = byName.get(id);
        if (!piece || active.has(id))
          throw new RangeError("Missing or cyclic furniture relation at " + id);
        const path: Path = row
          ? id === lead
            ? [entry, prefix]
            : [entry, prefix, id]
          : [entry, id];
        const key = path.slice(1).join("/");
        const own: boolean = !sample && row !== undefined && overrides.has(key);
        const at = own
          ? [...field, "overrides", key]
          : [...field, ...(row ? ["rows", row] : []), "pieces", id];
        places.set(key, at);
        active.add(id);
        try {
          return stand(id, piece, path, key, at);
        } catch (error) {
          const met = environmentFaults(error, at)[0]!;
          // What it stands by is told, so this one names it as its cause.
          const fault = met.told && met.origin
            ? new EnvironmentFault(
                at,
                met.message,
                undefined,
                undefined,
                undefined,
                met.origin,
              )
            : met;
          failed.set(id, fault);
          omitted.add(key);
          tell(fault);
        } finally {
          active.delete(id);
        }
      }
      throw new EnvironmentFault(
        [],
        '"' + id + '" is left out',
        undefined,
        undefined,
        undefined,
        failed.get(id),
        true,
      );
    }

    function stand(
      id: string,
      piece: Piece,
      path: Path,
      key: string,
      at: readonly string[],
    ): IItem {
      const note = (reason: string): void => tell(
        new EnvironmentFault(at, reason),
      );
      const rel: IAutoMovieEnvironmentRelation = (!sample &&
        overrides.get(key)) ||
        (row ? piece.relation : relations.get(id)!);
      const box = extent(piece);
      const bottom = "elevation" in rel ? rel.elevation : undefined;
      const y = (bottom ?? Math.max(0, box.min.y)) - box.min.y;
      let pose: Frame;
      let wall: string | undefined;
      let exempt: string | undefined;
      if (rel.type === "at")
        pose = environmentFrame({ ...rel.at, y }, rel.heading);
      else if (rel.type === "wall") {
        const map = {
          "-z": "back",
          "+z": "front",
          "-x": "right",
          "+x": "left",
        } as const;
        let base: Frame;
        let span: number;
        if (Object.hasOwn(map, rel.wall)) {
          const edge = side(limits, map[rel.wall as keyof typeof map]);
          base = environmentFrame(edge.frame.position, edge.angle + 180);
          span = edge.span;
        } else {
          const index = Number(rel.wall);
          const a = outline[index];
          const b = outline[(index + 1) % outline.length];
          if (!a || !b || !interior)
            throw new RangeError("Unknown room wall " + rel.wall);
          span = hypotBinary64(a.x - b.x, a.z - b.z);
          base = environmentFrame({ x: (a.x + b.x) / 2, y: 0, z: (a.z + b.z) / 2 },
            atan2Binary64(b.z - a.z, a.x - b.x) * 180 / Math.PI);
        }
        const reserved = rel.withClear
          ? make(piece, path, environmentFrame(), []).clear
          : [];
        const lo = Math.min(box.min.x, ...reserved.map((c) => c.bounds.min.x));
        const hi = Math.max(box.max.x, ...reserved.map((c) => c.bounds.max.x));
        const x = environmentSpan(span, hi - lo, rel.along, note) -
          span / 2 -
          (lo +
          hi) / 2;
        pose =
          prepareCompose(base)(environmentFrame({ x, y, z: (rel.gap ?? 0) - box.min.z }));
        if (!rel.gap) wall = rel.wall;
      } else {
        const other = resolve(rel.piece);
        const target = extent(other.piece);
        const at = prepareCompose(other.pose);
        if (rel.type === "next") {
          if (!other.wall) note("A next relation needs a piece on a wall");
          wall = other.wall;
          pose = at(environmentFrame({ x: target.max.x + (rel.gap ?? 0) - box.min.x, y: y - other.pose.position.y,
            z: target.min.z - box.min.z }));
        } else if (rel.type === "on") {
          const site = other.model.scene.affordances?.find(
            (s) => s.id === rel.site,
          );
          const area = site && supportArea(site);
          if (!site || !area)
            throw new RangeError("Name a site with an area on " + rel.piece);
          const offset = environmentFrame(
            { x: rel.at?.x ?? 0, z: rel.at?.z ?? 0, y: -box.min.y },
            rel.heading,
          );
          const foot = rectangle(
            box.min.x,
            box.min.z,
            box.max.x - box.min.x,
            box.max.z - box.min.z,
            offset,
          );
          if (!foot.every(prepareSurfaceContainsPoint(area.outline)))
            note("Outside support " + rel.site);
          pose = prepareCompose(at(area.frame))(offset);
          exempt = rel.piece;
        } else {
          const face = side(target, rel.side);
          const turn = rel.faces === "toward"
            ? 180
            : rel.faces === "away"
              ? 0
              : (rel.faces === "opposite" ? 180 : 0) - face.angle;
          const rot = environmentFrame(undefined, turn);
          const own = placedExtent(box, of(rot.position, rot.rotation));
          const x = environmentSpan(face.span, own.max.x - own.min.x, rel.along, note) -
            face.span / 2 -
            (own.min.x +
            own.max.x) / 2;
          let gap = rel.gap ?? 0;
          if (rel.across) {
            const bridge = byName.get(rel.across);
            if (bridge) {
              const b = extent(bridge);
              gap = 2 * gap + b.max.z - b.min.z;
            } else note("Unknown intervening piece " + rel.across);
          }
          pose =
            prepareCompose(at(face.frame))(environmentFrame({ x, y: y - other.pose.position.y, z: gap - own.min.z }, turn));
        }
      }
      const item = make(
        piece,
        path,
        pose,
        row ? [ordinal - 1] : [],
        wall,
        exempt,
      );
      resolved.set(id, item);
      return item;
    }
  }

  function contained(ring: V[]): boolean {
    if (!ring.every(inside)) return false;
    if (clips.length === 1) return true;
    const area = (points: V[]): number => Math.abs(points.reduce((
      sum,
      p,
      i,
    ) => {
      const a = ring[0]!;
      const q = points[(i + 1) % points.length]!;
      return sum + (p.x - a.x) * (q.z - a.z) - (p.z - a.z) * (q.x - a.x);
    }, 0)) / 2;
    const perimeter = ring.reduce((sum, p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      return sum + hypotBinary64(p.x - q.x, p.z - q.z);
    }, 0);
    return area(ring) - clips.reduce((sum, clip) => sum + area(clip(ring)), 0) <=
      eps * perimeter;
  }

  function conflict(
    item: IItem,
    others: IItem[],
    probing: boolean = false,
  ): EnvironmentFault | null {
    const { name, ring, bounds: box } = item;
    const path = overrides.has(name)
      ? [...field, "overrides", name]
      : [...field, "pieces", name];
    if (!contained(ring)) {
      for (const axis of ["x", "z"] as const) {
        const lo = limits.min[axis] - box.min[axis];
        const hi = limits.max[axis] - box.max[axis];
        if (lo > eps || hi < -eps) return new EnvironmentFault([...path, "at", axis], '"' + name + '" lies outside the room',
          lo <= hi ? { kind: "range", minimum: item.pose.position[axis] + lo, maximum: item.pose.position[axis] + hi, unit: "m" } : undefined);
      }
      return new EnvironmentFault(path, '"' + name + '" lies outside the room');
    }
    const active = others.filter((other) => other !== item &&
      !(other.exempt === item.piece.id || item.exempt === other.piece.id) &&
      Math.min(box.max.y - other.bounds.min.y, other.bounds.max.y - box.min.y) > eps);
    const exclude = [
      ...zones,
      ...others.flatMap((p) => p === item ? [] : p.clear),
    ];
    const fix = (): string | undefined => !probing && room.type === "size" && [item, ...active, ...exclude].every((
      z,
    ) =>
      z.ring.length === 4 && z.ring.every((p, i) => Math.abs(p.x - z.ring[(i + 1) % 4]!.x) <= eps ||
        Math.abs(p.z - z.ring[(i + 1) % 4]!.z) <= eps))
      ? furnitureOrigin(item.pose.position, box, limits, [...active, ...exclude].map((
        z,
      ) => z.bounds)) : undefined;
    for (const zone of exclude) {
      const depth = planOverlap(ring, zone.ring);
      if (depth > eps) return new EnvironmentFault(path, '"' + name + '" enters ' +
        (zone.owner ? 'the free space "' + zone.name + '" of "' + zone.owner + '"' :
          'the area "' + zone.name + '", which stays free') + ", by " + depth + " m", undefined, fix());
    }
    for (const free of item.clear) {
      if (!contained(free.ring))
        return new EnvironmentFault(path, free.name + " extends outside the room");
      if (
        others.some((p) => p !== item && planOverlap(free.ring, p.ring) > eps)
      )
        return new EnvironmentFault(path, free.name + " of " + name + " is occupied");
    }
    for (const other of active) {
      if (planOverlap(ring, other.ring) <= eps) continue;
      const depth = depthOf(item, other);
      if (depth > eps)
        return new EnvironmentFault(path, name + " overlaps " + other.name + " by " + depth + " m", undefined, fix());
    }
    return null;
  }

  function admit(items: IItem[]): void {
    for (const item of items) {
      const fault = builder.attempt(places.get(item.name)!, () =>
        conflict(item, placed),
      );
      if (fault) tell(fault);
      placed.push(item);
    }
  }
}
