import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareWalkLegHeelRise } from "./walkLeg";
import { WALK_FOOT_STANCE_STRIKE } from "./walkFootStance";
import { WALK_LEG_ROCKER } from "./walkLeg";
import { WALK_STEP_FOOT_PUSH } from "./walkStepFoot";
import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/*
 * The stance of a gait with a flight, as the spring-mass model of running has
 * it (Blickhan 1989, J Biomech 22:1217; McMahon and Cheng 1990, J Biomech 23
 * Suppl 1:65): the leg lands nearly straight, compresses to mid-stance, where
 * the centre of mass is lowest, and extends again to leave as it landed, the
 * leg's length from the hip to the contact the same at both ends. The knee is
 * flexed about 20 degrees at contact and at toe-off and about 45 at mid-stance
 * (Novacheck 1998, Gait Posture 7:77; the values provisional inside the
 * reported curves).
 *
 * In a cruising step the pelvis then stands, at contact, at the height where
 * the hip reaches the foot with the contact knee, the foot struck on its heel
 * or, with its heel held up, on its ball, and at mid-stance at the height where
 * it stands over the middle of the contact with the mid-stance knee, the heel
 * risen as far as the ankle's dorsal room asks (`walkLeg.heelRise`); the
 * pelvis's oscillation, lowest at mid-stance and one period long, runs through
 * both. The foot leaves at the pitch about its ball that sets the ankle at the
 * contact knee's reach from the hip at that height, no steeper than a walk's
 * push and no shallower than its held heel.
 */

/*
 * A cruising stance's oscillation and push.
 */
export interface IRunStanceStance {
  /*
   * The pelvis's oscillation about standing, hip heights: its mean and its
   * amplitude, lowest at mid-stance.
   */
  bob: IStanceBob;

  /*
   * The toe-off pitch, degrees toes-down.
   */
  push: number;
}

/*
 * The knee's flexion at contact and at toe-off, degrees (provisional,
 * Novacheck 1998).
 */
export const RUN_STANCE_CONTACT: number = 20;

/*
 * The knee's flexion at mid-stance, degrees (provisional, Novacheck 1998:
 * about 40 to 45).
 */
export const RUN_STANCE_MIDDLE: number = 45;

/*
 * The knee flexion at the mid-stance search's deep end, degrees: well past
 * `MIDDLE` and inside the knee's range.
 */
export const RUN_STANCE_BRACKET: number = 120;

interface IPlanReachAt {
  z: number;
  y: number;
}

interface IPlanStruck {
  z: number;
  y: number;
}

interface IPlanAbout {
  z: number;
  y: number;
}

interface IPlanProps {
  stride: number;
  share: number;
  front: number;
  lead: number;
  heels: number;
}

interface IStanceBob {
  mean: number;
  amplitude: number;
}

/*
 * A cruising stance of a gait with a flight.
 * Parameter body: The body.
 * Returns: The oscillation and the push, by the cruising step in metres, the
 * swing in step periods, how far ahead of the pelvis the landing ankle lies in
 * steps, how far ahead of the ankle the middle of the contact lies in metres,
 * and how far the heel is held up through stance, degrees (0 for a heel
 * strike).
 */
