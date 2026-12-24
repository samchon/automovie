import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerReader,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";
import { AutoMoviePhysicsFluid } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { motionFinding } from "../motion/motionFinding";
import { admitEffectTransport } from "./admitEffectTransport";
import { materializeCompiledEffects } from "./materializeCompiledEffects";
import { prepareEffectSample } from "./prepareEffectSample";

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;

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
  effects: (input) => admit("motion.effects", () => materializeCompiledEffects(input)),
  effect: (input) => stream("motion.effect", () => {
    const effect = structuredClone(input);
    const { fixedStepDuration, recipe } = effect;
    if (fixedStepDuration <= 0
        || !Number.isSafeInteger(recipe.budget.maxParticles) || recipe.budget.maxParticles <= 0
        || !Number.isSafeInteger(recipe.emission.burst) || recipe.emission.burst < 0)
      throw new RangeError("Invalid effect clock or particle budget.");
    admitEffectTransport(recipe);
    return prepareEffectSample(effect);
  }),
};
