import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwingTwistRange,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieJointRotationFrame,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSecondary,
  IAutoMovieMotionInfluence,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { readHumanBone } from "../../body/internal/readHumanBone";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanJoints } from "./AutoMovieMotionHumanJoints";

/*
 * A chain of the body following its driver bone with damped motion over a
 * window, as one `layer`-stage modifier
 * (`AutoMovieMotionHumanSecondary.follow`).
 *
 * At the window's opening the chain's shape on its driver is read from the
 * posture so far and held as the chain's rest: the root of the first bone and
 * the tip of every bone (the next bone's origin; for the last bone the
 * centroid of its children's origins, the knuckles of a hand, or for a leaf
 * the point along its own long axis as far as its offset from its parent) in
 * the driver's frame. The engine's secondary chain
 * (`AutoMovieEngineMotionSecondary`) answers each tip as an exact damped
 * oscillator about that rigid carriage, driven by the driver's motion in the
 * posture so far. Each bone's displayed world rotation is the engine's swing
 * applied to its carried rotation; its articulation is that rotation in its
 * displayed parent's frame with its rest undone, read back as clinical angles
 * on the chart inside its range and held at the range's end as a joint stop
 * holds it. The engine runs on the action's seconds, so a read at any second
 * is the same for any order and rate of reads.
 */
