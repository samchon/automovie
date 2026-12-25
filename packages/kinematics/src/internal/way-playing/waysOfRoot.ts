import type { ITimed } from "../leg-solving/ITimed";
import type { IPlayedWay } from "./IPlayedWay";
import { rigidFrameLink } from "./rigidFrameLink";

/** The declared ways that the root of a body follows, including derived frames riding rigidly on link 0. */
export function waysOfRoot(
  { ways, schedule }: Pick<ITimed, "ways"> & Partial<Pick<ITimed, "schedule">>,
  body: number,
): readonly IPlayedWay[] {
  return ways.filter(({ way: { frame }, interval }) => {
    const link = rigidFrameLink(frame, schedule?.seconds, interval.start);
    return link !== null && link.body === body && link.link === 0;
  });
}
