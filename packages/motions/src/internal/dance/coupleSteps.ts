import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { FOOT_SHARES } from "./FOOT_SHARES";
import type { ICoupleFigure } from "./ICoupleFigure";
import { danceEnding } from "./danceEnding";

/**
 * The footfalls of one dancer through some figures, each figure where the one before
 * it left the couple.
 *
 * The feet start side by side in the dancer's own place. Every step of a figure lifts its
 * foot and sets it down, in place too. The last step brings one foot to the end of the
 * last figure, and the other one closes to it after the music unless it stands there. A
 * dance that stops inside a figure takes only the steps that have landed by then, and the
 * other foot closes to the last of them if it is asked to.
 */
export function coupleSteps(
  props: coupleSteps.IProps,
): readonly coupleSteps.IFall[] {
  const { role, leader, floor, figures, stance, swing, stop } = props;
  const own = role === "lead" ? {} : { person: leader };
  const moved = (
    from: IAutoMovieMotionFrameTarget, { way = 0, aside = 0, ahead = 0, turn = 0 }: ICoupleFigure.IFrame,
  ): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    axes: "of",
    of: way === 0
      ? from
      : { type: "proportional", of: from, axes: "of", yaw: way },
    x: { ...own, shares: { footLength: aside } },
    z: { ...own, shares: { footLength: ahead } },
    yaw: turn - way,
  });
  const sign: number = role === "lead" ? -1 : 1;
  const place = (
    from: IAutoMovieMotionFrameTarget, { apart = 1, spin = 0, ...frame }: ICoupleFigure.IPlace,
    side: AutoMovieHumanSide, heel: boolean,
  ): IAutoMovieMotionFrameTarget => ({
    type: "proportional",
    axes: "of",
    of: {
      type: "proportional",
      of: moved(from, frame),
      axes: "of",
      x: { shares: { hipHalfWidth: -sign * stance.aside } },
      z: {
        shares: { footLength: sign * apart * (1 - FOOT_SHARES.ball) },
        metres: sign * apart * stance.gapMetres / 2,
      },
      yaw: (role === "lead" ? 0 : 180) + spin,
    },
    x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
    ...(heel ? { z: { shares: { footLength: -FOOT_SHARES.ball, footBreadth: FOOT_SHARES.heelHalf } } } : {}),
  });

  const falls: coupleSteps.IFall[] = [];
  let station: IAutoMovieMotionFrameTarget = floor;
  let from: number = 0;
  let closing: AutoMovieHumanSide | undefined;
  let landed: { readonly time: number; readonly from: IAutoMovieMotionFrameTarget; readonly to: ICoupleFigure.IPlace } | undefined;
  for (const figure of figures) {
    for (const [index, step] of figure.steps.entries()) {
      if (stop !== undefined && (from + step.at) * 4 > stop.total) continue;
      const left: boolean = (index % 2 === 0) === (role === "lead");
      const side: AutoMovieHumanSide = left ? "left" : "right";
      const to: ICoupleFigure.IPlace = role === "lead"
        ? step.lead
        : (step.follow ?? step.lead);
      const time: number = (from + step.at) * 4;
      const heel: boolean = step.heel === role;
      falls.push({
        side,
        leave: time - swing,
        time,
        point: heel ? "heel" : "ball",
        target: place(station, to, side, heel),
      });
      closing = left ? "right" : "left";
      landed = { time, from: station, to };
    }
    station = moved(station, figure.end);
    from += figure.beats;
  }
  if (closing === undefined || landed === undefined) return falls;
  const shut = {
    side: closing,
    point: "ball",
    stay: danceEnding.STANDS,
  } as const;
  if (stop === undefined)
    falls.push({ ...shut, target: place(station, {}, closing, false) });
  else if (stop.closes)
    falls.push({
      ...shut, ...danceEnding.closing(landed.time, swing, stop.total), target: place(landed.from, landed.to, closing, false),
    });
  return falls;
}

/** Companion types of {@link coupleSteps}. */
export namespace coupleSteps {
  export interface IProps {
    readonly role: "lead" | "follow";

    /** Whose foot length the figures are measured in. */
    readonly leader: string;

    /** The middle between the two as they begin, +Z the way the leader faces. */
    readonly floor: IAutoMovieMotionFrameTarget;
    readonly figures: readonly ICoupleFigure[];
    readonly stance: IStance;

    /** Quarters of a beat a foot is in the air. */
    readonly swing: number;

    /**
     * Where the dance stops inside a figure, in quarters of a beat, and whether the free
     * foot then closes; every figure is danced whole when absent.
     */
    readonly stop?: { readonly total: number; readonly closes: boolean };
  }

  /** How the two stand before each other. */
  export interface IStance {
    /** Metres between the tips of the toes of the two. */
    readonly gapMetres: number;

    /** Hip half-widths each stands to the own left, so that the right feet point between the partner's. */
    readonly aside: number;
  }

  /** A foot set down, by quarters of a beat; after the music when it has no time. */
  export interface IFall extends Pick<
    IAutoMovieMotionHumanBase.IFootfall<string>,
    "side" | "target" | "stay"
  > {
    readonly leave?: number;
    readonly time?: number;
    readonly point: "ball" | "heel";
  }
}
