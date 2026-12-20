import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { SIEGE_ENGINE_UNITS } from "../stage-mechanisms/SIEGE_ENGINE_UNITS";
import { SIEGE_BANDS } from "./SIEGE_BANDS";
import { declareSiegeEngine } from "./declareSiegeEngine";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;

const positiveLimit = (
  unit: AutoMovieModelUnit,
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** Declare a trebuchet or a mangonel. */
export function createSiegeEngineArchetype(
  params: AutoMovieArchetypeSiegeEngine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSiegeEngine.Affordance,
  Dimension
> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.armLength !== undefined) fixed.armLength = params.armLength;
  if (params.shortArm !== undefined) fixed.shortArm = params.shortArm;
  if (params.armMass !== undefined) fixed.armMass = params.armMass;
  if (params.counterweight !== undefined)
    fixed.counterweight = params.counterweight;
  if (params.projectile !== undefined) fixed.projectile = params.projectile;
  if (params.axleHeight !== undefined) fixed.axleHeight = params.axleHeight;
  if (params.frameWidth !== undefined) fixed.frameWidth = params.frameWidth;
  if (params.cocked !== undefined) fixed.cocked = params.cocked;
  if (params.release !== undefined) fixed.release = params.release;
  if (params.winchRadius !== undefined) fixed.winchRadius = params.winchRadius;
  if (params.winchRatio !== undefined) fixed.winchRatio = params.winchRatio;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const sharedLimits = (
    kind: AutoMovieArchetypeSiegeEngine.Kind,
  ): Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> => ({
    release: positiveLimit("degrees", `Author-supplied ${kind} release angle`),
    armMass: positiveLimit("kg", `Author-supplied ${kind} beam mass`),
    frameWidth: positiveLimit("m", `Author-supplied ${kind} frame width`),
    winchRadius: positiveLimit("m", `Author-supplied ${kind} winch radius`),
    winchRatio: positiveLimit("", `Author-supplied ${kind} winch ratio`),
    mass: positiveLimit("kg", `Author-supplied ${kind} total mass`),
  });

  const hasReverse: boolean =
    params.kind === "trebuchet" ||
    (params.cocked !== undefined && params.cocked > 0);

  return declareSiegeEngine(
    params.kind,
    hasReverse,
    params.location,
    params.id,
    {
      family: "siegeEngine",
      units: SIEGE_ENGINE_UNITS,
      seed,
      fixed,
      laws: {
        reach: { operator: "+", left: { dimension: "cocked" }, right: 180 },
      },
      choices: {
        kind: {
          value: params.kind,
          options: {
            trebuchet: {
              bands: SIEGE_BANDS.trebuchet,
              limits: sharedLimits("trebuchet"),
            },
            mangonel: {
              bands: SIEGE_BANDS.mangonel,
              limits: {
                ...sharedLimits("mangonel"),
                counterweight: positiveLimit(
                  "kg",
                  "Author-supplied mangonel equivalent crew haul mass",
                ),
                cocked: {
                  minimum: 0,
                  maximum: null,
                  required: true,
                  unit: "degrees",
                  source: "Author-supplied mangonel cocked angle",
                },
              },
            },
          },
        },
      },
    },
  );
}
