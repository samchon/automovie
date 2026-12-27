import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { withReference } from "../authored-measures/withReference";
import { MAGAZINE_BANDS } from "./MAGAZINE_BANDS";
import { MAGAZINE_LAWS } from "./MAGAZINE_LAWS";
import { MAGAZINE_REFERENCE } from "./MAGAZINE_REFERENCE";
import { MAGAZINE_ROUND } from "./MAGAZINE_ROUND";
import { MAGAZINE_UNITS } from "./MAGAZINE_UNITS";
import { declareMagazine } from "./declareMagazine";

type Dimension = AutoMovieArchetypeMagazine.Dimension;

/** What the lips, the follower and a round need of one another. */
const LOADED: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { width: 1, flange: -2, wall: -2, roundDiameter: -1 },
    minimum: 0,
    reason: "A round lies between the walls.",
  },
  {
    terms: { depth: 1, curve: -1, wall: -2, roundLength: -1 },
    minimum: 0,
    reason: "A round lies between front and back.",
  },
  {
    terms: { roundLength: 1, noseLength: -1 },
    minimum: 0,
    reason: "A round's nose is a part of its length.",
  },
  {
    terms: {
      length: 0.5,
      followerDrop: -1,
      roundDiameter: -1,
      follower: -1,
      wall: -1,
    },
    minimum: 0,
    reason: "The follower lies in the upper half under the topmost round.",
  },
];

/** Declare a pistol's or a rifle's box magazine for the screen. */
export function createMagazineArchetype(
  params: AutoMovieArchetypeMagazine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeMagazine.Affordance, Dimension> {
  const { kind, loaded = false } = params;
  const { colors: _colors, build: _build, ...fixed } = params;
  const choice = (
    name: AutoMovieArchetypeMagazine.Kind,
  ): ReturnType<typeof specimenChoice<Dimension>> =>
    specimenChoice<Dimension>(
      name === kind ? params.model : undefined,
      MAGAZINE_BANDS[name],
      MAGAZINE_UNITS,
    );
  return declareMagazine(
    withReference<Dimension>(
      {
        family: "magazine",
        units: MAGAZINE_UNITS,
        seed,
        fixed,
        laws: {
          ...MAGAZINE_LAWS.box,
          ...(loaded ? MAGAZINE_LAWS.round : {}),
        },
        limits: {
          upperCurve: {
            required: true,
            minimum: 0,
            maximum: "curve",
            unit: "m",
            source: "The upper half bends by a part of the curve.",
          },
          ...(loaded
            ? {
                tipDiameter: {
                  required: true,
                  minimum: 0,
                  maximum: "roundDiameter",
                  open: "minimum",
                  unit: "m",
                  source: "A round narrows to its point.",
                },
              }
            : {}),
          curve: {
            required: true,
            minimum: 0,
            maximum: null,
            unit: "m",
            source: "A magazine is straight or bends forward to its base.",
          },
        },
        constraints: [
          {
            terms: { depth: 1, curve: -1, wall: -2 },
            minimum: 0,
            reason: "The magazine is hollow from front to back.",
          },
          {
            terms: { width: 1, flange: -2, wall: -2, lip: -2 },
            minimum: 0,
            reason: "The lips leave the feed open between them.",
          },
          {
            terms: { depth: 1, curve: -1, lipLength: -1 },
            minimum: 0,
            reason: "The lips lie on the walls.",
          },
          {
            terms: { length: 0.5, wall: -1, front: -1 },
            minimum: 0,
            open: "minimum",
            reason: "The front wall ends in the upper half.",
          },
          {
            terms: { length: 0.5, followerDrop: -1, follower: -1, wall: -1 },
            minimum: 0,
            reason: "The follower lies in the upper half.",
          },
          ...(loaded ? LOADED : []),
        ],
        choices: {
          kind: {
            value: kind,
            options: {
              pistol: { choices: { model: choice("pistol") } },
              rifle: { choices: { model: choice("rifle") } },
            },
          },
          // An empty magazine reports the size and mass of a round.
          ...(loaded
            ? {}
            : {
                load: {
                  value: "empty",
                  options: {
                    empty: {},
                    full: {
                      limits: authoredLimits<Dimension>(MAGAZINE_UNITS, {
                        roundDiameter: "A round has a diameter.",
                        roundLength: "A round has a length.",
                        noseLength: "A round has a nose.",
                        tipDiameter: "A round has a point.",
                        rounds: "The rounds have a mass.",
                      }),
                    },
                  },
                },
              }),
        },
      },
      { ...MAGAZINE_REFERENCE[kind], ...(loaded ? MAGAZINE_ROUND[kind] : {}) },
    ),
    params,
  );
}
