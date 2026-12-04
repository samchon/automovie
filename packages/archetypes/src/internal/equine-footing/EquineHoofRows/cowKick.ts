import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IPrepared, IGoal } from "../../equine-body-placement/EquineBodyPose";
import type { IState, IPlan } from "../EquineStanceRows";
import * as EquineStanceSupport from "../EquineStanceSupport";

import { LOAD } from "./LOAD";

/**
 * A cow-kick of one hind hoof at an insect.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The cow-kick.
 * Returns: Its plan, returning to the start.
 */
export function cowKick<Id extends string, D extends string>(
  body: IPrepared<Id, D>,
  start: IState,
  cue: AutoMovieArchetypeEquineComfortCue.ICowKick,
): IPlan {
  const limb: AutoMovieArchetypeQuadrupedBody.Limb = `${cue.side}Hind`;
  const loaded: AutoMovieArchetypeFrame.IMotion = EquineStanceSupport.moved(
    start.trunk,
    EquineStanceSupport.transfer(body, start, limb),
  );
  const chain: readonly IAutoMovieVector3[] = body.chain(limb, loaded, {
    kind: "placed",
    anchor: start.anchors[limb],
    fold: 0,
  });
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
      { label: `${limb}Off`, entry: true, time },
      { label: `${limb}On`, entry: false, time },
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
              [limb]: EquineStanceSupport.folded(
                chain,
                COW_KICK,
                (share - LOAD) / (1 - LOAD),
              ),
            },
          },
  };
}

/*
 * A cow-kick's joint turns, degrees, hip first, negative swinging the hoof
 * forward: an authored pose.
 */
const COW_KICK: readonly [number, number, number, number] = [-45, 30, -60, 30];
