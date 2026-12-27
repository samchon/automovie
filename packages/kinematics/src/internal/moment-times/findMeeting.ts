import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { isUnbounded } from "./isUnbounded";
import { joinCovers } from "./joinCovers";
import { missedMeeting } from "./missedMeeting";
import { readyMeeting } from "./readyMeeting";

/** Share of the tolerance by which a meeting may be early. */
const EARLY_SHARE = 1 / 4;

/**
 * The first reading at which those who go can have covered the gap to a target.
 *
 * The gap and what can be covered are read at even steps, and also at each second at which
 * somebody leaves or could first arrive, since what is covered may jump there. Between the last
 * reading with a gap and the first without one, what is left is taken to fall evenly, and the
 * second at which that line reaches nothing is the answer.
 *
 * Where there is no meeting, the reading with the least distance left stands beside the finding.
 */
export function findMeeting(
  props: AutoMovieKinematicsMeetingTime.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.IMeeting, AutoMovieKinematicsMeetingTime.IMeeting | null> {
  const { target, goers, interval, step, tolerance }: AutoMovieKinematicsMeetingTime.IProps = props;
  const errors: ReturnType<typeof stagedFinding>[] = goers.flatMap(
    (goer, index: number): ReturnType<typeof stagedFinding>[] =>
      isUnbounded(goer)
        ? [
            stagedFinding("AutoMovieKinematicsMeetingTime.find", {
              kind: "missing",
              value: index,
              expected: "A greatest speed, a greatest change of speed or a wanted time for each that goes",
              reason: "Without any limit it covers every distance at once, and it is played so.",
              fix: "State a limit in the rig, or the time that the movement wants.",
            }),
          ]
        : [],
  );

  const origin: IAutoMovieVector3 = goers.length === 1
    ? goers[0].at
    : { x: 0, y: 0, z: 0 };
  let second: number = Math.min(
    interval.end,
    Math.max(
      interval.start,
      Math.min(...goers.map(({ leaves }): number => leaves)),
    ),
  );
  let before: { readonly second: number; readonly left: number } | null = null;
  let nearest: AutoMovieKinematicsMeetingTime.IMeeting | null = null;
  let least: number = Infinity;
  for (;;) {
    const read: IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.ITarget> = target(
      second,
    );
    if (!read.success)
      return { success: false, value: null, errors: [...errors, ...read.errors] };
    const { at, recedes }: AutoMovieKinematicsMeetingTime.ITarget = read.value;
    const gap: number = AutoMovieGeometryMath.hypot(
      at.x - origin.x,
      at.y - origin.y,
      at.z - origin.z,
    );
    const left: number = gap -
      joinCovers(goers, second + tolerance * EARLY_SHARE, recedes);
    if (left <= 0) {
      // Where what is covered jumps, no line leads there and the reading itself is the answer.
      const jumps: boolean = before !== null && goers.some(({ leaves, wants }) =>
        wants?.power === 0 && before!.second + tolerance * EARLY_SHARE < leaves + wants.seconds &&
        second + tolerance * EARLY_SHARE >= leaves + wants.seconds,
      );
      // The change of gap may overflow, including when the speed is not yet attainable.
      const change = before === null ? 0 : before.left - left;
      const met: number = before === null || jumps || change === Infinity
        ? second
        : before.second + (second - before.second) * (before.left / change);
      const there: IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.ITarget> = met === second ? read : target(met);
      if (!there.success)
        return { success: false, value: null, errors: [...errors, ...there.errors] };
      const value: AutoMovieKinematicsMeetingTime.IMeeting = {
        second: met,
        at: there.value.at,
      };
      return errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors };
    }
    const rest: number = gap - Math.max(0, joinCovers(goers, second, recedes));
    if (nearest === null || rest < least)
      [nearest, least] = [{ second, at }, rest];
    if (second >= interval.end)
      return { success: false, value: nearest, errors: [...errors, missedMeeting(props, nearest.second, least, recedes)] };
    before = { second, left };
    second = Math.min(
      interval.end,
      second + step,
      ...goers.flatMap((goer): readonly number[] => readyMeeting(goer, recedes)).map((
        jump: number,
      ): number => jump > second ? jump : Infinity),
    );
  }
}
