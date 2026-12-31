import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import type { IMovingFrame } from "../motion-measuring/IMovingFrame";
import { SPREAD_ROUNDING } from "../motion-measuring/SPREAD_ROUNDING";
import { curveSpread } from "../motion-measuring/curveSpread";
import { curveState } from "../motion-measuring/curveState";
import { cutBodies } from "../motion-measuring/cutBodies";
import { findUnproved } from "../motion-measuring/findUnproved";
import { moveBodies } from "../motion-measuring/moveBodies";
import { shiftMoving } from "../motion-measuring/shiftMoving";

/**
 * Find from where the curves of a motion do not prove that the way of a tie stays within its length.
 *
 * With `r` from one point of the way to the next, the second rate of `|r|` is at least `-|r''|`, because what
 * moves across `r` only lengthens it. So around the middle of a span of half length `h` the way is at most its
 * straight continuation to one of both ends and `h² / 2` times the greatest `|r''|` more. The length of the tie is
 * bounded from below in the same way.
 *
 * @param props.motion The motion that is played. What lies outside its time is not asked.
 * @param props.way The points of the way in order. Only those that a link or the world carries are bounded.
 * @param props.length The length of the tie over its life.
 * @param props.moments Seconds at which something that moves by itself can begin or end.
 * @param props.isLed Whether all of the way is led at a second.
 * @param props.distance How far the way may pass the length, metres.
 * @param props.shortest Seconds below which two times are one.
 * @returns The second from which it is open, or `null` where it is proved for all of the time that is led.
 */
export function findStrutOpen(props: {
  readonly motion: IAutoMovieStagedMotion;
  readonly way: readonly IAutoMovieResolvedFrame[];
  readonly length: IAutoMovieStagedCurve;
  readonly life: IAutoMovieMotionInterval;
  readonly moments: Iterable<number>;
  readonly isLed: (second: number) => boolean;
  readonly distance: number;
  readonly shortest: number;
}): number | null {
  const { motion, way, length, isLed, distance, shortest } = props;
  const start: number = Math.max(props.life.start, motion.interval.start);
  const end: number = Math.min(props.life.end, motion.interval.end);
  if (start >= end) return null;
  const sites: readonly IAutoMovieResolvedFrameFixed[] = way.filter((frame) => frame.type === "fixed");
  return findUnproved(
    { start, end },
    [
      ...props.moments,
      ...listCurveKnots(length, start, end),
      ...cutBodies(motion, way.flatMap(bodiesOfFrame), { start, end }),
    ],
    shortest,
    proves,
  );

  function proves(from: number, to: number): boolean {
    const middle: number = from + (to - from) / 2;
    // The moments are cuts, so a part is led as a whole or not at all.
    if (!isLed(middle)) return true;
    if (sites.length < way.length) return false;
    const half: number = Math.max(middle - from, to - middle);
    const span: IAutoMovieMotionInterval = { start: from, end: to };
    const read: ReturnType<typeof moveBodies> = moveBodies(motion, middle, "right", span);
    const points: readonly IPoint[] = sites.map(({ body, link, transform: { position } }) => {
      if (body === -1) return { position, velocity: NONE, acceleration: NONE, off: 0 };
      const moving: IMovingFrame = shiftMoving(read(body).links[link]!, position);
      return { ...moving, off: moving.spread!.acceleration };
    });
    const [[value], [rate], [bend]] = curveState(length, middle, "right");
    const { addScaled, length: sizeOf, subtract } = AutoMovieGeometryVector3;
    let bent: number = Math.abs(bend!) + curveSpread(length, span).bend;
    // The way less the length of the tie, continued straight to the begin and to the end of the span.
    let before: number = rate! * half - value!;
    let behind: number = -rate! * half - value!;
    let sizes: number = Math.abs(value!) + Math.abs(rate!) * half;
    for (const [index, there] of points.slice(1).entries()) {
      const here: IPoint = points[index]!;
      const apart: IAutoMovieVector3 = subtract(there.position, here.position);
      const speed: IAutoMovieVector3 = subtract(there.velocity, here.velocity);
      bent += sizeOf(subtract(there.acceleration, here.acceleration)) + here.off + there.off;
      before += sizeOf(addScaled(apart, speed, -half));
      behind += sizeOf(addScaled(apart, speed, half));
      sizes += sizeOf(here.position) + sizeOf(there.position) +
        (sizeOf(here.velocity) + sizeOf(there.velocity)) * half;
    }
    return Math.max(before, behind) + bent * half * half / 2 + SPREAD_ROUNDING * sizes <= distance;
  }
}

/** A point of the way in the middle of a span, with how far its acceleration can be from there. */
interface IPoint extends Pick<IMovingFrame, "position" | "velocity" | "acceleration"> {
  readonly off: number;
}

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
