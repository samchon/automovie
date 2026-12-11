import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  AutoMovieFurnishingWall,
  IAutoMovieEnvironmentModule,
  IAutoMovieError,
  IAutoMovieFurnishingLayout,
  IAutoMovieFurnishingRectangle,
  IAutoMovieModel,
  IAutoMoviePropSpec,
  IAutoMovieStageSetPiece,
  IAutoMovieTransform,
  IAutoMovieWallMount,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { FURNISH_ROOM_DEFAULT_AISLE } from "./FURNISH_ROOM_DEFAULT_AISLE";
import { FURNISH_ROOM_WALL_FACES } from "./FURNISH_ROOM_WALL_FACES";
import type { IFurnishRoomGrid } from "./IFurnishRoomGrid";
import type { IFurnishRoomGroupPart } from "./IFurnishRoomGroupPart";
import type { IFurnishRoomItem } from "./IFurnishRoomItem";
import type { IFurnishRoomParams } from "./IFurnishRoomParams";
import type { IFurnishingRectPlacement } from "./IFurnishingRectPlacement";
import type { IFurnishingRectRect } from "./IFurnishingRectRect";
import type { IResolveFurnishingPiecesPiece } from "./IResolveFurnishingPiecesPiece";
import type { IResolveFurnishingPiecesResult } from "./IResolveFurnishingPiecesResult";
import { claimFurnishingRect } from "./claimFurnishingRect";
import { createEnvironmentProp } from "./createEnvironmentProp";
import { furnishRoomRole } from "./furnishRoomRole";
import { locateFurnishingRect } from "./locateFurnishingRect";
import { placeFurnishRoomGrid } from "./placeFurnishRoomGrid";
import { resolveFurnishingPieces } from "./resolveFurnishingPieces";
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
 * value works, the refusal is an `IAutoMovieArchetypeError` carrying it: the
 * count that fits, the furnished roles, the room's bounds for a `keepClear`
 * area, or `claimFurnishingRect`'s range or nearest clear origin.
 *
 * @param context The room's resolved world frame and occurrence id.
 * @param params The useful room, related pieces and any repeated group.
 * @returns Models, prop specs, stage placements, each role's anchors and the
 *   wall each wall piece stands on.
 * @throws {Error} If room input, capacity, relations, clearances or overrides
 *   cannot be satisfied.
 */
export function furnishRoom(
  context: IAutoMovieEnvironmentModule.IContext,
  params: IFurnishRoomParams,
): IAutoMovieEnvironmentModule.IResult {
  const layout: IAutoMovieFurnishingLayout = params.layout;
  const { width, depth } = layout.room;
  const aisle: number = layout.aisle ?? FURNISH_ROOM_DEFAULT_AISLE;
  if (width <= 0 || depth <= 0 || aisle <= 0)
    throw new Error(`${context.id} room and aisle need positive dimensions`);
  const grid: IFurnishRoomGrid | undefined = params.grid;
  if (grid !== undefined && grid.count < 1)
    throw createArchetypeError({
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
      throw createArchetypeError({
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
  const prototype: IFurnishRoomGroupPart[] = (grid?.group ?? []).map(
    (item: IFurnishRoomItem): IFurnishRoomGroupPart => ({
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
  const gridRoles: Map<string, IFurnishRoomGroupPart> = new Map();
  if (grid !== undefined)
    for (let index: number = 1; index <= grid.count; ++index)
      for (const part of prototype)
        gridRoles.set(furnishRoomRole(grid.prefix, index, part.role), part);

  const pieces: Readonly<Record<string, IResolveFurnishingPiecesPiece>> =
    params.pieces ?? {};
  const placed: Map<string, IFurnishingRectPlacement> = new Map();
  for (const [role, override] of Object.entries(layout.overrides ?? {})) {
    if (Object.hasOwn(pieces, role)) continue;
    const original: IFurnishRoomGroupPart | undefined = gridRoles.get(role);
    if (original === undefined)
      throw createArchetypeError({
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
    placeFurnishRoomGrid(context.id, grid, prototype, room, aisle, blocked, placed);

  const anchors: Record<string, IAutoMovieTransform> = {};
  const models: IAutoMovieModel[] = [];
  const set: IAutoMovieStageSetPiece[] = [];
  const props: IAutoMoviePropSpec[] = [];
  const mounts: IAutoMovieWallMount[] = [];
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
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
    const contribution = use({
      ...context,
      id: `${context.id}/${role}`,
      frame,
    });
    warnings.push(...(contribution.warnings ?? []));
    if (!contribution.success) {
      errors.push(...contribution.errors);
      continue;
    }
    const built = contribution.value;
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
  if (errors.length !== 0) return { success: false, value: null, errors, warnings };
  return { success: true, warnings, value: {
    anchors,
    models,
    set,
    props,
    ...(mounts.length !== 0 ? { mounts } : {}),
  } };
}
