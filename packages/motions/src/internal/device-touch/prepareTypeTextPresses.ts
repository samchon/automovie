import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";

/**
 * Prepare each typing hand's ordered key presses, whose reader evaluates the
 * first unfinished press by binary search. A press reaches its key over the `REACH`
 * share of the nominal interval before its time and lifts over the `LIFT` share
 * after it. When the same hand's next press comes sooner than a whole interval,
 * both shares are taken of that hand's actual gap instead, so the lift ends
 * where the next transport starts and the fingertip moves continuously from key
 * to key.
 * Parameter keys: Keys in text order, in the keyboard's local frame.
 * Parameter times: Their strictly increasing press times, seconds.
 * Parameter interval: The nominal key interval, seconds.
 * Parameter home: Each hand's local home key.
 * Parameter frame: The keyboard's fixed world frame.
 * Parameter hover: Fingertip height between presses, metres.
 * Parameter travel: Key depression below the home-row plane, metres.
 * Returns: Each hand's pure world-space fingertip reader by the time since
 * typing starts.
 */
export function prepareTypeTextPresses(
  keys: readonly ITypeTextPressesKeysItem[],
  times: readonly number[],
  interval: number,
  home: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  frame: IAutoMovieMotionHumanFrame,
  hover: number,
  travel: number,
): Readonly<Record<AutoMovieHumanSide, (t: number) => IAutoMovieVector3>> {
  const transform: IHumanFramePrepared = prepareHumanFrame(frame);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function world(x: number, z: number, height: number): IAutoMovieVector3 {
    return transform.point({ x, y: height, z });
  }
  const strokes: readonly IStroke[] = keys.map(
    ({ at, side }: ITypeTextPressesKeysItem, i: number): IStroke => ({
      at,
      side,
      press: times[i]!,
    }),
  );

  /**
   * Prepare one hand's presses.
   */
  function prepareHand(
    side: AutoMovieHumanSide,
    rest: IAutoMovieVector3,
  ): (t: number) => IAutoMovieVector3 {
    const own: readonly IStroke[] = strokes.filter(
      (stroke: IStroke): boolean => stroke.side === side,
    );
    const ordered: IPress[] = [];
    for (const [j, { at, press }] of own.entries()) {
      const last: IPress | undefined = ordered[j - 1];

      // The spans are shares of the nominal interval, or of the gaps to this
      // hand's neighbouring presses when those are shorter.
      const before: number = last === undefined ? interval : press - last.press;
      const next: IStroke | undefined = own[j + 1];
      const after: number = next === undefined ? interval : next.press - press;
      const reach: number = REACH * Math.min(interval, before);
      const lift: number = LIFT * Math.min(interval, after);
      const start: number = Math.max(last?.end ?? 0, press - reach);
      ordered.push({
        at,
        press,
        from: last?.at ?? rest,
        start,
        span: press - start,
        lift,
        end: press + lift,
      });
    }
    const final: IAutoMovieVector3 = own[own.length - 1]?.at ?? rest;
    const unfinished: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        ordered.length,
        (index: number): number => ordered[index]!.end,
      );
    return (t: number): IAutoMovieVector3 => {
      const active: IPress | undefined = ordered[unfinished(t)];
      if (active === undefined) return world(final.x, final.z, hover);
      if (t < active.start) return world(active.from.x, active.from.z, hover);
      if (t < active.press) {
        const ratio: number = share((t - active.start) / active.span);
        return world(
          active.from.x + (active.at.x - active.from.x) * ratio,
          active.from.z + (active.at.z - active.from.z) * ratio,
          hover - (hover + travel) * ratio * ratio,
        );
      }
      const ratio: number = share((t - active.press) / active.lift);
      return world(
        active.at.x,
        active.at.z,
        -travel + (hover + travel) * ratio,
      );
    };
  }
  return {
    left: prepareHand("left", home.left),
    right: prepareHand("right", home.right),
  };
}

/**
 * One key of the text, its hand and its press, seconds since typing starts.
 */
interface IStroke extends ITypeTextPressesKeysItem {
  press: number;
}

/**
 * The record of `ITypeTextPressesKeysItem`'s site.
 */
type ITypeTextPressesKeysItem = {
  at: IAutoMovieVector3;
  side: AutoMovieHumanSide;
};

/**
 * One key's press and the previous key state on the same hand.
 */
interface IPress {
  /**
   * The pressed key's local position.
   */
  at: IAutoMovieVector3;

  /**
   * Press instant, seconds since typing starts.
   */
  press: number;

  /**
   * The previous key or this hand's home key.
   */
  from: IAutoMovieVector3;

  /**
   * When the fingertip leaves the previous key for this one, seconds since
   * typing starts.
   */
  start: number;

  /**
   * Seconds from `start` to the press, positive since the press times strictly
   * increase.
   */
  span: number;

  /**
   * Seconds the lift takes after the press, positive.
   */
  lift: number;

  /**
   * This key's completed lift, seconds since typing starts.
   */
  end: number;
}

/**
 * The share of an interval a fingertip takes to reach its key (provisional: the
 * law's 40 %).
 */
const REACH: number = 0.4;

/**
 * The share of an interval a fingertip takes to lift off its key, the rest of
 * it.
 */
const LIFT: number = 1 - REACH;
