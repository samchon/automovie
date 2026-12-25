import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { CRICKET_WICKET_REFERENCE } from "./CRICKET_WICKET_REFERENCE";
import { CRICKET_WICKET_SIZES } from "./CRICKET_WICKET_SIZES";
import { CRICKET_WICKET_SOURCE } from "./CRICKET_WICKET_SOURCE";
import { CRICKET_WICKET_UNITS } from "./CRICKET_WICKET_UNITS";
import { declareCricketWicket } from "./declareCricketWicket";

type Dimension = AutoMovieArchetypeCricketWicket.Dimension;

/** How far a bail may stand over the stumps, by the wicket it lies on. */
const BAILS: Readonly<
  Record<
    AutoMovieArchetypeCricketWicket.Kind,
    readonly IAutoMovieModelConstraint<Dimension>[]
  >
> = {
  senior: [
    {
      terms: { barrelDiameter: 0.5, spigotDiameter: 0.5, groove: -1 },
      maximum: 0.0127,
      reason: `${CRICKET_WICKET_SOURCE}, a bail at most 1.27 cm above the stumps`,
    },
  ],
  specimen: [],
};

/** Degrees from X at which the groove cuts a round of the dome this wide. */
const cutBy = (across: "diameter" | "crown") =>
  ({
    function: "asin",
    of: {
      operator: "/",
      left: quantity<Dimension>("grooveWidth"),
      right: quantity<Dimension>(across),
    },
  }) as const;

/** Declare a cricket wicket, the Law's own or its author's. */
export function createCricketWicketArchetype(
  params: AutoMovieArchetypeCricketWicket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketWicket.Affordance,
  Dimension
> {
  const kind = params.kind ?? "senior";
  return declareCricketWicket(
    withReference<Dimension>(
      {
        family: "cricketWicket",
        units: CRICKET_WICKET_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(CRICKET_WICKET_UNITS, {
            mass: "Weigh the stumps and bails.",
            crown: "The dome has a top.",
            grooveWidth: "A bail lies in the groove.",
          }),
          ...(params.buried === undefined
            ? {}
            : authoredLimits<Dimension>(CRICKET_WICKET_UNITS, {
                buried: "The stumps go into the ground.",
              })),
        },
        // The Law gives neither share of a stump, so both are authored.
        laws: {
          crown: scaled(0.8, quantity<Dimension>("diameter")),
          grooveWidth: scaled(0.34, quantity<Dimension>("diameter")),
          grooveFoot: cutBy("diameter"),
          grooveTop: cutBy("crown"),
        },
        constraints: [
          {
            terms: { diameter: 1, crown: -1 },
            minimum: 0,
            reason: "The dome gets no wider toward its top.",
          },
          {
            terms: { crown: 1, grooveWidth: -1 },
            minimum: 0,
            reason: "Wood stands on both sides of the groove.",
          },
          {
            // Half a barrel and its shorter spigot, past half the gap.
            terms: { barrelLength: 2, shortSpigot: 4, width: -1, diameter: 3 },
            minimum: 0,
            reason: "Each spigot reaches its stump.",
          },
          ...BAILS[kind],
        ],
        choices: {
          kind: modelChoice<Dimension>(
            kind,
            { senior: CRICKET_WICKET_SIZES },
            CRICKET_WICKET_UNITS,
            {
              height: "The stumps stand above the ground.",
              width: "The stumps stand side by side.",
              barrelLength: "A bail has a barrel.",
              longSpigot: "A bail has two spigots.",
              shortSpigot: "A bail has two spigots.",
            },
            {
              senior: {
                limits: {
                  diameter: ruleLimit("m", 0.035, 0.0381, CRICKET_WICKET_SOURCE),
                },
              },
            },
          ),
        },
      },
      CRICKET_WICKET_REFERENCE,
    ),
    params,
  );
}
