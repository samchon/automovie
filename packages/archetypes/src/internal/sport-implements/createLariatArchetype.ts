import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { LARIAT_REFERENCE } from "./LARIAT_REFERENCE";
import { LARIAT_UNITS } from "./LARIAT_UNITS";
import { declareLariat } from "./declareLariat";

/** Declare a lariat laid open on the floor. */
export function createLariatArchetype(
  params: AutoMovieArchetypeLariat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLariat.Affordance,
  Dimension
> {
  return declareLariat(
    withReference<Dimension>(
      {
        family: "lariat",
        units: LARIAT_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(LARIAT_UNITS, {
          length: "The rope has a length.",
          diameter: "The rope has a thickness.",
          loop: "The loop is open.",
          spoke: "The hand holds the rope past the hondo.",
          hondoLength: "The rope ends in an eye.",
          coilRadius: "The tail is wound in a coil.",
          givenDiameter: "The rope that the loop gives has a thickness.",
          mass: "Weigh the complete rope.",
        }),
        // Drawn shut, the loop is as small as its eye.
        laws: {
          close: scaled(0.5, difference(quantity<Dimension>("loop"), quantity<Dimension>("hondoLength"))),
          // Estimated: thin enough for the spoke to hide it.
          givenDiameter: scaled(0.9, quantity<Dimension>("diameter")),
        },
        constraints: [
          {
            terms: { hondoLength: 1, diameter: -3 },
            minimum: 0,
            reason: "The rope runs through the hondo.",
          },
          {
            terms: { spoke: 1, holdLength: -0.5 },
            minimum: 0,
            reason: "The hand holds the spoke past the hondo.",
          },
        ],
      },
      LARIAT_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeLariat.Dimension;
