import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerReader,
  IAutoMovieEffectSample,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";
import { AutoMoviePhysicsFluid } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import { ASSUMED_TOLERANCE } from "../staged-answers/ASSUMED_TOLERANCE";
import { admitEffectTransport } from "./admitEffectTransport";
import { materializeCompiledEffects } from "./materializeCompiledEffects";
import { prepareEffectSample } from "./prepareEffectSample";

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
): Result<IAutoMovieCompilerReader<Motion.IEffectTime, Result<T>>> {
  return admit(producer, () => {
    const sample = prepare();
    function read({ time }: Motion.IEffectTime): Result<T> {
      const taken: Result<T> = admit(producer, () => sample(time));
      const told: IAutoMovieCompilerFinding | null | undefined = taken.success ? doubt?.(time, taken.value) : null;
      return taken.success && told ? { ...taken, warnings: [told] } : taken;
    }
    return { read, batch: (requests: readonly Motion.IEffectTime[]) => requests.map(read) };
  });
}

export const presentation: Pick<Motion["physics"], "fluid" | "effects" | "effect"> = {
  fluid: ({ feature, domain }) => stream(
    "motion.fluid",
    () => AutoMoviePhysicsFluid.prepare({ feature, domain }),
    (time, { state }) => {
      if (feature.mode === "static" || state.step >= AutoMoviePhysicsFluid.stepAt(domain, time)) return null;
      const { maxSteps } = domain.solver;
      const spent: boolean = state.step >= maxSteps;
      return {
        ...motionFinding(
          "motion.fluid",
          "uncalculated",
          ["time"],
          Number.isFinite(time) ? time : null,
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
    if (!(effect.fixedStepDuration > 0 && effect.fixedStepDuration < Infinity)) {
      findings.push(
        motionFinding(
          "motion.effect",
          "parameter",
          ["fixedStepDuration"],
          Number.isFinite(effect.fixedStepDuration) ? effect.fixedStepDuration : null,
          "a finite step above zero",
          `Effect "${effect.id}" states fixedStepDuration ${effect.fixedStepDuration}; using ${ASSUMED_TOLERANCE.time} s.`,
          "Provide a finite step above zero.",
        ),
      );
      effect.fixedStepDuration = ASSUMED_TOLERANCE.time;
    }
    const admitted: admitEffectTransport.IResult = admitEffectTransport(
      effect.recipe,
      "motion.effect",
      ["recipe"],
    );
    findings.push(...admitted.findings);
    effect.recipe = admitted.recipe;

    let overflow: number | null = null;
    const sample = prepareEffectSample(effect, (stop: number): void => {
      overflow = stop;
    });
    function read({ time }: Motion.IEffectTime): SampleResult {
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
              Number.isFinite(time) ? time : null,
              "a particle count within safe integer range",
              `Effect "${effect.id}" reaches particle count ${overflow}, above the safe integer bound; returning representable particles.`,
              "Reduce the emission rate, burst, or active duration.",
            ),
          ],
        };
      }
      return { success: true, value };
    }
    const reader: IAutoMovieCompilerReader<Motion.IEffectTime, SampleResult> = {
      read,
      batch: (requests: readonly Motion.IEffectTime[]) => requests.map(read),
    };
    return findings.length > 0
      ? { success: false, value: reader, errors: findings }
      : { success: true, value: reader };
  },
};
