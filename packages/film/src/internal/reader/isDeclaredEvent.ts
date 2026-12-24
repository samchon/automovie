import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/** Whether an event of a production is one that its shot declares, and not one that its motion has of itself. */
export function isDeclaredEvent(
  { action, cue, interaction, footfall, staged, act }: Pick<
    IAutoMovieCompilerFilm.IEvent, "action" | "cue" | "interaction" | "footfall" | "staged" | "act">,
): boolean {
  return !action && !cue && !interaction && !footfall && !staged && !act;
}
