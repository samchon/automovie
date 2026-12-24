import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { openLaws } from "../authored-measures/openLaws";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { SEAT_REFERENCE } from "./SEAT_REFERENCE";
import { SEAT_UNITS } from "./SEAT_UNITS";
import { seatFits } from "./seatFits";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Kind = AutoMovieArchetypeSeat.Kind;

/** The most places one bench or sofa has. */
const PLACES: number = 12;

/** The largest square turned to face out of the corner of arm and back. */
const CORNER = {
  cornerSpan: {
    operator: "min",
    left: { dimension: "seatDepth" },
    right: { dimension: "seatWidth" },
  },
  cornerSide: { type: "inscribed-side", diameter: "cornerSpan", ratio: 1 },
} as const;

const isArmed = (kind: Kind): boolean =>
  kind === "office" || kind === "armchair" || kind === "sofa";

const sizesOf = (kind: Kind): Dimension[] => [
  "mass",
  ...(Object.keys(SEAT_REFERENCE[kind]) as Dimension[]),
  ...(isArmed(kind) ? (["armLength"] as const) : []),
  ...(kind === "sofa" ? (["footHeight"] as const) : []),
];

/** The dimensions of the seat family and the kinds they belong to. */
export function drawSeat(
  params: AutoMovieArchetypeSeat.IParams,
  places: number,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { kind } = params;
  const option = (of: Kind): IAutoMovieModelOption<Dimension> => ({
    limits: foreignLimits<Dimension>(
      SEAT_UNITS,
      sizesOf(kind),
      sizesOf(of),
      `A ${of} has it.`,
    ),
    ...(of === "bench" || of === "backlessBench" || of === "sofa"
      ? {
          choices: {
            places: {
              value: String(places),
              options: Object.fromEntries(
                Array.from({ length: PLACES }, (_, index) => [
                  String(index + 1),
                  {},
                ]),
              ),
            },
          },
        }
      : {}),
  });
  return withReference<Dimension>(
    {
      family: "seat",
      units: SEAT_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: params,
      laws: {
        // The arms leave the front of the seat free for the hands and thighs.
        ...(isArmed(kind)
          ? openLaws<Dimension>(params, {
              armLength: scaled(0.7, { dimension: "seatDepth" }),
            })
          : {}),
        ...(kind === "sofa" || kind === "armchair" ? CORNER : {}),
      },
      limits: {
        ...authoredLimits<Dimension>(SEAT_UNITS, {
          mass: "Weigh the empty seat and divide it by its places.",
        }),
        ...statedLimits<Dimension>(params, SEAT_UNITS, {
          ...(isArmed(kind) ? { armLength: "The arms have a length." } : {}),
          ...(kind === "sofa"
            ? { footHeight: "The sofa stands on its feet." }
            : {}),
        }),
        ...(kind === "office"
          ? {
              recline: angleLimit<Dimension>(
                0,
                90,
                "The back leans until it lies level.",
              ),
            }
          : {}),
      },
      constraints: seatFits(kind, places, params.footHeight !== undefined),
      choices: {
        kind: {
          value: kind,
          options: {
            dining: option("dining"),
            office: option("office"),
            armchair: option("armchair"),
            stool: option("stool"),
            barStool: option("barStool"),
            bench: option("bench"),
            backlessBench: option("backlessBench"),
            sofa: option("sofa"),
          },
        },
      },
    },
    SEAT_REFERENCE[kind],
  );
}
