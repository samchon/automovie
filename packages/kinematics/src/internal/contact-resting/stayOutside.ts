import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeTo } from "../frame-moving/relativeTo";
import type { ITimed } from "../leg-solving/ITimed";
import { linkChain } from "../motion-measuring/linkChain";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IFoundTouch } from "./IFoundTouch";

/**
 * Tell how long a touch of two solid links has to keep them apart, and which side carries its plane.
 *
 * The movement in which it was found knows nothing of the touch, so it shows for how long its way
 * leads through the plane of the touch. From where it is back on its own side the touch asks for
 * nothing, and whatever is met later is another one. The plane lies on the side that turns less.
 *
 * Only joints can give way. Where neither side has one that may, the impact alone decides.
 *
 * @param pieces The movement in which the touch was found.
 * @param statement Number of the law of the touch.
 * @param cuts Seconds at which a curve of the movement changes or turns.
 * @param overlaps Seconds at which both links were measured to overlap.
 */
export function stayOutside(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  touch: IFoundTouch,
  statement: number,
  cuts: readonly number[],
  overlaps: readonly number[],
): IFoundTouch {
  const { staging, schedule: { seconds } } = timed;
  const { second, a, b } = touch;
  const { statement: met }: IAutoMovieResolvedStatement = staging.statements[statement]!;
  if (met.type !== "meeting" || met.law.type !== "solid") return touch;
  const { moves } = met.law;
  const yields: readonly IAutoMovieResolvedFrameFixed[] = moves === undefined
    ? [a, b]
    : moves === "a"
      ? [a]
      : moves === "b"
        ? [b]
        : [];
  const hasJoint = ({ body, link }: IAutoMovieResolvedFrameFixed): boolean => {
    const { rig } = staging.bodies[body]!;
    return linkChain(rig, link).some(
      (one: number): boolean => rig.links[one]!.count > 0,
    );
  };
  if (!yields.some(hasJoint)) return touch;
  const { end }: IAutoMovieMotionInterval = statementInterval(
    staging,
    seconds,
    statement,
  );
  const { time }: { readonly time: number } = staging.staging.tolerance;

  const read = (at: number): readonly IMoving[] | null => {
    const both: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [a, b],
      at,
      at === end ? "left" : "right",
    );
    findingsOf(both).forEach((finding) => timed.passes.tell(finding, at));
    return both.success ? both.value : null;
  };
  const start: readonly IMoving[] | null = read(second);
  if (start === null) return touch;
  const turning = ({ velocity }: IMoving): number => AutoMovieGeometryVector3.length(
    velocity.angular,
  );
  const on: "a" | "b" = turning(start[0]!) <= turning(start[1]!) ? "a" : "b";
  /** Metres by which the way is on its own side of the plane, negative behind it. */
  const outside = (at: number): number | null => {
    const both: readonly IMoving[] | null = read(at);
    if (both === null) return null;
    const [plane, other]: readonly IMoving[] = on === "a"
      ? both
      : [both[1]!, both[0]!];
    const { y }: IAutoMovieVector3 = relativeTo(plane!.at, other!.at).position;
    return on === "a" ? y : -y;
  };
  const kept: IFoundTouch = { ...touch, outside: on };
  let behind: { readonly at: number; readonly by: number } | null = null;
  let from: number = second;
  const looks: readonly number[] = [...new Set([...cuts, ...overlaps])]
    .filter((one: number): boolean => one > second && one < end)
    .sort((one: number, other: number): number => one - other);
  for (const to of [...looks, end]) {
    for (let part: number = 1; part <= PARTS; ++part) {
      const at: number = part === PARTS
        ? to
        : from + ((to - from) * part) / PARTS;
      const now: number | null = outside(at);
      if (now === null) return kept;
      if (now < 0) behind = { at, by: now };
      else if (behind !== null)
        return {
          ...kept,
          // The way is back where it crosses the plane between both looks. Where nobody can tell, it counts as back.
          until: AutoMovieGeometryMath.bracketedCrossing({
            f: (between) => outside(between) ?? 0,
            past: (value) => value >= 0,
            low: behind.at,
            high: at,
            known: { low: behind.by, high: now },
            tolerance: time,
          }).high,
        };
    }
    from = to;
  }
  return behind === null ? touch : kept;
}

/**
 * Looks between two seconds at which a curve changes or turns. A way that one joint leads is lowest at
 * such a second. Several joints can add up to a turn between them, and the measured overlaps show it.
 */
const PARTS: number = 4;
