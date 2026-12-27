import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodySourcesCreate } from "../body-anatomy/body-sources/humanBodySourcesCreate";
import { humanHeadLandmarksOf } from "../head/head-landmarks/humanHeadLandmarksOf";
import { admitHumanParameters } from "./admitHumanParameters";
import { humanDesignDimensions } from "./humanDesignDimensions";
import { humanDesignShape } from "./humanDesignShape";
import { humanDesignTargets } from "./humanDesignTargets";
import { humanParameterError } from "./humanParameterError";
import { resolveHumanFeatureMeasures } from "./resolveHumanFeatureMeasures";

/**
 * The public resolution, replay and registered products all project the
 * same neutral person. Keep the authoring instructions out of the achieved
 * dimensions so that reading a detached shape cannot apply them again.
 */
export function resolveHumanDesign(
  source: IAutoMovieHumanParameters,
  findings: IAutoMovieHumanError[],
  fixed: boolean = false,
  factories?: IAutoMovieHumanPartFactories,
): Pick<AutoMovieHumanParameters.IResolution, "parameters" | "proportions"> {
  const { design, ...rest } = source;
  const neutral: IAutoMovieHumanParameters = Object.freeze(
    design?.parts
      ? { ...rest, design: Object.freeze({ parts: design.parts }) }
      : rest,
  );
  if (!design) return { parameters: neutral };
  const pinned: boolean = design.pins?.some((
    { name }: NonNullable<typeof design.pins>[number],
  ): boolean => name === "jawWidth") ??
    false;
  if (!design.base?.length && !design.targets?.length)
    return { parameters: resolveHumanFeatureMeasures(neutral, pinned, findings, fixed, factories) };
  const definition = humanBodyAnatomyPrepare(neutral);
  const original = humanDesignDimensions(definition);
  const { lengths, proportions, usesJawWidth } = humanDesignTargets(
    design,
    original,
    definition.measures.stature,
    fixed,
    findings,
  );
  let parameters: IAutoMovieHumanParameters = neutral;
  if (proportions.some(
    ({ achievedMm, neutralMm }) => achievedMm !== neutralMm,
  )) {
    const candidate = humanDesignShape(definition, original, lengths);
    // Projection changes dimensions only. Keep the already admitted parts.
    const { design: selected, ...dimensions } = candidate;
    const projected = admitHumanParameters(dimensions);
    const problem = projected.success
      ? incompatibility(projected.value.parameters, lengths.left.trunkLength)
      : projected.errors.map((error) => error.path + " " + error.reason).join(
          " ",
        );
    if (projected.success && problem === undefined)
      parameters = selected
        ? Object.freeze({ ...projected.value.parameters, design: selected })
        : projected.value.parameters;
    else {
      for (const [i, row] of proportions.entries()) {
        if (row.achievedMm === row.neutralMm) continue;
        proportions[i] = { ...row, achievedMm: row.neutralMm };
        findings.push(
          humanParameterError(
            "constraint",
            row.path,
            "proportions compatible with the standing person",
            problem + " Kept " + row.name + " at " + row.neutralMm + " mm.",
            row.requestedMm,
          ),
        );
      }
    }
  }
  return {
    parameters: resolveHumanFeatureMeasures(
      parameters,
      pinned || usesJawWidth,
      findings,
      fixed,
      factories,
    ),
    proportions: Object.freeze(
      proportions.map(
        (row: typeof proportions[number]): typeof proportions[number] =>
          Object.freeze(row),
      ),
    ),
  };
}

/** Check the coupled relations once on the achieved shape, before generating any mesh. */
function incompatibility(
  parameters: IAutoMovieHumanParameters,
  trunk: number,
): string | undefined {
  return trunk > 0
    ? checkStandingPose(parameters)
    : "Cervicale must lie above the crotch.";
}

function checkStandingPose(
  parameters: IAutoMovieHumanParameters,
): string | undefined {
  try {
    const sources = humanBodySourcesCreate(humanBodyAnatomyPrepare(parameters));
    humanHeadLandmarksOf(sources.measures, sources.head, sources.headJoints);
    const limbs = sources.limbRest();
    for (const side of ["left", "right"] as const) {
      limbs.arm(side);
      limbs.leg(side);
    }
    return undefined;
  } catch (error) {
    if (error instanceof TypeError || !(error instanceof Error)) throw error;
    return error.message;
  }
}
