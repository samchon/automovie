import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFootHeight } from "../../posture/internal/prepareHumanFootHeight";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareWalkLegBehind } from "./walkLeg";
import { prepareWalkLegAnkleRange } from "./walkLeg";
import { prepareHumanArticulatedFootHeight } from "../../posture/internal/prepareHumanArticulatedFootHeight";
import type { IWalkReachGround } from "./walkReach";
import { WALK_FOOT_CLEARANCE } from "./walkFoot";
import type { IWalkFootEnd } from "./walkFoot";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { HUMAN_FOOT_SOCKETS } from "../../posture/internal/HUMAN_FOOT_SOCKETS";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";

type IWalkSwingPelvis = Pick<IWalkReachGround, "yaw" | "hips" | "pelvis">;

/*
 * Prepare one body's swing reach bounds and heel socket for changing feet.
 * Parameter body: The fixed body and leg lengths.
 * Parameter side: The swinging foot.
 * Parameter bounds: The walking reach owner's fixed joint/phase bounds.
 * Returns: The swing constraint reader over a settled pelvis and foot: given a
 * lift solved in preparation, it places the foot there and only raises it by
 * what still sinks under the clearance, with no search. Given a thigh flexion
 * bound (a backward step's, `prepareWalkReachSwing.prepareFlexion` at its
 * toe-off), an ankle the thigh would reach only by flexing further is placed
 * with the thigh on that bound and the shank folded behind the knee to the
 * height the swing asks, so the knee alone lifts the foot: in backward walking
 * the hip is most flexed at toe-off and extends
 * through the swing, the knee lifting the foot behind it, forward walking
 * played in reverse (Thorstensson 1986, Exp Brain Res 61:664; Grasso, Bianchi
 * and Lacquaniti 1998, J Neurophysiol 80:1868).
 */
