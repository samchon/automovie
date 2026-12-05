import { AutoMovieEngineQuaternion, AutoMovieEngineText } from "@automovie/engine";
import type {
  AutoMovieFurnishingWall,
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieFurnishingLayout,
  IAutoMovieFurnishingRectangle,
  IAutoMovieModel,
  IAutoMoviePropSpec,
  IAutoMovieStageSetPiece,
  IAutoMovieTransform,
  IAutoMovieWallMount,
} from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { FURNISH_ROOM_DEFAULT_AISLE } from "./FURNISH_ROOM_DEFAULT_AISLE";
import { FURNISH_ROOM_WALL_FACES } from "./FURNISH_ROOM_WALL_FACES";
import type { IFurnishRoomGrid } from "./IFurnishRoomGrid";
import type { IFurnishRoomItem } from "./IFurnishRoomItem";
import type { IFurnishRoomParams } from "./IFurnishRoomParams";
import type { IFurnishingRectPlacement } from "./IFurnishingRectPlacement";
import type { IFurnishingRectRect } from "./IFurnishingRectRect";
import type { IResolveFurnishingPiecesPiece } from "./IResolveFurnishingPiecesPiece";
import type { IResolveFurnishingPiecesResult } from "./IResolveFurnishingPiecesResult";
import { claimFurnishingRect } from "./claimFurnishingRect";
import { createEnvironmentProp } from "./createEnvironmentProp";
import { locateFurnishingRect } from "./locateFurnishingRect";
import { obstructionFurnishingRect } from "./obstructionFurnishingRect";
import { resolveFurnishingPieces } from "./resolveFurnishingPieces";
import { shiftFurnishingRect } from "./shiftFurnishingRect";
import { withinFurnishingRect } from "./withinFurnishingRect";

/**
 * Furnish a rectangular room with related pieces and a grid of repeated prop
 * groups.
 *
 * The room checks run in the host frame, so a yawed room does not enlarge its
 * furniture footprints for fit. Named keep-outs are blocked first, then
 * overrides of grid roles are claimed where given, then the related pieces
 * resolve in record order (`resolveFurnishingPieces`), reserving their
 * clearances. A grid slot reserves the full box of its group, with an aisle
 * between slots and at the room edge, and takes the first slot clear of every
 * blocked rectangle. Models keep their measured underside on the floor unless a
 * wall relation hangs them higher. Authored overrides stay where given when a
 * different seed changes a prototype's dimensions. An infeasible layout names
 * the role or capacity that failed and never stages a partial room; where a
 * value works, the refusal is an `AutoMovieArchetypeRefusal` carrying it: the
 * count that fits, the furnished roles, the room's bounds for a `keepClear`
 * area, or `claimFurnishingRect`'s range or nearest clear origin.
 * Parameter context: The room's resolved world frame and occurrence id.
 * Parameter params: The useful room, related pieces and any repeated group.
 * Returns: Models, prop specs, stage placements, each role's anchors and the
 * wall each wall piece stands on.
 * If room input, capacity, relations, clearances or overrides cannot be
 * satisfied.
 */
