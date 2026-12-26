import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieDrivenCurve,
  IAutoMovieEffectRecipe,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";

/**
 * Admit and mend the transport and budget parameters of an effect recipe by least change.
 *
 * No size or speed is too great as long as it is finite. Out-of-range values are clamped or
 * replaced by their nearest valid form and reported beside the playable recipe instead of
 * refusing the stream.
 */
export function admitEffectTransport(
  recipe: IAutoMovieEffectRecipe,
  producer: string = "motion.effect",
  prefix: readonly (string | number)[] = [],
): admitEffectTransport.IResult {
  const findings: IAutoMovieCompilerFinding[] = [];
  let mended: IAutoMovieEffectRecipe | null = null;
  const edit = (): IAutoMovieEffectRecipe => (mended ??= structuredClone(recipe));
  const tell = (
    segments: readonly (string | number)[],
    value: IAutoMovieCompilerRegistry.IRelative<string>["value"],
    expected: string,
    reason: string,
  ): void => {
    findings.push(
      motionFinding(
        producer,
        "parameter",
        [...prefix, ...segments],
        value,
        expected,
        reason,
        `Provide ${expected}.`,
      ),
    );
  };

  const { burst, rate, duration } = recipe.emission;
  if (!Number.isSafeInteger(burst) || burst < 0) {
    const fixed: number =
      Number.isFinite(burst) && burst > 0
        ? Math.min(Number.MAX_SAFE_INTEGER, Math.round(burst))
        : 0;
    tell(
      ["emission", "burst"],
      Number.isFinite(burst) ? burst : null,
      "a non-negative safe integer burst count",
      `Effect burst ${burst} is invalid; clamped to ${fixed}.`,
    );
    edit().emission.burst = fixed;
  }
  if (!(rate >= 0 && rate < Infinity)) {
    tell(
      ["emission", "rate"],
      Number.isFinite(rate) ? rate : null,
      "a finite non-negative emission rate",
      `Effect emission rate ${rate} is invalid; clamped to 0.`,
    );
    edit().emission.rate = 0;
  }
  if (!(duration >= 0 && duration < Infinity)) {
    tell(
      ["emission", "duration"],
      Number.isFinite(duration) ? duration : null,
      "a finite non-negative emission duration",
      `Effect emission duration ${duration} is invalid; clamped to 0.`,
    );
    edit().emission.duration = 0;
  }

  const { maxParticles } = recipe.budget;
  if (!Number.isSafeInteger(maxParticles) || maxParticles < 1) {
    const fixed: number =
      Number.isFinite(maxParticles) && maxParticles >= 1
        ? Math.min(Number.MAX_SAFE_INTEGER, Math.round(maxParticles))
        : 1;
    tell(
      ["budget", "maxParticles"],
      Number.isFinite(maxParticles) ? maxParticles : null,
      "a positive safe integer particle budget",
      `Effect particle budget ${maxParticles} is invalid; clamped to ${fixed}.`,
    );
    edit().budget.maxParticles = fixed;
  }

  const fade: IAutoMovieDrivenCurve | undefined = recipe.particle.opacity.fade;
  if (fade !== undefined) {
    const ordered: boolean =
      fade.points.length > 0 &&
      fade.points.every(
        ({ source }, index: number): boolean =>
          Number.isFinite(source) &&
          (index === 0 || source > fade.points[index - 1]!.source),
      );
    if (!ordered) {
      tell(
        ["particle", "opacity", "fade"],
        null,
        "a non-empty fade curve with strictly increasing finite inputs",
        "Effect opacity fade is empty or out of order; using the default half-sine fade.",
      );
      delete edit().particle.opacity.fade;
    } else if (
      fade.points.some(({ output }): boolean => !(output >= 0 && output <= 1))
    ) {
      tell(
        ["particle", "opacity", "fade"],
        null,
        "fade curve outputs between 0 and 1",
        "Effect opacity fade has outputs outside [0, 1]; clamped to [0, 1].",
      );
      edit().particle.opacity.fade = {
        ...fade,
        points: fade.points.map((point) => ({
          ...point,
          output: Number.isFinite(point.output)
            ? Math.min(1, Math.max(0, point.output))
            : 0,
        })),
      };
    }
  }

  const size: IAutoMovieEffectRecipe["particle"]["size"] = recipe.particle.size;
  if (size.end !== undefined && !(size.end >= size.max && size.end < Infinity)) {
    tell(
      ["particle", "size", "end"],
      Number.isFinite(size.end) ? size.end : null,
      "a finite final particle extent at least its maximum initial size",
      `Effect final particle extent ${size.end} is invalid; clamped to ${size.max}.`,
    );
    edit().particle.size.end = size.max;
  }

  const ballistic: IAutoMovieEffectRecipe["motion"]["ballistic"] =
    recipe.motion.ballistic;
  if (ballistic !== undefined) {
    if (!(ballistic.gravity >= 0 && ballistic.gravity < Infinity)) {
      tell(
        ["motion", "ballistic", "gravity"],
        Number.isFinite(ballistic.gravity) ? ballistic.gravity : null,
        "a finite non-negative gravity",
        `Effect ballistic gravity ${ballistic.gravity} is invalid; clamped to 0.`,
      );
      edit().motion.ballistic!.gravity = 0;
    }
    if (
      ballistic.stainSizeMultiplier !== undefined &&
      !(
        ballistic.stainSizeMultiplier > 0 &&
        ballistic.stainSizeMultiplier < Infinity
      )
    ) {
      tell(
        ["motion", "ballistic", "stainSizeMultiplier"],
        Number.isFinite(ballistic.stainSizeMultiplier)
          ? ballistic.stainSizeMultiplier
          : null,
        "a finite positive stain size multiplier",
        `Effect stain size multiplier ${ballistic.stainSizeMultiplier} is invalid; set to 1.`,
      );
      edit().motion.ballistic!.stainSizeMultiplier = 1;
    }
    if (ballistic.velocitySpread !== undefined) {
      for (const axis of ["x", "y", "z"] as const) {
        const spread: number = ballistic.velocitySpread[axis];
        if (!(spread >= 0 && spread < Infinity)) {
          tell(
            ["motion", "ballistic", "velocitySpread", axis],
            Number.isFinite(spread) ? spread : null,
            "a finite non-negative velocity spread",
            `Effect ballistic velocitySpread.${axis} ${spread} is invalid; clamped to 0.`,
          );
          edit().motion.ballistic!.velocitySpread![axis] = 0;
        }
      }
    }
  }

  return { recipe: mended ?? recipe, findings };
}

export namespace admitEffectTransport {
  /** A recipe mended by least change alongside any findings raised. */
  export interface IResult {
    readonly recipe: IAutoMovieEffectRecipe;
    readonly findings: readonly IAutoMovieCompilerFinding[];
  }
}
