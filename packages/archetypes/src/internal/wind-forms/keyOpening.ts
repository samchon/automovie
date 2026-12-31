import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { passedOn } from "../part-templates/mechanism/passedOn";

type Measure = IObjectPart.Measure;

/** All pads of one size swing between the same two radii from their rod to their far edge. */
export function keyOpening(
  name: string, diameter: Measure, reach: number, drop: Measure, travel: Measure,
) {
  const edge = name + "Edge";
  const inset = name + "Inset";
  const radius = name + "Radius";
  const height = name + "Height";
  const run = name + "Run";
  const shut = name + "Shut";
  const open = name + "Open";
  const turn = name + "Turn";
  const unit = name + "Unit";
  const along = name + "Along";
  const across = name + "Across";
  return {
    angle: { dimension: turn },
    cosine: { dimension: along },
    sine: { dimension: across },
    bind: (part: IAutoMoviePartAssembly) => passedOn(part, {
      bindings: {
        [edge]: MEASURE.times(MEASURE.plus(reach, 0.5), diameter), [inset]: drop, [height]: MEASURE.less(travel, drop), [unit]: 1,
      },
      draw: {
        family: name,
        units: {
          [edge]: "m", [inset]: "m", [radius]: "m", [height]: "m", [run]: "m",
          [shut]: "degrees", [open]: "degrees", [turn]: "degrees",
          [unit]: "", [along]: "", [across]: "",
        },
        laws: {
          [radius]: { type: "distance", offsets: [edge, inset] },
          [run]: { type: "offset", distance: radius, perpendicular: height, sense: "positive" },
          [shut]: { type: "inclination", rise: inset, run: edge },
          [open]: { type: "inclination", rise: height, run },
          [turn]: { operator: "+", left: { dimension: shut }, right: { dimension: open } },
          [along]: { type: "projection", length: unit, angle: turn, axis: "along" },
          [across]: { type: "projection", length: unit, angle: turn, axis: "across" },
        },
      },
    }),
  };
}
