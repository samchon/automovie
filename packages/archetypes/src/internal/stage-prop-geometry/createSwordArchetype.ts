import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import { CREATE_SWORD_SHAPES_SHAPES } from "./CREATE_SWORD_SHAPES_SHAPES";
import { SWORD_UNITS } from "./SWORD_UNITS";
import { declareSword } from "./declareSword";

/**
 * Declare a sword, sabre, dagger or knife. A longsword and an arming sword are
 * one of their maker's swords whole, and a sabre's pattern fixes its weight. A
 * specimen of the three is its author's.
 */
export function createSwordArchetype(
  params: AutoMovieArchetypeSword.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSword.Affordance, Dimension> {
  const { longsword, armingSword, sabre } = SWORD_MODELS;
  const shape: AutoMovieArchetypeSword.IShape = {
    ...CREATE_SWORD_SHAPES_SHAPES[params.kind],
    ...params.build,
  };
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.bladeLength !== undefined) fixed.bladeLength = params.bladeLength;
  if (params.bladeWidth !== undefined) fixed.bladeWidth = params.bladeWidth;
  if (params.hiltLength !== undefined) fixed.hiltLength = params.hiltLength;
  if (params.balance !== undefined) fixed.balance = params.balance;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const geometryLimits = (
    kind: string,
  ): Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> => ({
    bladeLength: authoredLimit("m", `Author-supplied ${kind} blade length`),
    bladeWidth: authoredLimit("m", `Author-supplied ${kind} blade width`),
    hiltLength: authoredLimit("m", `Author-supplied ${kind} hilt length`),
    balance: balanceLimit(`Author-supplied ${kind} point of balance`),
  });
  const unmodeledLimits = (
    kind: string,
  ): Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> => ({
    ...geometryLimits(kind),
    mass: authoredLimit("kg", `Author-supplied ${kind} mass`),
  });

  return declareSword(params, shape, {
    family: "sword",
    units: SWORD_UNITS,
    seed,
    fixed,
    constraints: [
      {
        terms: { hiltLength: 1 },
        minimum: shape.guardHeight + (shape.cap ?? 2 * shape.pommel),
        reason: "The hilt is longer than its guard and pommel.",
      },
      {
        terms: { bladeWidth: 1 },
        minimum: shape.thickness,
        reason: "A blade is at least as wide as it is thick.",
      },
      {
        terms: { bladeLength: 1 },
        minimum: shape.curve,
        reason: "The point lies farther from the guard than the blade bends.",
      },
    ],
    choices: {
      kind: {
        value: params.kind,
        options: {
          longsword: {
            choices: {
              model: {
                value: params.model,
                options: {
                  crecy: { figures: longsword!.crecy },
                  regent: { figures: longsword!.regent },
                  specimen: { limits: unmodeledLimits("longsword") },
                },
              },
            },
          },
          armingSword: {
            choices: {
              model: {
                value: params.model,
                options: {
                  knight: { figures: armingSword!.knight },
                  poitiers: { figures: armingSword!.poitiers },
                  specimen: { limits: unmodeledLimits("arming sword") },
                },
              },
            },
          },
          sabre: {
            limits: geometryLimits("sabre"),
            choices: {
              model: {
                value: params.model,
                options: {
                  officer: { figures: sabre!.officer },
                  trooper: { figures: sabre!.trooper },
                  specimen: {
                    limits: {
                      mass: authoredLimit("kg", "Author-supplied sabre mass"),
                    },
                  },
                },
              },
            },
          },
          katana: { limits: unmodeledLimits("katana") },
          rapier: { limits: unmodeledLimits("rapier") },
          dagger: { limits: unmodeledLimits("dagger") },
          knife: { limits: unmodeledLimits("knife") },
        },
      },
    },
  });
}

type Dimension = AutoMovieArchetypeSword.Dimension;

const balanceLimit = (source: string): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  required: true,
  unit: "m",
  source,
});
