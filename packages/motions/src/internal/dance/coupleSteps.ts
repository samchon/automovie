import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { ICoupleFigure } from "./ICoupleFigure";

/**
 * The footfalls of one dancer through some figures, each figure where the one before
 * it left the couple.
 *
 * The feet start side by side in the dancer's own place. A foot that is not in it when
 * the last figure is over is closed to the other one after the music.
 */
export function coupleSteps(props: coupleSteps.IProps): readonly coupleSteps.IFall[] {
  const { role, leader, floor, figures, stance, swing } = props;
  const own = role === "lead" ? {} : { person: leader };
  const moved = (from: IAutoMovieMotionFrameTarget, { aside = 0, ahead = 0, turn = 0 }: ICoupleFigure.IFrame): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: from, axes: "of",
    x: { ...own, shares: { footLength: aside } }, z: { ...own, shares: { footLength: ahead } }, yaw: turn,
  });
  const sign: number = role === "lead" ? -1 : 1;
  const place = (
    from: IAutoMovieMotionFrameTarget, { apart = 1, spin = 0, ...frame }: ICoupleFigure.IPlace,
    side: AutoMovieHumanSide, heel: boolean,
  ): IAutoMovieMotionFrameTarget => ({
    type: "proportional", axes: "of",
    of: {
      type: "proportional", of: moved(from, frame), axes: "of",
      x: { shares: { hipHalfWidth: -sign * stance.aside } },
      z: { shares: { footLength: sign * apart * stance.toes }, metres: sign * apart * stance.gapMetres / 2 },
      yaw: (role === "lead" ? 0 : 180) + spin,
    },
    x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
    ...(heel ? { z: { shares: { footLength: stance.toes - 1 } } } : {}),
  });

  const falls: coupleSteps.IFall[] = [];
  const stands: Record<AutoMovieHumanSide, string> = { left: HOME, right: HOME };
  let station: IAutoMovieMotionFrameTarget = floor;
  let from: number = 0;
  for (const figure of figures) {
    for (const [index, step] of figure.steps.entries()) {
      const side: AutoMovieHumanSide = (index % 2 === 0) === (role === "lead") ? "left" : "right";
      const to: ICoupleFigure.IPlace = role === "lead" ? step.lead : step.follow ?? step.lead;
      if (stands[side] === named(to)) continue;
      stands[side] = named(to);
      const time: number = (from + step.at) * 4;
      const heel: boolean = step.heel === role;
      falls.push({ side, leave: time - swing, time, point: heel ? "heel" : "ball", target: place(station, to, side, heel) });
    }
    station = moved(station, figure.end);
    from += figure.beats;
    for (const side of ["left", "right"] as const)
      stands[side] = stands[side] === named(figure.end) ? HOME : "";
  }
  for (const side of ["left", "right"] as const)
    if (stands[side] !== HOME)
      falls.push({ side, point: "ball", target: place(station, {}, side, false) });
  return falls;
}

/** The place a dancer has while the couple stands in its frame. */
const HOME: string = named({});

/** One name for equal places. */
function named({ aside = 0, ahead = 0, turn = 0, apart = 1, spin = 0 }: ICoupleFigure.IPlace): string {
  return [aside, ahead, turn, apart, spin].join();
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
  }

  /** How the two stand before each other. */
  export interface IStance {
    /** Metres between the tips of the toes of the two. */
    readonly gapMetres: number;

    /** The share of the foot ahead of the ball. */
    readonly toes: number;

    /** Hip half-widths each stands to the own left, so that the right feet point between the partner's. */
    readonly aside: number;
  }

  /** A foot set down, by quarters of a beat; after the music when it has no time. */
  export interface IFall extends Pick<IAutoMovieMotionHumanBase.IFootfall<string>, "side" | "target"> {
    readonly leave?: number;
    readonly time?: number;
    readonly point: "ball" | "heel";
  }
}
