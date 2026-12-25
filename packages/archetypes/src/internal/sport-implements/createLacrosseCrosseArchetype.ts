import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { LACROSSE_CROSSE_BANDS } from "./LACROSSE_CROSSE_BANDS";
import { LACROSSE_CROSSE_REFERENCE } from "./LACROSSE_CROSSE_REFERENCE";
import { LACROSSE_CROSSE_UNITS } from "./LACROSSE_CROSSE_UNITS";
import { declareLacrosseCrosse } from "./declareLacrosseCrosse";

type Dimension = AutoMovieArchetypeLacrosseCrosse.Dimension;

/** Declare a lacrosse crosse. */
export function createLacrosseCrosseArchetype(
  params: AutoMovieArchetypeLacrosseCrosse.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLacrosseCrosse.Affordance, Dimension> {
  return declareLacrosseCrosse(
    withReference<Dimension>(
      {
        family: "lacrosseCrosse",
        units: LACROSSE_CROSSE_UNITS,
        seed,
        fixed: params,
        bands: LACROSSE_CROSSE_BANDS,
        limits: authoredLimits<Dimension>(LACROSSE_CROSSE_UNITS, {
          mass: "The crosse has a weight.",
          depth: "The hands close round the shaft.",
          meshFoot: "The mesh closes in a ring.",
        }),
        laws: {
          // An estimate; no pocket's bottom was measured.
          meshFoot: scaled(4, quantity<Dimension>("string")),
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
        },
        constraints: [
          {
            terms: { length: 1, head: -1 },
            minimum: 0,
            reason: "The shaft rises out of the head.",
          },
        ],
      },
      LACROSSE_CROSSE_REFERENCE,
    ),
    params,
  );
}