export function prepareWalkReachSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  bounds: IBounds,
): (
  settled: IWalkSwingPelvis,
  foot: IAutoMovieMotionHumanWalkFoot.IFoot,
  ratio?: number,
  leaving?: IAutoMovieVector3,
  given?: number,
  flexion?: number,
) => IPrepareWalkReachSwingReached {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const straight: number = m.thigh + m.shank;
  const limit: number = Math.sqrt(
    m.thigh ** 2 +
      m.shank ** 2 +
      2 * m.thigh * m.shank * Math.cos((bounds.knee * Math.PI) / 180),
  );
  // The span the leg's reach begins to saturate from: its span with the knee
  // `prepareWalkReachSwing.EASE` degrees short of its bound.
  const easing: number = Math.sqrt(
    m.thigh ** 2 +
      m.shank ** 2 +
      2 *
        m.thigh *
        m.shank *
        Math.cos(((bounds.knee + PREPARE_WALK_REACH_SWING_EASE) * Math.PI) / 180),
  );
  const reachedSpan: (d: number) => number = prepareWalkReachSwingSaturate(
    easing,
    limit,
  );
  const extensionAt: number = (bounds.extension * Math.PI) / 180;
  const thighDown: number = m.thigh * Math.cos(extensionAt);
  const thighBack: number = m.thigh * Math.sin(extensionAt);
  const shankSquared: number = m.shank ** 2;
  const sideAt: number = Math.tan((bounds.side * Math.PI) / 180);
  const { twist, fade }: IBounds = bounds;
  const hipOf: (settled: IWalkSwingPelvis) => IAutoMovieVector3 =
    side === "left"
      ? ({ hips }) => hips.left
      : ({ hips }) => hips.right;
  const behind: (reach: number) => number =
    prepareWalkLegBehind(body);
  const heel: (foot: IAutoMovieMotionHumanFoot.IPlacement) => number =
    prepareHumanFootHeight(body, side, "heel");
  const toeAt: (toes: number) => (foot: IAutoMovieMotionHumanFoot.IPlacement) => number =
    prepareHumanArticulatedFootHeight(body, side, "toe");
  const rangeOf: ReturnType<typeof prepareWalkLegAnkleRange> =
    prepareWalkLegAnkleRange(body);
  const solesOf: readonly ReturnType<typeof prepareHumanFootPoint>[] =
    HUMAN_FOOT_SOCKETS.map(
      (
        socket: IAutoMovieMotionHumanFoot.Socket,
      ): ReturnType<typeof prepareHumanFootPoint> =>
        prepareHumanFootPoint(body, side, socket),
    );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    settled: IWalkSwingPelvis,
    foot: IAutoMovieMotionHumanWalkFoot.IFoot,
    ratio?: number,
    leaving?: IAutoMovieVector3,
    given?: number,
    flexion?: number,
  ): IPrepareWalkReachSwingReached => {
    const h: IAutoMovieVector3 = hipOf(settled);

    // A trunk tilt counts because extension is measured in the settled pelvis.
    const frame: IAutoMovieQuaternion =
      settled.pelvis ??
      humanPostureHeading({ yaw: settled.yaw, pitch: 0, roll: 0 });
    // The ankle the leg reaches nearest a point: within the leg's length,
    // and, past the thigh's extension and the knee's bend behind the hip,
    // the thigh stopped at its extension and the shank folded toward the
    // point, the early swing's heel recovery, the knee bending as the foot
    // trails (on the boundary itself it is the point).
    function reachOf(point: IAutoMovieVector3): IAutoMovieVector3 {
      let v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(point, h);
      const d: number = AutoMovieEngineVector3.length(v);
      const reached: number = reachedSpan(d);
      if (reached !== d) v = AutoMovieEngineVector3.scale(v, reached / d);
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(frame),
        v,
      );
      // The leg's own plane includes its abduction.
      const down: number = Math.hypot(local.x, local.y);
      const beta: number = Math.atan2(local.x, -local.y);
      const extension: number =
        extensionAt + behind(AutoMovieEngineVector3.length(v));
      // A walking leg keeps the hip-to-ankle distance and its knee angle at
      // the extension boundary; a running one (given its departure) folds.
      if (
        leaving === undefined &&
        local.y < 0 &&
        Math.atan2(-local.z, down) > extension
      ) {
        const reach: number = Math.hypot(local.z, down);
        const y: number = -reach * Math.cos(extension);
        v = AutoMovieEngineQuaternion.rotateVector(frame, {
          x: -y * Math.sin(beta),
          y: y * Math.cos(beta),
          z: -reach * Math.sin(extension),
        });
      } else if (local.y < 0 && Math.atan2(-local.z, down) > extension) {
        const knee: IAutoMovieVector3 = {
          x: thighDown * Math.sin(beta),
          y: -thighDown * Math.cos(beta),
          z: -thighBack,
        };
        const shank: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          local,
          knee,
        );
        const length: number = AutoMovieEngineVector3.length(shank);
        v = AutoMovieEngineQuaternion.rotateVector(
          frame,
          length > 0
            ? AutoMovieEngineVector3.add(
                knee,
                AutoMovieEngineVector3.scale(shank, m.shank / length),
              )
            : knee,
        );
      }
      return flexed(AutoMovieEngineVector3.add(h, v));
    }
    // A backward swing's thigh flexes no further than at its toe-off: an
    // ankle the thigh would reach only by flexing further is placed with the
    // thigh on that bound and the shank folded behind the knee to the height
    // the swing asks, so the knee alone lifts the foot and carries it behind.
    function flexed(point: IAutoMovieVector3): IAutoMovieVector3 {
      if (flexion === undefined) return point;
      const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(point, h);
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(frame),
        v,
      );
      if (local.y >= 0) return point;
      const down: number = Math.hypot(local.x, local.y);
      if (
        Math.atan2(local.z, down) + behind(AutoMovieEngineVector3.length(v)) <=
        flexion
      )
        return point;
      // In the leg's own plane: the knee on the bound, and the ankle on the
      // shank's circle about it, as far down the leg as asked, behind it.
      const beta: number = Math.atan2(local.x, -local.y);
      const kneeDown: number = m.thigh * Math.cos(flexion);
      const kneeAhead: number = m.thigh * Math.sin(flexion);
      const fall: number = Math.max(
        -m.shank,
        Math.min(m.shank, down - kneeDown),
      );
      const ahead: number = kneeAhead - Math.sqrt(shankSquared - fall ** 2);
      const reached: number = kneeDown + fall;
      return AutoMovieEngineVector3.add(
        h,
        AutoMovieEngineQuaternion.rotateVector(frame, {
          x: reached * Math.sin(beta),
          y: -reached * Math.cos(beta),
          z: ahead,
        }),
      );
    }
    let ankle: IAutoMovieVector3 = reachOf(foot.placement.ankle);
    let rotation: IAutoMovieQuaternion = foot.placement.rotation;
    const off: number = AutoMovieEngineMath.wrapDegrees(
      humanFootHeading(rotation) - settled.yaw,
    );
    if (Math.abs(off) > twist)
      rotation = HumanFootRotation(
        settled.yaw + Math.sign(off) * twist,
        humanFootPitch(rotation),
        humanFootRoll(rotation),
      );

    // A foot held inside the ankle's side range moves under its own hip.
    const across: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: humanFootHeading(rotation),
    })({ x: 1, y: 0, z: 0 });
    const aside: number =
      (ankle.x - h.x) * across.x + (ankle.z - h.z) * across.z;
    const most: number = sideAt * Math.max(0, h.y - ankle.y);
    if (Math.abs(aside) > most) {
      const shift: number = aside - Math.sign(aside) * most;
      ankle = {
        x: ankle.x - shift * across.x,
        y: ankle.y,
        z: ankle.z - shift * across.z,
      };
    }

    // Toe articulation is fixed across this foot's ankle/floor search; every
    // trial lift fits the ankle's range again. The lift reaches at most the
    // least toe clearance: restoring a higher scheduled clearance would feed
    // the turn it answers (a raised ankle leans the shank further).
    const toe: (foot: IAutoMovieMotionHumanFoot.IPlacement) => number = toeAt(foot.toes);
    function lowest(placement: IAutoMovieMotionHumanFoot.IPlacement): number {
      return Math.min(toe(placement), heel(placement));
    }
    const ankleRange: (
      hip: IAutoMovieVector3,
      ankle: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ) => IAutoMovieQuaternion = rangeOf(humanFootHeading(rotation));

    // The lowest point after the ankle's range, with the ankle lifted by `lift`
    // and the range always applied to the foot's own rotation, so the reading
    // is one function of the lift whatever the trials before it: it rises
    // with the lift at one less the lift-to-turn gain, so while that gain
    // stays under one it is increasing and the lift that puts the foot on the
    // floor is its root.
    const own: IAutoMovieQuaternion = rotation;

    // The height the ranged foot's lowest point is lifted to: where the
    // swing carried it, but no higher than the least toe clearance of
    // walking (`walkFoot.CLEARANCE`), which every walk's swing keeps
    // through its middle; so a foot the range turns toes-down still clears
    // the floor's contact height while it travels.
    const target: number = Math.min(
      Math.max(0, lowest(foot.placement)),
      WALK_FOOT_CLEARANCE,
    );
    function placed(lift: number): IPrepareWalkReachSwingPlaced {
      const at: IAutoMovieVector3 =
        lift === 0 ? ankle : { ...ankle, y: ankle.y + lift };
      const turned: IAutoMovieQuaternion = ankleRange(h, at, own);
      return {
        ankle: at,
        rotation: turned,
        low: lowest({ ankle: at, rotation: turned }),
      };
    }

    // The lift that puts the ranged foot's lowest point on its target
    // (search), or the lift prepared for this instant raised by what still
    // sinks (`raise`).
    const read: IPrepareWalkReachSwingRead =
      given === undefined
        ? search(placed, target, h.y - ankle.y)
        : raise(placed(given), target);
    const raised: number = read.ankle.y - ankle.y;
    ankle = read.ankle;
    rotation = read.rotation;
    if (ratio === undefined)
      return { ankle, rotation, toes: foot.toes, lift: raised };

    // Stances outside the leg's reach are left and joined where they stand:
    // the reach ranges fade in from the departure and out into the landing.
    // The ankle's range does not fade in: a foot leaving the floor bears
    // nothing from that instant, and the stance it leaves already holds it
    // inside the unloaded limit (`walkReachStance`), so a quickly folding knee
    // cannot carry it past the limit while the reach ranges come in.
    const held: number = Math.min(
      share(Math.min(1, Math.max(0, ratio) / fade)),
      share(Math.min(1, Math.max(0, 1 - ratio) / fade)),
    );
    // A backward swing's flexion bound holds from its toe-off, where the
    // departure meets it, so it does not fade in with the ranges.
    let joined: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      flexed(foot.placement.ankle),
      ankle,
    )(held);
    // A landing joins the stance it reaches, which turns its ankle by its
    // own rocker and may stand a little past this swing's clamp (within the
    // margin it keeps inside the limit, `walkLeg.ANKLE`): the range goes
    // with the reach ranges into a landing, so the swing lands on that
    // stance's foot. Only a turn in place fades into its landing.
    const asked: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
      foot.placement.rotation,
      rotation,
    )(held);
    const ranged: IAutoMovieQuaternion = ankleRange(h, joined, asked);
    let turned: IAutoMovieQuaternion =
      ratio > 0.5
        ? AutoMovieEngineQuaternion.prepareSlerp(asked, ranged)(held)
        : ranged;
    const low: number = lowest({ ankle: joined, rotation: turned });
    if (low < target) joined = { ...joined, y: joined.y + target - low };

    // The ankle's range turns the foot about the ankle, which moves the
    // sole point the swing holds at its departure (`walkFoot`'s anchor, its
    // lowest socket): while the reach ranges come in, and while that point
    // is still within the floor's contact height (released as it rises to
    // twice that height), it keeps the horizontal place the swing gave it,
    // so a foot the range turns still lifts before it travels.
    const contact: number = HUMAN_FOOT_BEARING;
    const risen: number = share(
      Math.min(
        1,
        Math.max(
          0,
          (lowest({ ankle: joined, rotation: turned }) - contact) / contact,
        ),
      ),
    );
    // Only the departure half holds it: a landing joins the stance the reach
    // settled, not the swing's scheduled sole.
    const anchored: number = Math.max(1 - held, ratio < 0.5 ? 1 - risen : 0);
    if (anchored > 0) {
      // The sole socket lowest in the placement, the heel winning a tie.
      let sole: (
        foot: IAutoMovieMotionHumanFoot.IPlacement,
      ) => IAutoMovieVector3 = solesOf[0]!(foot.toes);
      let scheduled: IAutoMovieVector3 = sole(foot.placement);
      for (let i: number = 1; i < solesOf.length; ++i) {
        const other: typeof sole = solesOf[i]!(foot.toes);
        const point: IAutoMovieVector3 = other(foot.placement);
        if (point.y < scheduled.y) {
          sole = other;
          scheduled = point;
        }
      }
      const reached: IAutoMovieVector3 = sole({
        ankle: joined,
        rotation: turned,
      });
      joined = {
        x: joined.x + (scheduled.x - reached.x) * anchored,
        y: joined.y,
        z: joined.z + (scheduled.z - reached.z) * anchored,
      };
    }
    // Given the departing stance's own excess outside the reach (its reach
    // less its ankle), the departure half holds the reach from the toe-off
    // and fades out only that excess, an offset decaying from the departure
    // where the reach equals the stance it leaves: a stance left inside the
    // reach (a sprint's trailing foot at its thigh's extension) is never
    // left behind it while the hip runs on; the ankle's range then turns the
    // foot where the ankle stands. The range is read at that ankle whether or
    // not the reach moved it: near the leg's full extension the shank's lean
    // turns steeply with the ankle, so a range read at the ankle before the
    // anchor's shift differs from the one at the ankle the leg is given (a
    // sprint's trailing foot read 5.8 degrees apart there), and choosing
    // between the two by whether the reach moved the ankle at all flipped
    // the foot on a rounding.
    if (leaving !== undefined && ratio < 0.5) {
      joined = AutoMovieEngineVector3.subtract(
        reachOf(joined),
        AutoMovieEngineVector3.scale(leaving, 1 - held),
      );
      turned = ankleRange(h, joined, asked);
      const under: number = lowest({ ankle: joined, rotation: turned });
      if (under < target) joined = { ...joined, y: joined.y + target - under };
    } else if (leaving === undefined) {
      // The sole-anchor blend can pull the ankle beyond the leg's length as
      // the pelvis recedes from a backward step. Keep the boundary at full
      // extension, bringing in the swing's knee limit with its reach weight.
      const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        joined,
        h,
      );
      const squared: number = AutoMovieEngineVector3.dot(span, span);
      const maximum: number = straight + (limit - straight) * held;
      if (squared > maximum * maximum) {
        joined = AutoMovieEngineVector3.addScaled(
          h,
          span,
          maximum / Math.sqrt(squared),
        );
        const bounded: IAutoMovieQuaternion = ankleRange(h, joined, asked);
        turned =
          ratio > 0.5
            ? AutoMovieEngineQuaternion.prepareSlerp(asked, bounded)(held)
            : bounded;
      }
      // A backward swing's thigh stays on its bound through the clearance
      // raises and the sole's anchor, the knee lifting what they lift.
      const folded: IAutoMovieVector3 = flexed(joined);
      if (folded !== joined) {
        joined = folded;
        const bounded: IAutoMovieQuaternion = ankleRange(h, joined, asked);
        turned =
          ratio > 0.5
            ? AutoMovieEngineQuaternion.prepareSlerp(asked, bounded)(held)
            : bounded;
      }
    }
    return { ankle: joined, rotation: turned, toes: foot.toes, lift: raised };
  };
}

