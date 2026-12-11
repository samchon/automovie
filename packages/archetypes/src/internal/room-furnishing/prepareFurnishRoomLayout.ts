import type { IAutoMovieFurnishingLayout } from "@automovie/interface";

import { FURNISH_ROOM_DEFAULT_AISLE } from "./FURNISH_ROOM_DEFAULT_AISLE";
import type { IFurnishingRectRect } from "./IFurnishingRectRect";
import type { IPreparedFurnishRoomLayout } from "./IPreparedFurnishRoomLayout";
import { withinFurnishingRect } from "./withinFurnishingRect";

/** Prepare the room-frame geometry shared by every placement of a kit. */
export function prepareFurnishRoomLayout(layout: IAutoMovieFurnishingLayout): IPreparedFurnishRoomLayout {
  const { width, depth } = layout.room;
  const aisle: number = layout.aisle ?? FURNISH_ROOM_DEFAULT_AISLE;
  const room: IFurnishingRectRect = {
    minX: -width / 2,
    maxX: width / 2,
    minZ: -depth / 2,
    maxZ: depth / 2,
  };
  const keepClear: Map<string, IFurnishingRectRect> = new Map();
  let invalidArea: IPreparedFurnishRoomLayout["invalidArea"];
  for (const [id, area] of Object.entries(layout.keepClear ?? {})) {
    const { x, z } = area;
    const box: IFurnishingRectRect = {
      minX: x,
      maxX: x + area.width,
      minZ: z,
      maxZ: z + area.depth,
    };
    if (box.maxX <= x || box.maxZ <= z || !withinFurnishingRect(box, room)) {
      invalidArea = { name: id, area };
      break;
    }
    keepClear.set(`keepClear.${id}`, box);
  }
  const overrideEntries = Object.entries(layout.overrides ?? {});
  return {
    width,
    depth,
    aisle,
    invalidDimensions: width <= 0 || depth <= 0 || aisle <= 0,
    room,
    keepClear,
    invalidArea,
    overrides: layout.overrides === undefined ? undefined : Object.fromEntries(overrideEntries),
    overrideEntries: overrideEntries.map(([role, override]) => ({ role, override })),
  };
}
