import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingValue } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { jointKept } from "./jointKept";

/**
 * What a vessel holds becomes less by a share of its room in some seconds, and stays so: the act
 * `<vessel> runs out`. A negative share fills it.
 */
export function runsOut(vessel: string, from: IAutoMovieInstantReference, seconds: number, share: number): readonly IAutoMovieStagingGroup[] {
  const holds = (less: number): readonly [IAutoMovieStagingValue] => [{ of: "filling", value: -less }];
  return [
    AutoMovieMotionPosture.play({ id: `${vessel} runs out`, location: here(), from, body: vessel, pace: { type: "eased" }, keys: [{ when: 0, values: holds(0) }, { when: seconds, values: holds(share) }] }),
    jointKept(vessel, "filling", -share, { from: at(`${vessel} runs out/end`) }),
  ];
}