/*
 * The reader's result.
 */

/*
 * The knee's extension, degrees short of its bound (`walkReachShort.KNEE`),
 * from which a swinging leg's reach saturates toward its limit instead of
 * stopping on it: in terminal swing the hamstrings brake the knee's
 * extension before contact (Chumanov, Heiderscheit and Thelen 2011, Med Sci
 * Sports Exerc 43:525; Novacheck 1998), so the knee slows into its bound,
 * where a projection onto the limit stopped a sprinting knee extending at
 * 1,500 degrees a second within one millisecond (provisional width).
 */
export const PREPARE_WALK_REACH_SWING_EASE: number = 15;
/*
 * A foot as reached, with the lift its search found or was given.
 */
export interface IPrepareWalkReachSwingReached extends IWalkFootEnd {
  /*
   * How far the ankle was lifted to clear the floor, metres.
   */
  lift: number;
}

/*
 * How far under the floor, metres, a swinging foot's lowest point may stay once
 * its lift is settled, and the width the lift's bisection stops at: a
 * micrometre, a numeric tolerance far under the toe's 15 mm clearance
 * (`walkFoot.CLEARANCE`).
 */
const SETTLED: number = 1e-6;

/*
 * The lift that puts a ranged foot's lowest point on its target: lift by each
 * pass's penetration while a pass at least halves it, as fast as a bisection
 * step; a slower pass (a gain over a half, nearing one at a straight leg) hands
 * over to a bisection on the lift, between the last lift and the lift to hip
 * height, where the foot hangs clear of any floor.
 * Parameter placed: The foot at a lift.
 * Parameter target: The lowest point's target height, metres.
 * Parameter ceiling: The lift to hip height, metres.
 * Returns: The foot at the lift found.
 */
