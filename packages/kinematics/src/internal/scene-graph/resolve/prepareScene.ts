import type {
  IAutoMovieResolveInput,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { constraintResult } from "../../rig/constraintResult";
import { bindScene } from "./bindScene";

export function prepareScene(
  input: Omit<IAutoMovieResolveInput, "seconds">,
): ReturnType<Motion["query"]["prepareScene"]> {
  return constraintResult("$input", () => {
    const resolve = bindScene(structuredClone(input));
    function read(time: number) {
      return constraintResult("$input.seconds", () => {
        if (!Number.isFinite(time))
          throw new RangeError("Expected a finite scene time.");
        return resolve(time);
      });
    }
    return { read, batch: (times: readonly number[]) => times.map(read) };
  });
}
