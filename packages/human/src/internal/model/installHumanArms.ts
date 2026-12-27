import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { drawHumanArms } from "../profile-loft/limb/drawHumanArms";

/**
 * Reuse the two arm sketches across edits outside their tapes and joints.
 * Each drawing carries its findings, which the body interleaves with those
 * of the legs. Only the calling surface retains the current query context.
 */
export function installHumanArms(
  registry: IAutoMovieCompilerRegistry,
): (current: IAutoMovieCompilerQueryContext) => drawHumanArms.Read {
  const arms = registry.register<
    Parameters<typeof drawHumanArms>[0],
    ReturnType<typeof drawHumanArms>,
    IAutoMovieModelReader.Finding
  >({
    name: "human.armSketches",
    execute: (_current, { input }) => ({
      success: true,
      value: drawHumanArms(input),
    }),
  });
  return (current) => (input) => {
    const result = arms(current, { input });
    if (!result.success)
      throw new RangeError(result.errors.map(({ reason }) => reason).join("; "));
    return result.value;
  };
}
