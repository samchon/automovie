import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../../../../templates/props/AutoMovieArchetypeAccessoryWearable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ACCESSORY_UNITS } from "./ACCESSORY_UNITS";
import { BELT_LAP } from "./BELT_LAP";

type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;

/** The same buckle clearance, waist perimeter and tongue overlap in either belt declaration. */
export function beltDraw(
  room: number | AutoMovieArchetypeAccessoryWearable.IWaist | undefined,
  bar: number,
  loop: AutoMovieArchetypeAccessoryWearable.ILoop,
  tongue: AutoMovieArchetypeAccessoryWearable.ITongue,
  lap: number = BELT_LAP,
): Pick<IAutoMovieModelDraw<Dimension>, "family" | "units" | "laws" | "constraints"> {
  const breadth = quantity("breadth");
  const depth = quantity("depth");
  const waistRound = quantity("waistRound");
  const thickness = quantity("thickness");
  const buckleWidth = quantity("buckleWidth");
  return {
    family: "accessoryWearable",
    units: ACCESSORY_UNITS,
    ...(room === undefined
      ? {}
      : {
          // Exact oval inner perimeter solved by the compiler from the ellipse outline,
          // plus once round the first centerline and the lap share of the second.
          // Author-stated `length` wins over the `length` law.
          laws: {
            ...(typeof room === "number"
              ? {
                  breadth: quotient<Dimension>(room, Math.PI),
                  depth: quotient<Dimension>(room, Math.PI),
                }
              : {}),
            waistRound: {
              type: "solve",
              measure: {
                outline: [
                  {
                    center: { x: 0, y: 0 },
                    radii: {
                      x: {
                        operator: "/",
                        left: { operator: "*", left: scaled(0.5, breadth), right: breadth },
                        right: waistRound,
                      },
                      y: {
                        operator: "/",
                        left: { operator: "*", left: scaled(0.5, depth), right: breadth },
                        right: waistRound,
                      },
                    },
                    from: 0,
                    to: 360,
                  },
                ],
              },
              value: breadth,
              minimum: sum(breadth, depth),
              maximum: scaled(Math.PI, sum(breadth, depth)),
            },
            length: sum(
              sum(
                scaled(sum<never>(1, quotient<never>(lap, 360)), waistRound),
                scaled(
                  scaled<never>(Math.PI, sum<never>(1, quotient<never>(scaled<never>(3, lap), 360))),
                  thickness,
                ),
              ),
              scaled(0.5, buckleWidth),
            ),
          },
        }),
    // The strap is sewn round the buckle's bar, so it meets the frame it passes.
    // The middle row keeps it within the frame's hole.
    constraints: [
      {
        terms: {
          length: 1,
          width: scaled<never>(-1, tongue.taper),
          buckleWidth: difference<never>(-1, loop.behind),
          thickness: scaled<never>(0.5, difference<never>(bar, loop.width)),
        },
        minimum: 0,
        reason: "A strap runs between the tongue and the keeper.",
      },
      {
        terms: { buckleWidth: 1, width: -1, thickness: scaled<never>(-2, bar) },
        minimum: 0,
        reason: "The strap passes through the buckle's frame.",
      },
      ...(room === undefined
        ? []
        : [
            {
              // Strap span `east - west = length - buckleWidth + 0.5 * bar * thickness`
              // must reach at least one full round along the first centerline
              // `waistRound + pi * thickness`.
              terms: {
                length: 1,
                buckleWidth: -1,
                thickness: difference<never>(scaled<never>(0.5, bar), Math.PI),
                waistRound: -1,
              },
              minimum: 0,
              reason: "The strap goes round the waist and through its buckle.",
            },
          ]),
    ],
  };
}
