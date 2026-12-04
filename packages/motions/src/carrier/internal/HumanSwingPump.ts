import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlayground,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanRideRide, HUMAN_RIDE_TAKE } from "../../internal/rider-placement/riding/HumanRide";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { HumanSwingPumpData } from "./HumanSwingPumpData";

/*
 * Pump a swing from the seat: the seated ride with the hands on the chains
 * (`HumanRide`), leaning back with the legs extended while the seat swings
 * forward along the rider's facing and sitting up with the knees bent while it
 * swings back, each change centred on the turning point the scene's seat
 * passes. Seated pumping turns the body at the turning points (Case and
 * Swanson, Am J Phys 58:463, 1990; Wirkus, Rand and Ruina, College Math J
 * 29:266, 1998, https://www.maa.org/pubs/CMJ_September98.html); `increment`
 * gives the swing angle one such turn adds for this body.
 * Parameter context: The seated entry, the hanging seat and the lean.
 * Returns: The seated ride with the pumping posture.
 * For a lean out of range or beyond the arms' reach on
 * the chains, a rider wider across the seated thighs than the seat, or a ride
 * the seat refuses.
 */
export function HumanSwingPump(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlayground.ISwingPumpParams>,
): IAutoMovieMotionHumanActionPlan {
  const {
    on,
    seat,
    hands,
    duration: end,
    lean,
  }: IAutoMovieMotionHumanPlayground.ISwingPumpParams = context.params;
  AutoMovieMotionHumanRefusal.Bound.within("lean", lean, 0, 45, "deg");

  // A rider wider across the seated thighs than the seat is refused.
  const width: number | undefined = context
    .prop(on)
    .prop.affordances?.find(
      (item: IAutoMovieAffordance): boolean => item.id === seat,
    )?.width;
  const breadth: number =
    2 * (context.body.measure.hipHalfWidth + context.body.measure.thighRadius);
  if (width !== undefined && breadth > width)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "seat",
      value: seat,
      feasible: { kind: "range", minimum: 0, maximum: width, unit: "m" },
      reason: `the rider's seated breadth of ${breadth.toFixed(3)} m exceeds the ${width.toFixed(3)} m seat`,
      fix: "seat a smaller rider or choose a wider seat",
    });
  const ride: IAutoMovieMotionHumanActionPlan = humanRideRide.plan({
    ...context,
    params: { on, duration: end, seat, hands },
  });
  const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle(HumanSwingPumpData.UP)(
      context.entry.posture.yaw,
    ),
    { x: 0, y: 0, z: 1 },
  );
  const target: IAutoMovieMotionTarget = {
    kind: "prop",
    subject: on,
    point: seat,
  };
  const aimSeat: ReturnType<typeof context.prepareAim> =
    context.prepareAim(target);
  const seatAt = (t: number): IAutoMovieVector3 =>
    aimSeat(context.offset + t).point;
  const forward = (t: number): number =>
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(
        seatAt(t + HumanSwingPumpData.STEP / 2),
        seatAt(t - HumanSwingPumpData.STEP / 2),
      ),
      facing,
    );

  // The turning points: where the seat's velocity along the facing changes sign.
  const turns: number[] = [];
  let previous: number = forward(0);
  for (
    let t: number = HumanSwingPumpData.STEP;
    t <= ride.end;
    t += HumanSwingPumpData.STEP
  ) {
    const now: number = forward(t);
    if (now !== 0 && previous !== 0 && Math.sign(now) !== Math.sign(previous))
      turns.push(t - HumanSwingPumpData.STEP / 2);
    if (now !== 0) previous = now;
  }
  const pumped: (t: number) => number = preparePumped(
    forward(HumanSwingPumpData.STEP) > 0 ? 1 : 0,
    turns,
  );
  const tuck: number = HumanSwingPumpData.EXTENDED - HumanSwingPumpData.TUCKED;
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const pumping = (t: number): IAutoMovieMotionHumanPosture => {
    const posture: IAutoMovieMotionHumanPosture = ride.posture(t);
    // The pumping posture grows from the seated entry while the hands take
    // the chains, so the ride begins where the sit ended.
    const weight: number =
      pumped(t) * share(Math.min(1, t / HUMAN_RIDE_TAKE));
    const spine: readonly [number, number, number] = posture.joints.spine ?? [
      0, 0, 0,
    ];
    const knee: number = HumanSwingPumpData.TUCKED + tuck * weight;
    const left: readonly [number, number, number] = posture.joints
      .leftLowerLeg ?? [0, 0, 0];
    const right: readonly [number, number, number] = posture.joints
      .rightLowerLeg ?? [0, 0, 0];
    return {
      ...posture,
      joints: {
        ...posture.joints,
        spine: [spine[0] - lean * weight, spine[1], spine[2]],
        leftLowerLeg: [knee, left[1], left[2]],
        rightLowerLeg: [knee, right[1], right[2]],
      },
    };
  };

  // The hands must keep the chains at full lean: a lean that carries a
  // shoulder further from the wrist its chain grip takes than the
  // straightened arm reaches is refused, never left to slip. The shoulder
  // is read off the posture and the wrist off the grip's own goal, so no
  // stretch the arm's fit gives can hide the reach.
  const middles: number[] = [0, ...turns, ride.end]
    .slice(1)
    .map((turn: number, index: number, ends: number[]): number =>
      index === 0 ? turn / 2 : (ends[index - 1]! + turn) / 2,
    );
  const full: number | undefined = middles.find(
    (t: number): boolean => pumped(t) === 1,
  );
  if (full !== undefined) {
    const leaning: IAutoMovieMotionHumanPosture = pumping(full);
    const bones: IAutoMovieResolvedBones =
      context.body.poseResolution.resolveMap(
        prepareResolveHumanPosture(context.body)(leaning).pose,
      );
    const arms: readonly IGrip[] = [
      {
        side: "left",
        wrist: hands.left === undefined ? undefined : leaning.limbs.leftArm,
        shoulder: AutoMovieEngineBoneIndex.leftUpperArm,
      },
      {
        side: "right",
        wrist: hands.right === undefined ? undefined : leaning.limbs.rightArm,
        shoulder: AutoMovieEngineBoneIndex.rightUpperArm,
      },
    ];
    for (const arm of arms) {
      const wrist: IAutoMovieVector3 | undefined = arm.wrist?.point;
      if (wrist === undefined) continue;
      const slip: number =
        AutoMovieEngineVector3.distance(
          bones[arm.shoulder]!.worldPosition,
          wrist,
        ) -
        (context.body.measure.upperArm + context.body.measure.forearm);
      if (slip > HumanSwingPumpData.SLIP)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "lean",
          value: lean,
          feasible: null,
          reason: `at ${lean} degrees of lean the ${arm.side} shoulder lies ${slip.toFixed(3)} m beyond the straightened arm's reach of its chain grip`,
          fix: "lean back less, or hold the chains lower",
        });
    }
  }
  return { ...ride, posture: pumping };
}