export function furnishRoom(
  context: IAutoMovieEnvironmentModule.IContext,
  params: IFurnishRoomParams,
): IAutoMovieEnvironmentContribution {
  const layout: IAutoMovieFurnishingLayout = params.layout;
  const { width, depth } = layout.room;
  const aisle: number = layout.aisle ?? FURNISH_ROOM_DEFAULT_AISLE;
  if (width <= 0 || depth <= 0 || aisle <= 0)
    throw new Error(`${context.id} room and aisle need positive dimensions`);
  const grid: IFurnishRoomGrid | undefined = params.grid;
  if (grid !== undefined && grid.count < 1)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: context.id,
      axis: grid.capacity,
      value: grid.count,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "" },
      reason: "the count needs a positive integer",
      fix: `set ${grid.capacity} to 1 or more`,
    });

  const room: IFurnishingRectRect = {
    minX: -width / 2,
    maxX: width / 2,
    minZ: -depth / 2,
    maxZ: depth / 2,
  };
  const blocked: Map<string, IFurnishingRectRect> = new Map();
  for (const [id, area] of Object.entries(layout.keepClear ?? {})) {
    const { x, z }: IAutoMovieFurnishingRectangle = area;
    const box: IFurnishingRectRect = {
      minX: x,
      maxX: x + area.width,
      minZ: z,
      maxZ: z + area.depth,
    };
    if (box.maxX <= x || box.maxZ <= z || !withinFurnishingRect(box, room))
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: context.id,
        axis: `keepClear.${id}`,
        value: area,
        reason: "the area needs a positive rectangle within the room",
        fix: `give it a positive width and depth with x from ${room.minX} to ${room.maxX} and z from ${room.minZ} to ${room.maxZ}, the useful room's bounds`,
      });
    blocked.set(`keepClear.${id}`, box);
  }

  // The repeated group at its own origin, and every grid role it fills.
  const prototype: IGroupPart[] = (grid?.group ?? []).map(
    (item: IFurnishRoomItem): IGroupPart => ({
      role: item.role,
      placement: locateFurnishingRect(
        item.model,
        item.bounds,
        item.x,
        item.z,
        item.heading,
      ),
    }),
  );
  const gridRoles: Map<string, IGroupPart> = new Map();
  for (let index: number = 1; index <= (grid?.count ?? 0); ++index)
    for (const part of prototype)
      gridRoles.set(roleAt(grid!.prefix, index, part.role), part);

  const pieces: Readonly<Record<string, IResolveFurnishingPiecesPiece>> =
    params.pieces ?? {};
  const placed: Map<string, IFurnishingRectPlacement> = new Map();
  for (const [role, override] of Object.entries(layout.overrides ?? {})) {
    if (Object.hasOwn(pieces, role)) continue;
    const original: IGroupPart | undefined = gridRoles.get(role);
    if (original === undefined)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: context.id,
        axis: `overrides.${role}`,
        value: role,
        feasible: {
          kind: "alternatives",
          values: [...Object.keys(pieces), ...gridRoles.keys()].sort(
            AutoMovieEngineText.compareCodeUnits,
          ),
        },
        reason: "the role names no furnished prop",
        fix: "override one of the furnished roles",
      });
    const candidate: IFurnishingRectPlacement = locateFurnishingRect(
      original.placement.model,
      original.placement.bounds,
      override.at.x,
      override.at.z,
      override.heading ?? 0,
    );
    claimFurnishingRect(
      context.id,
      `overrides.${role}`,
      `overrides.${role}`,
      candidate,
      room,
      blocked,
    );
    placed.set(role, candidate);
  }

  const related: IResolveFurnishingPiecesResult =resolveFurnishingPieces({
    id: context.id,
    room,
    aisle,
    overrides: layout.overrides,
    pieces,
    blocked,
  });
  if (grid !== undefined)
    placeGrid(context.id, grid, prototype, room, aisle, blocked, placed);

  const anchors: Record<string, IAutoMovieTransform> = {};
  const models: IAutoMovieModel[] = [];
  const set: IAutoMovieStageSetPiece[] = [];
  const props: IAutoMoviePropSpec[] = [];
  const mounts: IAutoMovieWallMount[] = [];
  const uses: Map<IAutoMovieModel, IAutoMovieEnvironmentModule> = new Map();
  for (const role of [...related.placed.keys(), ...gridRoles.keys()]) {
    const p: IFurnishingRectPlacement = (related.placed.get(role) ??
      placed.get(role))!;
    const frame: IAutoMovieTransform = AutoMovieArchetypeFrame.move(
      context.frame,
      {
        translation: { x: p.x, y: p.y, z: p.z },
        rotation: p.rotation,
        scale: AutoMovieArchetypeFrame.UNIT,
      },
    );
    let use: IAutoMovieEnvironmentModule | undefined = uses.get(p.model);
    if (use === undefined) {
      use = createEnvironmentProp({ model: p.model });
      uses.set(p.model, use);
    }
    const built: IAutoMovieEnvironmentContribution = use({
      ...context,
      id: `${context.id}/${role}`,
      frame,
    });
    models.push(...(built.models ?? []));
    set.push(...(built.set ?? []));
    props.push(...(built.props ?? []));
    anchors[role] = frame;
    for (const [name, target] of Object.entries(built.anchors ?? {}))
      anchors[`${role}/${name}`] = target;
    const wall: AutoMovieFurnishingWall | undefined = related.walls.get(role);
    if (wall !== undefined) {
      const [point, normal] = FURNISH_ROOM_WALL_FACES[wall](width, depth);
      mounts.push({
        node: `${context.id}/${role}`,
        wall: `${context.id}/walls/${wall}`,
        point: AutoMovieArchetypeFrame.point(context.frame, point),
        normal: AutoMovieEngineQuaternion.rotateVector(
          context.frame.rotation,
          normal,
        ),
      });
    }
  }
  return {
    anchors,
    models,
    set,
    props,
    ...(mounts.length !== 0 ? { mounts } : {}),
  };
}

