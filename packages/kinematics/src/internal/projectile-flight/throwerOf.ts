import type { IAutoMoviePerformanceReader as Reader, IAutoMovieProficiency } from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IThrower } from "./IThrower";

/** The seed of a performer and the skill they have in the program of one action. */
export function throwerOf(
  { performers }: Pick<IPerformanceSnapshot, "performers">,
  { performer, program }: Pick<Reader.IAction, "performer" | "program">,
): IThrower {
  const actor: IPerformanceSnapshot["performers"][number] | undefined = performers.find(({ id }) => id === performer);
  const skills: Readonly<Record<string, IAutoMovieProficiency | undefined>> | undefined = actor?.profile?.skills;
  return { seed: actor?.seed, skill: skills?.[program] ?? actor?.profile?.proficiency };
}
