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
  const edit = (): IAutoMovieEffectRecipe => (mended ??=
    cloneEffectRecipe(recipe));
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
      burst > 0 ? Math.min(Number.MAX_SAFE_INTEGER, Math.round(burst)) : 0;
    tell(
      ["emission", "burst"],
      burst,
      "a non-negative safe integer burst count",
      `Effect burst ${burst} is invalid; clamped to ${fixed}.`,
    );
    edit().emission.burst = fixed;
  }
  if (rate < 0) {
    tell(
      ["emission", "rate"],
      rate,
      "a finite non-negative emission rate",
      `Effect emission rate ${rate} is invalid; clamped to 0.`,
    );
    edit().emission.rate = 0;
  }
  if (duration < 0) {
    tell(
      ["emission", "duration"],
      duration,
      "a finite non-negative emission duration",
      `Effect emission duration ${duration} is invalid; clamped to 0.`,
    );
    edit().emission.duration = 0;
  }

  const { maxParticles } = recipe.budget;
  if (!Number.isSafeInteger(maxParticles) || maxParticles < 1) {
    const fixed: number =
      maxParticles >= 1
        ? Math.min(Number.MAX_SAFE_INTEGER, Math.round(maxParticles))
        : 1;
    tell(
      ["budget", "maxParticles"],
      maxParticles,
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
          index === 0 || source > fade.points[index - 1]!.source,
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
      fade.points.some(({ output }): boolean => output < 0 || output > 1)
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
          output: Math.min(1, Math.max(0, point.output)),
        })),
      };
    }
  }

  const size: IAutoMovieEffectRecipe["particle"]["size"] = recipe.particle.size;
  let widest = size.end ?? size.max;
  if (size.end !== undefined && size.end < size.max) {
    tell(
      ["particle", "size", "end"],
      size.end,
      "a finite final particle extent at least its maximum initial size",
      `Effect final particle extent ${size.end} is invalid; clamped to ${size.max}.`,
    );
    edit().particle.size.end = size.max;
    widest = size.max;
  }

  const { wind, rise, turbulence } = recipe.motion;
  // Detect overflow in the base velocity even when there is no ballistic spread.
  if (Math.abs(wind.y + rise) === Infinity) {
    const limit: number = Number.MAX_VALUE - Math.abs(wind.y);
    edit().motion.rise = Math.sign(rise) * limit;
    tell(
      ["motion", "rise"],
      rise,
      "a rise that can be added to the vertical wind",
      "The vertical speed overflows. The rise is limited to the remaining range.",
    );
  }
  const lateral: number = Math.max(Math.abs(wind.x), Math.abs(wind.z));
  // The most extreme lateral speed can overflow before spread is added.
  if (lateral + turbulence === Infinity) {
    edit().motion.turbulence = Number.MAX_VALUE - lateral;
    tell(
      ["motion", "turbulence"],
      turbulence,
      "a deviation within the horizontal speed range",
      "The horizontal speed overflows. Turbulence is limited to the remaining range.",
    );
  }
  const motion: IAutoMovieEffectRecipe.IMotion = (mended ?? recipe).motion;
  const ballistic: IAutoMovieEffectRecipe["motion"]["ballistic"] =
    recipe.motion.ballistic;
  if (ballistic !== undefined) {
    if (ballistic.gravity < 0) {
      tell(
        ["motion", "ballistic", "gravity"],
        ballistic.gravity,
        "a finite non-negative gravity",
        `Effect ballistic gravity ${ballistic.gravity} is invalid; clamped to 0.`,
      );
      edit().motion.ballistic!.gravity = 0;
    }
    // The widest stain is the landing extent times the multiplier. Detect product overflow.
    if (ballistic.stainSizeMultiplier !== undefined &&
      (ballistic.stainSizeMultiplier <= 0 ||
        widest * ballistic.stainSizeMultiplier === Infinity)) {
      tell(
        ["motion", "ballistic", "stainSizeMultiplier"],
        ballistic.stainSizeMultiplier <= 0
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
        const speed = axis === "y"
          ? Math.abs(wind.y + motion.rise)
          : Math.abs(wind[axis]) + motion.turbulence;
        // The fastest particle combines this speed with the spread. Detect sum overflow.
        if (spread < 0 || speed + spread === Infinity) {
          tell(
            ["motion", "ballistic", "velocitySpread", axis],
            spread < 0 ? spread : null,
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

/** Deep-copy a plain effect recipe without `structuredClone` overhead. */
export function cloneEffectRecipe(
  recipe: IAutoMovieEffectRecipe,
): IAutoMovieEffectRecipe {
  const { emission, particle, motion, budget } = recipe;
  const { fade } = particle.opacity;
  const { ballistic } = motion;
  return {
    ...recipe,
    emission: { ...emission },
    particle: {
      ...particle,
      lifetime: { ...particle.lifetime },
      size: { ...particle.size },
      opacity: {
        ...particle.opacity,
        ...(fade === undefined
          ? {}
          : {
              fade: {
                ...fade,
                points: fade.points.map((point) => ({ ...point })),
              },
            }),
      },
      ...(particle.turn === undefined ? {} : { turn: { ...particle.turn } }),
    },
    motion: {
      ...motion,
      wind: { x: motion.wind.x, y: motion.wind.y, z: motion.wind.z },
      ...(ballistic === undefined
        ? {}
        : {
            ballistic: {
              ...ballistic,
              ...(ballistic.velocitySpread === undefined
                ? {}
                : {
                    velocitySpread: {
                      x: ballistic.velocitySpread.x,
                      y: ballistic.velocitySpread.y,
                      z: ballistic.velocitySpread.z,
                    },
                  }),
            },
          }),
    },
    budget: { ...budget },
  };
}