function search(
  placed: (lift: number) => IPrepareWalkReachSwingRead,
  target: number,
  ceiling: number,
): IPrepareWalkReachSwingRead {
  let lift: number = 0;
  let read: IPrepareWalkReachSwingRead = placed(0);
  while (read.low < target - SETTLED) {
    const next: IPrepareWalkReachSwingRead = placed(lift + target - read.low);
    if (
      next.low >= target - SETTLED ||
      target - next.low <= (target - read.low) / 2
    ) {
      lift += target - read.low;
      read = next;
      continue;
    }
    let low: number = lift + target - read.low;
    let high: number = Math.max(low, ceiling);
    let above: IPrepareWalkReachSwingRead = placed(high);
    while (high - low > SETTLED) {
      const middle: number = (low + high) / 2;
      const probe: IPrepareWalkReachSwingRead = placed(middle);
      if (probe.low >= target) {
        high = middle;
        above = probe;
      } else if (probe.low >= target - SETTLED) {
        above = probe;
        break;
      } else low = middle;
    }
    return raise(above, target);
  }
  return read;
}

/*
 * A ranged foot raised by what its lowest point still sinks under its target,
 * the closed-form last step of search.
 * Parameter read: The foot at a lift.
 * Parameter target: The lowest point's target height, metres.
 * Returns: The foot, its lowest point no lower than the target.
 */
