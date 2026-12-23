import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";
import { STICK_FITS } from "./STICK_FITS";
import { STICK_LIMITS } from "./STICK_LIMITS";
import { STICK_REFERENCE } from "./STICK_REFERENCE";

type Dimension = AutoMovieArchetypeStick.Dimension;
type Stated = Readonly<Partial<Record<Dimension, number>>>;

/**
 * What follows from a stick's other sizes. A size the author may state keeps its
 * law only while the author leaves it open.
 */
const LAWS: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    (params: Stated) => NonNullable<IAutoMovieModelDraw<Dimension>["laws"]>
  >
> = {
  iceHockey: () => ({ lean: difference(quantity<Dimension>("lie"), 90) }),
  fieldHockey: (params) => ({
    ...openLaws<Dimension>(params, {
      edge: scaled(0.5, quantity<Dimension>("depth")),
      ridge: scaled(0.5, quantity<Dimension>("width")),
    }),
    // From one side of the face to the far side of the back.
    across: scaled(
      0.5,
      sum(quantity<Dimension>("width"), quantity<Dimension>("ridge")),
    ),
    gauge: { type: "distance", offsets: ["across", "depth"] },
  }),
  lacrosse: () => ({
    rimReach: sum(
      scaled(0.5, quantity<Dimension>("width")),
      quantity<Dimension>("rim"),
    ),
    stringRun: { type: "distance", offsets: ["rimReach", "pocketDepth"] },
    // A ball between slanting strings touches them where they are square to its
    // radius, which stands to its height as their reach to their run.
    ballSeat: {
      operator: "/",
      left: {
        operator: "*",
        left: sum(
          scaled(0.5, quantity<Dimension>("ballDiameter")),
          quantity<Dimension>("string"),
        ),
        right: quantity<Dimension>("stringRun"),
      },
      right: quantity<Dimension>("rimReach"),
    },
  }),
  cricketBat: (params) =>
    openLaws<Dimension>(params, {
      // The Laws let the handle take at most 52% of the bat's length.
      head: scaled(0.48, quantity<Dimension>("length")),
      ridge: scaled(0.15, quantity<Dimension>("width")),
      crown: scaled(0.5, quantity<Dimension>("width")),
    }),
};

/**
 * The dimensions of a sport stick.
 *
 * Every kind is offered, so a dimension only another kind has is refused.
 */
export function drawStick(
  kind: AutoMovieArchetypeStick.Kind,
  params: Stated,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return withReference<Dimension>(
    {
      family: "stick",
      units: STICK_BUILD_UNITS,
      seed,
      fixed: params,
      limits: STICK_LIMITS[kind],
      laws: LAWS[kind](params),
      constraints: STICK_FITS[kind],
      choices: {
        kind: {
          value: kind,
          options: {
            iceHockey: { bands: STICK_BUILD_BANDS.iceHockey },
            fieldHockey: { bands: STICK_BUILD_BANDS.fieldHockey },
            lacrosse: { bands: STICK_BUILD_BANDS.lacrosse },
            cricketBat: { bands: STICK_BUILD_BANDS.cricketBat },
          },
        },
      },
    },
    STICK_REFERENCE[kind],
  );
}
