import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { SIEGE_ENGINE_UNITS } from "../stage-mechanisms/SIEGE_ENGINE_UNITS";
import { SIEGE_BANDS } from "./SIEGE_BANDS";
import { declareSiegeEngine } from "./declareSiegeEngine";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;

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
    release: authoredLimit("degrees", `Author-supplied ${kind} release angle`),
    armMass: authoredLimit("kg", `Author-supplied ${kind} beam mass`),
    frameWidth: authoredLimit("m", `Author-supplied ${kind} frame width`),
    winchRadius: authoredLimit("m", `Author-supplied ${kind} winch radius`),
    winchRatio: authoredLimit("", `Author-supplied ${kind} winch ratio`),
    mass: authoredLimit("kg", `Author-supplied ${kind} total mass`),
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
                counterweight: authoredLimit(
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
