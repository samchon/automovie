import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { CRICKET_WICKET_REFERENCE } from "./CRICKET_WICKET_REFERENCE";
import { CRICKET_WICKET_SIZES } from "./CRICKET_WICKET_SIZES";
import { CRICKET_WICKET_SOURCE } from "./CRICKET_WICKET_SOURCE";
import { CRICKET_WICKET_UNITS } from "./CRICKET_WICKET_UNITS";
import { declareCricketWicket } from "./declareCricketWicket";

type Dimension = AutoMovieArchetypeCricketWicket.Dimension;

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
          }),
          ...statedLimits<Dimension>(params, CRICKET_WICKET_UNITS, {
            buried: "The stumps go into the ground.",
          }),
          ...(kind === "senior"
            ? { diameter: ruleLimit<Dimension>("m", 0.035, 0.0381, CRICKET_WICKET_SOURCE) }
            : {}),
        },
        constraints: [
          {
            terms: { width: 1, diameter: -3, barrelLength: -2 },
            minimum: 0,
            reason: "Each barrel hangs between two stumps.",
          },
          {
            // Half a barrel and its shorter spigot, past half the gap.
            terms: { barrelLength: 2, shortSpigot: 4, width: -1, diameter: 3 },
            minimum: 0,
            reason: "Each spigot reaches its stump.",
          },
          {
            // The shorter spigots end before the middle stump's own middle.
            terms: { width: 1, diameter: -1, barrelLength: -2, shortSpigot: -4 },
            minimum: 0,
            reason: "The two bails share the middle stump.",
          },
          {
            terms: { diameter: 0.342, spigotDiameter: -1 },
            minimum: 0,
            reason: "The spigot lies in the stump's groove.",
          },
          ...(kind === "senior"
            ? [
                {
                  terms: { barrelDiameter: 0.5, spigotDiameter: 0.5, groove: -1 },
                  maximum: 0.0127,
                  reason: `${CRICKET_WICKET_SOURCE}, a bail at most 1.27 cm above the stumps`,
                },
              ]
            : []),
        ],
        choices: {
          kind: {
            value: kind,
            options: {
              senior: { figures: CRICKET_WICKET_SIZES },
              specimen: {
                limits: authoredLimits<Dimension>(CRICKET_WICKET_UNITS, {
                  height: "The stumps stand above the ground.",
                  width: "The stumps stand side by side.",
                  barrelLength: "A bail has a barrel.",
                  longSpigot: "A bail has two spigots.",
                  shortSpigot: "A bail has two spigots.",
                }),
              },
            },
          },
        },
      },
      CRICKET_WICKET_REFERENCE,
    ),
    params,
  );
}
