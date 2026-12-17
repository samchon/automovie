import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelElement } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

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
  params: AutoMovieArchetypeInstrument.ICreateCymbalParams = {},
): AutoMovieArchetype.IConstruction<"edge" | "bell", never> {
  const dimensions = AutoMovieCoreModelCompiler.draw<never>({
    family: "cymbal",
    units: {},
  });
  if (!dimensions.success) return dimensions;
  const height: number = 0.85;
  const thickness: number = 0.002;
  const joint: number = 0.18;
  const leg: number = 0.009;
  const bronze: string = "#c89439";
  const steel: string = "#8c969c";
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "mounted cymbal",
    dimensions: dimensions.value,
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
          radius: 0.055,
          from: { part: "plate", align: { y: "max" } },
          to: { part: "plate", align: { y: "max" }, offset: { y: 0.022 } },
        },
        color: bronze,
      },
      {
        id: "mast",
        shape: {
          type: "strut",
          radius: 0.011,
          from: { part: null, offset: { y: joint } },
          to: { part: "plate", align: { y: "min" } },
        },
        color: steel,
      },
      ...[0, 120, 240].map(
        (y, k): IAutoMovieModelElement => ({
          id: `leg-${k + 1}`,
          shape: {
            type: "strut",
            radius: leg,
            from: { part: null, offset: { y: joint } },
            to: {
              part: null,
              offset: { y: leg },
              turn: { y },
              reach: { z: 0.25 },
            },
            round: true,
          },
          color: steel,
        }),
      ),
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
    physics: { mass: 3, material: "composite", acoustic: "metal" },
  });
}
