import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRelation,
  IAutoMovieModelPlace,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placedExtent } from "../family/placedExtent";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { partSolids } from "../model-relation/partSolids";
import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import {
  inverse,
  prepareCompose,
  preparePoint,
} from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IStandingBody } from "./IStandingBody";
import { collisionIndex } from "./collisionIndex";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import { environmentSpan } from "./environmentSpan";
import { furnitureOrigin } from "./furnitureOrigin";
import { furnitureRelations } from "./furnitureRelations";
import { prepareFurnitureMembers } from "./prepareFurnitureMembers";
import { placedModelPath } from "./placedModelPath";
import { stationPathKey } from "./stationPathKey";
import { outlineStations } from "./outlineStations";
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
  interface IWallRunSpan {
    readonly wall: string;
    readonly span: number;
    readonly root: string;
    readonly start: number;
    readonly end: number;
  }
  interface IItem extends IZone {
    piece: Piece;
    path: Path;
    pose: Frame;
    wall?: string;
    wallRun?: IWallRunSpan;
    model: IEnvironmentInput.IModel;
    clear: IZone[];
    iterations: number[];
    /** Qualified name of the supporting host item for `on` relations. */
    exempt?: string;
    /** Local piece id of the supporting host for carrying row templates across ordinals. */
    exemptLocal?: string;
  }
  interface ISupportEntry {
    readonly area: NonNullable<ReturnType<typeof supportArea>>;
    readonly contains: ReturnType<typeof prepareSurfaceContainsPoint>;
    readonly clips: ReturnType<typeof prepareClipConvexPlan>[];
    readonly tolerance: number;
  }
  interface IGroupResult {
    readonly items: IItem[];
    readonly byId: ReadonlyMap<string, IItem>;
    readonly failed: ReadonlyMap<string, EnvironmentFault>;
  }
  const { room } = body;
  const { relations, pieces, rows, overrides: declaredOverrides } = furnitureRelations(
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
  let faultCount = 0;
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
  let zoneIndex: ReturnType<typeof collisionIndex<IZone>> | null | undefined;
  const placed: IItem[] = [];
  const clearEntries: { readonly itemIndex: number; readonly zone: IZone }[] = [];
  // Local 2D spatial hash grids for growing placed items and their clear zones,
  // reducing O(N^2) conflict checks in admit() to O(N) while preserving exact declaration order.
  const roomSpan: number = Math.max(limits.max.x - limits.min.x, limits.max.z - limits.min.z);
  const cellSize: number = Math.max(0.5, Math.min(4, roomSpan > 0 && roomSpan < Infinity ? roomSpan / 16 : 1));
  const invCell: number = 1 / cellSize;
  interface IHashGrid2D {
    readonly cells: Map<number, Map<number, number[]>>;
    readonly oversized: number[];
    readonly seen: number[];
    stamp: number;
    count: number;
  }
  const makeGrid = (): IHashGrid2D => ({
    cells: new Map(),
    oversized: [],
    seen: [],
    stamp: 0,
    count: 0,
  });
  let placedGrid: IHashGrid2D = makeGrid();
  let clearGrid: IHashGrid2D = makeGrid();
  function insertGrid(grid: IHashGrid2D, id: number, box: Box): void {
    grid.count = Math.max(grid.count, id + 1);
    const gx0: number = Math.floor(box.min.x * invCell);
    const gx1: number = Math.floor(box.max.x * invCell);
    const gz0: number = Math.floor(box.min.z * invCell);
    const gz1: number = Math.floor(box.max.z * invCell);
    if (
      !Number.isSafeInteger(gx0) || !Number.isSafeInteger(gx1) ||
      !Number.isSafeInteger(gz0) || !Number.isSafeInteger(gz1) ||
      (gx1 - gx0 + 1) * (gz1 - gz0 + 1) > 16
    ) {
      grid.oversized.push(id);
      return;
    }
    for (let gx: number = gx0; gx <= gx1; ++gx) {
      let col = grid.cells.get(gx);
      if (!col) grid.cells.set(gx, (col = new Map()));
      for (let gz: number = gz0; gz <= gz1; ++gz) {
        let bucket = col.get(gz);
        if (!bucket) col.set(gz, (bucket = []));
        bucket.push(id);
      }
    }
  }
  function queryGrid(grid: IHashGrid2D, box: Box, pad: number): number[] | null {
    const gx0: number = Math.floor((box.min.x - pad) * invCell);
    const gx1: number = Math.floor((box.max.x + pad) * invCell);
    const gz0: number = Math.floor((box.min.z - pad) * invCell);
    const gz1: number = Math.floor((box.max.z + pad) * invCell);
    if (
      !Number.isSafeInteger(gx0) || !Number.isSafeInteger(gx1) ||
      !Number.isSafeInteger(gz0) || !Number.isSafeInteger(gz1) ||
      (gx1 - gx0 + 1) * (gz1 - gz0 + 1) > 64
    ) {
      return null;
    }
    const stamp: number = ++grid.stamp;
    const seen = grid.seen;
    const out: number[] = [];
    for (let gx: number = gx0; gx <= gx1; ++gx) {
      const col = grid.cells.get(gx);
      if (!col) continue;
      for (let gz: number = gz0; gz <= gz1; ++gz) {
        const bucket = col.get(gz);
        if (!bucket) continue;
        for (let k: number = 0; k < bucket.length; ++k) {
          const id: number = bucket[k]!;
          if (seen[id] !== stamp) {
            seen[id] = stamp;
            out.push(id);
          }
        }
      }
    }
    for (let k: number = 0; k < grid.oversized.length; ++k) {
      const id: number = grid.oversized[k]!;
      if (seen[id] !== stamp) {
        seen[id] = stamp;
        out.push(id);
      }
    }
    if (out.length > 1) out.sort((a, b) => a - b);
    return out;
  }
  function indexPlacedItem(itemIndex: number, item: IItem): void {
    insertGrid(placedGrid, itemIndex, item.bounds);
    for (let c: number = 0; c < item.clear.length; ++c) {
      const zone = item.clear[c]!;
      const clearIdx: number = clearEntries.length;
      clearEntries.push({ itemIndex, zone });
      insertGrid(clearGrid, clearIdx, zone.bounds);
    }
  }
  function rebuildPlacedGrids(): void {
    placedGrid = makeGrid();
    clearGrid = makeGrid();
    clearEntries.length = 0;
    for (let i: number = 0; i < placed.length; ++i) {
      indexPlacedItem(i, placed[i]!);
    }
  }
  function boundsOverlapXZ(a: Box, b: Box, tol: number): boolean {
    return (
      a.max.x - b.min.x > tol &&
      b.max.x - a.min.x > tol &&
      a.max.z - b.min.z > tol &&
      b.max.z - a.min.z > tol
    );
  }
  const cores = new Map<IEnvironmentInput.IModel, readonly ISeparationCore[]>();
  const pairs = new Map<IEnvironmentInput.IModel,
    Map<IEnvironmentInput.IModel, readonly [IStandingBody, IStandingBody]>>();
  const modelSites = new Map<IEnvironmentInput.IModel, Map<string, IAutoMovieModelPlace>>();
  const modelSupports = new Map<IEnvironmentInput.IModel, Map<string, ISupportEntry | null>>();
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
    if ("threshold" in area) {
      const target = [...field, "keepClear", area.id, "threshold"];
      if (area.depth <= 0)
        throw new EnvironmentFault([...field, "keepClear", area.id, "depth"], "Reserve a positive depth.");
      const intoRoom = prepareCompose(inverse(frame));
      const left = intoRoom(builder.anchor([...area.threshold, "clear", "left"]));
      const right = intoRoom(builder.anchor([...area.threshold, "clear", "right"]));
      const dx = right.position.x - left.position.x;
      const dz = right.position.z - left.position.z;
      const width = hypotBinary64(dx, dz);
      if (width === 0) throw new EnvironmentFault(target, "The opening has no clear width.");
      const normal = (area.side === "to" ? 1 : -1) * area.depth / width;
      const edge = [left.position, right.position];
      const ring = [...edge, ...edge.reverse().map((p) =>
        ({ x: p.x - dz * normal, y: p.y, z: p.z + dx * normal }))];
      zones.push({ name: area.id, ring, bounds: bounds(ring) });
      return;
    }
    const { boundary, holes } = environmentOutline(area.outline, environmentFrame());
    for (const ring of planPieces(boundary, holes, area.id, (reason) =>
      tell(new EnvironmentFault([...field, "keepClear", area.id, "outline"], reason)))) {
      if (!contained(ring)) tell(new EnvironmentFault([...field, "keepClear", area.id],
        'the area "' + area.id + '" reaches out of the room'));
      zones.push({ name: area.id, ring, bounds: bounds(ring) });
    }
  });
  /** Pieces whose wall-run overflow has already been reported with wall, first nonfitting piece and missing length. */
  const wallOverflowReported = new Set<string>();
  const baseByName = new Map(pieces.map((p) => [p.id, p]));
  const published = new Set<string>();
  const overrides = new Map<string, IAutoMovieEnvironmentRelation>();
  const spelling = new Map<string, string>();
  const moves = new Map<string, Map<number, Set<string>>>();
  const membersOf = prepareFurnitureMembers(rows);
  // Resolve each authored spelling against every legal segment boundary before moving anything.
  for (const [raw, relation] of declaredOverrides) {
    const candidates = membersOf(raw);
    const base = baseByName.get(raw);
    if (candidates.length + (base ? 1 : 0) > 1) {
      tell(new EnvironmentFault([...field, "overrides", raw], "Ambiguous furniture override " + raw));
      continue;
    }
    const choice = candidates[0];
    const name = choice?.name ?? stationPathKey([raw]);
    overrides.set(name, relation);
    spelling.set(name, raw);
    if (!choice) continue;
    let groups = moves.get(choice.row);
    if (!groups) moves.set(choice.row, groups = new Map());
    let members = groups.get(choice.index);
    if (!members) groups.set(choice.index, members = new Set());
    members.add(choice.member);
  }
  const base = resolveGroup(pieces, baseByName, undefined, "", 0).items;
  reportWallRunOverflows(base);
  admit(base);
  for (const row of rows) builder.attempt([...field, "rows", row.id], () => {
    const byName = new Map<string, Piece>();
    const rank = new Map<string, number>();
    const dependents = new Map<string, string[]>();
    for (const [i, p] of row.pieces.entries()) {
      byName.set(p.id, p);
      rank.set(p.id, i);
      if ("piece" in p.relation) {
        let list = dependents.get(p.relation.piece);
        if (!list) dependents.set(p.relation.piece, list = []);
        list.push(p.id);
      }
    }
    const rowKeys: readonly string[] | undefined = row.keys;
    const totalGroups: number = rowKeys !== undefined ? rowKeys.length : (row.count ?? 0);
    if (totalGroups <= 0) return;
    const labelOf = (orderIndex: number): string =>
      rowKeys !== undefined ? rowKeys[orderIndex]! : String(orderIndex + 1);
    // A row fixes the relations. Only the ordered model uses distinguish its
    // local group shapes. Bind names and ordinals when carrying the members.
    interface IVariant {
      readonly pieces: readonly Piece[];
      readonly byName: Map<string, Piece>;
      readonly group: IGroupResult;
      readonly box: Box;
    }
    const keyed = new Map<number, IVariant>();
    const variants = row.byKey && new Map<string, IVariant>();
    function measure(pieces: readonly Piece[], i: number): IVariant {
      const key = variants && JSON.stringify(pieces.map(({ model }) => placedModelPath(entry, model)));
      const known = key !== undefined ? variants?.get(key) : undefined;
      if (known) return known;
      const names = pieces === row.pieces ? byName : new Map(pieces.map((p) => [p.id, p]));
      const before = faultCount;
      const group = resolveGroup(pieces, names, row.id, labelOf(i), i, row.lead, true);
      const variant = { pieces, byName: names, group, box: groupBox(group.items) };
      if (key !== undefined && !group.failed.size && before === faultCount) variants?.set(key, variant);
      return variant;
    }
    if (row.byKey) for (const [i, label] of row.keys.entries()) {
      if (!Object.hasOwn(row.byKey, label)) continue;
      const models = row.byKey[label];
      if (!models || !row.pieces.some(({ id }) => Object.hasOwn(models, id))) continue;
      const pieces = row.pieces.map((piece) => Object.hasOwn(models, piece.id)
        ? { ...piece, model: models[piece.id]! } : piece);
      keyed.set(i, measure(pieces, i));
    }
    const commonIndex = rowKeys && keyed.size ? rowKeys.findIndex((_, i) => !keyed.has(i)) : 0;
    const { group: template, box: full } = commonIndex === -1 ? keyed.get(0)! : measure(row.pieces, commonIndex);
    if (!template.items.length && !keyed.size) return;
    function groupBox(items: IItem[]): Box {
      if (!items.length) return bounds([{ x: 0, y: 0, z: 0 }]);
      return bounds(items.flatMap((item) => [...item.ring, ...item.clear.flatMap((c) => c.ring)]));
    }
    const widthOf = (box: Box): number => box.max.x - box.min.x;
    const width = widthOf(full);
    const depth = full.max.z - full.min.z;
    const first = placed.length;
    const rowOverrides = moves.get(row.id) ?? new Map<number, Set<string>>();
    const remaining = new Map<number, IItem[]>();
    for (const [orderIndex, overriddenIds] of rowOverrides) {
      const label: string = labelOf(orderIndex);
      const affected = new Set<string>(overriddenIds);
      const queue: string[] = [...overriddenIds];
      while (queue.length) {
        const cur: string = queue.pop()!;
        for (const dep of dependents.get(cur) ?? [])
          if (!affected.has(dep)) {
            affected.add(dep);
            queue.push(dep);
          }
      }
      const variant = keyed.get(orderIndex);
      const items: IItem[] = resolveGroup(variant?.pieces ?? row.pieces, variant?.byName ?? byName,
        row.id, label, orderIndex, row.lead, false, {
        template: variant?.group ?? template,
        affected,
      }).items;
      const fixed: IItem[] = [];
      const restItems: IItem[] = [];
      for (const p of items) {
        if (affected.has(p.piece.id))
          fixed.push(p);
        else
          restItems.push(p);
      }
      remaining.set(orderIndex, restItems);
      admit(fixed);
    }
    if (row.wall !== undefined) {
      const { base: wallBase, span: wallSpan } = roomWall(row.wall);
      const between: number = row.gap ?? (row.aisle ?? 0);
      let totalWidth = totalGroups * width + Math.max(0, totalGroups - 1) * between;
      for (const { box } of keyed.values()) totalWidth += widthOf(box) - width;
      const wallNote = (reason: string): void =>
        tell(new EnvironmentFault([...field, "rows", row.id, "along"], reason));
      const startPos: number = environmentSpan(wallSpan, totalWidth, row.along ?? { align: "start" }, wallNote) - totalWidth / 2;
      const wallRowItems: IItem[] = [];
      let nextStart = startPos;
      for (let orderIndex: number = 0; orderIndex < totalGroups; ++orderIndex) {
        const label: string = labelOf(orderIndex);
        const { box: footprint, group } = keyed.get(orderIndex) ?? { box: full, group: template };
        const width = widthOf(footprint);
        const cursor = nextStart;
        nextStart += width + between;
        let items: IItem[];
        const precomputed = remaining.get(orderIndex);
        if (precomputed !== undefined) {
          items = precomputed;
        } else {
          for (const failedId of group.failed.keys())
            omitted.add(rowItemName(row.id, label, failedId, row.lead));
          items = group.items.map((p) => carryItem(p, row.id, label, orderIndex, row.lead));
        }
        if (!items.length) continue;
        const groupPose: Frame = prepareCompose(wallBase)(
          environmentFrame({ x: cursor - wallSpan / 2 - footprint.min.x, y: 0, z: -footprint.min.z }),
        );
        const wallRunSpan: IWallRunSpan = {
          wall: row.wall,
          span: wallSpan,
          root: row.id,
          start: cursor,
          end: cursor + width,
        };
        const placedGroup = items.map((p) => transformItem(p, groupPose, row.wall!, wallRunSpan, footprint.min.z));
        for (const item of placedGroup) wallRowItems.push(item);
      }
      reportWallRunOverflows(wallRowItems);
      admit(wallRowItems);
    } else {
      const aisle: number = row.aisle ?? 0;
      let dx = width + aisle;
      let dz = depth + aisle;
      for (const { box } of keyed.values()) {
        dx = Math.max(dx, widthOf(box) + aisle);
        dz = Math.max(dz, box.max.z - box.min.z + aisle);
      }
      const columns = Math.floor((limits.max.x - limits.min.x - aisle) / dx);
      const lines = Math.floor((limits.max.z - limits.min.z - aisle) / dz);
      // Row pitch sums dx + dz can overflow to Infinity.
      if (dx <= 0 || dz <= 0 || dx + dz === Infinity || !Number.isSafeInteger(columns) ||
        !Number.isSafeInteger(lines) || !Number.isSafeInteger(columns * lines))
        throw new RangeError("Row steps or grid capacity are not representable");
      let count: number = 0;
      let slot: number = 0;
      while (count < totalGroups) {
        const orderIndex: number = count;
        const label: string = labelOf(orderIndex);
        const { box: footprint, group } = keyed.get(orderIndex) ?? { box: full, group: template };
        let items: IItem[];
        const precomputed = remaining.get(orderIndex);
        if (precomputed !== undefined) {
          items = precomputed;
        } else {
          for (const failedId of group.failed.keys())
            omitted.add(rowItemName(row.id, label, failedId, row.lead));
          items = group.items.map((p) => carryItem(p, row.id, label, orderIndex, row.lead));
        }
        if (!items.length) { ++count; continue; }
        let found: boolean = false;
        while (columns > 0 && lines > 0 && slot < columns * lines) {
          const x = limits.min.x + aisle + slot % columns * dx - footprint.min.x;
          const advance: number = Math.floor(slot / columns) * dz;
          const z = row.startWall === "+z"
            ? limits.max.z - aisle - advance - footprint.max.z
            : limits.min.z + aisle + advance - footprint.min.z;
          ++slot;
          const shift = prepareCompose(environmentFrame({ x, y: 0, z }));
          const candidate = items.map((p) => shiftItem(p, x, z, shift));
          if (candidate.some((p) => conflict(p, placed, true))) continue;
          admit(candidate, placed.length);
          found = true;
          break;
        }
        if (!found) {
          tell(new EnvironmentFault([...field, "rows", row.id, rowKeys !== undefined ? "keys" : "count"],
            "Only " + count + " groups fit in this room", !count ? undefined : { kind: "range", minimum: 1, maximum: count, whole: true,
              unit: "" }, "Reduce the count or enlarge the room.", totalGroups));
          break;
        }
        ++count;
      }
    }
    if (rowOverrides.size) {
      const ordered = placed.splice(first).sort((a, b) => a.iterations[0]! - b.iterations[0]! ||
        rank.get(a.piece.id)! - rank.get(b.piece.id)!);
      for (const item of ordered) placed.push(item);
      rebuildPlacedGrids();
    }
  });
  const names = new Set(placed.map((p) => p.name));
  // A piece that is left out has its own finding.
  for (const { id } of body.pieces ?? []) omitted.add(stationPathKey([id]));
  for (const [key, raw] of spelling) if (!names.has(key) && !omitted.has(key))
    tell(new EnvironmentFault([...field, "overrides", raw], 'no piece is named "' + raw + '"',
      { kind: "alternatives", values: placed.map((p) => p.path.slice(1).join("/")) }));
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
    ++faultCount;
    const key: string = JSON.stringify([fault.segments, fault.message]);
    if (reported.has(key)) return;
    reported.add(key);
    builder.report(fault);
  }

  function extent(piece: Piece): Box {
    return builder.extent(builder.lookup(entry, piece.model));
  }

  /** How deep two pieces stand in each other, metres. */
  function depthOf(a: IItem, b: IItem): number {
    let others = pairs.get(a.model);
    if (!others) pairs.set(a.model, others = new Map());
    let pair = others.get(b.model);
    if (!pair) {
      const [own, met] = standingBodies([solidsOf(a.model), solidsOf(b.model)]);
      others.set(b.model, pair = [own!, met!]);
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

  function supportOf(model: IEnvironmentInput.IModel, siteId: string): ISupportEntry | null {
    let areas = modelSupports.get(model);
    if (!areas) modelSupports.set(model, areas = new Map());
    if (areas.has(siteId)) return areas.get(siteId)!;
    let sites = modelSites.get(model);
    if (!sites) {
      sites = new Map();
      for (const s of model.scene.affordances ?? []) {
        const sid: string = s.id;
        if (!sites.has(sid)) sites.set(sid, s);
      }
      modelSites.set(model, sites);
    }
    const site = sites.get(siteId);
    const area = site && supportArea(site);
    const found: ISupportEntry | null = area
      ? {
          area,
          contains: prepareSurfaceContainsPoint(area.outline),
          clips: planPieces([...area.outline]).map(prepareClipConvexPlan),
          tolerance: placeWeldDistance(area.outline),
        }
      : null;
    areas.set(siteId, found);
    return found;
  }

  function rowItemPath(rowId: string, label: string, id: string, lead?: string): Path {
    const prefix: string = rowId + "-" + label;
    return id === lead ? [entry, prefix] : [entry, prefix, id];
  }

  function rowItemName(rowId: string, label: string, id: string, lead?: string): string {
    return stationPathKey(rowItemPath(rowId, label, id, lead).slice(1));
  }

  function carryItem(base: IItem, rowId: string, label: string, orderIndex: number, lead?: string): IItem {
    const path: Path = rowItemPath(rowId, label, base.piece.id, lead);
    const name: string = stationPathKey(path.slice(1));
    places.set(name, [...field, "rows", rowId, "pieces", base.piece.id]);
    const exempt: string | undefined = base.exemptLocal !== undefined
      ? rowItemName(rowId, label, base.exemptLocal, lead)
      : undefined;
    const clear: IZone[] = base.clear.length
      ? base.clear.map((c): IZone => ({ ...c, owner: name }))
      : base.clear;
    return {
      ...base,
      name,
      path,
      iterations: [orderIndex],
      exempt,
      clear,
    };
  }

  function transformItem(
    base: IItem, groupPose: Frame, wallId: string, wallRunSpan: IWallRunSpan, back: number,
  ): IItem {
    const nextPose: Frame = prepareCompose(groupPose)(base.pose);
    const mapPoint = preparePoint(groupPose);
    const ring: V[] = base.ring.map((v): V => mapPoint(v));
    const clear: IZone[] = base.clear.length
      ? base.clear.map((c): IZone => {
          const nextRing = c.ring.map((v): V => mapPoint(v));
          return { ...c, ring: nextRing, bounds: bounds(nextRing) };
        })
      : base.clear;
    return {
      ...base,
      pose: nextPose,
      wall: Math.abs(base.bounds.min.z - back) <= eps ? wallId : undefined,
      wallRun: wallRunSpan,
      ring,
      clear,
      bounds: placedExtent(builder.extent(base.model), of(nextPose.position, nextPose.rotation)),
    };
  }

  function shiftItem(base: IItem, dx: number, dz: number, shift: (pose: Frame) => Frame): IItem {
    const ring: V[] = base.ring.map((v): V => ({ x: v.x + dx, y: v.y, z: v.z + dz }));
    const clear: IZone[] = base.clear.length
      ? base.clear.map((c): IZone => ({
          ...c,
          ring: c.ring.map((v): V => ({ x: v.x + dx, y: v.y, z: v.z + dz })),
          bounds: {
            min: { x: c.bounds.min.x + dx, y: c.bounds.min.y, z: c.bounds.min.z + dz },
            max: { x: c.bounds.max.x + dx, y: c.bounds.max.y, z: c.bounds.max.z + dz },
          },
        }))
      : base.clear;
    return {
      ...base,
      pose: shift(base.pose),
      ring,
      clear,
      bounds: {
        min: { x: base.bounds.min.x + dx, y: base.bounds.min.y, z: base.bounds.min.z + dz },
        max: { x: base.bounds.max.x + dx, y: base.bounds.max.y, z: base.bounds.max.z + dz },
      },
    };
  }

  function bounds(ring: readonly V[]): Box {
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (const p of ring) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
    return {
      min: { x: minX, y: 0, z: minZ },
      max: { x: maxX, y: 0, z: maxZ },
    };
  }

  function roomWall(wallId: string): { readonly base: Frame; readonly span: number } {
    const map = {
      "-z": "back",
      "+z": "front",
      "-x": "right",
      "+x": "left",
    } as const;
    if (Object.hasOwn(map, wallId)) {
      const edge = side(limits, map[wallId as keyof typeof map]);
      return { base: environmentFrame(edge.frame.position, edge.angle + 180), span: edge.span };
    }
    const index = Number(wallId);
    const a = outline[index];
    const b = outline[(index + 1) % outline.length];
    if (!a || !b || !interior)
      throw new RangeError("Unknown room wall " + wallId);
    return {
      span: horizontalDistance(a, b),
      base: environmentFrame(
        { x: (a.x + b.x) / 2, y: 0, z: (a.z + b.z) / 2 },
        atan2Binary64(b.z - a.z, a.x - b.x) * 180 / Math.PI,
      ),
    };
  }

  /**
   * Detect wall runs whose span exceeds the wall length and report one structured finding
   * naming the wall, the first nonfitting piece, and the exact missing length while leaving
   * every piece standing in place.
   */
  function reportWallRunOverflows(items: readonly IItem[]): void {
    const runs = new Map<string, IItem[]>();
    for (const item of items) {
      if (!item.wallRun) continue;
      let list = runs.get(item.wallRun.root);
      if (!list) runs.set(item.wallRun.root, list = []);
      list.push(item);
    }
    for (const members of runs.values()) {
      const first = members[0]!.wallRun!;
      let minStart: number = Infinity;
      let maxEnd: number = -Infinity;
      let firstOverflow: IItem | undefined;
      for (const member of members) {
        const span = member.wallRun!;
        if (span.start < minStart) minStart = span.start;
        if (span.end > maxEnd) maxEnd = span.end;
        if ((span.start < -eps || span.end > span.span + eps) &&
          (!firstOverflow || span.start < firstOverflow.wallRun!.start)) {
          firstOverflow = member;
        }
      }
      const requiredSpan: number = maxEnd - minStart;
      if (!firstOverflow || (members.length < 2 && requiredSpan <= first.span + eps)) continue;
      const missing: number = Math.max(0, -minStart) + Math.max(0, maxEnd - first.span);
      if (missing <= eps) continue;
      for (const member of members) {
        const span = member.wallRun!;
        if (span.start < -eps || span.end > span.span + eps) {
          wallOverflowReported.add(member.name);
        }
      }
      const roundedMissing: number = Number(missing.toFixed(6));
      const roundedRequired: number = Number(requiredSpan.toFixed(6));
      const roundedWall: number = Number(first.span.toFixed(6));
      tell(
        new EnvironmentFault(
          places.get(firstOverflow.name) ?? [...field, "pieces", firstOverflow.name],
          `Wall "${first.wall}" is short by ${roundedMissing} m: first nonfitting piece "${firstOverflow.name}" (run needs ${roundedRequired} m on ${roundedWall} m wall)`,
          { kind: "range", minimum: 0, maximum: first.span, unit: "m" },
          `Shorten the run or extend wall "${first.wall}" by at least ${roundedMissing} m.`,
          missing,
        ),
      );
    }
  }

  function make(
    piece: Piece,
    path: Path,
    pose: Frame,
    iterations: number[],
    wall?: string,
    exempt?: string,
    exemptLocal?: string,
    wallRun?: IWallRunSpan,
  ): IItem {
    const name = stationPathKey(path.slice(1));
    const model = builder.lookup(entry, piece.model);
    const box = builder.extent(model);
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
      model,
      pose,
      wall,
      wallRun,
      clear,
      iterations,
      exempt,
      exemptLocal,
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

  function resolveGroup(
    list: readonly Piece[],
    byName: ReadonlyMap<string, Piece>,
    row: string | undefined,
    label: string,
    orderIndex: number,
    lead?: string,
    sample: boolean = false,
    reuse?: { readonly template: IGroupResult; readonly affected: ReadonlySet<string> },
  ): IGroupResult {
    const resolved = new Map<string, IItem>();
    const expanded = new Map<string, readonly IItem[]>();
    const active = new Set<string>();
    const failed = new Map<string, EnvironmentFault>();
    if (reuse && row !== undefined) {
      for (const [id, item] of reuse.template.byId)
        if (!reuse.affected.has(id))
          resolved.set(id, carryItem(item, row, label, orderIndex, lead));
      for (const [id, fault] of reuse.template.failed)
        if (!reuse.affected.has(id)) {
          failed.set(id, fault);
          omitted.add(rowItemName(row, label, id, lead));
        }
    }
    const prefix = row + "-" + label;
    for (const { id } of list) {
      try {
        resolve(id);
      } catch (error) {
        if (!(error instanceof EnvironmentFault &&
        error.told))
        throw error;
      }
    }
    const items: IItem[] = [];
    for (const { id } of list) {
      const group = expanded.get(id);
      if (group) {
        for (const item of group) items.push(item);
        continue;
      }
      const item = resolved.get(id);
      if (item) items.push(item);
    }
    return { items, byId: resolved, failed };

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
        const key = stationPathKey(path.slice(1));
        const own: boolean = !sample && overrides.has(key);
        const at = own
          ? [...field, "overrides", spelling.get(key)!]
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
      let pose: Frame;
      let wall: string | undefined;
      let wallRun: IWallRunSpan | undefined;
      let exempt: string | undefined;
      let exemptLocal: string | undefined;
      if (rel.type === "outline") {
        const hostIds: readonly string[] = typeof rel.of === "string" ? [rel.of] : rel.of;
        const hosts: IItem[] = hostIds.map((hostId) => resolve(hostId));
        const relationPath = at[field.length] === "overrides" ? at : [...at, "relation"];
        // Compile the common host outline once regardless of key count N or 2N.
        const curve = outlineStations.fromHosts(
          hosts.map((host) => ({ id: host.name, model: host.model, pose: host.pose })),
          rel.gap,
          [...relationPath, "of"],
        );
        const { stations, unfitted } = outlineStations.placeKeys({
          curve,
          keys: rel.keys,
          facing: rel.facing,
          spacing: rel.spacing,
        });
        if (!stations.length || unfitted.length) {
          const fault = new EnvironmentFault(
            [...relationPath, "keys"],
            `Outline keys [${unfitted.join(", ")}] do not fit along length ${curve.length.toFixed(4)} m at spacing ${rel.spacing} m`,
            { kind: "range", minimum: 0, maximum: stations.length, whole: true, unit: "" },
            "Reduce the number of keys or decrease spacing.",
            rel.keys.length,
          );
          if (!stations.length) throw fault;
          tell(fault);
        }
        const hostSolids = hosts.map((host) => ({
          cores: solidsOf(host.model),
          pose: host.pose,
        }));
        const requiredClearance: number = rel.clearance ?? 0;
        const members: IItem[] = [];
        for (const [ordinal, station] of stations.entries()) {
          const selected = rel.byKey && Object.hasOwn(rel.byKey, station.key)
            ? { ...piece, model: rel.byKey[station.key]! } : piece;
          const model = builder.attempt([...relationPath, "byKey", station.key],
            () => builder.lookup(entry, selected.model));
          if (!model) continue;
          const minimum = builder.extent(model).min.y;
          const y = Math.max(0, minimum) - minimum;
          const memberCores = solidsOf(model);
          const stationPath: Path = [...path, station.key];
          const stationName: string = stationPathKey(stationPath.slice(1));
          places.set(stationName, at);
          const stationPose: Frame = environmentFrame(
            { x: station.position.x, y, z: station.position.z },
            station.heading,
          );
          const member = make(selected, stationPath, stationPose, row ? [orderIndex, ordinal] : [ordinal]);
          const separation: number = outlineStations.solidSeparation(
            memberCores,
            stationPose,
            hostSolids,
          );
          if (separation < requiredClearance - eps) {
            const detail: string = separation < 0
              ? `solids overlap by ${(-separation).toFixed(4)} m`
              : `solid clearance ${separation.toFixed(4)} m is below required ${requiredClearance} m`;
            tell(
              new EnvironmentFault(
                [...relationPath, "gap"],
                `${stationName} at outline gap ${rel.gap} m: ${detail}`,
                undefined,
                "Increase the outline gap or use a shallower piece.",
                separation,
              ),
            );
          }
          members.push(member);
        }
        expanded.set(id, members);
        if (!members.length) throw new EnvironmentFault(at, "No outline member has a model.",
          undefined, undefined, undefined, undefined, true);
        const representative = members[0]!;
        resolved.set(id, representative);
        return representative;
      }
      const box = extent(piece);
      const bottom = "elevation" in rel ? rel.elevation : undefined;
      const y = (bottom ?? Math.max(0, box.min.y)) - box.min.y;
      if (rel.type === "at")
        pose = environmentFrame({ ...rel.at, y }, rel.heading);
      else if (rel.type === "wall") {
        const { base, span } = roomWall(rel.wall);
        const reserved = rel.withClear
          ? make(piece, path, environmentFrame(), []).clear
          : [];
        let lo: number = box.min.x;
        let hi: number = box.max.x;
        for (const c of reserved) {
          lo = Math.min(lo, c.bounds.min.x);
          hi = Math.max(hi, c.bounds.max.x);
        }
        const x = environmentSpan(span, hi - lo, rel.along, note) -
          span / 2 -
          (lo +
          hi) / 2;
        pose =
          prepareCompose(base)(environmentFrame({ x, y, z: (rel.gap ?? 0) - box.min.z }));
        if (!rel.gap) wall = rel.wall;
        wallRun = {
          wall: rel.wall,
          span,
          root: key,
          start: x + box.min.x + span / 2,
          end: x + box.max.x + span / 2,
        };
      } else {
        const other = resolve(rel.piece);
        const target = extent(other.piece);
        const at = prepareCompose(other.pose);
        if (rel.type === "next") {
          if (!other.wallRun) note("A next relation needs a piece on a wall");
          wall = other.wall;
          pose = at(environmentFrame({ x: target.max.x + (rel.gap ?? 0) - box.min.x, y: y - other.pose.position.y,
            z: target.min.z - box.min.z }));
          if (other.wallRun) {
            const start: number = other.wallRun.end + (rel.gap ?? 0);
            wallRun = {
              wall: other.wallRun.wall,
              span: other.wallRun.span,
              root: other.wallRun.root,
              start,
              end: start + (box.max.x - box.min.x),
            };
          }
        } else if (rel.type === "on") {
          const support = supportOf(other.model, rel.site);
          if (!support)
            throw new RangeError("Name a site with an area on " + rel.piece);
          const { area, contains } = support;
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
          if (!contained(foot, contains, support.clips, support.tolerance))
            note("Outside support " + rel.site);
          pose = prepareCompose(at(area.frame))(offset);
          exempt = other.name;
          exemptLocal = rel.piece;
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
        row ? [orderIndex] : [],
        wall,
        exempt,
        exemptLocal,
        wallRun,
      );
      resolved.set(id, item);
      return item;
    }
  }

  function contained(ring: V[], test = inside, pieces = clips, tolerance = eps): boolean {
    if (!ring.every(test)) return false;
    if (pieces.length === 1) return true;
    const area = (points: V[]): number => Math.abs(points.reduce((
      sum,
      p,
      i,
    ) => {
      const a = ring[0]!;
      const q = points[(i + 1) % points.length]!;
      return sum + (p.x - a.x) * (q.z - a.z) - (p.z - a.z) * (q.x - a.x);
    }, 0)) / 2;
    const perimeter = ring.reduce(
      (sum, p, i) => sum + horizontalDistance(p, ring[(i + 1) % ring.length]!),
      0,
    );
    return area(ring) - pieces.reduce((sum, clip) => sum + area(clip(ring)), 0) <=
      tolerance * perimeter;
  }

  function conflict(
    item: IItem,
    others: IItem[],
    probing: boolean = false,
    checkedCount: number = 0,
  ): EnvironmentFault | null {
    const { name, ring, bounds: box } = item;
    const path = places.get(name) ?? [...field, "pieces", item.piece.id];
    if (checkedCount === 0 && !wallOverflowReported.has(name) && !contained(ring)) {
      for (const axis of ["x", "z"] as const) {
        const lo = limits.min[axis] - box.min[axis];
        const hi = limits.max[axis] - box.max[axis];
        if (lo > eps || hi < -eps) return new EnvironmentFault([...path, "at", axis], '"' + name + '" lies outside the room',
          lo <= hi ? { kind: "range", minimum: item.pose.position[axis] + lo, maximum: item.pose.position[axis] + hi, unit: "m" } : undefined);
      }
      return new EnvironmentFault(path, '"' + name + '" lies outside the room');
    }
    const isActive = (other: IItem): boolean =>
      other !== item &&
      !(other.exempt === item.name || item.exempt === other.name) &&
      Math.min(box.max.y - other.bounds.min.y, other.bounds.max.y - box.min.y) > eps;
    const fix = (): string | undefined => {
      if (probing || room.type !== "size") return undefined;
      const allActive: IItem[] = others.filter(isActive);
      const allExclude: IZone[] = [
        ...zones,
        ...others.flatMap((p) => p === item ? [] : p.clear),
      ];
      return [item, ...allActive, ...allExclude].every((z) =>
        z.ring.length === 4 && z.ring.every((p, i) => Math.abs(p.x - z.ring[(i + 1) % 4]!.x) <= eps ||
          Math.abs(p.z - z.ring[(i + 1) % 4]!.z) <= eps))
        ? furnitureOrigin(item.pose.position, box, limits, [...allActive, ...allExclude].map((z) => z.bounds))
        : undefined;
    };
    if (checkedCount === 0 && zones.length > 0) {
      if (zoneIndex === undefined) {
        zoneIndex = zones.length > 4 ? collisionIndex(zones) : null;
      }
      const candidateZones = zoneIndex
        ? zoneIndex({
            min: { x: box.min.x - eps, y: -Infinity, z: box.min.z - eps },
            max: { x: box.max.x + eps, y: Infinity, z: box.max.z + eps },
          })
        : zones;
      for (const zone of candidateZones) {
        if (!boundsOverlapXZ(box, zone.bounds, eps)) continue;
        const depth = planOverlap(ring, zone.ring);
        if (depth > eps) return new EnvironmentFault(path, '"' + name + '" enters ' +
          (zone.owner ? 'the free space "' + zone.name + '" of "' + zone.owner + '"' :
            'the area "' + zone.name + '", which stays free') + ", by " + depth + " m", undefined, fix());
      }
    }
    const useGrid: boolean = others === placed && placed.length > 8;
    const clearCandidates = useGrid && clearEntries.length > 0
      ? queryGrid(clearGrid, box, eps)
      : null;
    if (clearCandidates !== null) {
      for (let k: number = 0; k < clearCandidates.length; ++k) {
        const entry = clearEntries[clearCandidates[k]!]!;
        if (entry.itemIndex < checkedCount) continue;
        const other = others[entry.itemIndex]!;
        if (other === item) continue;
        if (!boundsOverlapXZ(box, entry.zone.bounds, eps)) continue;
        const depth = planOverlap(ring, entry.zone.ring);
        if (depth > eps) return new EnvironmentFault(path, '"' + name + '" enters ' +
          (entry.zone.owner ? 'the free space "' + entry.zone.name + '" of "' + entry.zone.owner + '"' :
            'the area "' + entry.zone.name + '", which stays free') + ", by " + depth + " m", undefined, fix());
      }
    } else if (!useGrid || clearEntries.length > 0) {
      for (let i: number = checkedCount; i < others.length; ++i) {
        const other = others[i]!;
        if (other === item) continue;
        for (const zone of other.clear) {
          if (!boundsOverlapXZ(box, zone.bounds, eps)) continue;
          const depth = planOverlap(ring, zone.ring);
          if (depth > eps) return new EnvironmentFault(path, '"' + name + '" enters ' +
            (zone.owner ? 'the free space "' + zone.name + '" of "' + zone.owner + '"' :
              'the area "' + zone.name + '", which stays free') + ", by " + depth + " m", undefined, fix());
        }
      }
    }
    for (const free of item.clear) {
      if (checkedCount === 0 && !contained(free.ring))
        return new EnvironmentFault(path, free.name + " extends outside the room");
      const freeCandidates = useGrid ? queryGrid(placedGrid, free.bounds, eps) : null;
      if (freeCandidates !== null) {
        for (let k: number = 0; k < freeCandidates.length; ++k) {
          const idx: number = freeCandidates[k]!;
          if (idx < checkedCount) continue;
          const p = others[idx]!;
          if (p !== item && boundsOverlapXZ(free.bounds, p.bounds, eps) && planOverlap(free.ring, p.ring) > eps)
            return new EnvironmentFault(path, free.name + " of " + name + " is occupied");
        }
      } else {
        for (let i: number = checkedCount; i < others.length; ++i) {
          const p = others[i]!;
          if (p !== item && boundsOverlapXZ(free.bounds, p.bounds, eps) && planOverlap(free.ring, p.ring) > eps)
            return new EnvironmentFault(path, free.name + " of " + name + " is occupied");
        }
      }
    }
    const itemCandidates = useGrid ? queryGrid(placedGrid, box, eps) : null;
    if (itemCandidates !== null) {
      for (let k: number = 0; k < itemCandidates.length; ++k) {
        const idx: number = itemCandidates[k]!;
        if (idx < checkedCount) continue;
        const other = others[idx]!;
        if (!isActive(other) || !boundsOverlapXZ(box, other.bounds, eps)) continue;
        if (planOverlap(ring, other.ring) <= eps) continue;
        const depth = depthOf(item, other);
        if (depth > eps)
          return new EnvironmentFault(path, name + " overlaps " + other.name + " by " + depth + " m", undefined, fix());
      }
    } else {
      for (let i: number = checkedCount; i < others.length; ++i) {
        const other = others[i]!;
        if (!isActive(other) || !boundsOverlapXZ(box, other.bounds, eps)) continue;
        if (planOverlap(ring, other.ring) <= eps) continue;
        const depth = depthOf(item, other);
        if (depth > eps)
          return new EnvironmentFault(path, name + " overlaps " + other.name + " by " + depth + " m", undefined, fix());
      }
    }
    return null;
  }

  function admit(items: IItem[], checkedCount: number = 0): void {
    for (const item of items) {
      if (published.has(item.name)) {
        tell(new EnvironmentFault(places.get(item.name) ?? field,
          "Duplicate furniture path " + JSON.stringify(item.path)));
        continue;
      }
      published.add(item.name);
      const fault = builder.attempt(places.get(item.name)!, () =>
        conflict(item, placed, false, checkedCount),
      );
      if (fault) tell(fault);
      const idx: number = placed.length;
      placed.push(item);
      indexPlacedItem(idx, item);
    }
  }
}
