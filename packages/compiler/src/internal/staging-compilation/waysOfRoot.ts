import type { IPlayedWay } from "./IPlayedWay";
import type { ITimed } from "./ITimed";

/** The declared ways that the root of a body follows. */
export function waysOfRoot(
  { ways }: Pick<ITimed, "ways">,
  body: number,
): readonly IPlayedWay[] {
  return ways.filter(
    ({ way: { frame } }) => frame.type === "fixed" && frame.body === body && frame.link === 0,
  );
}
