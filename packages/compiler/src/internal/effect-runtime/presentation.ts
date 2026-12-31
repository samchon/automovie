import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotionPhysics,
  IAutoMovieCompilerReader,
  IAutoMovieEffectSample,
  IAutoMovieResult,
  IAutoMovieCompilerMotion,
} from "@automovie/interface";
import { AutoMoviePhysicsEffect, AutoMoviePhysicsFluid } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import { DEFAULT_EFFECT_STEP } from "./DEFAULT_EFFECT_STEP";
import { admitEffectTransport } from "./admitEffectTransport";
import { materializeCompiledEffects } from "./materializeCompiledEffects";

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;
type SampleResult = IAutoMovieResult<
  IAutoMovieEffectSample,
  IAutoMovieCompilerFinding,
  IAutoMovieEffectSample | null
>;

function admit<T>(producer: string, read: () => T): Result<T> {
  try {
    return { success: true, value: read() };
  } catch (error) {
    return motionFailure(
      producer,
      "parameter",
      null,
      "a bound stream within its declared budget",
      error instanceof Error ? error.message : String(error),
    );
  }
}

function stream<T>(
  producer: string,
  prepare: () => (time: number) => T,
  /** Tells what a sample is not that was asked for. */
  doubt?: (time: number, sample: T) => IAutoMovieCompilerFinding | null,
): Result<IAutoMovieCompilerReader<IAutoMovieCompilerMotion.IEffectTime, Result<T>>> {
  return admit(producer, () => {
    const sample = prepare();
    function read({ time }: IAutoMovieCompilerMotion.IEffectTime): Result<T> {
      const taken: Result<T> = admit(producer, () => sample(time));
      const told: IAutoMovieCompilerFinding | null | undefined = taken.success ? doubt?.(time, taken.value) : null;
      return taken.success && told ? { ...taken, warnings: [told] } : taken;
    }
    return { read, batch: (requests: readonly IAutoMovieCompilerMotion.IEffectTime[]) => requests.map(read) };
  });
}

// Only operations are shared. Each call owns its prepared stream and findings.
export const presentation = Object.freeze<IAutoMovieCompilerMotion["physics"]>({
  fluid: ({ feature, domain }) => stream(
    "motion.fluid",
    () => AutoMoviePhysicsFluid.prepare({ feature, domain }),
    (time, { state }) => {
      if (
        feature.mode === "static" || state.step >= AutoMoviePhysicsFluid.stepAt(domain, time)
      )
        return null;
      const { maxSteps } = domain.solver;
      const spent: boolean = state.step >= maxSteps;
      return {
        ...motionFinding(
          "motion.fluid",
          "uncalculated",
          ["time"],
          time,
          `a second that step ${state.step} of fluid "${domain.id}" reaches`,
          spent
            ? `Fluid "${domain.id}" is solved for ${maxSteps} steps, up to second ${state.time}. It stands from there on.`
            : `A depth or a speed of fluid "${domain.id}" outgrows every number behind step ${state.step}, second ${state.time}. It stands from there on.`,
          spent ? "Give the solver more steps, or longer ones." : "Give it smaller flows, deeper cells or shorter steps.",
        ),
        severity: "warning",
      };
    },
  ),
  effects: materializeCompiledEffects,
  effect: (input) => {
    const effect = structuredClone(input);
    const findings: IAutoMovieCompilerFinding[] = [];
    if (effect.fixedStepDuration <= 0) {
      findings.push(
        motionFinding(
          "motion.effect",
          "parameter",
          ["fixedStepDuration"],
          effect.fixedStepDuration,
          "a finite step above zero",
          `Effect "${effect.id}" states fixedStepDuration ${effect.fixedStepDuration}; using ${DEFAULT_EFFECT_STEP} s.`,
          "Provide a finite step above zero.",
        ),
      );
      effect.fixedStepDuration = DEFAULT_EFFECT_STEP;
    }
    const admitted: admitEffectTransport.IResult = admitEffectTransport(
      effect.recipe,
      "motion.effect",
      ["recipe"],
    );
    findings.push(...admitted.findings);
    effect.recipe = admitted.recipe;

    let overflow: number | null = null;
    const sample = AutoMoviePhysicsEffect.prepare(effect, (stop: number): void => {
      overflow = stop;
    });
    function read({ time }: IAutoMovieCompilerMotion.IEffectTime): SampleResult {
      overflow = null;
      const value: IAutoMovieEffectSample = sample(time);
      if (overflow !== null) {
        return {
          success: false,
          value,
          errors: [
            motionFinding(
              "motion.effect",
              "range",
              ["time"],
              time,
              "a particle count within safe integer range",
              `Effect "${effect.id}" reaches particle count ${overflow}, above the safe integer bound; returning representable particles.`,
              "Reduce the emission rate, burst, or active duration.",
            ),
          ],
        };
      }
      return { success: true, value };
    }
    const reader: IAutoMovieCompilerMotionPhysics.IEffectReader = {
      maxParticles: effect.recipe.budget.maxParticles,
      capacity: sample.capacity,
      read,
      batch: (requests: readonly IAutoMovieCompilerMotion.IEffectTime[]) => requests.map(read),
    };
    return findings.length > 0
      ? { success: false, value: reader, errors: findings }
      : { success: true, value: reader };
  },
});