export function preparePlanRunStance(
  body: IAutoMovieMotionHumanBody,
): (props: IPlanProps) => IRunStanceStance {
  const hip: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
  const knee: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!;
  const ankle: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const thigh: number = distance(hip, knee);
  const shank: number = distance(knee, ankle);
  const thighSquared: number = thigh * thigh;
  const shankSquared: number = shank * shank;
  const twiceProduct: number = 2 * thigh * shank;
  function leg(flexion: number): number {
    return Math.sqrt(
      thighSquared +
        shankSquared +
        twiceProduct * Math.cos((flexion * Math.PI) / 180),
    );
  }
  const heel: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "left",
    "heel",
  )();
  const mtp: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    "left",
    "mtp",
  )();

  // The ankle about a point fixed on the floor, the foot pitched toes-up by
  // `degrees`: its height over the floor and how far ahead of the point.
  function prepareAbout(
    point: IAutoMovieVector3,
  ): (degrees: number) => IPlanAbout {
    const z: number = -point.z;
    const y: number = -point.y;
    const height: number = point.y - heel.y;
    return (degrees: number): IPlanAbout => {
    const r: number = (degrees * Math.PI) / 180;
    const cosine: number = Math.cos(r);
    const sine: number = Math.sin(r);
    return {
      z: z * cosine - y * sine,
      y: height + (z * sine + y * cosine),
    };
    };
  }
  const aboutHeel: (degrees: number) => IPlanAbout = prepareAbout(heel);
  const aboutMtp: (degrees: number) => IPlanAbout = prepareAbout(mtp);
  const contact: number = leg(RUN_STANCE_CONTACT);
  const bracket: number = leg(RUN_STANCE_BRACKET);
  const rise: ReturnType<typeof prepareWalkLegHeelRise> =
    prepareWalkLegHeelRise(body, "left");
  const pivotOf: ReturnType<typeof prepareHumanFootPivot> =
    prepareHumanFootPivot(body, "left", "mtp");
  const l: number = body.measure.hipHeight;
  return (props: IPlanProps): IRunStanceStance => {
  const above: number = -heel.y;

  // Contact: the ankle `front` steps ahead of the pelvis when flat, struck
  // on the heel, or on the ball with the heel held up `heels` degrees.
  const struck: IPlanStruck =
    props.heels > 0
      ? aboutMtp(-props.heels)
      : aboutHeel(WALK_FOOT_STANCE_STRIKE);
  const ahead: number =
    props.front * props.stride + (props.heels > 0 ? mtp.z : heel.z) + struck.z;
  const landing: number =
    struck.y + Math.sqrt(Math.max(0, contact * contact - ahead * ahead));
  // Mid-stance: the hip over the middle of the contact, the foot on its
  // footprint with its heel risen as far as the ankle's dorsal room asks
  // (`walkLeg.heelRise`), at the height that bends the knee `MIDDLE`.
  const flat: IAutoMovieVector3 = {
    x: ankle.x,
    y: above,
    z: ankle.z - props.lead,
  };
  const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(flat, mtp);
  const rocker: (
    hip: IAutoMovieVector3,
    pitch: number,
    dorsalAt?: number,
  ) => number = rise(ball, 0, WALK_LEG_ROCKER);
  const pivot: (
    pitch: number,
    contact?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanFoot.IPlacement = pivotOf(ball, 0);
  function bent(height: number): number {
    const at: IAutoMovieVector3 = { x: hip.x, y: height, z: ankle.z };
    const pitch: number = rocker(at, -props.heels);
    const d: number = distance(at, pivot(pitch).ankle);
    return (
      (Math.acos(
        Math.max(
          -1,
          Math.min(1, (d * d - thighSquared - shankSquared) / twiceProduct),
        ),
      ) *
        180) /
      Math.PI
    );
  }
  // The bracket's low end bends the knee far past any running stance's
  // (`MIDDLE`), so the height sought lies inside it.
  let deep: number = above + bracket;
  let tall: number = above + thigh + shank;
  for (let i: number = 0; i < 40; i++) {
    const mid: number = (deep + tall) / 2;
    if (bent(mid) > RUN_STANCE_MIDDLE) deep = mid;
    else tall = mid;
  }
  const middle: number = (deep + tall) / 2;

  // A cosine lowest at mid-stance, one period long: the stance's ends lie
  // `1 - share / 2` periods either side of its middle.
  const end: number = -Math.cos(Math.PI * props.share);
  const amplitude: number = Math.max(0, (landing - middle) / (1 + end));
  const mean: number = middle + amplitude - hip.y;

  // Toe-off: the pelvis as high as at the landing, the ankle trailing by the
  // stance after the pelvis passed it, the heel raised about the ball.
  const trail: number = (2 - props.share - props.front) * props.stride;
  function reach(push: number): number {
    const at: IPlanReachAt = aboutMtp(-push);
    const z: number = -trail + mtp.z + at.z;
    const y: number = landing - at.y;
    return Math.hypot(z, y);
  }
  let low: number = props.heels;
  let high: number = Math.max(props.heels, WALK_STEP_FOOT_PUSH);
  if (reach(high) >= contact) low = high;
  else if (reach(low) > contact)
    for (let i: number = 0; i < 40; i++) {
      const mid: number = (low + high) / 2;
      if (reach(mid) > contact) low = mid;
      else high = mid;
    }
  return {
    bob: { mean: mean / l, amplitude: amplitude / l },
    push: low,
  };
  };
}

/*
 * What a foot in flight claims of the pelvis: it bears nothing, so it asks no
 * lowering of its own, only what its stance claimed as it left and what its
 * next stance claims as it lands, passed from one to the other on a
 * minimum-jerk weight (Flash and Hogan 1985), so the pelvis is continuous
 * with its rate through both contact events.
 * Parameter ends: The lowering the leg claims at its toe-off and at its heel
 * strike, metres.
 * Returns: The claim at a ratio of the swing, metres.
 */
export function prepareRunStanceAirborne(
  ends: readonly [number, number],
): (u: number) => number {
  const left: number = ends[0];
  const gap: number = ends[1] - ends[0];
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (u: number): number =>
    left + gap * share(Math.min(1, Math.max(0, u)));
}

/*
 * The distance between two points, metres.
 */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