function raise(
  read: IPrepareWalkReachSwingRead,
  target: number,
): IPrepareWalkReachSwingRead {
  return read.low >= target - SETTLED
    ? read
    : {
        ...read,
        ankle: { ...read.ankle, y: read.ankle.y + target - read.low },
        low: target,
      };
}

/*
 * Fixed physical bounds supplied by the walking reach rule's owner.
 */
interface IBounds {
  /*
   * Minimum knee flexion, degrees.
   */
  knee: number;

  /*
   * Maximum thigh extension, degrees.
   */
  extension: number;

  /*
   * Maximum ankle side lean, degrees.
   */
  side: number;

  /*
   * Maximum hip twist, degrees.
   */
  twist: number;

  /*
   * Swing share over which the ranges enter or leave.
   */
  fade: number;
}

interface IPrepareWalkReachSwingRead {
  ankle: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  low: number;
}

interface IPrepareWalkReachSwingPlaced {
  ankle: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  low: number;
}

/*
 * A span carried smoothly to a limit: unchanged up to `from`, then the
 * exponential approach `limit - w exp(-(d - from) / w)` with `w = limit -
 * from`, which meets the identity there with the same value and slope and
 * never passes the limit, so the reached point's velocity never jumps. It is
 * the soft reach of ozz-animation's two-bone IK (ozz-animation 744eb9d,
 * `src/animation/runtime/ik_two_bone_job.cc`, `SoftenTarget`: `da + ds - ds
 * ratio` with `alpha = (d - da) / ds`), with the exponential its `ratio`
 * approximates by `3^4 / (alpha + 3)^4`.
 * Parameter from: Where saturation begins, metres, below `limit`.
 * Parameter limit: The span never passed, metres.
 * Returns: The reached span of an asked one, metres.
 */
