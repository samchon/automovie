import type {
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { asPartUse } from "./asPartUse";
import { declareFurnishingPartLeaf } from "./declareFurnishingPartLeaf";
import { spaceFrame } from "./spaceFrame";

/**
 * Compose a single-wall kitchen run as a reusable space and placement set.
 *
 * Places `refrigerator`, `counter-1`, `range`, `counter-2` and optional `sink`
 * sequentially along the `-Z` wall facing `+Z`, sharing `counterHeight`.
 */
export function declareKitchenSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.IKitchenSpaceProps,
): IAutoMoviePartSpace {
  const halfWidth: number = input.width / 2;
  const halfDepth: number = input.depth / 2;
  const counterHeight: number = input.counterHeight;
  const runDepth: number = input.runDepth ?? 0.65;
  const fridgeWidth: number = input.refrigeratorWidth ?? 0.8;
  const counterWidth: number = input.counterWidth ?? 0.9;
  const rangeWidth: number = input.rangeWidth ?? 0.76;
  const sinkWidth: number = input.sinkWidth ?? 0.8;

  const fridgeUse: IAutoMoviePartUse =
    input.refrigerator !== undefined
      ? asPartUse(input.refrigerator)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: fridgeWidth,
            height: 1.85,
            depth: runDepth,
            material: "steel",
            weight: { type: "density", kgPerM3: 260 },
          }),
        );
  const counterUse: IAutoMoviePartUse =
    input.counter !== undefined
      ? asPartUse(input.counter)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: counterWidth,
            height: counterHeight,
            depth: runDepth,
            material: "wood",
            weight: { type: "density", kgPerM3: 480 },
            sites: {
              top: {
                frame: spaceFrame(0, counterHeight / 2, 0),
                surface: {
                  type: "rectangle",
                  width: counterWidth,
                  depth: runDepth,
                },
              },
            },
          }),
        );
  const rangeUse: IAutoMoviePartUse =
    input.range !== undefined
      ? asPartUse(input.range)
      : asPartUse(
          declareFurnishingPartLeaf({
            width: rangeWidth,
            height: counterHeight,
            depth: runDepth,
            material: "steel",
            weight: { type: "density", kgPerM3: 320 },
            sites: {
              top: {
                frame: spaceFrame(0, counterHeight / 2, 0),
                surface: {
                  type: "rectangle",
                  width: rangeWidth,
                  depth: runDepth,
                },
              },
            },
          }),
        );

  const z: number = -halfDepth + runDepth / 2;
  let cursorX: number = -halfWidth;
  const nextX = (span: number): number => {
    const center: number = cursorX + span / 2;
    cursorX += span;
    return center;
  };

  const places: IAutoMoviePartPlacement[] = [
    {
      name: "refrigerator",
      use: fridgeUse,
      frame: spaceFrame(nextX(fridgeWidth), 0, z),
    },
    {
      name: "counter-1",
      use: counterUse,
      frame: spaceFrame(nextX(counterWidth), 0, z),
    },
    {
      name: "range",
      use: rangeUse,
      frame: spaceFrame(nextX(rangeWidth), 0, z),
    },
    {
      name: "counter-2",
      use: counterUse,
      frame: spaceFrame(nextX(counterWidth), 0, z),
    },
  ];
  if (input.sink !== undefined) {
    places.push({
      name: "sink",
      use: asPartUse(input.sink),
      frame: spaceFrame(nextX(sinkWidth), 0, z),
    });
  }
  if (input.places !== undefined) places.push(...input.places);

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
