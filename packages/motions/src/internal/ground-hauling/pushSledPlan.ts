import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFreedomChoice,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPushSled,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanWalkParams,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import type { HumanArmJointTrajectoryReader } from "../arm-joint-tracks/HumanArmJointTrajectoryReader";
import type { IHumanArmJointTrajectoryCarrier } from "../arm-joint-tracks/IHumanArmJointTrajectoryCarrier";
import type { IHumanArmJointTrajectoryInput } from "../arm-joint-tracks/IHumanArmJointTrajectoryInput";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmJointTrajectoryCarrier } from "../arm-joint-tracks/prepareHumanArmJointTrajectoryCarrier";
import { prepareHumanTrunkPoseSunk } from "../trunk-pose/prepareHumanTrunkPoseSunk";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";
import { planStand } from "../locomotion/planStand";
import { planWalk } from "../gait-admission/planWalk";
import { walkDelayed } from "../locomotion/walkDelayed";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_CHEST } from "../body-kinematics/HUMAN_BONES_CHEST";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { humanFreedomChoiceChosen } from "../contact-freedom/humanFreedomChoiceChosen";
import {
  prepareHumanHandAlignment,
} from "../hand-kinematics/prepareHumanHandAlignment";
import { prepareHumanSampledTrajectory } from "../posture-curves/sampling/prepareHumanSampledTrajectory";
import {
  preparePlaceHumanHandSurface,
} from "../hand-placement/preparePlaceHumanHandSurface";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { STRIKING_ROLL_LIMITS } from "../striking-held/STRIKING_ROLL_LIMITS";
import { pushSledHandles } from "./pushSledHandles";
import { RANGE as PUSH_SLED_STANCE_RANGE } from "./push-sled-stance/RANGE";
import type { IHandle as IPushSledHandlesHandle } from "./push-sled-handles/IHandle";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { SETTLE as PUSH_SLED_SETTLE } from "./push-sled/SETTLE";
import type { IStance as IPushSledStanceStance } from "./push-sled-stance/IStance";
import { solved as pushSledStanceSolved } from "./push-sled-stance/solved";
import { prepare as pushSledCarryPrepare } from "./push-sled-carry/prepare";
import type { IHold as IPushSledCarryHold } from "./push-sled-carry/IHold";
import { SAMPLES as PUSH_SLED_SAMPLES } from "./push-sled/SAMPLES";
import { preparePoint as humanHandPreparePoint } from "../hand-placement/human-hand/preparePoint";
import { TURN as PUSH_SLED_TURN } from "./push-sled/TURN";
import type { IFrame as IPushSledCarryFrame } from "./push-sled-carry/IFrame";

/**
 * Plan a push.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the lean or the asked incline is out of range,
 * the walk or the stand is shorter than the settle, the prop lacks a named
 * handle, or a fist does not reach its handle as the grip closes; and
 * whatever the walk refuses.
 */
