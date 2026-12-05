import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import { alongEquineStanceSupport } from "./alongEquineStanceSupport";
import { movedEquineStanceSupport } from "./movedEquineStanceSupport";
import { placedEquineStanceSupport } from "./placedEquineStanceSupport";
import { prepareArcEquineStanceSupport } from "./prepareArcEquineStanceSupport";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";
import { transferEquineStanceSupport } from "./transferEquineStanceSupport";

import { EQUINE_HOOF_ROWS_LOAD } from "./EQUINE_HOOF_ROWS_LOAD";

/*
 * The comfort rows that move one hoof: pawing, stamping and the cow-kick.
 *
 * Each first moves the weight inside the other three hooves
 * (`EquineStanceSupport.transfer`) and only then moves its hoof; every row
 * returns to its start through its exit. Pawing scrapes the hoof back along the
 * floor once per stroke, so it meets the floor in each; a stamp strikes the
 * hoof back on its own place; a cow-kick swings the hind hoof forward toward
 * the belly at an insect (Przewalski's horse ethogram, BMC Zoology 2022, Table
 * 3). The amplitudes are authored.
 */
/**
 * Pawing with a fore hoof.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The paw.
 * Returns: Its plan, returning to the start.
 * For strokes that are not a positive whole number.
 */
export function pawEquineHoofRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineComfortCue.IPaw,
): IEquineStanceRowsPlan {
  if (cue.strokes <= 0)
    throw new RangeError("Pawing takes a positive whole number of strokes");
  const limb: AutoMovieArchetypeQuadrupedBody.Limb = `${cue.side}Fore`;
  const loaded: AutoMovieArchetypeFrame.IMotion = movedEquineStanceSupport(
    start.trunk,
    AutoMovieEngineVector3.add(
      transferEquineStanceSupport(body, start, limb),
      {
        x: 0,
        y: -PAW.settle,
        z: 0,
      },
    ),
  );
  const place: IAutoMovieVector3 = start.anchors[limb];
  const forward: IAutoMovieVector3 = alongEquineStanceSupport(start.trunk, {
    x: 0,
    y: 0,
    z: 1,
  });
  const front: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    place,
    forward,
    PAW.reach,
  );
  const back: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    place,
    forward,
    -PAW.drag,
  );
  const period: number = cue.hold / cue.strokes;
  function placed(anchor: IAutoMovieVector3): IEquineBodyPoseGoal {
    return {
      trunk: loaded,
      limbs: {
        ...placedEquineStanceSupport(start.anchors),
        [limb]: { kind: "placed", anchor, fold: 0 },
      },
    };
  }
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const swept: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(front, back);
  const lift: (share: number) => IAutoMovieVector3 =
    prepareArcEquineStanceSupport(place, back, PAW.lift / 2);
  const advance: (share: number) => IAutoMovieVector3 =
    prepareArcEquineStanceSupport(back, front, PAW.lift);
  const load: ReturnType<typeof prepareBlendEquineStanceSupport> =
    prepareBlendEquineStanceSupport(start.trunk, loaded);
  const time: number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(EQUINE_HOOF_ROWS_LOAD);
  return {
    cue,
    start,
    end: start,
    keys: [EQUINE_HOOF_ROWS_LOAD, (1 + EQUINE_HOOF_ROWS_LOAD) / 2, 1],
    events: [
      { label: `${limb}Off`, entry: true, time },
      { label: `${limb}On`, entry: false, time },
    ],
    goal: (share: number): IEquineBodyPoseGoal =>
      share <= EQUINE_HOOF_ROWS_LOAD
        ? {
            trunk: load(share / EQUINE_HOOF_ROWS_LOAD),
            limbs: placedEquineStanceSupport(start.anchors),
          }
        : placed(lift(eased((share - EQUINE_HOOF_ROWS_LOAD) / (1 - EQUINE_HOOF_ROWS_LOAD)))),
    hold: (t: number): IEquineBodyPoseGoal => {
      const k: number = Math.min(cue.strokes - 1, Math.floor(t / period));
      const u: number = Math.min(1, t / period - k);
      return placed(
        u < 0.5 ? advance(eased(u / 0.5)) : swept(eased((u - 0.5) / 0.5)),
      );
    },
  };
}

/**
 * A pawing stroke's reach ahead of and drag behind the hoof's place and its
 * swing's height, metres; the trunk's settle while pawing: authored.
 */
const PAW: Readonly<IPawShape> = {
  reach: 0.12,
  drag: 0.08,
  lift: 0.12,
  settle: 0.02,
};

/**
 * The pawing stroke's authored shape.
 */
interface IPawShape {
  /**
   * Metres ahead of the hoof's place a stroke reaches.
   */
  reach: number;

  /**
   * Metres behind it a stroke scrapes to.
   */
  drag: number;

  /**
   * Metres a stroke's swing rises.
   */
  lift: number;

  /**
   * Metres the trunk settles while pawing.
   */
  settle: number;
}
