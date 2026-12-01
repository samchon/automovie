import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePrepareChainConstants,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { placePreparedBone } from "../../perform/internal/placePreparedBone";
import { readPreparedVector } from "../../perform/internal/readPreparedVector";
import type { IHumanLimbTravel } from "./IHumanLimbTravel";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { measureHumanLimbAim } from "./measureHumanLimbAim";
import { rangeHumanElbow } from "./rangeHumanElbow";
import { rangeHumanShoulder } from "./rangeHumanShoulder";
import { travelHumanCurve } from "./travelHumanCurve";
import { travelHumanInput } from "./travelHumanInput";

/*
 * How far a limb's bones can move over a span while the evaluator closes the
 * limb on its track, from its root's travel: the hand's is its goal's, and the
 * two bones' follow from the ranges of the triangle's angles, of the line's
 * direction, of the swivel and of the twist.
 *
 * The aim is the shortest arc from the bent chain's line onto the target's, so
 * it turns no faster than the lines do over the cosine of half its angle. No
 * source derives this bound for a closed limb; the repository's own argument
 * for it is that shortest arc's angular velocity, `(n x n') + tan(a / 2) |n'|`
 * along the line. The joint ranges the closing clamps to are not part of the
 * bound: `certifyHumanLimb` reads each instant as the evaluator shows it.
 *
 * A limb under a weight, one held on another bone and one whose line may reach
 * its root are not bounded.
 */
export function travelHumanLimb(
  span: IHumanTravelSpan,
  track: IAutoMovieMotionHumanPreparedLimb,
  root: IHumanTravel,
): IHumanLimbTravel {
  const chain: IAutoMoviePrepareChainConstants.IConstants =
    span.body.chains[track.limb]!;
  const unbounded: IHumanTravel = { place: Infinity, turn: Infinity };
  const input: IHumanTravel = travelHumanInput(span, track.input);
  const held: number = AutoMovieEngineVector3.length(
    readPreparedVector(track.position, span.from),
  );
  const path: number = travelHumanCurve(track.position, span.from, span.to);
  const end: IHumanTravel = {
    place:
      path + input.place + (input.turn === 0 ? 0 : input.turn * (held + path)),
    turn: travelHumanCurve(track.rotation, span.from, span.to) + input.turn,
  };
  const shoulder: IAutoMovieRigidTransform = placePreparedBone(
    span.body,
    span.posture,
    chain.chain.upper,
  );
  const wrist: IAutoMovieRigidTransform = placePreparedBone(
    span.body,
    span.posture,
    chain.chain.effector,
  );
  const length: number = AutoMovieEngineVector3.distance(
    shoulder.position,
    wrist.position,
  );
  const moved: number = root.place + end.place;
  if (
    track.weight !== undefined ||
    track.mask !== undefined ||
    track.on !== undefined ||
    !(moved < length)
  )
    return { upper: unbounded, lower: unbounded, end: unbounded };
  const first: number = AutoMovieEngineVector3.length(chain.lowerOffset);
  const second: number = AutoMovieEngineVector3.length(chain.effectorOffset);
  const near: number = Math.max(length - moved, Math.abs(first - second));
  const far: number = Math.min(length + moved, first + second);
  const bent: number = rangeHumanShoulder(first, second, near, far);
  const line: number = Math.asin(moved / length) + root.turn + bent;
  const aimed: number =
    measureHumanLimbAim(span.body, span.posture, track.limb) + line;
  if (!(aimed < Math.PI))
    return { upper: unbounded, lower: unbounded, end: unbounded };
  const upper: number =
    root.turn +
    line / Math.cos(aimed / 2) +
    travelHumanCurve(track.swivel, span.from, span.to) +
    2 * bent;
  return {
    upper: { place: root.place, turn: upper },
    lower: {
      place: root.place + first * upper,
      turn:
        upper +
        rangeHumanElbow(first, second, near, far) +
        travelHumanCurve(track.twist, span.from, span.to),
    },
    end,
  };
}
