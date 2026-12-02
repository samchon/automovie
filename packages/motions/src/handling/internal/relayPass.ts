import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRelayPass,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { prepareResolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { prepareHandGoals } from "../../everyday/internal/handGoals";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanArmJointTrajectoryCarrier } from "../../compose/internal/IHumanArmJointTrajectoryCarrier";
import type { IHumanArmJointTrajectoryInput } from "../../compose/internal/IHumanArmJointTrajectoryInput";
import type { HumanArmJointTrajectoryReader } from "../../compose/internal/HumanArmJointTrajectoryReader";
import { prepareHumanArmJointTrajectoryCarrier } from "../../compose/internal/humanArmJointTrajectoryCarrier";
import { humanFramePrepare } from "../../posture/internal/humanFramePrepare";
import type { IHumanFramePrepared } from "../../posture/internal/IHumanFramePrepared";

/*
 * A relay baton pass, one role of it, performed over a run (`AutoMovieMotionHumanChain.over`):
 * the outgoing runner's hand goes back, open, palm back, and the incoming
 * runner pushes the baton's end into it at a film second both roles state alike
 * (`at`), from where the baton passes to the outgoing hand.
 *
 * The outgoing hand is placed in the runner's own frame: behind and below the
 * shoulder by shares of the arm (the upsweep's hand, provisional), the palm
 * back and the fingers down. The incoming hand is placed each second so the
 * baton's end, read in the hand's frame where the baton is worn
 * (`IHumanProp.worn`), lies on the outgoing runner's displayed palm. Each arm
 * leaves the run's swing over `REACH` seconds before `at` and goes back to it
 * over `REACH` after `HOLD`. The outgoing role wears the baton on its hand from
 * `at` (`IHumanActionPlan.wears`), so it rides that hand from the exchange on;
 * without a baton the pass is mimed.
 *
 * With a `zone`, each role refuses a pass whose runner stands outside the
 * takeover zone's two lines at `at` (World Athletics TR24.19). First pass: the
 * free distance is the composition's (where the two runs put the runners at
 * `at`); the runners do not adjust their speed to meet, and the fingers do not
 * close on the baton. The incoming role refuses a pass whose wrist, laid on the
 * outgoing palm at `at`, lies beyond its arm's length from its shoulder, so the
 * baton never changes hands where the hands do not meet.
 */
export namespace relayPass {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "relayPass";

  /*
   * Cancel table: either role may be left once its arm is back on the run.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    any: [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  };

  /*
   * A pass is performed over a run: it claims one arm and its hand.
   */
  export const overlay: boolean = true;

  /*
   * Seconds each arm takes to leave the run's swing for the pass, and to go
   * back (provisional).
   */
  export const REACH: number = 0.4;

  /*
   * Seconds the hands stay together after `at` (provisional).
   */
  export const HOLD: number = 0.25;

  /*
   * The outgoing wrist's place from the shoulder, shares of the arm: down and
   * behind (provisional, the upsweep).
   */
  export const BACK: Readonly<IBACKItem> = {
    down: 0.75,
    back: 0.5,
  };

