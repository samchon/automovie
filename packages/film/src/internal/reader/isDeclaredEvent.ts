import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/** Whether an event of a production is one that its shot declares, and not one that its motion has of itself. */
export function isDeclaredEvent(
  { action, cue, interaction, footfall, staged }: Pick<
    IAutoMovieCompilerFilm.IEvent, "action" | "cue" | "interaction" | "footfall" | "staged">,
): boolean {
  return !action && !cue && !interaction && !footfall && !staged;
}