export function motionHumanSecondaryFollow<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanSecondary.IFollow<Instant>,
): IAutoMovieMotionHumanAuthoring.IPart {
  const body: IAutoMovieMotionHumanBody = context.body;
  const chain: readonly AutoMovieHumanoidBone[] = admitChain(body, props);
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  function read(
    given: number | undefined,
    key: "secondary.frequency" | "secondary.damping",
  ): number {
    if (given !== undefined) return given;
    const valued: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key });
    uses.push(valued.use);
    return valued.value;
  }
  const frequency: number = read(props.frequency, "secondary.frequency");
  const damping: number = read(props.damping, "secondary.damping");
  if (!(frequency > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "frequency",
      value: frequency,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "Hz",
        open: "minimum",
      },
      reason: `a chain cannot follow at a natural frequency of ${frequency} Hz`,
      fix: "give a positive natural frequency",
    });
  if (!(damping >= 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "damping",
      value: damping,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "" },
      reason: `a damping ratio of ${damping} feeds the swing instead of damping it`,
      fix: "give a damping ratio of 0 or more: 1 settles without overshoot",
    });
  const from: number = props.phases.at(props.from);
  const to: number = props.phases.at(props.to);
  const influence: IAutoMovieMotionInfluence = props.phases.influence({
    from: props.from,
    to: props.to,
  });
  const joints: readonly IJoint[] = chain.map(
    (bone: AutoMovieHumanoidBone): IJoint => prepareJoint(body, bone),
  );
  // The last bone's children, whose origins' centroid is its tip.
  const children: readonly AutoMovieHumanoidBone[] = body.skeleton.bones
    .filter(
      (bone: IAutoMovieBone): boolean =>
        bone.parent === chain[chain.length - 1],
    )
    .map((bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone);
  const requested: ReadonlySet<AutoMovieHumanoidBone> = new Set([
    props.driver,
    ...chain,
    ...children,
  ]);
  const driverOnly: ReadonlySet<AutoMovieHumanoidBone> = new Set([
    props.driver,
  ]);
  // Only the requested bones' frames are resolved in full: a limb the chain
  // does not hang from is not fitted for them.
  function placed(
    posture: IAutoMovieMotionHumanPosture,
    names: ReadonlySet<AutoMovieHumanoidBone>,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return poseBones(
      body,
      resolveHumanPosture.seeded(
        body,
        posture,
        undefined,
        {},
        undefined,
        names,
      ).pose,
      undefined,
      names,
    );
  }
  // The chain's rest on its driver, as the opening shows it.
  let rests: readonly IAutoMovieQuaternion[] = [];
  let prepared: IAutoMovieSecondaryChain.IPrepared | null = null;
  const modifier: IAutoMovieMotionHumanModifier = {
    name: `secondary.follow ${props.from}-${props.to} ${chain.join(",")}`,
    stage: "layer",
    channels: AutoMovieMotionHumanJoints.channels(
      Object.fromEntries(
        chain.map(
          (
            bone: AutoMovieHumanoidBone,
          ): [AutoMovieHumanoidBone, readonly [number, number, number]] => [
            bone,
            ZERO,
          ],
        ),
      ) as IAutoMovieMotionHumanJoints.Angles,
    ),
    influence,
    prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void => {
      const opening: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        placed(prepare.before(from), requested);
      const driver: IAutoMovieResolvedBone = opening.get(props.driver)!;
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        driver.worldRotation,
      );
      function local(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(point, driver.worldPosition),
        );
      }
      const origins: IAutoMovieVector3[] = chain.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
          opening.get(bone)!.worldPosition,
      );
      const last: IAutoMovieResolvedBone = opening.get(
        chain[chain.length - 1]!,
      )!;
      const end: IAutoMovieVector3 =
        children.length !== 0
          ? AutoMovieEngineVector3.scale(
              children.reduce(
                (
                  sum: IAutoMovieVector3,
                  child: AutoMovieHumanoidBone,
                ): IAutoMovieVector3 =>
                  AutoMovieEngineVector3.add(
                    sum,
                    opening.get(child)!.worldPosition,
                  ),
                { x: 0, y: 0, z: 0 },
              ),
              1 / children.length,
            )
          : AutoMovieEngineVector3.add(
              last.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(last.worldRotation, {
                x: 0,
                y: AutoMovieEngineVector3.length(
                  readHumanBone(body, last.bone)!.rest.translation,
                ),
                z: 0,
              }),
            );
      rests = chain.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
          AutoMovieEngineQuaternion.multiply(
            inverse,
            opening.get(bone)!.worldRotation,
          ),
      );
      const result:
        | IAutoMovieSecondaryChain.ISuccess
        | IAutoMovieSecondaryChain.IFailure =
        AutoMovieEngineMotionSecondary.prepare({
          root: local(origins[0]!),
          joints: chain.map(
            (
              _bone: AutoMovieHumanoidBone,
              i: number,
            ): IAutoMovieSecondaryChain.IJoint => ({
              tip: local(i + 1 < chain.length ? origins[i + 1]! : end),
              frequency,
              damping,
              gravity: 0,
              radius: 0,
            }),
          ),
          anchor: (seconds: number): IAutoMovieTransform => {
            const at: IAutoMovieResolvedBone = placed(
              prepare.before(seconds),
              driverOnly,
            ).get(props.driver)!;
            return {
              translation: at.worldPosition,
              rotation: at.worldRotation,
              scale: UNIT,
            };
          },
          from,
          to,
          step: STEP,
        });
      if (result.success === false)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "chain",
          value: chain,
          reason: `the chain cannot follow: ${result.reason}`,
          fix: "name bones whose tips lie apart from their bases",
        });
      prepared = result.value;
    },
    write: (
      write: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => {
      if (prepared === null)
        throw new Error(
          "AutoMovieMotionHumanSecondary.follow was written before it was prepared",
        );
      const pose: IAutoMovieSecondaryChain.IPose = prepared.sample(
        write.seconds,
      );
      // The driver as the posture so far holds it now: the chain's carriage,
      // and the first bone's displayed parent.
      let parent: IAutoMovieQuaternion = placed(write.posture, driverOnly).get(
        props.driver,
      )!.worldRotation;
      const anchor: IAutoMovieQuaternion = parent;
      const angles: IAutoMovieMotionHumanPosture["joints"] = {
        ...write.posture.joints,
      };
      chain.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
        const world: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          pose.segments[i]!.swing,
          AutoMovieEngineQuaternion.multiply(anchor, rests[i]!),
        );
        angles[bone] = joints[i]!.angles(parent, world);
        parent = world;
      });
      return { ...write.posture, joints: angles };
    },
  };
  return {
    primitives: [],
    modifiers: [modifier],
    events: [],
    claims: [],
    defaults: uses,
    leans: [],
    attachments: [],
  };
}

