import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeViolin } from "../../music/AutoMovieArchetypeViolin";
import { STRINGED_CONSTRUCTION_EBONY } from "./STRINGED_CONSTRUCTION_EBONY";
import { STRINGED_CONSTRUCTION_ESTIMATES } from "./STRINGED_CONSTRUCTION_ESTIMATES";
import { STRINGED_CONSTRUCTION_WOOD } from "./STRINGED_CONSTRUCTION_WOOD";
import { declareStrings } from "./declareStrings";

/**
 * A violin lying on its back: the lower bout, waist and upper bout from the
 * tail at `-X` to the neck's root at the origin, the neck to the nut, and the
 * pegbox and scroll beyond. No source read places a chinrest.
 *
 * The strings run their 327 mm from the nut and the neck 138 mm off the body,
 * so the bridge falls 5 mm short of the 194 mm body stop the sheet also gives:
 * the string length wins, as the length the fingers stop.
 */
export function declareViolin(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeViolin.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeViolin.Affordance,
  AutoMovieArchetypeViolin.Dimension
> {
  const {
    bodyLength,
    upperBout,
    waist,
    lowerBout,
    rib,
    neck,
    neckThickness,
    fingerboard,
    scale,
    nutSpacing,
    bridgeSpacing,
    bridgeHeight,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeViolin.Dimension, number>
  >;
  return {
    id,
    name: "violin",
    dimensions,
    parts: [
      {
        id: "lower-bout",
        shape: {
          type: "box",
          width: 0.4 * bodyLength,
          height: rib,
          depth: lowerBout,
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
      {
        id: "waist",
        shape: {
          type: "box",
          width: 0.2 * bodyLength,
          height: rib,
          depth: waist,
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
      {
        id: "upper-bout",
        shape: {
          type: "box",
          width: 0.4 * bodyLength,
          height: rib,
          depth: upperBout,
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
      {
        id: "neck",
        shape: {
          type: "box",
          width: neck,
          height: neckThickness,
          depth: fingerboard,
        },
        color: STRINGED_CONSTRUCTION_EBONY,
      },
      {
        id: "scroll",
        shape: {
          type: "box",
          width: STRINGED_CONSTRUCTION_ESTIMATES.scroll,
          height: neckThickness,
          depth: fingerboard,
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "upper-bout", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "upper-bout", align: { x: "min" } },
        child: { part: "waist", align: { x: "max" } },
      },
      {
        parent: { part: "waist", align: { x: "min" } },
        child: { part: "lower-bout", align: { x: "max" } },
      },
      {
        parent: { part: "upper-bout", align: { x: "max", y: "max" } },
        child: { part: "neck", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "neck", align: { x: "max" } },
        child: { part: "scroll", align: { x: "min" } },
      },
    ],
    sites: [
      ...declareStrings(
        4,
        {
          at: { part: "neck", align: { x: "max", y: "max" } },
          span: nutSpacing,
        },
        {
          at: {
            part: "upper-bout",
            align: { x: "max", y: "max" },
            offset: { x: neck - scale, y: bridgeHeight },
          },
          span: bridgeSpacing,
        },
      ),
      {
        id: "neck",
        kind: "bar",
        symmetry: "half",
        at: { part: "neck" },
        grip: "power",
        aperture: neckThickness,
        length: neck,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
