import type {
  IAutoMoviePartCopy,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { asPartUse } from "./asPartUse";
import { declareFurnishingPartLeaf } from "./declareFurnishingPartLeaf";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose a gym free-weight room kit as a reusable space and keyed placement set.
 *
 * Each keyed station (`station-1`..`station-N`) pairs one `bench` (facing `+Z`,
 * exposing `seat`) with `dumbbell-left` (`+X`) and `dumbbell-right` (`-X`,
 * exposing `grip`) spaced by `reach` and separated across stations by `aisle`.
 */
export function declareGymSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.IGymSpaceProps,
): IAutoMoviePartSpace {
  const benchWidth: number = input.benchWidth ?? 0.35;
  const benchLength: number = input.benchLength ?? 1.25;
  const reach: number = input.reach ?? 0.35;
  const pitch: number = input.pitch ?? benchWidth + 2 * reach + input.aisle;

  const benchUse: IAutoMoviePartUse =
    input.bench !== undefined
      ? asPartUse(input.bench)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: benchWidth,
            height: 0.45,
            depth: benchLength,
            material: "steel",
            weight: { type: "density", kgPerM3: 800 },
            sites: {
              seat: {
                frame: spaceFrame(0, 0.225, benchLength / 2),
                surface: {
                  type: "rectangle",
                  width: benchWidth,
                  depth: benchLength,
                },
              },
            },
          }),
        );
  const dumbbellUse: IAutoMoviePartUse =
    input.dumbbell !== undefined
      ? asPartUse(input.dumbbell)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: 0.32,
            height: 0.14,
            depth: 0.14,
            material: "steel",
            weight: { type: "measured", kg: 10 },
            sites: {
              grip: {
                frame: spaceFrame(0, 0, 0),
                surface: { type: "span", radius: 0.016, length: 0.13 },
              },
            },
          }),
        );

  const startX: number = -((input.stations - 1) * pitch) / 2;
  const sideOffset: number = benchWidth / 2 + reach;
  const benchCopies: IAutoMoviePartCopy[] = [];
  const leftCopies: IAutoMoviePartCopy[] = [];
  const rightCopies: IAutoMoviePartCopy[] = [];

  for (let i: number = 0; i < input.stations; i++) {
    const key: string = `station-${i + 1}`;
    const x: number = startX + i * pitch;
    benchCopies.push({ key, frame: spaceFrame(x, 0, 0) });
    leftCopies.push({ key, frame: spaceFrame(x + sideOffset, 0, 0) });
    rightCopies.push({ key, frame: spaceFrame(x - sideOffset, 0, 0) });
  }

  const places: readonly IAutoMoviePartPlacement[] = [
    {
      name: "bench",
      use: AutoMovieArchetypePart.repeat(benchUse, benchCopies),
      frame: spaceFrame(0, 0, 0),
    },
    {
      name: "dumbbell-left",
      use: AutoMovieArchetypePart.repeat(dumbbellUse, leftCopies),
      frame: spaceFrame(0, 0, 0),
    },
    {
      name: "dumbbell-right",
      use: AutoMovieArchetypePart.repeat(dumbbellUse, rightCopies),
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
