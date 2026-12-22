import type {
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistLimit,
} from "@automovie/interface";

import { ROM_TOLERANCE } from "../joint-rom/ROM_TOLERANCE";
import { SWING_TWIST_EDGE } from "../joint-rom/SWING_TWIST_EDGE";
import { prepareToRigAngle } from "../joint-rom/prepareToRigAngle";
import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { DEG2RAD } from "../rotation/quaternion";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IJointSwivelBreaks } from "./IJointSwivelBreaks";
import type { ISwingWalk } from "./ISwingWalk";
import type { ISwivelBreak } from "./ISwivelBreak";
import { prepareSwingWalk } from "./prepareSwingWalk";

/**
 * Prepare the swivels where a swing-twist gate's admission may change.
 *
 * The twist's half angle has its sine and cosine linear in those of the half
 * swivel, so it passes a limit once a turn. The swing meets its reach at the
 * roots found on the parts of `prepareSwingWalk`.
 */
export function prepareGateSwivelBreaks(
  gate: IAutoMovieSwingTwistLimit,
  range: IAutoMoviePreparedJointRotationFrame,
): (
  rotation: (swivel: number) => IAutoMovieQuaternion,
) => IJointSwivelBreaks {
  const { u } = range.swing;
  const toRig = prepareToRigAngle(range.frame?.twist);
  const ends: number[] = [
    gate.twist.min - ROM_TOLERANCE,
    gate.twist.max + ROM_TOLERANCE,
  ].map((clinical) => (toRig(clinical)! / 2) * DEG2RAD);
  const prepareWalk = prepareSwingWalk(range);
  return (rotation): IJointSwivelBreaks => {
    const still: IAutoMovieQuaternion = rotation(0);
    const turned: IAutoMovieQuaternion = rotation(180);
    const breaks: ISwivelBreak[] = ends.map((end): ISwivelBreak => {
      function past(q: IAutoMovieQuaternion): number {
        return (
          (q.x * u.x + q.y * u.y + q.z * u.z) * Math.cos(end) -
          q.w * Math.sin(end)
        );
      }
      const at: number = positiveModulo(
        (2 * Math.atan2(-past(still), past(turned))) / DEG2RAD,
        360,
      );
      return { from: at, to: at, bound: 0 };
    });
    const walk: ISwingWalk = prepareWalk(rotation);
    walk.visit({
      skips: (low, high) => low > 0 || high <= 0,
      read: (from, to, bound) => {
        if (bound !== null) {
          breaks.push({ from, to, bound });
          return;
        }
        const past: boolean = walk.excess(from) > 0;
        if (walk.excess(to) > 0 === past) return;
        const at: number = positiveModulo(
          bracketedBisection(
            (swivel) => walk.excess(swivel) > 0 === past,
            from,
            to,
            SWING_TWIST_EDGE,
            "middle",
          ),
          360,
        );
        breaks.push({ from: at, to: at, bound: 0 });
      },
    });
    return {
      breaks,
      turning: () => {
        let swivel: number = 0;
        let least: number = Infinity;
        function consider(at: number): void {
          const excess: number = walk.excess(at);
          if (excess >= least) return;
          least = excess;
          swivel = at;
        }
        walk.starts.forEach(consider);
        walk.visit({
          skips: (low) => low >= least - ROM_TOLERANCE,
          read: (from, to) => {
            consider(from);
            consider(to);
          },
        });
        return [swivel];
      },
    };
  };
}