/**
 * Fill the grid's missing roles slot by slot: a slot is taken when the whole
 * group box fits the room and every missing member's box enters no blocked
 * rectangle. A group with no slot left refuses the count, giving the groups
 * placed before it as the count that fits.
 */
function placeGrid(
  id: string,
  grid: IFurnishRoomGrid,
  prototype: readonly IGroupPart[],
  room: IFurnishingRectRect,
  aisle: number,
  blocked: ReadonlyMap<string, IFurnishingRectRect>,
  placed: Map<string, IFurnishingRectPlacement>,
): void {
  const group: IFurnishingRectRect = {
    minX: Math.min(
      ...prototype.map((p: IGroupPart): number => p.placement.rect.minX),
    ),
    maxX: Math.max(
      ...prototype.map((p: IGroupPart): number => p.placement.rect.maxX),
    ),
    minZ: Math.min(
      ...prototype.map((p: IGroupPart): number => p.placement.rect.minZ),
    ),
    maxZ: Math.max(
      ...prototype.map((p: IGroupPart): number => p.placement.rect.maxZ),
    ),
  };
  const width: number = room.maxX - room.minX;
  const depth: number = room.maxZ - room.minZ;
  const groupWidth: number = group.maxX - group.minX;
  const groupDepth: number = group.maxZ - group.minZ;
  const pitchX: number = groupWidth + aisle;
  const pitchZ: number = groupDepth + aisle;
  const columns: number = Math.max(
    0,
    1 + Math.floor((width - 2 * aisle - groupWidth) / pitchX),
  );
  const rows: number = Math.max(
    0,
    1 + Math.floor((depth - 2 * aisle - groupDepth) / pitchZ),
  );
  const capacity: number = columns * rows;

  // Groups take slots in order, so the first group no slot is left for bounds
  // the count that fits: every group before it furnishes in the same slots.
  let slot: number = 0;
  for (let index: number = 1; index <= grid.count; ++index) {
    const missing: IGroupPart[] = prototype.filter(
      (p: IGroupPart): boolean =>
        !placed.has(roleAt(grid.prefix, index, p.role)),
    );
    if (missing.length === 0) continue;

    let offset: readonly [number, number] | null = null;
    for (; slot < capacity && offset === null; ++slot) {
      const x: number =
        room.minX + aisle + (slot % columns) * pitchX - group.minX;
      const z: number =
        room.minZ + aisle + Math.floor(slot / columns) * pitchZ - group.minZ;
      const occupied: IFurnishingRectRect = shiftFurnishingRect(group, x, z);
      if (
        withinFurnishingRect(occupied, room) &&
        missing.every(
          (p: IGroupPart): boolean =>
            obstructionFurnishingRect(
              shiftFurnishingRect(p.placement.rect, x, z),
              blocked,
            ) === undefined,
        )
      )
        offset = [x, z];
    }
    if (offset === null)
      throw capacityError(id, grid.capacity, grid.count, index - 1);
    const [x, z] = offset;
    for (const part of missing)
      placed.set(roleAt(grid.prefix, index, part.role), {
        ...part.placement,
        x: part.placement.x + x,
        z: part.placement.z + z,
        rect: shiftFurnishingRect(part.placement.rect, x, z),
      });
  }
}

/**
 * Build the role of one occurrence from its group's stable ordinal and the
 * part's local suffix.
 */
function roleAt(prefix: string, index: number, part: string): string {
  return part === "" ? `${prefix}-${index}` : `${prefix}-${index}/${part}`;
}

/**
 * Name the failing count and the count already available when grid placement
 * stops, which furnishes because the same slots take its groups.
 */
function capacityError(
  id: string,
  key: string,
  count: number,
  fits: number,
): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: id,
    axis: key,
    value: count,
    feasible:
      fits < 1
        ? { kind: "alternatives", values: [] }
        : { kind: "range", minimum: 1, maximum: fits, unit: "" },
    reason: `cannot fit ${count} groups (${fits} available)`,
    fix:
      fits < 1
        ? "widen the room or review the reserved areas"
        : `widen the room, reduce the count to ${fits} or review the reserved areas`,
  });
}

/**
 * One member of the repeated group, placed at the group's own origin.
 */
interface IGroupPart {
  /**
   * Local role suffix; empty selects the group role.
   */
  role: string;

  /**
   * The member's placement relative to the group origin.
   */
  placement: IFurnishingRectPlacement;
}
