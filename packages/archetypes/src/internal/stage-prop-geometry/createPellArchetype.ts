import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { PELL_REFERENCE } from "./PELL_REFERENCE";
import { PELL_UNITS } from "./PELL_UNITS";
import { declarePell } from "./declarePell";

/** Declare a pell on its own stand or let into the ground. */
export function createPellArchetype(
  params: AutoMovieArchetypePell.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePell.Affordance, Dimension> {
  const { footing = "stand" } = params;
  const { colors: _colors, ...fixed } = params;
  /** The footing that is not chosen names its sizes, which are then reported. */
  const option = (
    name: AutoMovieArchetypePell.Footing,
  ): IAutoMovieModelOption<Dimension> =>
    name === footing
      ? {}
      : {
          limits: authoredLimits<Dimension>(
            PELL_UNITS,
            Object.fromEntries(
              Object.keys(PELL_REFERENCE[name]).map((key) => [
                key,
                `The other footing has a ${key}.`,
              ]),
            ),
          ),
        };
  return declarePell(
    withReference<Dimension>(
      {
        family: "pell",
        units: PELL_UNITS,
        seed,
        fixed,
        limits: authoredLimits<Dimension>(PELL_UNITS, {
          height: "Author-supplied pell height",
          diameter: "Author-supplied pell diameter",
          mass: "Author-supplied pell mass",
        }),
        constraints:
          footing === "stand"
            ? [
                {
                  terms: { footSpan: 0.5, diameter: -0.5, braceWidth: -1 },
                  minimum: 0,
                  reason: "Each foot reaches past the post and carries a brace.",
                },
                {
                  terms: { height: 1, braceHeight: -1, braceWidth: -1 },
                  minimum: 0,
                  reason: "The braces meet the post below its top.",
                },
                {
                  terms: { braceHeight: 1, footHeight: -1 },
                  minimum: 0,
                  reason: "The braces rise from the feet.",
                },
              ]
            : [],
        choices: {
          footing: {
            value: footing,
            options: { stand: option("stand"), ground: option("ground") },
          },
        },
      },
      PELL_REFERENCE[footing],
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypePell.Dimension;