export function prepareWalkReachSwingSaturate(
  from: number,
  limit: number,
): (d: number) => number {
  const w: number = limit - from;
  return (d: number): number =>
    d <= from || w <= 0
      ? Math.min(d, limit)
      : limit - w * Math.exp(-(d - from) / w);
}

/*
 * Prepare the reading of a leg's thigh flexion, the bound a backward swing
 * keeps (see `prepareWalkReachSwing`).
 * Parameter body: The fixed body and leg lengths.
 * Parameter side: The leg.
 * Returns: The thigh's forward angle from the pelvis's vertical in the leg's
 * own plane, radians, the knee bent forward, for an ankle under a settled
 * pelvis.
 */
export function prepareWalkReachSwingPrepareFlexion(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (settled: IWalkSwingPelvis, ankle: IAutoMovieVector3) => number {
  const behind: (reach: number) => number =
    prepareWalkLegBehind(body);
  const hipOf: (settled: IWalkSwingPelvis) => IAutoMovieVector3 =
    side === "left"
      ? ({ hips }) => hips.left
      : ({ hips }) => hips.right;
  return (settled: IWalkSwingPelvis, ankle: IAutoMovieVector3): number => {
    const frame: IAutoMovieQuaternion =
      settled.pelvis ??
      humanPostureHeading({ yaw: settled.yaw, pitch: 0, roll: 0 });
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      ankle,
      hipOf(settled),
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame),
      v,
    );
    return (
      Math.atan2(local.z, Math.hypot(local.x, local.y)) +
      behind(AutoMovieEngineVector3.length(v))
    );
  };
}
