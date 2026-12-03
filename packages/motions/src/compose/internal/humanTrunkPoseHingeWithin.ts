import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareMinimizeHumanBrent } from "../../posture/internal/prepareMinimizeHumanBrent";
import type { IMinimizeHumanBrentMinimum } from "../../posture/internal/IMinimizeHumanBrentMinimum";
import type { IHumanTrunkPoseWrist } from "./IHumanTrunkPoseWrist";
import { prepareHumanTrunkPoseHingeRoom } from "./prepareHumanTrunkPoseHingeRoom";
import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseAxis } from "./prepareHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseShoulder } from "./prepareHumanTrunkPoseShoulder";

/*
 * The least hinge about the hip joints' axis that brings every wrist within
 * its reach of its shoulder on a posture, in the closed form `least`
 * describes.
 * Parameter body: The body.
 * Parameter arms: Each wrist's arm in the wrists' order, or null for a wrist
 * that brings the place it is carried from.
 * Parameter subject: The performer, for the refusal.
 * Parameter field: The refused field's axis.
 * Returns: The stage of the posture hinged; its reader gives the hinge,
 * degrees, at least 0, from the wrists, each with its arm and, optionally, the
 * shoulder-to-wrist distance it may use.
 * `reach` on `field` when no hinge within the hip's remaining flexion
 * reaches every wrist.
 */
export function prepareHumanTrunkPoseHingeWithin(
  body: IAutoMovieMotionHumanBody,
  arms: readonly (AutoMovieHumanSide | null)[],
  subject: string,
  field: string,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (wrists: readonly IHumanTrunkPoseWrist[]) => number {
  const within: ReturnType<typeof prepareHumanTrunkPoseHingeRanges> =
    prepareHumanTrunkPoseHingeRanges(body, arms, subject, () => field);
  return (posture) => {
    const ranges = within(posture);
    return (wrists): number => ranges(wrists)[0]![0];
  };
}

/*
 * All shared hinge intervals, in degrees, with absent wrists leaving the
 * current intersection unchanged.
 */
export function prepareHumanTrunkPoseHingeRanges(
  body: IAutoMovieMotionHumanBody,
  arms: readonly (AutoMovieHumanSide | null)[],
  subject: string,
  field: (i: number) => string,
  extension: number = 0,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (wrists: readonly (IHumanTrunkPoseWrist | undefined)[]) => readonly IInterval[] {
  const axisOf: (posture: IAutoMovieMotionHumanPosture) => IHumanTrunkPoseAxis =
    prepareHumanTrunkPoseAxis(body);
  const roomOf: (posture: IAutoMovieMotionHumanPosture) => number =
    prepareHumanTrunkPoseHingeRoom(body);
  const shouldersOf: Readonly<Record<AutoMovieHumanSide, ReturnType<typeof prepareHumanTrunkPoseShoulder>>> = {
    left: prepareHumanTrunkPoseShoulder(body, "left"),
    right: prepareHumanTrunkPoseShoulder(body, "right"),
  };
  const length: number = body.measure.upperArm + body.measure.forearm;
  const minimize: ReturnType<typeof prepareMinimizeHumanBrent> =
    prepareMinimizeHumanBrent(OFFSET_RADIANS);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): ((wrists: readonly (IHumanTrunkPoseWrist | undefined)[]) => readonly IInterval[]) => {
    const hip: IHumanTrunkPoseAxis = axisOf(posture);
    const range: number = (Math.PI / 180) * roomOf(posture);
    return (wrists: readonly (IHumanTrunkPoseWrist | undefined)[]): readonly IInterval[] => {
      let admitted: readonly IInterval[] = [[(-extension * Math.PI) / 180, range]];
      const shoulders: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
      for (const [i, w] of wrists.entries()) {
        if (w === undefined) continue;
        const arm: number = w.reach ?? length;
        const side: AutoMovieHumanSide = arms[i] ?? w.side;
        const s: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          w.from ?? (shoulders[side] ??= shouldersOf[side](posture)),
          hip.point,
        );
        const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          hip.axis,
          AutoMovieEngineVector3.dot(s, hip.axis),
        );
        const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          s,
          along,
        );
        const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          w.point,
          hip.point,
        );
        const a: number = AutoMovieEngineVector3.dot(d, across);
        const b: number = AutoMovieEngineVector3.dot(
          d,
          AutoMovieEngineVector3.cross(hip.axis, across),
        );
        const k: number =
          (AutoMovieEngineVector3.dot(s, s) +
            AutoMovieEngineVector3.dot(d, d) -
            arm * arm) /
            2 -
          AutoMovieEngineVector3.dot(d, along);
        const r: number = Math.hypot(a, b);

        // Every pitch reaches when even the farthest turn does.
        if (k <= -r) continue;
        const centre: number = Math.atan2(b, a);
        const shared: readonly IInterval[] =
          k > r ? [] : intersect(admitted, centre, Math.acos(k / r));
        if (shared.length === 0) {
          const closest: number = admitted.reduce((most: number, bounds: IInterval): number => {
            const nearest: number = nearestTurn(bounds, centre);
            return Math.max(most, a * Math.cos(nearest) + b * Math.sin(nearest));
          }, -Infinity);
          const gap: number = Math.sqrt(
            Math.max(
              0,
              AutoMovieEngineVector3.dot(s, s) +
                AutoMovieEngineVector3.dot(d, d) -
                2 * closest -
                2 * AutoMovieEngineVector3.dot(d, along),
            ),
          );
          // The goal moved along its approach by the largest offset any
          // hinge the other goals admit still reaches: negative when the
          // goal must come nearer.
          const offset: number = Math.max(...admitted.map(
            (bounds: IInterval): number =>
              feasibleOffset(hip, { along, across }, w, arm, bounds, minimize),
          ));
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: field(i),
            value: 0,
            feasible: {
              kind: "range",
              minimum: null,
              maximum: offset,
              unit: "m",
            },
            reason: `${subject}: no hinge at the hips within their range brings the ${w.from === undefined ? `${w.side} wrist within the arm` : "body surface onto the goal"}; it stays ${(gap - arm).toFixed(3)} m beyond the ${arm.toFixed(3)} m it may use, and the goal reaches only up to ${offset.toFixed(3)} m along its approach`,
            fix: "move the goal by the feasible offset along its approach, or step or kneel closer first",
          });
        }
        admitted = shared;
      }
      return admitted.map(([low, high]: IInterval): IInterval =>
        [(low * 180) / Math.PI, (high * 180) / Math.PI],
      );
    };
  };
}

