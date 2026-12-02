import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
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
import { walkDelayed } from "../../compose/locomotion/walkDelayed";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BONES_CHEST } from "../../posture/internal/HUMAN_BONES_CHEST";
import { HumanHand } from "../../posture/internal/HumanHand";
import { placeHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { pushSled } from "./pushSled";
import { pushSledCarry } from "./pushSledCarry";
import { pushSledHandles } from "./pushSledHandles";
import { pushSledStance } from "./pushSledStance";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { planWalk } from "../../compose/locomotion/walk";
import { planStand } from "../../compose/locomotion/stand";
import { humanTrunkPoseSunk } from "../../compose/internal/humanTrunkPoseSunk";
import type { IHumanArmJointTrajectoryCarrier } from "../../compose/internal/IHumanArmJointTrajectoryCarrier";
import { humanArmJointTrajectoryCarrier } from "../../compose/internal/humanArmJointTrajectoryCarrier";
import { prepareHumanHandAlignment } from "../../posture/internal/alignHumanHandSurface";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { humanFreedomChoiceChosen } from "../../posture/internal/HumanFreedomChoice";

/*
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
    pushSledStance.RANGE,
    "degrees",
  );
  if (p.incline !== undefined)
    AutoMovieMotionHumanRefusal.Bound.within(
      "incline",
      p.incline,
      -pushSledStance.RANGE,
      pushSledStance.RANGE,
      "degrees",
    );

  const grips: Record<AutoMovieHumanSide, pushSledHandles.IHandle> =
    pushSledHandles(context, p.sled, p.left ?? "left", p.right ?? "right");
  const leftHand: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    "left",
    "grip",
    "fist",
  );
  const rightHand: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
    body,
    "right",
    "grip",
    "fist",
  );
  const walking: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams> =
    {
      ...context,
      offset: context.offset + pushSled.SETTLE,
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
      ? walkDelayed(planWalk(walking), pushSled.SETTLE)
      : planStand({
          ...context,
          params: { hold: p.duration },
        } as IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>);
  const duration: number = base.end;
  AutoMovieMotionHumanRefusal.Bound.above(
    "walk",
    duration,
    pushSled.SETTLE,
    "s",
  );

  // The trunk inclined into the push by a hinge at the hips, the pelvis
  // and the spine sharing it by the lumbopelvic rhythm
  // (`humanTrunkPoseSunk`), and the sink onto bent knees, both
  // read from the handles (`pushSledStance`), a share of the way in.
  const stance: pushSledStance.IStance = pushSledStance.solved(
    body,
    base,
    pushSled.SETTLE,
    context.entry.feet,
    { left: grips.left.frame, right: grips.right.frame },
    lean,
    p.incline,
  );
  function leaned(
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ): IAutoMovieMotionHumanPosture {
    return humanTrunkPoseSunk(
      body,
      posture,
      stance.sink * weight,
      stance.incline * weight,
      0,
    );
  }
  function chest(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBone {
    return resolveHumanTrunk(body, posture, undefined, HUMAN_BONES_CHEST)[
      AutoMovieEngineBoneIndex.chest
    ]!;
  }

  const taking: IAutoMovieMotionHumanPosture = leaned(
    base.posture(pushSled.SETTLE),
    1,
  );
  const arrived: IAutoMovieResolvedBone = chest(taking);
  const carry: ReturnType<typeof pushSledCarry.prepare> =
    pushSledCarry.prepare(arrived);
  // An arm's goal on a hold: where the arm cannot meet its turn, the grip
  // socket stays on the handle and the turn gives.
  function goal(
    socket: IAutoMovieVector3,
    hold: pushSledCarry.IHold,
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
    hold: pushSledCarry.IHold,
  ) => IAutoMovieResolvedBones {
    const arm: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
    const readHand: IHumanPoseBones = preparePoseBones(body, [`${side}Hand`]);
    return (
      posture: IAutoMovieMotionHumanPosture,
      hold: pushSledCarry.IHold,
    ): IAutoMovieResolvedBones => {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      limbs[arm] = goal(socket, hold);
      return readHand(resolveHumanPosture(body, { ...posture, limbs }).pose);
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
  const pushing: IAutoMovieMotionHumanPosture[] = pushSled.SAMPLES.map(
    (ratio: number): IAutoMovieMotionHumanPosture =>
      leaned(
        base.posture(pushSled.SETTLE + ratio * (duration - pushSled.SETTLE)),
        1,
      ),
  );
  type Grasp = {
    point: IAutoMovieVector3;
    hold: pushSledCarry.IHold;
    off: number;
  };
  type Held = { hold: pushSledCarry.IHold; off: number };
  function take(
    side: AutoMovieHumanSide,
    grip: pushSledHandles.IHandle,
    hand: IAutoMovieMotionHumanHand.IFrame,
    fit: ReturnType<typeof prepareFit>,
  ): Held {
    const align: ReturnType<typeof prepareHumanHandAlignment> =
      prepareHumanHandAlignment(hand);
    const gripAt: ReturnType<typeof HumanHand.preparePoint> =
      HumanHand.preparePoint(body, side, "grip", "fist");
    const { frame: at, symmetry, length } = grip;
    const handBone: `${AutoMovieHumanSide}Hand` = `${side}Hand`;
    // The turn about the handle's wrapped axis, the same axis for every grasp.
    const turnAbout: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(at.forward);

    // A turn and a place on the handle: the point, the hold the arm takes
    // it with, its elbow toward its place of least joint strain
    // (`AutoMovieMotionHumanBend.solve`), and how far the fitted fist is
    // off the point.
    function grasp(values: readonly number[]): Grasp {
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        at.point,
        AutoMovieEngineVector3.scale(at.forward, values[1]!),
      );
      const wrist: IAutoMovieMotionHumanHand.IWrist = placeHumanHandSurface(
        hand.point,
        point,
        align({
          normal: AutoMovieEngineQuaternion.rotateVector(
            turnAbout(values[0]!),
            at.normal,
          ),
          forward: at.forward,
        }),
      );
      const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.solve({
        body,
        posture: taking,
        side,
        point: wrist.point,
        rotation: wrist.rotation,
        fallback: "hang",
      });
      const bones: IAutoMovieResolvedBones = fit(taking, { wrist, bend });
      const fitted: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex[handBone]]!;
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
      for (let k: number = pushSled.TURN; k <= 180; k += pushSled.TURN)
        turns.push(...(k < 180 ? [k, -k] : [k]));
    else if (symmetry === "half") turns.push(180);
    const choice: IAutoMovieMotionHumanFreedomChoice.IChoice =
      humanFreedomChoiceChosen({
        tried: turns.map((turn: number): number[] => [turn, 0]),
        freedoms: [
          {
            kind: "wrapped",
            step: symmetry === "round" ? pushSled.TURN : 0,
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
            const frame: pushSledCarry.IFrame = carry(chest(posture));
            const carried: pushSledCarry.IHold = frame.hold(taken.hold);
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
  const most: number = StrikingRoll.MISS;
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
  const kept: Record<AutoMovieHumanSide, pushSledCarry.IHold> = {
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
  const settling: (t: number) => number[] = prepareHumanSampledTrajectory(
    {
      from: 0,
      to: pushSled.SETTLE,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
      },
      step: HUMAN_ARM_TRAJECTORY_STEP,
      sample: (t: number): number[] => {
        const walked: IAutoMoviePose = resolveHumanPosture(
          body,
          leaned(
            base.posture(t),
            AutoMovieEngineMotionSampling.minimumJerkShare(
              Math.min(1, t / pushSled.SETTLE),
            ),
          ),
        ).pose;
        const out: number[] = [];
        for (const side of ["left", "right"] as const) {
          const angles: IAutoMovieMotionHumanArmAngles.IAngles =
            humanArmAnglesAngles(walked, side);
          out.push(...angles.upper, ...angles.lower, ...angles.hand);
        }
        return out;
      },
    },
  );
  // The settle's joint-space carry, solved at its branch points once the
  // performance is prepared.
  const carrier: IHumanArmJointTrajectoryCarrier =
    humanArmJointTrajectoryCarrier(body);
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [
      ...base.events,
      { name: "gripped", ratio: pushSled.SETTLE / duration },
    ],
    contacts: [
      ...base.contacts,
      ...sides.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
          part: `${side}Hand`,
          // A load that does not move is pressed, bearing none of the
          // body's weight, not gripped, so it stays where it stands.
          ...(p.moves === false
            ? { kind: "bear" as const, load: 0 }
            : { kind: "grip" as const }),
          start: pushSled.SETTLE / duration,
          end: 1,
          support: { kind: "prop", subject: p.sled },
        }),
      ),
    ],
    hands: sides,
    posture: (
      t: number,
      _channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const read: number = Math.min(duration, Math.max(0, t));
      const weight: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(1, read / pushSled.SETTLE),
      );
      const posture: IAutoMovieMotionHumanPosture = leaned(
        base.posture(read, undefined, projection),
        weight,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      const current: pushSledCarry.IFrame | undefined =
        read < pushSled.SETTLE ? undefined : carry(chest(posture));
      limbs.leftArm = goal(
        leftHand.point,
        current === undefined ? kept.left : current.hold(kept.left),
      );
      limbs.rightArm = goal(
        rightHand.point,
        current === undefined ? kept.right : current.hold(kept.right),
      );
      const carrying: IAutoMovieMotionHumanPosture = {
        ...posture,
        joints: { ...posture.joints, ...(read >= pushSled.SETTLE ? fist : {}) },
        limbs,
      };
      if (weight >= 1) return carrying;
      const a: number[] = settling(read);
      function angles(k: number): IAutoMovieMotionHumanArmAngles.IAngles {
        return {
          upper: [a[k]!, a[k + 1]!, a[k + 2]!],
          lower: [a[k + 3]!, a[k + 4]!, a[k + 5]!],
          hand: [a[k + 6]!, a[k + 7]!, a[k + 8]!],
        };
      }
      return carrier.carry(
        read,
        {
          posture: carrying,
          sides,
          held: { left: angles(0), right: angles(9) },
          share: weight,
        },
        projection,
      );
    },
    prepare: (): void => {
      base.prepare?.();
      // The settle, the stretch the arms are carried on.
      carrier.prepare([[0, pushSled.SETTLE]], plan.posture);
    },
  };
  return plan;
}
