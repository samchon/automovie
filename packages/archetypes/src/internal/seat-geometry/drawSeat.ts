import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { inscribedSquare } from "../authored-measures/inscribedSquare";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { SEAT_REFERENCE } from "./SEAT_REFERENCE";
import { SEAT_UNITS } from "./SEAT_UNITS";
import { seatFits } from "./seatFits";
import { seatSizes } from "./seatSizes";

type Dimension = AutoMovieArchetypeSeat.Dimension;

/** The largest square turned to face out of the corner of arm and back. */
const CORNER = {
  cornerSpan: {
    operator: "min",
    left: { dimension: "seatDepth" },
    right: { dimension: "seatWidth" },
  },
  cornerSide: inscribedSquare("cornerSpan"),
} as const;

/** The dimensions of the seat family and the parts they belong to. */
export function drawSeat(
  params: AutoMovieArchetypeSeat.IParams,
  form: AutoMovieArchetypeSeat.IForm,
  places: number,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { colors: _colors, squeeze: _squeeze, ...fixed } = params;
  const own = seatSizes(form);
  const armed = form.arms !== "none";
  const cornered = form.arms === "panels" && form.back !== "none";
  /** The sizes that a law, a count or the author's own choice settles. */
  const settled: readonly Dimension[] = [
    "armLength",
    "footHeight",
    "places",
    "recline",
    "cornerSpan",
    "cornerSide",
  ];
  return withReference<Dimension>(
    {
      family: "seat",
      units: SEAT_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed,
      laws: {
        // The arms leave the front of the seat free for the hands and thighs.
        ...(armed && params.armLength === undefined
          ? {
              armLength: scaled<Dimension>(0.7, {
                dimension: form.pan === "round" ? "seatWidth" : "seatDepth",
              }),
            }
          : {}),
        ...(cornered
          ? {
              ...CORNER,
              ...(form.pan === "round"
                ? {
                    cornerSpan: {
                      operator: "*",
                      left: 1,
                      right: { dimension: "seatWidth" },
                    } as const,
                  }
                : {}),
            }
          : {}),
      },
      limits: {
        ...authoredLimits<Dimension>(SEAT_UNITS, {
          ...Object.fromEntries(
            own
              .filter((size) => !settled.includes(size))
              .map((size) => [size, `The seat has a ${size}.`]),
          ),
          mass: "Weigh the empty seat and divide it by its places.",
          ...(armed && params.armLength !== undefined
            ? { armLength: "The arms have a length." }
            : {}),
          ...(form.base === "plinth" && params.footHeight !== undefined
            ? { footHeight: "The plinth stands on its feet." }
            : {}),
        }),
        ...(form.shared
          ? { places: countLimit<Dimension>(1, "Each sitter has a place.") }
          : {}),
        ...(form.back === "reclining"
          ? {
              recline: angleLimit<Dimension>(
                0,
                90,
                "The back leans until it lies level.",
              ),
            }
          : {}),
      },
      constraints: seatFits(form, places, params.footHeight !== undefined),
      choices: { parts: foreignSizes<Dimension>(SEAT_UNITS, own) },
    },
    params.form === undefined ? SEAT_REFERENCE[params.kind] : {},
  );
}
