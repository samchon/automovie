import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { chainCurves } from "../curve-writing/chainCurves";
import { fitCurve } from "../curve-writing/fitCurve";
import { bendsOf } from "../frame-owners/bendsOf";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { massOver } from "./massOver";

/** Write the way on which the bodies of a group already move their common mass. */
export function wayOfMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases }: IMassGroup,
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const { staging } = timed;
  const curves: IAutoMovieStagedCurve[] = [];
  for (const { interval, bodies } of phases) {
    const read: ReturnType<typeof massOver> = massOver(timed, pieces, bodies);
    const curve: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitCurve({
      kind: "place",
      seconds: secondsWithin(interval, bendsOf(staging, pieces, bodies)),
      read: (second, side) => {
        const state: IAutoMovieStagingResult<IMassState> = read(second, side);
        if (!state.success) return state;
        const { centre, velocity } = state.value;
        return {
          success: true,
          value: {
            values: Float64Array.of(centre.x, centre.y, centre.z),
            rates: Float64Array.of(velocity.x, velocity.y, velocity.z),
          },
        };
      },
      tolerance: staging.staging.tolerance.distance,
      name: `The mass of ${staging.bodies[body]!.id}`,
      tell: timed.passes.tell,
    });
    if (!curve.success) return curve;
    curves.push(curve.value);
  }
  return { success: true, value: chainCurves(curves) };
}
