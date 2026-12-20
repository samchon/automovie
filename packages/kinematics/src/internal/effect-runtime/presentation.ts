import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerReader,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMoviePhysicsFluid } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { admitEffectTransport } from "./admitEffectTransport";
import { materializeCompiledEffects } from "./materializeCompiledEffects";
import { prepareEffectSample } from "./prepareEffectSample";

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;

function admit<T>(producer: string, read: () => T): Result<T> {
  try {
    return { success: true, value: read() };
  } catch (error) {
    return motionFailure(producer, "parameter", null, "a bound stream within its declared budget",
      error instanceof Error ? error.message : String(error));
  }
}

function stream<T>(
  producer: string,
  prepare: () => (time: number, cameraDistance?: number) => T,
): Result<IAutoMovieCompilerReader<Motion.IEffectTime, Result<T>>> {
  return admit(producer, () => {
    const sample = prepare();
    function read({ time, cameraDistance }: Motion.IEffectTime): Result<T> {
      return admit(producer, () => {
        if (!Number.isFinite(time) || (cameraDistance !== undefined &&
            !(Number.isFinite(cameraDistance) && cameraDistance >= 0)))
          throw new RangeError("Expected a finite time and nonnegative camera distance.");
        return sample(time, cameraDistance);
      });
    }
    return { read, batch: (requests: readonly Motion.IEffectTime[]) => requests.map(read) };
  });
}

export const presentation: Pick<Motion, "water" | "effects" | "effect"> = {
  water: (input) => stream("motion.water", () => AutoMoviePhysicsFluid.prepare(input)),
  effects: (input) => admit("motion.effects", () => materializeCompiledEffects(input)),
  effect: (input) => stream("motion.effect", () => {
    const effect = structuredClone(input);
    const { fixedStepDuration, recipe } = effect;
    if (!(Number.isFinite(fixedStepDuration) && fixedStepDuration > 0 &&
        Number.isSafeInteger(recipe.budget.maxParticles) && recipe.budget.maxParticles > 0 &&
        Number.isSafeInteger(recipe.emission.burst) && recipe.emission.burst >= 0))
      throw new RangeError("Invalid effect clock or particle budget.");
    admitEffectTransport(recipe);
    return prepareEffectSample(effect);
  }),
};
