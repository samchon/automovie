import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { STRINGED_CONSTRUCTION_EBONY } from "./STRINGED_CONSTRUCTION_EBONY";
import { STRINGED_CONSTRUCTION_WOOD } from "./STRINGED_CONSTRUCTION_WOOD";
import { declareStrings } from "./declareStrings";

/**
 * A violin lying on its back: the lower bout, waist and upper bout from the
 * tail at `-X` to the neck's root at the origin, the neck to the nut, and the
 * pegbox and scroll beyond. It has no chinrest.
 *
 * The strings run their 327 mm from the nut and the neck 138 mm off the body,
 * so the bridge falls 5 mm short of the 194 mm body stop the sheet also gives:
 * the string length wins, as the length the fingers stop.
 */
export function declareViolin(
  params: AutoMovieArchetypeViolin.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeInstrument.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeViolin.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  const upperBout = { dimension: "upperBout" } as const;
  const waist = { dimension: "waist" } as const;
  const lowerBout = { dimension: "lowerBout" } as const;
  const rib = { dimension: "rib" } as const;
  const neck = { dimension: "neck" } as const;
  const neckThickness = { dimension: "neckThickness" } as const;
  const fingerboard = { dimension: "fingerboard" } as const;
  const nutSpacing = { dimension: "nutSpacing" } as const;
  const bridgeSpacing = { dimension: "bridgeSpacing" } as const;
  const bridgeHeight = { dimension: "bridgeHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const bodyLength = { dimension: "bodyLength" } as const;
  const bridge = { operator: "-", left: neck, right: { dimension: "scale" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "violin",
    draw,
    parts: [
      {
        id: "lower-bout",
        shape: {
          type: "box",
          width: { operator: "*", left: bodyLength, right: 0.4 },
          height: rib,
          depth: lowerBout,
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
      {
        id: "waist",
        shape: {
          type: "box",
          width: { operator: "*", left: bodyLength, right: 0.2 },
          height: rib,
          depth: waist,
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
      {
        id: "upper-bout",
        shape: {
          type: "box",
          width: { operator: "*", left: bodyLength, right: 0.4 },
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
          width: params.scroll,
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
      ...declareStrings<AutoMovieArchetypeInstrument.Dimension>(
        4,
        {
          at: { part: "neck", align: { x: "max", y: "max" } },
          span: nutSpacing,
        },
        {
          at: {
            part: "upper-bout",
            align: { x: "max", y: "max" },
            offset: { x: bridge, y: bridgeHeight },
          },
          span: bridgeSpacing,
        },
        params.handed,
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