/*
 * How far the rider leans back at a second: 1 leaning back with the legs
 * extended, 0 sitting up tucked, each turning point changing it over `TURN`
 * seconds centred on it.
 * Parameter opening: The lean at the start, 1 or 0.
 * Parameter turns: The seat's turning points, ascending seconds.
 */
function preparePumped(
  opening: number,
  turns: readonly number[],
): (t: number) => number {
  const starts: number[] = turns.map(
    (turn: number): number => turn - HumanSwingPumpData.TURN / 2,
  );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    let weight: number = opening;
    for (const start of starts) {
      const u: number = share((t - start) / HumanSwingPumpData.TURN);
      if (u <= 0) break;
      weight = weight + (1 - 2 * weight) * u;
      if (u < 1) break;
    }
    return weight;
  };
}

/*
 * One arm's chain grip: its side, the goal of its hand at full lean and its
 * shoulder's bone.
 */
interface IGrip {
  side: "left" | "right";
  wrist: IAutoMovieHumanLimbGoal | undefined;
  shoulder: number;
}
/*
 * The swing angle a seated rider's change of posture adds at a turning point.
 */
export namespace HumanSwingPump {
  /*
   * Only the lengths and body mass used by the swing's moment balance.
   */
  export interface IIncrementBody {
    profile: Pick<IAutoMovieMotionHumanBody["profile"], "mass">;
    measure: Pick<
      IAutoMovieMotionHumanBody["measure"],
      "shoulderHeight" | "hipHeight" | "thigh" | "shank"
    >;
  }

