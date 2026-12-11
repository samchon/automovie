import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { UP } from "../../../reference-frames/UP";
import type { IAdvance } from "./IAdvance";
import type { ITrajectory } from "./ITrajectory";
import { prepareBracedAdvance } from "./prepareBracedAdvance";
import { refuse } from "./refuse";

/**
 * Resolve the same lift, touchdown and stationary windows for prop and body.
 */
export function trajectory(
  start: IAutoMovieRigidTransform,
  props: IAutoMovieMotionHumanAidWalk,
): ITrajectory {
  const first: IAutoMovieMotionHumanAidWalk.IStation | undefined =
    props.stations[0];
  if (first === undefined)
    return refuse("stations", 0, "an aided route needs at least one station");
  const ready: number = first.duration / 4;
  const walker: boolean = props.kind === "walker";
  let t: number = ready;
  let old: IAutoMovieRigidTransform = start;
  const moves: IAdvance[] = [];
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  for (const [index, station] of props.stations.entries()) {
    const heading: number = station.turn ?? 0;
    if (station.duration <= 0)
      return refuse("stations", index, "the station time must be positive");
    const duration: number = station.duration / (walker ? 3 : 2);
    // The aid moves rigidly with the walker: displaced by the station and
    // turned about the entry station (`origin`), or about its own staged
    // frame when none is given: p' = p + d + (R - I)(p - origin).
    const turn: IAutoMovieQuaternion = about(heading);
    const pivot: IAutoMovieVector3 = props.origin ?? start.position;
    const pose: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(pivot, {
          x: station.x,
          y: 0,
          z: station.z,
        }),
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(start.position, pivot),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(turn, start.rotation),
    };
    const parked: number = t + station.duration;
    const pause: number = AutoMovieMotionHumanRefusal.Bound.within(
      "pause",
      station.pause ?? 0,
      0,
      Number.MAX_VALUE,
      "s",
    );
    const next: number = parked + pause;
    if (pause > 0 && next <= parked)
      return refuse("pause", pause, "the hold must advance the route clock");
    const axis: string = `stations[${index}].brace`;
    const advance: number = station.brace === undefined
      ? duration * (walker ? 1 : 2 / 3)
      : AutoMovieMotionHumanRefusal.Bound.within(
          `${axis}.advance`, station.brace.advance, 0, station.duration, "s", "both",
        );
    const planted: number = t + advance;
    moves.push({
      start: t,
      end: planted,
      floor: [old, pose],
      ...(station.brace === undefined ? {} : {
        brace: prepareBracedAdvance(station.brace, axis, planted, parked),
      }),
      pause: pause === 0 ? undefined : { start: parked, end: next },
    });
    old = pose;
    t = next;
  }
  return { ready, moves };
}
