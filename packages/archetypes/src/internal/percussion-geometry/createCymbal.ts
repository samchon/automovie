import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";

/**
 * A stationary 16-inch crash cymbal on a straight tripod stand. The diameter
 * and raised bell follow Zildjian's cymbal anatomy
 * (https://ae.zildjian.com/wp-content/uploads/Zildjian_Drum_Method_Lesson_11.pdf).
 * The 0.85 m plate height is a scenic setting within Yamaha's CS650A range
 * (https://usa.yamaha.com/products/musical_instruments/drums/ac_drums/hardware/cymbal_stands/specs.html).
 * The plate thickness, bell and stand proportions and assembly mass are scenic
 * estimates for the rigid prop.
 */
export function createCymbal(
  params: AutoMovieArchetypeInstrument.ICreateCymbalParams,
): IAutoMovieModelDeclaration<"edge" | "bell", never> {
  const { height, thickness, joint, leg } = params;
  const bronze: string = "#c89439";
  const steel: string = "#8c969c";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cymbal",
    name: "mounted cymbal",
    draw: { family: "cymbal", units: {} },
    parts: [
      {
        id: "plate",
        shape: {
          type: "strut",
          radius: 8 * AutoMovieArchetypeUnits.INCH,
          from: { part: null, offset: { y: height - thickness } },
          to: { part: null, offset: { y: height } },
        },
        color: bronze,
      },
      {
        id: "bell",
        shape: {
          type: "strut",
          radius: params.bellRadius,
          from: { part: "plate", align: { y: "max" } },
          to: { part: "plate", align: { y: "max" }, offset: { y: params.bellRise } },
        },
        color: bronze,
      },
      {
        id: "mast",
        shape: {
          type: "strut",
          radius: params.mastRadius,
          from: { part: null, offset: { y: joint } },
          to: { part: "plate", align: { y: "min" } },
        },
        color: steel,
      },
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: leg,
          from: { part: null, offset: { y: joint } },
          to: { part: null, offset: { y: leg }, reach: { z: params.reach } },
          round: true,
        },
        color: steel,
      },
    ],
    repeats: [
      { parts: ["leg"], course: { type: "circle" }, count: 3, first: 1 },
    ],
    sites: [
      {
        id: "edge",
        kind: "surface",
        at: { part: "plate", align: { y: "max", z: "min" } },
      },
      {
        id: "bell",
        kind: "surface",
        at: { part: "bell", align: { y: "max" } },
      },
    ],
    physics: { mass: params.mass, material: "composite", acoustic: "metal" },
  };
}