export function pushSledPlan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPushSled.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanPushSled.IParams = context.params;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const lean: number = p.lean ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within(
    "lean",
    lean,
    0,
    PUSH_SLED_STANCE_RANGE,
    "degrees",
  );
  if (p.incline !== undefined)
    AutoMovieMotionHumanRefusal.Bound.within(
      "incline",
      p.incline,
      -PUSH_SLED_STANCE_RANGE,
      PUSH_SLED_STANCE_RANGE,
      "degrees",
    );

  const grips: Record<AutoMovieHumanSide, IPushSledHandlesHandle> =
    pushSledHandles(context, p.sled, p.left ?? "left", p.right ?? "right");
  const leftHand: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    "left",
    "grip",
    "fist",
  )();
  const rightHand: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    "right",
    "grip",
    "fist",
  )();
  const walking: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams> =
    {
      ...context,
      offset: context.offset + PUSH_SLED_SETTLE,
      params: {
        to: p.to,
        pace: "slow",
        armSwing: 0,
        ...(p.facing === undefined ? {} : { facing: p.facing }),
      },
    } as IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>;

  // Take the handles before moving the load, or stand against it throughout.
  const base: IAutoMovieMotionHumanActionPlan =
    p.duration === undefined
      ? walkDelayed(planWalk(walking), PUSH_SLED_SETTLE)
      : planStand({
          ...context,
          params: { hold: p.duration },
        } as IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>);
  const duration: number = base.end;
  AutoMovieMotionHumanRefusal.Bound.above(
    "walk",
    duration,
    PUSH_SLED_SETTLE,
    "s",
  );

  // The trunk inclined into the push by a hinge at the hips, the pelvis
  // and the spine sharing it by the lumbopelvic rhythm
  // (`humanTrunkPoseSunk`), and the sink onto bent knees, both
  // read from the handles (`pushSledStance`), a share of the way in.
  const stance: IPushSledStanceStance = pushSledStanceSolved(
    body,
    base,
    PUSH_SLED_SETTLE,
    context.entry.feet,
    { left: grips.left.frame, right: grips.right.frame },
    lean,
    p.incline,
  );
  const sunk: ReturnType<typeof prepareHumanTrunkPoseSunk> =
    prepareHumanTrunkPoseSunk(body);
  function leaned(
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ): IAutoMovieMotionHumanPosture {
    return sunk(posture, stance.sink * weight, stance.incline * weight, 0);
  }
  const trunkOf: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, HUMAN_BONES_CHEST);
  function chest(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBone {
    return trunkOf(posture)[AutoMovieEngineBoneIndex.chest]!;
  }
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();

  const taking: IAutoMovieMotionHumanPosture = leaned(
    base.posture(PUSH_SLED_SETTLE),
    1,
  );
  const arrived: IAutoMovieResolvedBone = chest(taking);
  const carry: ReturnType<typeof pushSledCarryPrepare> =
    pushSledCarryPrepare(arrived);
  // An arm's goal on a hold: where the arm cannot meet its turn, the grip
  // socket stays on the handle and the turn gives.
  function goal(
    socket: IAutoMovieVector3,
    hold: IPushSledCarryHold,
  ): IAutoMovieHumanLimbGoal {
    return {
      point: hold.wrist.point,
      rotation: hold.wrist.rotation,
      contact: socket,
      bend: hold.bend,
    };
  }
  // One hand's fit: the arm's key and the hand's bones are the hand's own.
  function prepareFit(
    side: AutoMovieHumanSide,
    socket: IAutoMovieVector3,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    hold: IPushSledCarryHold,
  ) => IAutoMovieResolvedBones {
    const arm: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
    const readHand: IHumanPoseBones = preparePoseBones(body, [`${side}Hand`]);
    return (
      posture: IAutoMovieMotionHumanPosture,
      hold: IPushSledCarryHold,
    ): IAutoMovieResolvedBones => {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      limbs[arm] = goal(socket, hold);
      return readHand(resolve({ ...posture, limbs }).pose);
    };
  }

  // Where the arms take the handles when the grips close: each hand's turn
  // about its handle, wrapped the whole way round a round post and held at
  // the authored turn (or its half turn) otherwise, and its place along the
  // grip band, chosen by the shared chooser (`HumanFreedomChoice`), judged
  // by the fitted arm at the grip and at `SAMPLES` of the push, the worst
  // counting: the fist sits where the wrist's range holds it through the
  // push. The wrist the arm takes it with is what the push keeps, so the
  // hands never ask a turn the arms gave up, and the load riding one hand
  // stays where the other holds it.
  const pushing: IAutoMovieMotionHumanPosture[] = PUSH_SLED_SAMPLES.map(
    (ratio: number): IAutoMovieMotionHumanPosture =>
      leaned(
        base.posture(PUSH_SLED_SETTLE + ratio * (duration - PUSH_SLED_SETTLE)),
        1,
      ),
  );
  type Grasp = {
    point: IAutoMovieVector3;
    hold: IPushSledCarryHold;
    off: number;
  };
  type Held = { hold: IPushSledCarryHold; off: number };
  function take(
    side: AutoMovieHumanSide,
    grip: IPushSledHandlesHandle,
    hand: IAutoMovieMotionHumanHand.IFrame,
    fit: ReturnType<typeof prepareFit>,
  ): Held {
    const align: ReturnType<typeof prepareHumanHandAlignment> =
      prepareHumanHandAlignment(hand);
    const gripAt: ReturnType<typeof humanHandPreparePoint> =
      humanHandPreparePoint(body, side, "grip", "fist");
    const { frame: at, symmetry, length } = grip;
    const handIndex: number = side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
    // The turn about the handle's wrapped axis, the same axis for every grasp.
    const turnAbout: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(at.forward);
    const place: ReturnType<typeof preparePlaceHumanHandSurface> =
      preparePlaceHumanHandSurface(hand.point);
    const solve: ReturnType<ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveAt>> =
      AutoMovieMotionHumanBend.prepareSolveAt({
        body,
        side,
        fallback: "hang",
      })({ posture: taking });

    // A turn and a place on the handle: the point, the hold the arm takes
    // it with, its elbow toward its place of least joint strain
    // (`AutoMovieMotionHumanBend.prepareSolveAt`), and how far the fitted fist is
    // off the point.
    function grasp(values: readonly number[]): Grasp {
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        at.point,
        AutoMovieEngineVector3.scale(at.forward, values[1]!),
      );
      const wrist: IAutoMovieMotionHumanHand.IWrist = place(
        point,
        align({
          normal: AutoMovieEngineQuaternion.rotateVector(
            turnAbout(values[0]!),
            at.normal,
          ),
          forward: at.forward,
        }),
      );
      const bend: IAutoMovieVector3 = solve(wrist);
      const bones: IAutoMovieResolvedBones = fit(taking, { wrist, bend });
      const fitted: IAutoMovieResolvedBone = bones[handIndex]!;
      return {
        point,
        hold: {
          wrist: {
            point: fitted.worldPosition,
            rotation: fitted.worldRotation,
          },
          bend,
        },
        off: AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(gripAt(bones), point),
        ),
      };
    }
    // The turns tried first: round a round post `TURN` apart, nearest the
    // authored turn first, so the search starts on every side of it (the
    // wrist's ranges leave several basins); a half turn on a flat handle.
    const turns: number[] = [0];
    if (symmetry === "round")
      for (let k: number = PUSH_SLED_TURN; k <= 180; k += PUSH_SLED_TURN)
        turns.push(...(k < 180 ? [k, -k] : [k]));
    else if (symmetry === "half") turns.push(180);
    const choice: IAutoMovieMotionHumanFreedomChoice.IChoice =
      humanFreedomChoiceChosen({
        tried: turns.map((turn: number): number[] => [turn, 0]),
        freedoms: [
          {
            kind: "wrapped",
            step: symmetry === "round" ? PUSH_SLED_TURN : 0,
            period: 360,
          },
          {
            kind: "bounded",
            step: length / 4,
            least: -length / 2,
            greatest: length / 2,
          },
        ],
        judge: function* (
          values: readonly number[],
        ): Generator<number, void, undefined> {
          const taken: Grasp = grasp(values);
          yield taken.off;

          // Through the push the hands and the load are carried as one.
          for (let index: number = 0; index < pushing.length; ++index) {
            const posture: IAutoMovieMotionHumanPosture = pushing[index]!;
            const frame: IPushSledCarryFrame = carry(chest(posture));
            const carried: IPushSledCarryHold = frame.hold(taken.hold);
            yield AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(
                gripAt(fit(posture, carried)),
                AutoMovieEngineVector3.add(
                  carried.wrist.point,
                  AutoMovieEngineQuaternion.rotateVector(
                    frame.turn,
                    AutoMovieEngineVector3.subtract(
                      taken.point,
                      taken.hold.wrist.point,
                    ),
                  ),
                ),
              ),
            );
          }
        },
      });
    return { hold: grasp(choice.values).hold, off: choice.miss };
  }
  const taken: Record<AutoMovieHumanSide, Held> = {
    left: take("left", grips.left, leftHand, prepareFit("left", leftHand.point)),
    right: take(
      "right",
      grips.right,
      rightHand,
      prepareFit("right", rightHand.point),
    ),
  };

  // A handle the fist does not keep, as the grip closes or through the
  // push, would be held in the air: the push is refused, the body to stand
  // nearer.
  const most: number = STRIKING_ROLL_LIMITS.MISS;
  for (const side of ["left", "right"] as const) {
    const off: number = taken[side].off;
    if (off > most)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "sled",
        value: off,
        feasible: { kind: "range", minimum: 0, maximum: most, unit: "m" },
        reason: `the ${side} fist stays ${(off * 1000).toFixed(0)} mm off its handle at worst as the grip closes or through the push, the arms leaning in at full reach`,
        fix: "stand nearer the sled before pushing it, or push one whose handles are within the arms' reach",
      });
  }

  // The hands reach for the holds they keep, so the reach ends where the
  // hold begins.
  const kept: Record<AutoMovieHumanSide, IPushSledCarryHold> = {
    left: taken.left.hold,
    right: taken.right.hold,
  };
  const fist: IAutoMovieMotionHumanPosture["joints"] = {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
  };
  const sides: AutoMovieHumanSide[] = ["left", "right"];

  // The arms carried on the leaning walk from the entry's arms to the
  // handles by `SETTLE`, then held on them as the load is carried, the
  // fists closed from the grip on.
  // The walking arms the grips take over from during the settle, solved at
  // knots AutoKnots places over the settle (Vitenti et al. 2024,
  // arXiv:2412.13423) to the film's angular refinement
  // (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`) and read from their
  // trajectory (`prepareHumanSampledTrajectory`), so a read resolves no posture.
  const anglesOf: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanArmAnglesAngles>
  > = {
    left: prepareHumanArmAnglesAngles("left"),
    right: prepareHumanArmAnglesAngles("right"),
  };
  const settling: (t: number) => number[] = prepareHumanSampledTrajectory(
    {
      start: 0,
      end: PUSH_SLED_SETTLE,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
      },
      step: HUMAN_ARM_TRAJECTORY_STEP,
      sample: (t: number): number[] => {
        const walked: IAutoMoviePose = resolve(
          leaned(base.posture(t), share(Math.min(1, t / PUSH_SLED_SETTLE))),
        ).pose;
        const out: number[] = [];
        for (const side of ["left", "right"] as const) {
          const angles: IAutoMovieMotionHumanArmAngles.IAngles =
            anglesOf[side](walked);
          out.push(...angles.upper, ...angles.lower, ...angles.hand);
        }
        return out;
      },
    },
  );
  // The settle's joint-space carry, solved at its branch points once the
  // performance is prepared.
  const carrier: IHumanArmJointTrajectoryCarrier =
    prepareHumanArmJointTrajectoryCarrier(body);
  // The posture at a second before the settle's carry: the body leaned by the
  // share of the settle, the arms on their holds, the fists closed from the
  // grip on.
  interface ILaid {
    read: number;
    weight: number;
    posture: IAutoMovieMotionHumanPosture;
  }
  function prepareLaying(
    readBase: IAutoMovieMotionHumanActionPlan.Read,
  ): (...args: Parameters<IAutoMovieMotionHumanActionPlan.Read>) => ILaid {
    return (t, projection, evaluation) => {
      const read: number = Math.min(duration, Math.max(0, t));
      const weight: number = share(Math.min(1, read / PUSH_SLED_SETTLE));
      const posture: IAutoMovieMotionHumanPosture = leaned(
        readBase(read, projection, evaluation),
        weight,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      const current: IPushSledCarryFrame | undefined =
        read < PUSH_SLED_SETTLE ? undefined : carry(chest(posture));
      limbs.leftArm = goal(
        leftHand.point,
        current === undefined ? kept.left : current.hold(kept.left),
      );
      limbs.rightArm = goal(
        rightHand.point,
        current === undefined ? kept.right : current.hold(kept.right),
      );
      return {
        read,
        weight,
        posture: {
          ...posture,
          joints: {
            ...posture.joints,
            ...(read >= PUSH_SLED_SETTLE ? fist : {}),
          },
          limbs,
        },
      };
    };
  }
  // The arms' held angles at the second the posture reads, carried with it.
  function held(laid: ILaid): IHumanArmJointTrajectoryInput {
    const a: number[] = settling(laid.read);
    function angles(k: number): IAutoMovieMotionHumanArmAngles.IAngles {
      return {
        upper: [a[k]!, a[k + 1]!, a[k + 2]!],
        lower: [a[k + 3]!, a[k + 4]!, a[k + 5]!],
        hand: [a[k + 6]!, a[k + 7]!, a[k + 8]!],
      };
    }
    return {
      posture: laid.posture,
      sides,
      held: { left: angles(0), right: angles(9) },
      weight: laid.weight,
    };
  }
  function preparePosture(
    laying: ReturnType<typeof prepareLaying>,
    carried?: HumanArmJointTrajectoryReader,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) => {
      const laid: ILaid = laying(t, projection, evaluation);
      if (laid.weight >= 1) return laid.posture;
      return carried === undefined
        ? carrier.carry(held(laid))
        : carried(laid.read, laid.posture, laid.weight);
    };
  }
  const gripsOnSled: readonly IAutoMovieMotionHumanContactWindow[] = sides.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
      part: side === "left" ? "leftHand" : "rightHand",
      // A stationary load is pressed and bears none of the body's weight.
      ...(p.moves === false
        ? { kind: "bear" as const, load: 0 }
        : { kind: "grip" as const }),
      start: PUSH_SLED_SETTLE / duration,
      end: 1,
      support: { kind: "prop", subject: p.sled },
    }),
  );
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [
      ...base.events,
      { name: "gripped", time: PUSH_SLED_SETTLE },
    ],
    contacts: [...base.contacts, ...gripsOnSled],
    hands: sides,
    posture: preparePosture(prepareLaying(base.posture)),
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      const prepared: IAutoMovieMotionHumanActionPlan = base.prepare?.() ?? base;
      const laying: ReturnType<typeof prepareLaying> = prepareLaying(prepared.posture);
      // The settle, the stretch the arms are carried on.
      const carried: HumanArmJointTrajectoryReader = carrier.prepare(
        [[0, PUSH_SLED_SETTLE]],
        (t: number): IHumanArmJointTrajectoryInput | undefined => {
          const laid: ILaid = laying(t);
          return laid.weight >= 1 ? undefined : held(laid);
        },
        preparePosture(laying),
      );
      const { prepare: _prepare, ...placed } = plan;
      return {
        ...placed,
        contacts: [...prepared.contacts, ...gripsOnSled],
        posture: preparePosture(laying, carried),
      };
    },
  };
  return plan;
}
