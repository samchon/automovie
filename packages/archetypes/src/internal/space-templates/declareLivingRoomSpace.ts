import type {
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
import { asPartUse } from "./asPartUse";
import { declareFurnishingPartLeaf } from "./declareFurnishingPartLeaf";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose a living room kit as a reusable space and placement set.
 *
 * Places `sofa` on the `-Z` wall facing `+Z`, `coffee` across `tableGap`,
 * `armchair-left` and `armchair-right` facing `-Z` separated by `armchairGap`,
 * and `bookcase` centered on the `-X` wall facing `+X`.
 */
export function declareLivingRoomSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.ILivingRoomSpaceProps,
): IAutoMoviePartSpace {
  const halfWidth: number = input.width / 2;
  const halfDepth: number = input.depth / 2;
  const sofaDepth: number = input.sofaDepth ?? 0.9;
  const coffeeDepth: number = input.coffeeDepth ?? 0.6;
  const armchairWidth: number = input.armchairWidth ?? 0.85;
  const armchairDepth: number = input.armchairDepth ?? 0.85;
  const bookcaseDepth: number = input.bookcaseDepth ?? 0.35;
  const armchairGap: number = input.armchairGap ?? input.tableGap;

  const sofaUse: IAutoMoviePartUse =
    input.sofa !== undefined
      ? asPartUse(input.sofa)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: 2.1,
            height: 0.82,
            depth: sofaDepth,
            material: "fabric",
            weight: { type: "density", kgPerM3: 240 },
            sites: {
              seat: {
                frame: spaceFrame(0, 0.04, sofaDepth / 2),
                surface: { type: "rectangle", width: 1.8, depth: 0.55 },
              },
            },
          }),
        );
  const coffeeUse: IAutoMoviePartUse =
    input.coffee !== undefined
      ? asPartUse(input.coffee)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: 1.2,
            height: 0.45,
            depth: coffeeDepth,
            material: "wood",
            weight: { type: "density", kgPerM3: 550 },
            sites: {
              top: {
                frame: spaceFrame(0, 0.225, 0),
                surface: { type: "rectangle", width: 1.2, depth: coffeeDepth },
              },
            },
          }),
        );
  const armchairUse: IAutoMoviePartUse =
    input.armchair !== undefined
      ? asPartUse(input.armchair)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: armchairWidth,
            height: 0.82,
            depth: armchairDepth,
            material: "fabric",
            weight: { type: "density", kgPerM3: 240 },
            sites: {
              seat: {
                frame: spaceFrame(0, 0.04, armchairDepth / 2),
                surface: { type: "rectangle", width: 0.55, depth: 0.55 },
              },
            },
          }),
        );
  const bookcaseUse: IAutoMoviePartUse =
    input.bookcase !== undefined
      ? asPartUse(input.bookcase)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: 1.2,
            height: 1.8,
            depth: bookcaseDepth,
            material: "wood",
            weight: { type: "density", kgPerM3: 500 },
          }),
        );

  const sofaZ: number = -halfDepth + sofaDepth / 2;
  const coffeeZ: number =
    sofaZ + sofaDepth / 2 + input.tableGap + coffeeDepth / 2;
  const chairZ: number =
    coffeeZ + coffeeDepth / 2 + input.tableGap + armchairDepth / 2;
  const chairOffsetX: number = armchairGap / 2 + armchairWidth / 2;

  const places: readonly IAutoMoviePartPlacement[] = [
    {
      name: "sofa",
      use: sofaUse,
      frame: spaceFrame(0, 0, sofaZ),
    },
    {
      name: "coffee",
      use: coffeeUse,
      frame: spaceFrame(0, 0, coffeeZ),
    },
    {
      name: "armchair-left",
      use: armchairUse,
      frame: spaceFrame(-chairOffsetX, 0, chairZ, SPACE_QUATERNIONS.Y_180),
    },
    {
      name: "armchair-right",
      use: armchairUse,
      frame: spaceFrame(chairOffsetX, 0, chairZ, SPACE_QUATERNIONS.Y_180),
    },
    {
      name: "bookcase",
      use: bookcaseUse,
      frame: spaceFrame(
        -halfWidth + bookcaseDepth / 2,
        0,
        0,
        SPACE_QUATERNIONS.Y_POS_90,
      ),
    },
    ...(input.places ?? []),
  ];

  return {
    type: "space",
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    places,
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  };
}
