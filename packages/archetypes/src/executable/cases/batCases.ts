import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import type { IArchetypeCase } from "./IArchetypeCase";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";

/**
 * Nathan, Smith and Russell 2026 give each maple bat's moment of inertia about
 * the point 6 in from the knob in ounce square inches.
 */
const OUNCE_SQUARE_INCH: number =
  AutoMovieArchetypeUnits.OUNCE *
  AutoMovieArchetypeUnits.INCH *
  AutoMovieArchetypeUnits.INCH;

/** The measured baseball bats' cases. */
export const batCases: Readonly<Record<string, IArchetypeCase>> =
  Object.fromEntries(
    (
      [
        ["s154", 13354],
        ["s155", 13302],
        ["t153", 13117],
        ["t156", 13527],
      ] satisfies [AutoMovieArchetypeClub.IKindModels["bat"], number][]
    ).map(
      ([model, measured]): [string, IArchetypeCase] => [
        `bat-${model}`,
        {
          create: () =>
            AutoMovieArchetypeClub.create({
              location: {
                file: "src/executable/cases/batCases.ts",
                line: 29,
                column: 13,
              },
              kind: "bat",
              model,
              ...SPORT_INPUTS.baseballBat,
            }),
          promises: [
            {
              // The model's wood is even and its taper straight, and a measured
              // bat's are not. The tenth allowed for both is authored.
              name: "the swing moment about the point 6 in from the knob is the measured one",
              read: {
                type: "moment",
                through: { at: { y: 6 * AutoMovieArchetypeUnits.INCH } },
                along: "x",
              },
              equals: measured * OUNCE_SQUARE_INCH,
              within: 0.1 * measured * OUNCE_SQUARE_INCH,
            },
          ],
        },
      ],
    ),
  );
