import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import { SWORD_UNITS } from "./SWORD_UNITS";
import { declareSword } from "./declareSword";

type Dimension = AutoMovieArchetypeSword.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

const balanceLimit = (source: string): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  required: true,
  unit: "m",
  source,
});

/**
 * Declare a sword, sabre, dagger or knife. A longsword and an arming sword are
 * one of their maker's swords whole, and a sabre's pattern fixes its weight.
 */
export function createSwordArchetype(
  params: AutoMovieArchetypeSword.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSword.Affordance, Dimension> {
  const { longsword, armingSword, sabre } = SWORD_MODELS;
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.bladeLength !== undefined) fixed.bladeLength = params.bladeLength;
  if (params.bladeWidth !== undefined) fixed.bladeWidth = params.bladeWidth;
  if (params.hiltLength !== undefined) fixed.hiltLength = params.hiltLength;
  if (params.balance !== undefined) fixed.balance = params.balance;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const geometryLimits = (
    kind: string,
  ): Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> => ({
    bladeLength: positiveLimit("m", `Author-supplied ${kind} blade length`),
    bladeWidth: positiveLimit("m", `Author-supplied ${kind} blade width`),
    hiltLength: positiveLimit("m", `Author-supplied ${kind} hilt length`),
    balance: balanceLimit(`Author-supplied ${kind} point of balance`),
  });
  const unmodeledLimits = (
    kind: string,
  ): Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> => ({
    ...geometryLimits(kind),
    mass: positiveLimit("kg", `Author-supplied ${kind} mass`),
  });

  return declareSword(params, {
    family: "sword",
    units: SWORD_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          longsword: {
            choices: {
              model: {
                value:
                  params.model ?? (seed === undefined ? "crecy" : undefined),
                options: {
                  crecy: { figures: longsword!.crecy },
                  regent: { figures: longsword!.regent },
                },
              },
            },
          },
          armingSword: {
            choices: {
              model: {
                value:
                  params.model ?? (seed === undefined ? "knight" : undefined),
                options: {
                  knight: { figures: armingSword!.knight },
                  poitiers: { figures: armingSword!.poitiers },
                },
              },
            },
          },
          sabre: {
            limits: geometryLimits("sabre"),
            choices: {
              model: {
                value:
                  params.model ?? (seed === undefined ? "officer" : undefined),
                options: {
                  officer: { figures: sabre!.officer },
                  trooper: { figures: sabre!.trooper },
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