  /*
   * Plan one role of a baton pass.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When `at` lies before this action can reach, a baton
   * is named without its end, the runner is outside the named takeover zone at
   * `at`, or the incoming hand cannot reach the outgoing palm at `at`.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelayPass.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanRelayPass.IParams = context.params;
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const side: AutoMovieHumanSide = p.hand ?? "right";
    const sign: number = side === "left" ? 1 : -1;
    const at: number = p.time - context.offset;
    AutoMovieMotionHumanRefusal.Bound.least("at", at, REACH, "s");
    const relax: number = at + HOLD;
    const duration: number = relax + REACH;
    const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
      context,
      duration,
    );
    // The pass must fall inside the takeover zone (World Athletics
    // TR24.19): the runner's root at `at`, projected on the zone's line.
    if (p.zone !== undefined) {
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        p.zone.to,
        p.zone.from,
      );
      const length: number = Math.hypot(line.x, line.z);
      const root: IAutoMovieVector3 = base.posture(at).root;
      const along: number =
        ((root.x - p.zone.from.x) * line.x +
          (root.z - p.zone.from.z) * line.z) /
        length;
      if (along < 0 || along > length)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "zone",
          value: along,
          feasible: { kind: "range", minimum: 0, maximum: length, unit: "m" },
          reason: `at ${p.time.toFixed(2)} s the ${p.role} runner is ${along.toFixed(2)} m along the takeover zone, outside its ${length.toFixed(2)} m`,
          fix: "pass at an instant both runners are inside the takeover zone",
        });
    }
    const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
    const shoulderBones: readonly AutoMovieHumanoidBone[] = [`${side}UpperArm`];
    const palmBones: readonly AutoMovieHumanoidBone[] = [`${side}Hand`];

    // The baton's end in the incoming hand's frame.
    let end: IAutoMovieVector3 | undefined;
    if (p.baton !== undefined && p.role === "incoming") {
      const read: IAutoMovieMotionHumanPropReader = context.prop(p.baton);
      const point: IAutoMovieMotionHumanProp["points"][string] | undefined =
        p.end === undefined ? undefined : read.prop.points[p.end];
      if (point === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "end",
          value: p.end ?? "absent",
          feasible: {
            kind: "alternatives",
            values: Object.keys(read.prop.points),
          },
          reason: `the baton ${p.baton} has no point named ${p.end ?? "(none given)"} to push into the outgoing hand`,
          fix: "name one of the baton's points as `end`",
        });
      const worn: IAutoMovieRigidTransform = read.prop.worn?.offset ?? {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
      end = AutoMovieEngineVector3.add(
        worn.position,
        AutoMovieEngineQuaternion.rotateVector(worn.rotation, point.point),
      );
    }

    // The pass's weight at a second: in over `REACH` before `at`, out after.
    const entering: number = at - REACH;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function weight(t: number): number {
      return t < entering
        ? 0
        : t < at
          ? share((t - entering) / REACH)
          : t < relax
            ? 1
            : 1 - share(Math.min(1, (t - relax) / REACH));
    }

    // The run's own arm over each blend, solved at knots AutoKnots places
    // over the blend (Vitenti et al. 2024, arXiv:2412.13423) to the film's
    // angular refinement (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`) and
    // read from their trajectory (`prepareHumanSampledTrajectory`), so a read
    // resolves no posture.
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const anglesOf: ReturnType<typeof prepareHumanArmAnglesAngles> =
      prepareHumanArmAnglesAngles(side);
    function runArm(t: number): number[] {
      const angles: IAutoMovieMotionHumanArmAngles.IAngles = anglesOf(
        resolve(base.posture(t)).pose,
      );
      return [...angles.upper, ...angles.lower, ...angles.hand];
    }
    function blend(start: number, end: number): (t: number) => number[] {
      return prepareHumanSampledTrajectory({
        start,
        end,
        sample: runArm,
        tolerance: {
          kind: "absolute",
          absolute: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
        },
        step: HUMAN_ARM_TRAJECTORY_STEP,
      });
    }
    const into: (t: number) => number[] = blend(Math.max(0, at - REACH), at);
    const out: (t: number) => number[] = blend(relax, duration);

    // The hand's goal at a second, on the run's posture there.
    const arm: number = body.measure.upperArm + body.measure.forearm;
    const shoulderIndex: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
    const trunkOf: ReturnType<typeof prepareResolveHumanTrunk> =
      prepareResolveHumanTrunk(body, shoulderBones);
    const rotationOf: ReturnType<typeof HumanHand.prepareRotation> =
      HumanHand.prepareRotation(side);
    function goal(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanArmTarget.ISided {
      const frame: IHumanFramePrepared = humanFramePrepare({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      });
      function dir(x: number, y: number, z: number): IAutoMovieVector3 {
        return AutoMovieEngineVector3.normalize(frame.direction({ x, y, z }));
      }
      const shoulder: IAutoMovieVector3 =
        trunkOf(posture)[shoulderIndex]!.worldPosition;
      if (p.role === "outgoing") {
        const rotation: IAutoMovieQuaternion = rotationOf({
          fingers: dir(0, -0.96, -0.29),
          palm: dir(0, 0.29, -0.96),
        });
        return {
          side,
          surface: "wrist",
          shape: "flat",
          point: AutoMovieEngineVector3.add(
            shoulder,
            frame.direction({
              x: 0,
              y: -BACK.down * arm,
              z: -BACK.back * arm,
            }),
          ),
          rotation,
          bend: AutoMovieEngineVector3.add(
            shoulder,
            frame.direction({
              x: sign * 0.3 * body.measure.upperArm,
              y: -0.5 * body.measure.upperArm,
              z: 0,
            }),
          ),
        };
      }
      // The incoming hand pushes the baton forward into the palm ahead.
      const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
        p.partner,
      );
      const palm: IAutoMovieVector3 = HumanHand.preparePoint(
        partner.body,
        side,
        "palm",
        "flat",
      )(partner.bones(context.offset + t, palmBones));
      const rotation: IAutoMovieQuaternion = rotationOf({
        fingers: dir(0, 0, 1),
        palm: dir(-sign, 0, 0),
      });
      return {
        side,
        surface: "wrist",
        shape: "fist",
        point:
          end === undefined
            ? palm
            : AutoMovieEngineVector3.subtract(
                palm,
                AutoMovieEngineQuaternion.rotateVector(rotation, end),
              ),
        rotation,
        bend: AutoMovieEngineVector3.add(
          shoulder,
          frame.direction({
            x: sign * 0.3 * body.measure.upperArm,
            y: -0.6 * body.measure.upperArm,
            z: 0,
          }),
        ),
      };
    }

    // The incoming hand must reach the outgoing palm at the pass, or the baton
    // would change hands with no hands meeting: the wrist's goal there lies
    // within the arm's length of its shoulder, the arm straight at most. A
    // goal beyond it is refused with the reachable range, never clamped onto
    // the reach (an out-of-reach goal reports the reachable range). It is
    // judged once the performance is prepared, as the reaching command judges
    // its reach (`AutoMovieMotionHumanReach.arm`): only then does the partner
    // read show the outgoing hand gone back for the pass, and not its run's
    // swing.
    function admit(): void {
      if (p.role !== "incoming") return;
      const passing: IAutoMovieMotionHumanPosture = base.posture(at);
      const shoulder: IAutoMovieVector3 =
        trunkOf(passing)[shoulderIndex]!.worldPosition;
      const apart: number = AutoMovieEngineVector3.distance(
        shoulder,
        goal(passing, at).point,
      );
      if (apart > arm)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "at",
          value: apart,
          feasible: { kind: "range", minimum: 0, maximum: arm, unit: "m" },
          reason: `at ${p.time.toFixed(2)} s the ${side} wrist's place on the outgoing palm lies ${apart.toFixed(3)} m from its shoulder, beyond the ${arm.toFixed(3)} m arm, so the hands do not meet`,
          fix: "pass at an instant the runners are within an arm of each other, or close the gap in the runs",
        });
    }

    // The pass's joint-space carry, solved at its branch points once the
    // performance is prepared.
    const carrier: IHumanArmJointTrajectoryCarrier =
      prepareHumanArmJointTrajectoryCarrier(body);
    let carried: HumanArmJointTrajectoryReader | undefined;
    const goalsOf: ReturnType<typeof prepareHandGoals> = prepareHandGoals(
      body,
      [side],
    );
    // The posture at a second before the pass's carry: the run's posture, the
    // hand on its goal, and the carry's input where the pass is not whole.
    function reached(
      read: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): {
      weight: number;
      posture: IAutoMovieMotionHumanPosture;
      input?: IHumanArmJointTrajectoryInput;
    } {
      const posture: IAutoMovieMotionHumanPosture = base.posture(
        read,
        undefined,
        projection,
      );
      const w: number = weight(read);
      if (w <= 0) return { weight: w, posture };
      const reaching: IAutoMovieMotionHumanPosture = goalsOf(posture, [
        goal(posture, read),
      ]);
      if (w >= 1) return { weight: w, posture: reaching };
      const a: number[] = (read < at ? into : out)(read);
      const run: IAutoMovieMotionHumanArmAngles.IAngles = {
        upper: [a[0]!, a[1]!, a[2]!],
        lower: [a[3]!, a[4]!, a[5]!],
        hand: [a[6]!, a[7]!, a[8]!],
      };
      return {
        weight: w,
        posture: reaching,
        input: {
          posture: reaching,
          sides: [side],
          held: side === "left" ? { left: run } : { right: run },
          weight: w,
        },
      };
    }
    const plan: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      events: [
        { name: "ready", ratio: Math.max(0, at - REACH) / duration },
        { name: "pass", ratio: at / duration },
        { name: "relax", ratio: relax / duration },
      ],
      contacts: base.contacts,
      prepare: (): void => {
        base.prepare?.();
        admit();
        // The pass's two blends, the stretches the arm is carried on.
        carried = carrier.prepare(
          [
            [Math.max(0, at - REACH), at],
            [relax, Math.min(duration, relax + REACH)],
          ],
          (t: number): IHumanArmJointTrajectoryInput | undefined =>
            reached(Math.min(duration, Math.max(0, t))).input,
          (t: number): IAutoMovieMotionHumanPosture => plan.posture(t),
        );
      },
      hands: [side],
      ...(context.carrier === undefined
        ? {}
        : { channels: [limb, `${side}Hand` as const] }),
      ...(p.baton !== undefined && p.role === "outgoing"
        ? {
            wears: [
              {
                prop: p.baton,
                bone: `${side}Hand` as const,
                start: at / duration,
              },
            ],
          }
        : {}),
      posture: (
        t: number,
        _channels?: readonly AutoMovieMotionHumanChannel[],
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        const read: number = Math.min(duration, Math.max(0, t));
        const laid = reached(read, projection);
        if (laid.input === undefined) return laid.posture;
        return carried === undefined
          ? carrier.carry(laid.input)
          : carried(read, laid.posture, laid.weight);
      },
    };
    return plan;
  }
}

/*
 * The record of `IBACKItem`'s site.
 */
type IBACKItem = { down: number; back: number };