  /*
   * The swing angle one change between the tucked and the leaning posture adds,
   * by conservation of angular momentum about the pivot while the body turns at
   * a turning point, where the swing is still (Wirkus, Rand and Ruina 1998).
   * The body is point masses at its segments' centres of mass, with Winter's
   * mass fractions and centre-of-mass ratios (Winter, Biomechanics and Motor
   * Control of Human Movement, 4th ed., Table 4.1): head, arms and trunk 0.678
   * at 0.626 of the hip-to-shoulder length, thighs 0.100 at 0.433, shanks
   * 0.0465 at 0.433 and feet 0.0145 at the ankle. The hip sits at the seat and
   * the thighs stay level; the trunk turns back by `lean` and the shanks swing
   * from hanging to level.
   * Parameter body: The rider.
   * Parameter hang: Pivot to seat, metres.
   * Parameter lean: The trunk's lean back, degrees.
   * Returns: The added swing angle, degrees.
   */
  export function increment(
    body: IIncrementBody,
    hang: number,
    lean: number,
  ): number {
    const mass: number = body.profile.mass;
    const trunk: number = body.measure.shoulderHeight - body.measure.hipHeight;
    const thigh: number = body.measure.thigh;
    const shank: number = body.measure.shank;

    // Positions in the swing's plane: z forward, y up, the pivot at the origin.
    const hip: PlanePoint = [0, -hang];
    const knee: PlanePoint = [thigh, -hang];
    const tilt: number = lean * AutoMovieEngineQuaternion.DEG2RAD;

    // Each part: mass, its centre of rotation, radius, start and end angle (radians from +z toward +y).
    const parts: readonly ITurningPart[] = [
      {
        mass: 0.678 * mass,
        centre: hip,
        radius: 0.626 * trunk,
        from: Math.PI / 2,
        to: Math.PI / 2 + tilt,
      },
      {
        mass: 2 * 0.0465 * mass,
        centre: knee,
        radius: 0.433 * shank,
        from: -Math.PI / 2,
        to: 0,
      },
      {
        mass: 2 * 0.0145 * mass,
        centre: knee,
        radius: shank,
        from: -Math.PI / 2,
        to: 0,
      },
    ];
    const level: number = 2 * 0.1 * mass;
    const thighAt: PlanePoint = [0.433 * thigh, -hang];

    // The internal angular momentum the turn sweeps: for a point on a
    // circle of radius r about centre c, the integral of r x dr is
    // c x (q2 - q1) + r^2 (b2 - b1).
    let swept: number = 0;
    let inertia: number = level * (thighAt[0] ** 2 + thighAt[1] ** 2);
    for (const { mass: m, centre, radius, from, to } of parts) {
      const q1: PlanePoint = [radius * Math.cos(from), radius * Math.sin(from)];
      const q2: PlanePoint = [radius * Math.cos(to), radius * Math.sin(to)];
      swept +=
        m *
        (centre[0] * (q2[1] - q1[1]) -
          centre[1] * (q2[0] - q1[0]) +
          radius * radius * (to - from));
      for (const q of [q1, q2])
        inertia +=
          (m / 2) * ((centre[0] + q[0]) ** 2 + (centre[1] + q[1]) ** 2);
    }
    return Math.abs(swept / inertia) / AutoMovieEngineQuaternion.DEG2RAD;
  }
}

/*
 * A point in the swing's plane: forward `z` then up `y`, metres from the pivot.
 */
type PlanePoint = readonly [number, number];

/*
 * One body part turning on a circle in the swing's plane.
 */
interface ITurningPart {
  /*
   * Mass, kilograms.
   */
  mass: number;

  /*
   * The centre it turns about.
   */
  centre: PlanePoint;

  /*
   * Its centre of mass's distance from that centre, metres.
   */
  radius: number;

  /*
   * Start and end angles from forward toward up, radians.
   */
  from: number;

  /*
   * End angle, radians.
   */
  to: number;
}
