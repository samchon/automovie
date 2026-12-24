import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsMassMovement } from "@automovie/kinematics";

import type { IMassGroup } from "./IMassGroup";
import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { bendsOf } from "./bendsOf";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { fitCurve } from "./fitCurve";
import { frameMotion } from "./frameMotion";
import { holdOf } from "./holdOf";
import { secondsWithin } from "./secondsWithin";

/**
 * Tell where a relation between two groups passes its force, and what it can pass.
 *
 * It passes a moment only when no turn of it is open. The least load that both sites state is
 * all that it bears.
 */
export function joinHold(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { relation, a, b, interval }: IMassGroup.IHold,
): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IHold> {
  const { staging } = timed;
  const frames: readonly IAutoMovieResolvedFrame[] = staging.statements[relation]!.frames.slice(
    0,
    2,
  );
  const at: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitCurve({
    kind: "place",
    seconds: secondsWithin(
      interval,
      bendsOf(staging, pieces, bodiesOfFrame(frames[0]!)),
    ),
    read: (second, side) => {
      const moving: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        timed,
        pieces,
        [frames[0]!],
        second,
        side,
      );
      if (!moving.success) return moving;
      const { at: { position }, velocity: { linear } } = moving.value[0]!;
      return {
        success: true,
        value: {
          values: Float64Array.of(position.x, position.y, position.z),
          rates: Float64Array.of(linear.x, linear.y, linear.z),
        },
      };
    },
    tolerance: staging.staging.tolerance.distance,
    name: "The place of a hold",
    tell: timed.passes.tell,
  });
  if (!at.success) return at;
  const hold: ReturnType<typeof holdOf> = holdOf(staging, relation);
  const loads: readonly number[] = frames.flatMap((frame) =>
    frame.type === "fixed" && frame.body !== -1 && frame.site !== -1
      ? (staging.bodies[frame.body]!.rig.rig.sites?.[frame.site]?.load ?? [])
      : [],
  );
  return {
    success: true,
    value: {
      relation,
      a,
      b,
      interval,
      at: at.value,
      turns: ([hold.turnX, hold.turnY, hold.turnZ] as const).every(
        (turn) => turn?.type !== "open",
      ),
      most: loads.length === 0 ? null : Math.min(...loads),
    },
  };
}
