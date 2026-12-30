import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { placeHumanMouthTeeth } from "../head/mouth/placeHumanMouthTeeth";

/** Fit the entire bite, retaining only the central teeth that set the jaw's range. */
export function installHumanJawIncisors(
  registry: IAutoMovieCompilerRegistry,
): (context: IAutoMovieCompilerQueryContext) => installHumanJawIncisors.Read {
  const incisors = registry.register<
    Parameters<typeof placeHumanMouthTeeth>[0],
    {
      readonly teeth: ReturnType<typeof placeHumanMouthTeeth>["teeth"];
      readonly notes: readonly IAutoMovieConstructionDiagnostic[];
    },
    IAutoMovieModelReader.Finding
  >({
    name: "human.jawIncisors",
    frozen: true,
    execute: (_context, { input }) => {
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const { teeth } = placeHumanMouthTeeth(input, notes);
      return {
        success: true,
        value: { teeth: teeth.filter(({ name }) => name.endsWith(".centralIncisor")), notes },
      };
    },
  });
  return (context) => (input, notes) => {
    const result = incisors(context, { input });
    if (!result.success)
      throw new RangeError(result.errors.map(({ reason }) => reason).join("; "));
    notes.push(...result.value.notes);
    return result.value;
  };
}

export namespace installHumanJawIncisors {
  /** The teeth behind these lips after clearance, with findings from both arches. */
  export type Read = (
    input: Parameters<typeof placeHumanMouthTeeth>[0],
    notes: IAutoMovieConstructionDiagnostic[],
  ) => Pick<ReturnType<typeof placeHumanMouthTeeth>, "teeth">;
}