/*
 * One chain bone's reading of a displayed world rotation as clinical angles,
 * prepared once: its rest undone, its axes, its rotation domain and its range
 * clamp, as the engine's limb fits read a bone.
 */
interface IJoint {
  angles(
    parent: IAutoMovieQuaternion,
    world: IAutoMovieQuaternion,
  ): [number, number, number];
}

/*
 * Prepare one chain bone's reading.
 */
function prepareJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IJoint {
  const found: IAutoMovieBone | undefined = readHumanBone(body, bone);
  const unrest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    found?.rest.rotation ?? AutoMovieEngineQuaternion.identity(),
  );
  const axes: IAutoMovieJointAxes | undefined =
    AutoMovieEngineKinematics.skeletonJointAxes(
      body.skeleton,
      AutoMovieEngineHumanoidJointAxes,
    )[bone];
  const domain: IAutoMovieJointRotationDomain = {
    bone,
    constraint: AutoMovieEngineKinematics.getConstraint(
      bone,
      found?.constraint ?? null,
    ),
  };
  const clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    AutoMovieEngineKinematics.clampJointToSkeletonResolved(
      bone,
      found,
      (): IAutoMovieJointRotationFrame | undefined =>
        domain.constraint === null ||
        domain.constraint.swingTwist === undefined ||
        domain.constraint.swingTwist === null
          ? undefined
          : AutoMovieEngineSwingTwistRange.fromAxes(bone, axes),
    );
  return {
    angles: (
      parent: IAutoMovieQuaternion,
      world: IAutoMovieQuaternion,
    ): [number, number, number] => {
      const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          unrest,
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(parent),
            world,
          ),
        ),
      );
      const read: ReturnType<
        typeof AutoMovieEngineKinematics.decomposeJointRotation
      > = AutoMovieEngineKinematics.decomposeJointRotation(
        local,
        axes,
        AutoMovieEngineHumanoidRestFrame[bone],
        domain,
      );
      const joint: IAutoMovieJointPose = clamp({
        bone,
        flexion: read.flexion,
        abduction: read.abduction,
        twist: read.twist,
      });
      return [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    },
  };
}

/*
 * The chain as rig bones, refused unless it is a run of bones each the child
 * of the one before, the first a child of the driver.
 */
function admitChain<Instant extends string>(
  body: IAutoMovieMotionHumanBody,
  props: IAutoMovieMotionHumanSecondary.IFollow<Instant>,
): AutoMovieHumanoidBone[] {
  if (props.chain.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "chain",
      value: props.chain,
      reason: "a follow needs at least one bone to swing",
      fix: "name the chain's bones from the driver outward",
    });
  let parent: AutoMovieHumanoidBone = props.driver;
  return props.chain.map(
    (id: AutoMovieHumanoidBone, i: number): AutoMovieHumanoidBone => {
      const found: IAutoMovieBone | undefined = readHumanBone(body, id);
      if (found === undefined || found.parent !== parent)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `chain[${i}]`,
          value: id,
          reason:
            found === undefined
              ? `the body has no bone ${id}`
              : `${id} hangs from ${found.parent ?? "nothing"}, not from ${parent}`,
          fix: "name the chain's bones in order, each the child of the one before, the first a child of the driver",
        });
      parent = found.bone;
      return found.bone;
    },
  );
}

/*
 * The neutral angles that name a chain bone's channel.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

/*
 * The unit scale of a rigid frame.
 */
const UNIT: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

/*
 * The driver's knot spacing, seconds. A body's own motion is band-limited
 * well under 10 Hz (gait kinematics are low-pass filtered at about 6 Hz,
 * Winter, Biomechanics and Motor Control of Human Movement, 4th ed., ch. 2),
 * so knots at 60 Hz sample the drive at over three times its Nyquist rate,
 * and the oscillator is exact between them.
 */
const STEP: number = 1 / 60;
