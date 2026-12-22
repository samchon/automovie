import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITravelGap } from "./ITravelGap";

/** The least metres between two trials of a clear gate. */
const TRIAL: number = 1e-3;

/** A way straight through a gap. */
interface IGapCrossing {
  /** Where the middle between both soles goes in and out. */
  enters: IAutoMovieVector3;
  leaves: IAutoMovieVector3;

  /** The heading of the trunk between them. */
  heading: number;

  /** How much of that heading a body beside the gap has taken on, evenly along its way. 1 in the gap and a turning before it. */
  weigh: (place: IAutoMovieVector3) => number;
}

/**
 * Lead a body straight through a gap, side on as far as the gap asks.
 *
 * It keeps its own facing as far as that is narrow enough, and turns the shorter
 * way otherwise, the left shoulder first where both ways are as long. It goes
 * straight from the first place before the gap that is clear to the first one
 * after it. The turn ends one turning before the gap, since the pelvis has only
 * turned once the second foot has.
 *
 * @param props.from Where the root comes from and goes to.
 * @param props.facing The heading that the route states at the gap. Along the way when absent.
 * @param props.turning Metres of the way on which it takes the turn on and off.
 * @param props.underRoot The middle between both soles of a root with a heading.
 * @param props.room Metres that the body may stray from a place, negative where
 *   the place is not clear. Every place is clear when absent.
 */
export function crossGap({ gap: { middle, axis, turn, along, lead }, from, to, facing, turning, underRoot, room }: {
  gap: ITravelGap;
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
  facing?: number;
  turning: number;
  underRoot: (root: IAutoMovieVector3, heading: number) => IAutoMovieVector3;
  room?: (place: IAutoMovieVector3) => number;
}): IGapCrossing {
  const way: IAutoMovieVector3 = V.scale(axis, Math.sign(V.dot(V.subtract(to, from), axis)));
  const ahead: number = V.heading(way);
  const present: number = Math3.shortestDegrees((facing ?? ahead) - ahead);
  const turns: readonly number[] = (["left", "right"] as const).filter((side): boolean => !lead || side === lead)
    .map((side): number => side === "left" ? Math3.clamp(present, turn - 180, -turn) : Math3.clamp(present, turn, 180 - turn));
  const chosen: number = turns.reduce((best: number, one: number): number =>
    Math.abs(one - present) < Math.abs(best - present) ? one : best);
  const heading: number = ahead + chosen;
  const centre: IAutoMovieVector3 = underRoot(middle, heading);

  /** The first clear place beyond the surfaces, no farther than the route goes. */
  function gate(sign: number, end: IAutoMovieVector3): number {
    const most: number = Math.abs(V.dot(V.subtract(end, middle), way));
    let far: number = along;
    for (;;) {
      const free: number = far < most && room ? room(V.addScaled(centre, way, sign * far)) : 0;
      if (free >= 0) return Math.min(far, most);
      far += Math.max(TRIAL, -free);
    }
  }
  const before: number = gate(-1, from), after: number = gate(1, to);
  return {
    enters: V.addScaled(centre, way, -before), leaves: V.addScaled(centre, way, after), heading,
    weigh: (place: IAutoMovieVector3): number => {
      const off: IAutoMovieVector3 = V.horizontal(V.subtract(place, centre));
      const on: number = V.dot(off, way);
      const beyond: number = Math.max(0, -before - on, on - after);
      return Math3.clamp(2 - Math.hypot(beyond, V.length(V.addScaled(off, way, -on))) / turning, 0, 1);
    },
  };
}
