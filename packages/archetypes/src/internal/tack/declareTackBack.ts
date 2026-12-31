import { scaled } from "../authored-measures/scaled";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import type { ITackForm } from "./ITackForm";

/**
 * The site `saddle` that all tack is placed from: the top of the back where a
 * saddle's middle lies, `+Y` up. A line straight up from the barrel's axis
 * leaves the trunk there.
 *
 * @param saddleBehind How far it lies behind the end of the trunk, metres.
 */
export function declareTackBack(
  saddleBehind: number,
): Required<Pick<ITackForm, "sites">> {
  return {
    sites: [
      {
        id: "saddle",
        at: {
          part: "trunk",
          cast: {
            from: { part: "trunk", align: { y: "max" } },
            toward: { x: 0, y: 1, z: 0 },
            stop: "exit",
          },
          ...UPRIGHT,
          offset: { z: scaled<never>(-1, saddleBehind) },
        },
      },
    ],
  };
}
