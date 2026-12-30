import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { modelChoice } from "../authored-measures/modelChoice";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import { CREATE_SWORD_SHAPES_SHAPES } from "./CREATE_SWORD_SHAPES_SHAPES";
import { SWORD_COLORS } from "./SWORD_COLORS";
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

  // Kinds with no read models still report an unexpected model supplied by a caller.
  const ownModel = params.model === undefined
    ? {}
    : { choices: { model: { value: params.model, options: {} } } };
  const colors = { ...SWORD_COLORS[params.kind], ...params.colors };
  return declareSword(params, shape, colors, {
    family: "sword",
    units: SWORD_UNITS,
    seed,
    fixed,
    constraints: [
      {
        terms: { hiltLength: 1 },
        minimum: sum<never>(shape.guardHeight, shape.cap ?? scaled<never>(2, shape.pommel)),
        open: "minimum",
        reason: "The hilt is longer than its guard and pommel.",
      },
      {
        terms: { bladeLength: 1 },
        minimum: shape.curve,
        open: "minimum",
        reason: "The point lies farther from the guard than the blade bends.",
      },
      {
        terms: { bladeLength: shape.curve },
        minimum: 0,
        reason: "The blade curves back from the true edge or stays straight.",
      },
      ...(shape.fuller === null
        ? []
        : [
            {
              terms: {
                bladeWidth: difference<never>(
                  difference<never>(0.5, larger<never>(shape.fuller.place, scaled<never>(-1, shape.fuller.place))),
                  scaled<never>(0.5, shape.fuller.width),
                ),
              },
              minimum: 0,
              reason: "The fuller lies between the edge and the back.",
            },
            {
              terms: { bladeWidth: shape.fuller.width },
              minimum: 0,
              open: "minimum" as const,
              reason: "A fuller has a positive width.",
            },
            {
              terms: { bladeWidth: shape.fuller.depth },
              minimum: 0,
              reason: "A fuller cuts into the flat.",
            },
            {
              terms: { bladeLength: shape.fuller.full },
              minimum: 0,
              reason: "The hollow starts at the shoulder.",
            },
            {
              terms: { bladeLength: difference<never>(1, shape.fuller.ends) },
              minimum: 0,
              reason: "The fuller ends at or before the point.",
            },
            {
              terms: { bladeLength: difference<never>(shape.fuller.ends, shape.fuller.full) },
              minimum: 0,
              open: "minimum" as const,
              reason: "The fuller runs out behind the place up to which it keeps its depth.",
            },
            {
              terms: { bladeWidth: difference<never>(1, shape.fuller.depth) },
              minimum: 0,
              open: "minimum" as const,
              reason: "The fullers of both flats leave a web between them.",
            },
          ]),
    ],
    choices: {
      kind: {
        value: params.kind,
        options: {
          longsword: {
            choices: {
              model: modelChoice<Dimension>(
                params.model,
                longsword!,
                SWORD_UNITS,
                unmodeledLimits("longsword"),
              ),
            },
          },
          armingSword: {
            choices: {
              model: modelChoice<Dimension>(
                params.model,
                armingSword!,
                SWORD_UNITS,
                unmodeledLimits("arming sword"),
              ),
            },
          },
          sabre: {
            limits: geometryLimits("sabre"),
            choices: {
              model: modelChoice<Dimension>(params.model, sabre!, SWORD_UNITS, {
                mass: "Author-supplied sabre mass",
              }),
            },
          },
          katana: { ...ownModel, limits: unmodeledLimits("katana") },
          rapier: { ...ownModel, limits: unmodeledLimits("rapier") },
          dagger: { ...ownModel, limits: unmodeledLimits("dagger") },
          knife: { ...ownModel, limits: unmodeledLimits("knife") },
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