type IInterval = readonly [number, number];

const TURN: number = 2 * Math.PI;

/* Intersect the admitted hinges with each periodic copy of the wrist's arc. */
function intersect(
  admitted: readonly IInterval[],
  centre: number,
  half: number,
): IInterval[] {
  const from: number = centre - half;
  const to: number = centre + half;
  return admitted.flatMap(([low, high]: IInterval): IInterval[] => {
    const first: number = Math.ceil((low - to) / TURN);
    const last: number = Math.floor((high - from) / TURN);
    const intervals: IInterval[] = [];
    for (let turn: number = first; turn <= last; ++turn)
      intervals.push([
        Math.max(low, from + turn * TURN),
        Math.min(high, to + turn * TURN),
      ]);
    return intervals;
  });
}

/* The nearest turn in an interval to the goal's periodic centre. */
function nearestTurn([low, high]: IInterval, centre: number): number {
  const turn: number = Math.round(((low + high) / 2 - centre) / TURN);
  return Math.min(high, Math.max(low, centre + turn * TURN));
}

/*
 * The largest offset, metres, by which a refused goal moved along its
 * approach is reached by some hinge in `admitted` (radians): the carried point
 * at hinge θ is `H + along + across cos θ + (axis × across) sin θ`, and the
 * goal `t + s·a` lies within `reach` of it for `s` up to `−c·a + √((c·a)² −
 * |c|² + reach²)` with `c = t − P(θ)`, a closed form per hinge. The hinges are
 * read on a grid of `OFFSET_GRID` intervals and the best refined by Brent's
 * method (Brent 1973). The approach is the goal's, or the line from the
 * carried point at the nearest hinge toward the goal. Where no hinge's line
 * meets the reach at all, the offset of the line's closest approach to the
 * carried point is returned, which still falls short.
 */
function feasibleOffset(
  hip: IHumanTrunkPoseAxis,
  arm: IArmAbout,
  goal: IHumanTrunkPoseWrist,
  reach: number,
  admitted: IInterval,
  minimize: ReturnType<typeof prepareMinimizeHumanBrent>,
): number {
  const side: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    hip.axis,
    arm.across,
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hip.point,
    arm.along,
  );
  function carried(theta: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(arm.across, Math.cos(theta)),
        AutoMovieEngineVector3.scale(side, Math.sin(theta)),
      ),
    );
  }
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.point,
    hip.point,
  );
  const lo: number = admitted[0];
  const hi: number = admitted[1];
  const nearest: number = nearestTurn(
    admitted,
    Math.atan2(
      AutoMovieEngineVector3.dot(d, side),
      AutoMovieEngineVector3.dot(d, arm.across),
    ),
  );
  const direction: IAutoMovieVector3 =
    goal.approach ??
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(goal.point, carried(nearest)),
    );
  const square: number = reach * reach;
  function largest(theta: number): number {
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      carried(theta),
    );
    const along: number = AutoMovieEngineVector3.dot(c, direction);
    const disc: number =
      along * along - AutoMovieEngineVector3.dot(c, c) + square;
    return disc < 0 ? -Infinity : -along + Math.sqrt(disc);
  }
  const step: number = (hi - lo) / OFFSET_GRID;
  let best: number = 0;
  let most: number = -Infinity;
  for (let i: number = 0; i <= OFFSET_GRID; ++i) {
    const value: number = largest(lo + i * step);
    if (value > most) {
      most = value;
      best = i;
    }
  }
  if (most === -Infinity) {
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      carried(nearest),
    );
    return -AutoMovieEngineVector3.dot(c, direction);
  }
  if (step === 0) return most;
  const found: IMinimizeHumanBrentMinimum = minimize(
    (theta: number): number => {
      const value: number = largest(theta);
      return value === -Infinity ? -most : -value;
    },
    lo + Math.max(0, best - 1) * step,
    lo + Math.min(OFFSET_GRID, best + 1) * step,
  );
  return Math.max(most, -found.value);
}

/*
 * The carried point's place about the hip axis: its part along the axis,
 * its part across it (both from the axis's point).
 */
interface IArmAbout {
  along: IAutoMovieVector3;
  across: IAutoMovieVector3;
}

/*
 * How many intervals of the admitted hinges `feasibleOffset` reads before
 * Brent's method refines the best.
 */
const OFFSET_GRID: number = 32;

/*
 * The hinge tolerance of that refinement, radians: a thousandth of a degree.
 */
const OFFSET_RADIANS: number = (1e-3 * Math.PI) / 180;
