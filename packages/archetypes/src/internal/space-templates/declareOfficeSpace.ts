import type {
  IAutoMoviePartCopy,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";
import { asPartUse } from "./asPartUse";
import { declareFurnishingPartLeaf } from "./declareFurnishingPartLeaf";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose an office room kit as a reusable space and keyed placement set.
 *
 * Places `filing` along the `-X` wall, `bookcase` along the `+X` wall, and
 * keyed workstation groups (`desk-1`..`desk-N`) each pairing one `desk` with a
 * facing `chair`.
 */
export function declareOfficeSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.IOfficeSpaceProps,
): IAutoMoviePartSpace {
  const halfWidth: number = input.width / 2;
  const deskWidth: number = input.deskWidth ?? 1.4;
  const deskDepth: number = input.deskDepth ?? 0.75;
  const chairOffset: number = input.chairOffset ?? 0.6;
  const filingDepth: number = input.filingDepth ?? 0.55;
  const bookcaseDepth: number = input.bookcaseDepth ?? 0.35;
  const pitch: number = input.pitch ?? deskDepth + chairOffset + input.aisle;

  const deskUse: IAutoMoviePartUse =
    input.desk !== undefined
      ? asPartUse(input.desk)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: deskWidth,
            height: 0.74,
            depth: deskDepth,
            material: "wood",
            weight: { type: "density", kgPerM3: 550 },
            sites: {
              top: {
                frame: spaceFrame(0, 0.37, 0),
                surface: {
                  type: "rectangle",
                  width: deskWidth,
                  depth: deskDepth,
                },
              },
            },
          }),
        );
  const chairUse: IAutoMoviePartUse =
    input.chair !== undefined
      ? asPartUse(input.chair)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: 0.5,
            height: 0.45,
            depth: 0.5,
            material: "fabric",
            weight: { type: "density", kgPerM3: 320 },
            sites: {
              seat: {
                frame: spaceFrame(0, 0.225, 0.25),
                surface: { type: "rectangle", width: 0.5, depth: 0.5 },
              },
            },
          }),
        );
  const filingUse: IAutoMoviePartUse =
    input.filing !== undefined
      ? asPartUse(input.filing)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: 0.46,
            height: 1.32,
            depth: filingDepth,
            material: "steel",
            weight: { type: "density", kgPerM3: 380 },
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

  const startZ: number = -((input.desks - 1) * pitch) / 2;
  const deskCopies: IAutoMoviePartCopy[] = [];
  const chairCopies: IAutoMoviePartCopy[] = [];

  for (let i: number = 0; i < input.desks; i++) {
    const key: string = `desk-${i + 1}`;
    const z: number = startZ + i * pitch;
    deskCopies.push({ key, frame: spaceFrame(0, 0, z) });
    chairCopies.push({
      key,
      frame: spaceFrame(
        0,
        0,
        z + deskDepth / 2 + chairOffset,
        SPACE_QUATERNIONS.Y_180,
      ),
    });
  }

  const places: readonly IAutoMoviePartPlacement[] = [
    {
      name: "filing",
      use: filingUse,
      frame: spaceFrame(
        -halfWidth + filingDepth / 2,
        0,
        0,
        SPACE_QUATERNIONS.Y_POS_90,
      ),
    },
    {
      name: "bookcase",
      use: bookcaseUse,
      frame: spaceFrame(
        halfWidth - bookcaseDepth / 2,
        0,
        0,
        SPACE_QUATERNIONS.Y_NEG_90,
      ),
    },
    {
      name: "desks",
      use: AutoMovieArchetypePart.repeat(deskUse, deskCopies),
      frame: spaceFrame(0, 0, 0),
    },
    {
      name: "chairs",
      use: AutoMovieArchetypePart.repeat(chairUse, chairCopies),
      frame: spaceFrame(0, 0, 0),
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
