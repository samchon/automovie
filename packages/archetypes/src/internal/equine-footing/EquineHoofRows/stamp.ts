import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../../animals/AutoMovieArchetypeEquineComfortCue";
import type { IPrepared, IGoal } from "../../equine-body-placement/EquineBodyPose";
import type { IState, IPlan } from "../EquineStanceRows";
import * as EquineStanceSupport from "../EquineStanceSupport";

import { LOAD } from "./LOAD";

/**
 * A stamp of one hoof.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The stamp.
 * Returns: Its plan, returning to the start.
 */
export function stamp<Id extends string, D extends string>(
  body: IPrepared<Id, D>,
  start: IState,
  cue: AutoMovieArchetypeEquineComfortCue.IStamp,
): IPlan {
  const loaded: AutoMovieArchetypeFrame.IMotion = EquineStanceSupport.moved(
    start.trunk,
    EquineStanceSupport.transfer(body, start, cue.limb),
  );
  const place: IAutoMovieVector3 = start.anchors[cue.limb];
  const raised: IAutoMovieVector3 = AutoMovieEngineVector3.add(place, {
    x: 0,
    y: STAMP,
    z: 0,
  });
  const lifting: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(place, raised);
  const load: ReturnType<typeof EquineStanceSupport.prepareBlend> =
    EquineStanceSupport.prepareBlend(start.trunk, loaded);
  const time: number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(LOAD);
  return {
    cue,
    start,
    end: start,
    keys: [LOAD, 1],
    events: [
      { label: `${cue.limb}Off`, entry: true, time },
      { label: `${cue.limb}On`, entry: false, time },
    ],
    goal: (share: number): IGoal =>
      share <= LOAD
        ? {
            trunk: load(share / LOAD),
            limbs: EquineStanceSupport.placed(start.anchors),
          }
        : {
            trunk: loaded,
            limbs: {
              ...EquineStanceSupport.placed(start.anchors),
              [cue.limb]: {
                kind: "placed",
                anchor: lifting((share - LOAD) / (1 - LOAD)),
                fold: 0,
              },
            },
          },
  };
}

/*
 * A stamp's lift, metres: authored.
 */
const STAMP: number = 0.12;
