import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IFurnishBox } from "./IFurnishBox";
import type { IFurnishFloor } from "./IFurnishFloor";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import { boundFurnishArea } from "./boundFurnishArea";
import { fillsFurnishBox } from "./fillsFurnishBox";
import { findFurnishFaults } from "./findFurnishFaults";
import { shiftFurnishPlaced } from "./shiftFurnishPlaced";

/**
 * The clear origin nearest the stated one for a piece at its heading.
 *
 * Ported from `nearestClearFurnishingRect` of automovie `aae68a6b2c`
 * (`room-furnishing`), which answers a refused place with one that fits.
 * `floorItemFit` of pascalorg/editor `d1a23f1`
 * (`packages/core/src/building/floor-item-fit.ts`, MIT) asks `findValidPlacement`
 * (`packages/core/src/agent-operations/layout-clearance.ts`) for a clear spot
 * when a floor item blocks a door, and `place_items`
 * (`packages/core/src/agent-operations/place-items.ts`) refuses such a misfit.
 * The origins that keep a rectangle inside a rectangular room and off other
 * rectangles are bounded by lines along the axes. The nearest of them is the
 * stated origin, its
 * projection on one such line or a crossing of two, so those are all that is
 * tried, nearest first. Here the floor that the piece keeps free takes part too.
 *
 * @param placed The piece where it is stated, which meets something.
 * @param others The pieces that stand already.
 * @param floor The room's floor.
 * @returns The origin, or null when none was clear. `exact` tells that everything
 *   is a rectangle along the axes, so that the origin is the nearest and null
 *   proves that there is none.
 */
export function findClearFurnishOrigin(
  placed: IFurnishPlaced,
  others: readonly IFurnishPlaced[],
  floor: IFurnishFloor,
): { readonly origin: IAutoMoviePlanarPoint | null; readonly exact: boolean } {
  const { x, z } = placed.frame.translation;
  const own: (readonly IAutoMoviePlanarPoint[])[] = [
    placed.area,
    ...placed.free.map(({ area }) => area),
  ];
  const kept: Map<string, (readonly IAutoMoviePlanarPoint[])[]> = new Map();
  for (const { name, area } of floor.kept)
    kept.set(name, [...(kept.get(name) ?? []), area]);
  const obstacles: (readonly (readonly IAutoMoviePlanarPoint[])[])[] = [
    ...floor.rings.slice(1).map((ring) => [ring]),
    ...floor.taken.map(({ area }) => [area]),
    ...kept.values(),
    ...others.flatMap((other) => [
      [other.area],
      ...other.free.map(({ area }) => [area]),
    ]),
  ];
  const room: IFurnishBox = boundFurnishArea(floor.rings[0]!);
  const boxes: IFurnishBox[] = own.map(boundFurnishArea);
  // How far the piece may move before one of its rectangles leaves the room.
  const least: IFurnishBox = {
    minX: Math.max(...boxes.map((box): number => room.minX - box.minX)),
    maxX: Math.min(...boxes.map((box): number => room.maxX - box.maxX)),
    minZ: Math.max(...boxes.map((box): number => room.minZ - box.minZ)),
    maxZ: Math.min(...boxes.map((box): number => room.maxZ - box.maxZ)),
  };
  const xs: Set<number> = new Set([0, least.minX, least.maxX]);
  const zs: Set<number> = new Set([0, least.minZ, least.maxZ]);
  for (const other of obstacles) {
    const around: IFurnishBox = boundFurnishArea(other.flat());
    for (const box of boxes) {
      xs.add(around.minX - box.maxX).add(around.maxX - box.minX);
      zs.add(around.minZ - box.maxZ).add(around.maxZ - box.minZ);
    }
  }
  const inside = (value: number, minimum: number, maximum: number): boolean =>
    value >= minimum - ENVIRONMENT_TOUCH && value <= maximum + ENVIRONMENT_TOUCH;
  const steps: IAutoMoviePlanarPoint[] = [...xs]
    .filter((step): boolean => inside(step, least.minX, least.maxX))
    .flatMap((step): IAutoMoviePlanarPoint[] =>
      [...zs]
        .filter((other): boolean => inside(other, least.minZ, least.maxZ))
        .map((other): IAutoMoviePlanarPoint => ({ x: step, y: other })),
    )
    .sort(
      (a, b): number =>
        a.x ** 2 + a.y ** 2 - (b.x ** 2 + b.y ** 2) || a.x - b.x || a.y - b.y,
    );
  const clear: IAutoMoviePlanarPoint | undefined = steps.find(
    (step): boolean =>
      findFurnishFaults(
        shiftFurnishPlaced(placed, step.x, step.y),
        others,
        floor,
      ).length === 0,
  );
  return {
    origin:
      clear === undefined ? null : { x: x + clear.x, y: z + clear.y },
    exact: [[floor.rings[0]!], ...own.map((area) => [area]), ...obstacles].every(
      fillsFurnishBox,
    ),
  };
}
