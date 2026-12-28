import type {
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypePlatformBed } from "../../models/furniture/AutoMovieArchetypePlatformBed";
import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
import { asPartUse } from "./asPartUse";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose a bedroom room kit as a reusable space and placement set.
 *
 * Places `bed` centered along the `-Z` wall facing `+Z`, and `wardrobe` and
 * `chest` along the `+Z` wall facing `-Z` separated by `chestGap`. Every slot
 * accepts any replaceable part or registered `part-model` reference.
 */
export function declareBedroomSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.IBedroomSpaceProps,
): IAutoMoviePartSpace {
  const halfWidth: number = input.width / 2;
  const halfDepth: number = input.depth / 2;
  const bedDepth: number = input.bedDepth ?? 2.0;
  const wardrobeWidth: number = input.wardrobeWidth ?? 1.2;
  const wardrobeDepth: number = input.wardrobeDepth ?? 0.6;
  const chestWidth: number = input.chestWidth ?? 0.9;
  const chestDepth: number = input.chestDepth ?? 0.5;
  const chestGap: number = input.chestGap ?? 0.25;

  const bedUse: IAutoMoviePartUse =
    input.bed !== undefined
      ? asPartUse(input.bed)
      : asPartUse(AutoMovieArchetypePlatformBed.part({ length: bedDepth }));
  const wardrobeUse: IAutoMoviePartUse =
    input.wardrobe !== undefined
      ? asPartUse(input.wardrobe)
      : asPartUse(
          AutoMovieArchetypeHingedCabinet.part({
            kind: "wardrobe",
            width: wardrobeWidth,
            depth: wardrobeDepth,
          }),
        );
  const chestUse: IAutoMoviePartUse =
    input.chest !== undefined
      ? asPartUse(input.chest)
      : asPartUse(
          AutoMovieArchetypeDrawerUnit.part({
            kind: "chest",
            width: chestWidth,
            depth: chestDepth,
          }),
        );

  const wardrobeX: number = halfWidth - wardrobeWidth / 2;
  const chestX: number =
    halfWidth - wardrobeWidth - chestGap - chestWidth / 2;

  const places: readonly IAutoMoviePartPlacement[] = [
    {
      name: "bed",
      use: bedUse,
      frame: spaceFrame(0, 0, -halfDepth + bedDepth / 2),
    },
    {
      name: "wardrobe",
      use: wardrobeUse,
      frame: spaceFrame(
        wardrobeX,
        0,
        halfDepth - wardrobeDepth / 2,
        SPACE_QUATERNIONS.Y_180,
      ),
    },
    {
      name: "chest",
      use: chestUse,
      frame: spaceFrame(
        chestX,
        0,
        halfDepth - chestDepth / 2,
        SPACE_QUATERNIONS.Y_180,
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
