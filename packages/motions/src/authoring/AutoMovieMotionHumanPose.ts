import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../body/internal/readHumanBone";
import { AutoMovieMotionHumanJoints } from "../compose/internal/AutoMovieMotionHumanJoints";
import { motionHumanChannel } from "../compose/internal/motionHumanChannel";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanBodyFit } from "../posture/internal/HumanBodyFit";
import { HumanFoot } from "../posture/internal/HumanFoot";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanMinimumJerkSpline } from "../posture/internal/HumanMinimumJerkSpline";
import { HumanQuinticSegment } from "../posture/internal/HumanQuinticSegment";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { minimizeHumanBrent } from "../posture/internal/minimizeHumanBrent";
import { prepareHumanFloorRest } from "../posture/internal/prepareHumanFloorRest";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import type { prepareHumanPoseResolution } from "../posture/internal/prepareHumanPoseResolution";
import type { prepareHumanPostureProjection } from "../posture/internal/prepareHumanPostureProjection";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";

/**
 * Poses the whole body: key postures on the act's clock, angles added over
 * the posture before them, the root's keyed rigid placement off the feet, and
 * a lying body's attitude.
 *
 * These commands move the body; a base (`AutoMovieMotionHumanBase`) holds what
 * carries it. Keyed values move on the minimum-jerk path through the keys at
 * their instants (Flash and Hogan 1985): continuous in position, rate and
 * acceleration at every interior key a value passes through, so a body moving
 * through several keys does not stop at each, and at rest at the first and
 * the last key and wherever a value stops or turns back, so it never
 * overshoots a key. A law that wants a stop at a key gives two keys of the
 * same posture.
 *
 * Use it when no mechanism owner states the movement: a stage pose, a startle,
 * a body tipping off its feet. Prefer the owner that names the mechanism, since
 * it keeps contacts and ranges for you: a planted lean is
 * `AutoMovieMotionHumanTrunk.lean`'s, a head roll
 * `AutoMovieMotionHumanLook.tilt`'s, a moving hand or foot
 * `AutoMovieMotionHumanReach`'s or `AutoMovieMotionHumanFoot`'s, and a
 * ballistic arc `AutoMovieMotionHumanFlight.ballistic`'s. A key is exactly
 * what the law states; skill and seed reach the owner only through an added
 * angle the law gives as a skill range (`add`).
 *
 * The example adds a startle's 20 degree neck flexion over a walk: the angle
 * rises from `start`, holds, and is gone by `end`, leaving the walk as it was.
 *
 * @example
 *   const startle = AutoMovieMotionHumanPose.add(context, {
 *     phases,
 *     from: "start",
 *     to: "end",
 *     angles: { neck: [20, 0, 0] },
 *   });
 */
export namespace AutoMovieMotionHumanPose {
  /**
   * Holds whole-body key postures at instants of the act and moves between
   * them.
   *
   * The root's position, the heading and tips (yaw, pitch, roll) and every
   * joint any key names move on the minimum-jerk path through the keys at
   * their instants, at rest at the first and the last key and wherever a value
   * stops or turns back (a joint held over two keys, an extremum), so no value
   * overshoots a key; a joint a key
   * leaves out is read as zero there, and a heading or tip moves the short way
   * round. Keys that state a `lying` attitude move its heading (the short way)
   * and its turn (as far as the keys say) instead, and each second's attitude
   * is {@link lying}'s. The path never leaves a joint's range: each joint axis's extrema
   * on every segment are found at preparation (bracketed on a grid and refined
   * by Brent's method), and a path that passes the range is refused, never
   * clamped. A limb goal stands still: each limb either holds the same goal in
   * every key or none, since a moving goal is `AutoMovieMotionHumanReach`'s or
   * `AutoMovieMotionHumanFoot`'s.
   *
   * Use it for a held stage pose, a sequence of shapes the law states outright,
   * or a whole-body movement through named attitudes; for angles over whatever
   * the body already does use `add`, and to move the body off its feet with
   * the joints untouched use `root`. Root positions are metres and angles
   * degrees, in the world, as a posture holds them.
   *
   * With `support`, each written posture is lifted or lowered along +Y so its
   * lowest collider lies at the support frame's height at that second, so a
   * body rolling or lying down touches its floor or bed with whatever part is
   * lowest, never sinking into it or hovering. With `pivot`, the keys' root X
   * and Z are the named bone's horizontal place, and each written posture's
   * root moves so the bone stands on that path, as a body rolling about its
   * long axis keeps its pelvis over one spot or carries it along the floor.
   * Both read the written posture's own colliders and bones, once per second
   * read.
   *
   * The part is a primitive on `channels` (every channel when absent) from
   * the first key's instant to the last's; the channels it claims are the
   * keys' alone over that window. It reports no defaults and emits no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the keys, the channels, the support and the
   *   pivot.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `keys` for fewer
   *   than two keys (fix: give at least two keys at rising instants); on
   *   `keys[i].at` for an instant not after the one before (fix: order the
   *   keys by their instants); on `keys[i].lying` for a key that states a
   *   lying attitude when the first does not, or the reverse (fix: give it in
   *   every key or in none); on `keys[i].posture.limbs` (or `.rotation`,
   *   `.digits`) for a limb goal, whole-body rotation or digit goal that
   *   differs from the first key's (fix: hold the same goals in every key and
   *   move a limb with `AutoMovieMotionHumanReach` or
   *   `AutoMovieMotionHumanFoot`); on `keys[i].posture` for the key nearest a
   *   second where a joint axis's path passes its range, with the overshoot in
   *   degrees and the range as feasible (fix: keep the keys' angles farther
   *   from the range's end, space the keys farther apart, or stop at the key
   *   with a second key of the same posture).
   * @throws {Error} When `support` names an entity or a site the performance
   *   does not have (`AutoMovieMotionHumanFrame.at`).
   */
  export function keys<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IKeys<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const times: readonly number[] = timed(props.phases, props.keys);
    const first: IAutoMovieMotionHumanPosture = props.keys[0]!.posture;
    const lain: boolean = props.keys[0]!.lying !== undefined;
    props.keys.forEach(
      (key: IAutoMovieMotionHumanPose.IKey<Instant>, i: number): void => {
        if ((key.lying !== undefined) !== lain)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `keys[${i}].lying`,
            value: key.lying,
            reason: lain
              ? "the first key states a lying attitude and this one does not"
              : "this key states a lying attitude and the first does not",
            fix: "give a lying attitude in every key or in none",
          });
        for (const field of ["limbs", "rotation", "digits"] as const)
          if (
            JSON.stringify(key.posture[field] ?? null) !==
            JSON.stringify(first[field] ?? null)
          )
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: `keys[${i}].posture.${field}`,
              value: key.posture[field],
              reason: `the key's ${field} differ from the first key's; a key posture moves its root, heading, tips and joints only`,
              fix: "hold the same limb goals in every key, and move a limb with Reach or Foot",
            });
      },
    );
    // Every key as one coordinate vector: the root's position, the heading
    // and tips (or a lying heading, turn and a spare zero), then each joint
    // any key names (zero where a key leaves it out), in the keys' own order,
    // so the spline is a closed form of them. A lying turn is not wrapped,
    // since a roll keeps adding turns.
    const bones: AutoMovieHumanoidBone[] = [];
    for (const key of props.keys)
      for (const bone of Object.keys(key.posture.joints) as AutoMovieHumanoidBone[])
        if (!bones.includes(bone)) bones.push(bone);
    const coordinates: number[][] = unwrapped(
      props.keys.map(
        (key: IAutoMovieMotionHumanPose.IKey<Instant>): number[] => [
          key.posture.root.x,
          key.posture.root.y,
          key.posture.root.z,
          ...(key.lying === undefined
            ? [key.posture.yaw, key.posture.pitch, key.posture.roll]
            : [key.lying.yaw, key.lying.turn, 0]),
          ...bones.flatMap((bone: AutoMovieHumanoidBone): number[] => [
            ...(key.posture.joints[bone] ?? ZERO),
          ]),
        ],
      ),
      lain ? [3] : [3, 4, 5],
    );
    // The attitude a coordinate vector holds.
    function attitude(
      x: readonly number[],
    ): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
      return lain
        ? lying({ yaw: x[3]!, turn: x[4]! })
        : { yaw: x[3]!, pitch: x[4]!, roll: x[5]! };
    }
    admitRanges(context.body, times, coordinates, bones, props.keys);
    const spline: (seconds: number) => number[] = prepareViaPoints(
      times,
      coordinates,
    );
    // The rest on the support and the pivot's place, read from the written
    // posture's own colliders and bones once per write.
    const rest: ReturnType<typeof prepareHumanFloorRest> | undefined =
      props.support === undefined && props.pivot === undefined
        ? undefined
        : prepareHumanFloorRest(context.body, props.pivot);
    return part({
      primitives: [
        {
          channels: props.channels ?? motionHumanChannel.ORDER,
          from: times[0]!,
          to: times[times.length - 1]!,
          write: (
            _posture: IAutoMovieMotionHumanPosture,
            seconds: number,
            before?: IAutoMovieMotionHumanPrimitive.Reader,
            resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
            projection?: ReturnType<typeof prepareHumanPostureProjection>,
          ): IAutoMovieMotionHumanPosture => {
            const x: number[] = spline(seconds);
            const joints: IAutoMovieMotionHumanPosture["joints"] = {};
            bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
              joints[bone] = [x[6 + 3 * i]!, x[7 + 3 * i]!, x[8 + 3 * i]!];
            });
            const keyed: IAutoMovieMotionHumanPosture = {
              ...first,
              root: { x: x[0]!, y: x[1]!, z: x[2]! },
              ...attitude(x),
              joints,
            };
            if (rest === undefined) return keyed;
            const rested: prepareHumanFloorRest.IRest = rest(
              keyed,
              resolution,
              projection,
            );
            return {
              ...keyed,
              root: {
                x:
                  rested.pivot === undefined
                    ? keyed.root.x
                    : keyed.root.x - rested.pivot.x,
                y:
                  props.support === undefined
                    ? keyed.root.y
                    : rested.floor +
                      AutoMovieMotionHumanFrame.at(context, {
                        target: props.support,
                        seconds,
                        ...(before === undefined ? {} : { before }),
                      }).position.y,
                z:
                  rested.pivot === undefined
                    ? keyed.root.z
                    : keyed.root.z - rested.pivot.z,
              },
            };
          },
        },
      ],
    });
  }

  /**
   * The whole-body attitude of a lying body at a heading and a turn about its
   * own long axis.
   *
   * The supine body is turned a quarter turn back from standing about its
   * left-right axis and yawed to the heading; the turn then rolls it about
   * the root's +Y, its long axis: `Ry(yaw) Rx(-90) Ry(turn)`. Use it to key a
   * lying body's attitude in `keys`, as a turn over or a log roll does; read
   * a lying posture's own attitude with {@link lain}. Angles are degrees.
   *
   * @param props The heading and the turn.
   * @returns The posture's yaw, pitch and roll.
   */
  export function lying(
    props: IAutoMovieMotionHumanPose.ILying,
  ): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
    return humanPostureHeading.angles(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.fromAxisAngle(UP, props.yaw),
          AutoMovieEngineQuaternion.fromAxisAngle(ACROSS, -90),
        ),
        AutoMovieEngineQuaternion.fromAxisAngle(UP, props.turn),
      ),
    );
  }

  /**
   * The heading and the turn a lying posture shows: the inverse of
   * {@link lying}, the turn in (-180, 180].
   *
   * The heading is read from where the head points, the turn from where the
   * chest faces about that long axis. Angles are degrees.
   *
   * @param posture The lying posture's attitude.
   * @returns Its heading and turn.
   */
  export function lain(
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
  ): IAutoMovieMotionHumanPose.ILying {
    const rotation: IAutoMovieQuaternion = humanPostureHeading(posture);
    const head: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      UP,
    );
    const chest: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      FORWARD,
    );
    const yaw: number = (Math.atan2(-head.x, -head.z) * 180) / Math.PI;
    const left: IAutoMovieVector3 = {
      x: Math.cos((yaw * Math.PI) / 180),
      y: 0,
      z: -Math.sin((yaw * Math.PI) / 180),
    };
    return {
      yaw,
      turn:
        (Math.atan2(AutoMovieEngineVector3.dot(chest, left), chest.y) * 180) /
        Math.PI,
    };
  }

  /**
   * The root height at which a posture rests on a level support: its lowest
   * collider touching the support frame's height, its limb goals set aside
   * so only its joint angles and attitude decide what touches.
   *
   * Use it to place a body that ends on the floor by another owner's path (a
   * thrown body landing on its back, a slide down a wall into a sit), where
   * `keys` with a `support` cannot rest it because another part drives the
   * root. The posture's own root height is ignored; its X and Z place it on
   * the support, which is read there at the action's start. Metres, world.
   * Skill and seed change nothing here.
   *
   * @example
   *   const y = AutoMovieMotionHumanPose.rest(context, {
   *     posture: supine,
   *     support: { type: "surface", under: supine.root },
   *   });
   *
   * @param context The occurrence's context.
   * @param props The posture and the support.
   * @returns The root's world height.
   * @throws {Error} When `support` names an entity or a site the performance
   *   does not have (`AutoMovieMotionHumanFrame.at`).
   */
  export function rest(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IRest,
  ): number {
    return (
      prepareHumanFloorRest.height(context.body)(props.posture) +
      AutoMovieMotionHumanFrame.at(context, {
        target: props.support,
        seconds: 0,
      }).position.y
    );
  }

  /**
   * Adds clinical angles over the posture before them through a window: a
   * startle's neck flexion, a fist's curl, a stage's angles over a fall.
   *
   * Each bone's `[flexion, abduction, twist]` is added to what the posture
   * before it holds, a bone it holds none for read as zero. The part is one
   * `layer`-stage modifier on the channels of the angles' bones, named
   * `pose.add` with its window's instants and its bones; its influence weighs
   * the angles, so they leave and return to the posture before it. It claims
   * no channel, reports no defaults and emits no events.
   *
   * Use it to flavour an action another owner drives: a flinch over a walk, a
   * curled hand over a reach. For a whole pose stated outright use `keys`; for
   * a head roll use `AutoMovieMotionHumanLook.tilt`. Angles are degrees in
   * each bone's clinical axes; the sum is not checked against the range, so
   * keep the added angles within what the posture beneath leaves. An angle
   * given as a skill range is read once, at the performer's skill with their
   * style and the instance's scatter (`AutoMovieMotionHumanVariation.quantity`),
   * and reported in the part's `variations`; every other angle is as given.
   *
   * @param context The occurrence's context, whose performer reads a ranged
   *   angle.
   * @param props The phases, the window and the angles.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as the phases'
   *   influence refuses its window: on `to` when it does not follow `from`, on
   *   `rise` or `fall` when the ramps exceed the window, on `peak` outside 0
   *   to 1 (fix: close the window after it opens, with ramps that fit and a
   *   peak from 0 to 1).
   */
  export function add<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IAdd<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const angles: IAutoMovieMotionHumanJoints.Angles = degrees(
      context,
      props.angles,
      variations,
    );
    const bones: AutoMovieHumanoidBone[] = Object.keys(
      angles,
    ) as AutoMovieHumanoidBone[];
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `pose.add ${props.from}-${props.to} ${bones.join(",")}`,
      stage: "layer",
      channels: AutoMovieMotionHumanJoints.channels(angles),
      influence: props.phases.influence(props),
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...write.posture.joints,
        };
        for (const bone of bones) {
          const was: readonly [number, number, number] = joints[bone] ?? ZERO;
          const more: readonly [number, number, number] = angles[bone]!;
          joints[bone] = [was[0] + more[0], was[1] + more[1], was[2] + more[2]];
        }
        return { ...write.posture, joints };
      },
    };
    return {
      ...part({ modifiers: [modifier] }),
      ...(variations.length === 0 ? {} : { variations }),
    };
  }

  /**
   * Places the root rigidly along keys, keeping no plant: a body falling,
   * tipping or carried off its feet.
   *
   * Each key is the rig origin's position and the whole body's attitude, in
   * the root's placement as the act was entered (`frame: "entry"`, the
   * default) or in the world. The position and the attitude's heading and tips
   * (yaw, pitch, roll, each the short way round, so attitudes stay within one
   * chart: pitch within a quarter turn) move on the minimum-jerk path through
   * the keys at their instants, at rest only at the first and the last. The
   * joints and limb goals stay as the posture before it holds them.
   *
   * Use it for a fall, a tip, a lift or a carry, where nothing plants the
   * feet; a body travelling on its feet is `AutoMovieMotionHumanStep`'s, and a
   * free flight under gravity `AutoMovieMotionHumanFlight.ballistic`'s.
   * Positions are metres. Skill and seed change nothing here.
   *
   * The part is a primitive on the root and the trunk (whose channel owns the
   * pitch and the roll) from the first key's instant to the last's. It reports
   * no defaults and emits no events.
   *
   * @param context The occurrence's context; its entry posture is the `entry`
   *   frame.
   * @param props The phases, the keys and the frame.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `keys` for fewer
   *   than two keys (fix: give at least two keys at rising instants); on
   *   `keys[i].at` for an instant not after the one before (fix: order the
   *   keys by their instants).
   */
  export function root<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IRoot<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const times: readonly number[] = timed(props.phases, props.keys);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const base: IAutoMovieRigidTransform =
      (props.frame ?? "entry") === "entry"
        ? { position: entry.root, rotation: humanPostureHeading(entry) }
        : { position: ZERO_VECTOR, rotation: IDENTITY };
    // The keys in the world, fixed once.
    const placed: readonly IAutoMovieRigidTransform[] = props.keys.map(
      (key: IAutoMovieMotionHumanPose.IRootKey<Instant>): IAutoMovieRigidTransform => ({
        position: AutoMovieEngineVector3.add(
          base.position,
          AutoMovieEngineQuaternion.rotateVector(base.rotation, key.root.position),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(base.rotation, key.root.rotation),
        ),
      }),
    );
    // Each key as its position and its attitude's heading and tips, the
    // angles kept in one chart from key to key.
    const spline: (seconds: number) => number[] = prepareViaPoints(
      times,
      unwrapped(
        placed.map((key: IAutoMovieRigidTransform): number[] => {
          const angles: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> =
            humanPostureHeading.angles(key.rotation);
          return [
            key.position.x,
            key.position.y,
            key.position.z,
            angles.yaw,
            angles.pitch,
            angles.roll,
          ];
        }),
        [3, 4, 5],
      ),
    );
    return part({
      primitives: [
        {
          channels: ROOT_CHANNELS,
          from: times[0]!,
          to: times[times.length - 1]!,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieMotionHumanPosture => {
            const x: number[] = spline(seconds);
            return {
              ...posture,
              root: { x: x[0]!, y: x[1]!, z: x[2]! },
              yaw: x[3]!,
              pitch: x[4]!,
              roll: x[5]!,
            };
          },
        },
      ],
    });
  }

  /**
   * Fits one static whole-body posture to its supports and its measured
   * relations: every hold exactly on its target, every included angle at a
   * value drawn from its measured range, and the centre of mass a drawn
   * distance behind a frame, solved together over the whole body within its
   * joint ranges.
   *
   * Use it to find a set stance a law then moves into: a sprinter's set on
   * the blocks, a four-point stance, a brace against a wall. It returns a
   * posture and moves nothing; give it to `AutoMovieMotionHumanBase.hang` as a
   * stance's `prefer` (whose holds are the same, so the hang lands on it
   * exactly) or key it with `keys`. For a reach that only has to be within
   * range use `AutoMovieMotionHumanReach.measure`; for a body hanging on
   * holds without measured angles, `Base.hang` alone.
   *
   * Inputs:
   *
   * - `holds`: at least one hand, foot or knee on a target frame whose origin
   *   is the contact point and whose +Y is the surface's outward normal, read
   *   at the act's start. A foot lays its sole socket (`point`, the sole's
   *   middle when absent) on the origin with the foot turned to the frame; a
   *   hand lays its surface (`surface`, the palm when absent) on the origin
   *   facing into the frame; a knee sets its joint on the origin. `slide`
   *   frees the frame's axes the contact may move along.
   * - `angles`: included angles between landmarks (a bone's origin, or the
   *   mean of several), each a measured range in degrees drawn for this
   *   performer and occurrence (`AutoMovieMotionHumanVariation.quantity`).
   * - `centre`: the centre of mass `behind` metres behind `of`'s origin along
   *   its -Z on the floor, drawn the same way.
   * - `seed`: the posture the solve starts from, near the one wanted; the
   *   entry posture when absent. `hands`: each hand's shape during the fit.
   *
   * Result: the fitted posture (root, attitude and joints; its limb goals
   * cleared, since the joints carry the holds) and the draws it used, for the
   * part's `variations`. The fit is solved at the ranges' nominal values
   * first, so a refusal never depends on the seed; when the drawn values
   * cannot all be met together, the nominal fit is returned with its values.
   *
   * Refusals, judged at the nominal values:
   *
   * - `parameter` (axis `holds`) for no hold; give at least one;
   * - `reach` (axis `holds[i]`) for the hold missed most when no posture meets
   *   every row; bring the holds within the body's reach of one another;
   * - `parameter` (axis `angles[i].degrees`) for the angle missed most, and
   *   (axis `centre.behind`) for the centre, when the holds are met but they
   *   are not; widen the measured ranges or move the holds.
   *
   * Variation: each angle and the centre distance are drawn per performer and
   * occurrence, so two sprinters set at slightly different knees.
   *
   * Source: the static multi-contact posture problem solved by sequential
   * convex programming within the joint ranges (Bouyarmane and Kheddar 2010;
   * Wright and Tenny 2004).
   *
   * @example
   *   const set = AutoMovieMotionHumanPose.fit(context, {
   *     holds: [
   *       { effector: { type: "foot", side: "left", point: "ball" }, target: frontPlate },
   *       { effector: { type: "hand", side: "left", surface: "indexPad" }, target: line },
   *     ],
   *     angles: [{ at: [[{ bone: "leftUpperLeg" }], [{ bone: "leftLowerLeg" }], [{ bone: "leftFoot" }]], degrees: frontKnee }],
   *   });
   *
   * @param context The occurrence's context; its body is fitted and its entry
   *   seeds the solve.
   * @param props The holds, the angles, the centre, the seed and the hands.
   * @returns The fitted posture and its draws.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` or `reach`, as above.
   */
  export function fit(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IFit,
  ): IAutoMovieMotionHumanPose.IFitted {
    if (props.holds.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "holds",
        value: 0,
        reason: "a fit needs a support to stand on",
        fix: "give at least one hold",
      });
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = props.holds.map(
      (hold: IAutoMovieMotionHumanPose.IFitHold): IAutoMovieMotionHumanBodyFitTypes.ITarget =>
        fitTarget(context, hold, props.hands),
    );
    const seed: IAutoMovieMotionHumanPosture = props.seed ?? context.entry.posture;
    const resolved: IAutoMoviePose = resolveHumanPosture(body, seed);
    const posture: IAutoMovieMotionHumanPosture = {
      ...seed,
      joints: {
        ...Object.fromEntries(
          resolved.joints.map(
            (
              joint: IAutoMovieJointPose,
            ): [AutoMovieHumanoidBone, readonly [number, number, number]] => [
              joint.bone,
              [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
            ],
          ),
        ),
        ...(props.hands?.left === undefined
          ? {}
          : HumanHand.shape("left", props.hands.left)),
        ...(props.hands?.right === undefined
          ? {}
          : HumanHand.shape("right", props.hands.right)),
      },
      limbs: {},
    };
    // The centre's frame on the floor: its origin and its heading.
    const centreFrame: IAutoMovieRigidTransform | undefined =
      props.centre === undefined
        ? undefined
        : AutoMovieMotionHumanFrame.at(context, {
            target: props.centre.of,
            seconds: 0,
          });
    const ahead: IAutoMovieVector3 | undefined =
      centreFrame === undefined
        ? undefined
        : AutoMovieEngineVector3.normalize({
            ...AutoMovieEngineQuaternion.rotateVector(centreFrame.rotation, {
              x: 0,
              y: 0,
              z: 1,
            }),
            y: 0,
          });
    function solve(
      angles: readonly number[],
      behind: number | undefined,
    ): IAutoMovieMotionHumanBodyFitTypes.IResult {
      return HumanBodyFit.fit({
        body,
        posture,
        targets,
        angles: (props.angles ?? []).map(
          (
            angle: IAutoMovieMotionHumanPose.IFitAngle,
            i: number,
          ): IAutoMovieMotionHumanFitGoals.IAngle => ({
            points: angle.at,
            degrees: { type: "exact", value: angles[i]! },
          }),
        ),
        ...(centreFrame === undefined || ahead === undefined || behind === undefined
          ? {}
          : {
              centre: {
                point: AutoMovieEngineVector3.addScaled(
                  centreFrame.position,
                  ahead,
                  -behind,
                ),
                axes: [{ type: "direction", direction: ahead }],
              },
            }),
      });
    }
    // The nominal values decide feasibility; the draws only move a feasible
    // fit, so a refusal never depends on the seed.
    function nominal(
      range: IAutoMovieMotionHumanVariation.IRange,
    ): IAutoMovieMotionHumanVariation.IQuantified {
      const { scatter: _scatter, ...still } = range;
      return AutoMovieMotionHumanVariation.quantity(context, { range: still });
    }
    const steady: IAutoMovieMotionHumanVariation.IQuantified[] = [
      ...(props.angles ?? []).map(
        (angle: IAutoMovieMotionHumanPose.IFitAngle): IAutoMovieMotionHumanVariation.IQuantified =>
          nominal(angle.degrees),
      ),
      ...(props.centre === undefined ? [] : [nominal(props.centre.behind)]),
    ];
    const drawn: IAutoMovieMotionHumanVariation.IQuantified[] = [
      ...(props.angles ?? []).map(
        (angle: IAutoMovieMotionHumanPose.IFitAngle): IAutoMovieMotionHumanVariation.IQuantified =>
          AutoMovieMotionHumanVariation.quantity(context, { range: angle.degrees }),
      ),
      ...(props.centre === undefined
        ? []
        : [AutoMovieMotionHumanVariation.quantity(context, { range: props.centre.behind })]),
    ];
    const count: number = props.angles?.length ?? 0;
    function values(
      quantities: readonly IAutoMovieMotionHumanVariation.IQuantified[],
    ): [number[], number | undefined] {
      return [
        quantities.slice(0, count).map((q: IAutoMovieMotionHumanVariation.IQuantified): number => q.value),
        props.centre === undefined ? undefined : quantities[count]!.value,
      ];
    }
    const base: IAutoMovieMotionHumanBodyFitTypes.IResult = solve(...values(steady));
    if (!base.feasible) refuse(props, base);
    const same: boolean = drawn.every(
      (q: IAutoMovieMotionHumanVariation.IQuantified, i: number): boolean =>
        q.value === steady[i]!.value,
    );
    const varied: IAutoMovieMotionHumanBodyFitTypes.IResult | undefined = same
      ? undefined
      : solve(...values(drawn));
    const chosen: [IAutoMovieMotionHumanBodyFitTypes.IResult, IAutoMovieMotionHumanVariation.IQuantified[]] =
      varied !== undefined && varied.feasible ? [varied, drawn] : [base, steady];
    return {
      posture: { ...chosen[0].posture, limbs: {} },
      uses: chosen[1].map(
        (q: IAutoMovieMotionHumanVariation.IQuantified): IAutoMovieMotionHumanVariation.IUse => q.use,
      ),
    };
  }
}

/*
 * A fit's hold as the body fit's target: the effector's contact point on its
 * bone, held at the hold frame's origin on every axis the hold does not let
 * slide; a foot turned to the frame, a hand's surface facing into it.
 */
function fitTarget(
  context: IAutoMovieMotionHumanActionContext,
  hold: IAutoMovieMotionHumanPose.IFitHold,
  hands: IAutoMovieMotionHumanPose.IFit["hands"],
): IAutoMovieMotionHumanBodyFitTypes.ITarget {
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: hold.target,
    seconds: 0,
  });
  const slide: readonly ("x" | "y" | "z")[] = hold.slide ?? [];
  const axes: ("x" | "y" | "z")[] = (["x", "y", "z"] as const).filter(
    (axis: "x" | "y" | "z"): boolean => !slide.includes(axis),
  );
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const effector: IAutoMovieMotionHumanPose.IFitHold["effector"] = hold.effector;
  if (effector.type === "foot")
    return {
      bone: `${effector.side}Foot`,
      point: HumanFoot.offset(context.body, effector.side, effector.point ?? "sole"),
      frame,
      goal: origin,
      axes,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  if (effector.type === "hand") {
    const surface: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
      context.body,
      effector.side,
      effector.surface ?? "palm",
      hands?.[effector.side] ?? "relaxed",
    );
    return {
      bone: `${effector.side}Hand`,
      point: surface.point,
      frame,
      goal: origin,
      axes,
      // The surface's outward normal faces into the frame it presses on.
      normal: { local: surface.normal, world: { x: 0, y: -1, z: 0 } },
    };
  }
  return { bone: `${effector.side}LowerLeg`, frame, goal: origin, axes };
}

/*
 * Refuse an infeasible nominal fit by the row it misses most: a hold the
 * holds' residuals name when one is missed, else the angle or the centre.
 */
function refuse(
  props: IAutoMovieMotionHumanPose.IFit,
  result: IAutoMovieMotionHumanBodyFitTypes.IResult,
): never {
  const contacts: readonly number[] = result.residuals.map(
    (r: IAutoMovieMotionHumanBodyFitTypes.IResidual): number => r.point,
  );
  const worst: number = contacts.reduce(
    (best: number, value: number, i: number): number =>
      value > (contacts[best] ?? -Infinity) ? i : best,
    0,
  );
  const angleWorst: number = result.angles.reduce(
    (best: number, value: number, i: number): number =>
      Math.abs(value) > Math.abs(result.angles[best] ?? 0) ? i : best,
    0,
  );
  const angleMiss: number = Math.abs(result.angles[angleWorst] ?? 0);
  const centreMiss: number = result.centre;
  const missed: string = `contacts ${contacts.map((c: number): string => c.toFixed(2)).join(", ")} mm; angles ${result.angles.map((a: number): string => a.toFixed(2)).join(", ")} degrees; centre ${centreMiss.toFixed(2)} mm`;
  if ((contacts[worst] ?? 0) > FIT_CONTACT)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `holds[${worst}]`,
      value: contacts[worst]!,
      reason: `no posture within the joint ranges meets every hold and measured relation together (${missed})`,
      fix: "bring the holds within the body's reach of one another",
    });
  if (props.centre !== undefined && centreMiss > angleMiss * FIT_CENTRE_PER_DEGREE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "centre.behind",
      value: props.centre.behind.key,
      reason: `the holds leave the centre of mass ${centreMiss.toFixed(1)} mm from its measured place (${missed})`,
      fix: "widen the measured range or move the holds",
    });
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `angles[${angleWorst}].degrees`,
    value: props.angles?.[angleWorst]?.degrees.key ?? null,
    reason: `the holds leave the angle ${angleMiss.toFixed(1)} degrees from its measured value (${missed})`,
    fix: "widen the measured range or move the holds",
  });
}

/*
 * A hold missed by more than this many millimetres is the refusal's cause:
 * one millimetre, below a displayed pixel at any framing.
 */
const FIT_CONTACT: number = 1;

/*
 * Millimetres of centre miss weighed against one degree of angle miss when
 * both are missed: a degree at a 0.4 m limb moves its end about 7 mm.
 */
const FIT_CENTRE_PER_DEGREE: number = 7;

/*
 * The channels the root's placement writes: the root (position and heading)
 * and the trunk (the tips).
 */
const ROOT_CHANNELS: readonly AutoMovieMotionHumanChannel[] = ["root", "trunk"];

/*
 * How many intervals of a segment the range check reads to bracket each
 * column's extrema before Brent's method refines them.
 */
const RANGE_GRID: number = 32;

/*
 * The time tolerance of that refinement, seconds: a millisecond.
 */
const BRENT_SECONDS: number = 1e-3;

/*
 * How far past a range end a path may lie before it is refused, degrees: the
 * engine's joint-limit tolerance, so a key authored at the end itself passes.
 */
const RANGE_TOLERANCE: number = AutoMovieEngineRomTolerance;

/*
 * The clinical axes' names, for the refusal.
 */
const AXES: readonly string[] = ["flexion", "abduction", "twist"];

/*
 * One axis's range, as the rig's constraint gives it.
 */
type AngleRange = NonNullable<
  NonNullable<ReturnType<typeof AutoMovieEngineKinematics.getConstraint>>["twist"]
>;
/*
 * The angles of a bone the posture holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

/*
 * The angles in degrees, each ranged angle read once at the performer's skill
 * (`AutoMovieMotionHumanVariation.quantity`) and its reading recorded.
 */
function degrees(
  context: IAutoMovieMotionHumanActionContext,
  angles: IAutoMovieMotionHumanPose.Angles,
  variations: IAutoMovieMotionHumanVariation.IUse[],
): IAutoMovieMotionHumanJoints.Angles {
  const read = (angle: IAutoMovieMotionHumanPose.Angle): number => {
    if (typeof angle === "number") return angle;
    const quantified: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range: angle });
    variations.push(quantified.use);
    return quantified.value;
  };
  const result: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = {};
  for (const [bone, triple] of Object.entries(angles) as [
    AutoMovieHumanoidBone,
    readonly [
      IAutoMovieMotionHumanPose.Angle,
      IAutoMovieMotionHumanPose.Angle,
      IAutoMovieMotionHumanPose.Angle,
    ],
  ][])
    result[bone] = [read(triple[0]), read(triple[1]), read(triple[2])];
  return result;
}

/*
 * The world origin and the identity attitude, the `world` frame.
 */
const ZERO_VECTOR: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The body's axes at rest: up the long axis (+Y), across to its left (+X) and
 * forward out of its chest (+Z).
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const ACROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * The writers a part may carry; every other field is empty.
 */
interface IPartFields {
  primitives?: readonly IAutoMovieMotionHumanPrimitive[];
  modifiers?: readonly IAutoMovieMotionHumanModifier[];
}

/*
 * A key's instant, which every keyed command orders.
 */
interface IKeyed<Instant extends string> {
  at: Instant;
}

/*
 * A part carrying the given writers and nothing else.
 */
function part(fields: IPartFields): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: fields.primitives ?? [],
    modifiers: fields.modifiers ?? [],
    events: [],
    claims: [],
    defaults: [],
    leans: [],
    attachments: [],
  };
}

/*
 * The keys' seconds, refused when there are fewer than two or an instant does
 * not come after the one before.
 */
function timed<Instant extends string>(
  phases: IAutoMovieMotionHumanPhases<Instant>,
  keys: readonly IKeyed<Instant>[],
): number[] {
  if (keys.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "keys",
      value: keys.length,
      feasible: { kind: "range", minimum: 2, maximum: null, unit: "" },
      reason: `${keys.length} key cannot make a movement`,
      fix: "give at least two keys at rising instants",
    });
  const times: number[] = keys.map((key: IKeyed<Instant>): number =>
    phases.at(key.at),
  );
  times.forEach((seconds: number, i: number): void => {
    if (i > 0 && !(seconds > times[i - 1]!))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${i}].at`,
        value: keys[i]!.at,
        feasible: {
          kind: "range",
          minimum: times[i - 1]!,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `"${keys[i]!.at}" falls at ${seconds} s, not after the key before at ${times[i - 1]} s`,
        fix: "order the keys by their instants, each after the one before",
      });
  });
  return times;
}

/*
 * The minimum-jerk path through key coordinates at their seconds (Flash and
 * Hogan 1985): a quintic on each interval, with position, velocity and
 * acceleration continuous at every interior key and at rest only at the first
 * and the last (`HumanMinimumJerkSpline`, `HumanQuinticSegment`), so a body
 * moving through several keys does not stop at each. Two keys give one
 * minimum-jerk segment. Planned once; each read is a closed form.
 */
function prepareViaPoints(
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
): (seconds: number) => number[] {
  const segments: readonly HumanQuinticSegment.ISegment[] = viaSegments(
    times,
    coordinates,
  );
  return (seconds: number): number[] => {
    const i: number = segment(times, seconds);
    return HumanQuinticSegment.position(segments[i]!, seconds - times[i]!);
  };
}

/*
 * The quintic segments of the minimum-jerk path through key coordinates
 * (`prepareViaPoints`), one per interval.
 */
function viaSegments(
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
): HumanQuinticSegment.ISegment[] {
  const rates: HumanMinimumJerkSpline.IDerivatives = restingDerivatives(
    times,
    coordinates,
  );
  return times
    .slice(1)
    .map(
      (end: number, i: number): HumanQuinticSegment.ISegment =>
        HumanQuinticSegment.prepare(
          {
            position: coordinates[i]!,
            velocity: rates.velocities[i]!,
            acceleration: rates.accelerations[i]!,
          },
          {
            position: coordinates[i + 1]!,
            velocity: rates.velocities[i + 1]!,
            acceleration: rates.accelerations[i + 1]!,
          },
          end - times[i]!,
        ),
    );
}

/*
 * The keys' velocities and accelerations, each coordinate at rest at every key
 * where it stops or turns back: at the first and the last key, and wherever
 * the key's value is not strictly between its neighbours' (a coordinate held
 * over two keys, or an extremum). Between two such rest keys the coordinate
 * follows the minimum-jerk path through the keys between them
 * (`HumanMinimumJerkSpline`), continuous in rate and acceleration there. A
 * held coordinate therefore stays exactly where the keys put it, and no
 * coordinate overshoots a key it turns back at, as a shape-preserving
 * interpolant keeps its data's monotonicity (Fritsch and Carlson 1980, SIAM J
 * Numer Anal 17:238).
 */
function restingDerivatives(
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
): HumanMinimumJerkSpline.IDerivatives {
  const keys: number = times.length;
  const columns: number = coordinates[0]?.length ?? 0;
  const velocities: number[][] = times.map((): number[] =>
    new Array<number>(columns).fill(0),
  );
  const accelerations: number[][] = times.map((): number[] =>
    new Array<number>(columns).fill(0),
  );
  for (let c: number = 0; c < columns; ++c) {
    const value = (k: number): number => coordinates[k]![c]!;
    const rests: number[] = [0];
    for (let k: number = 1; k < keys - 1; ++k)
      if ((value(k) - value(k - 1)) * (value(k + 1) - value(k)) <= 0) rests.push(k);
    rests.push(keys - 1);
    for (let r: number = 1; r < rests.length; ++r) {
      const from: number = rests[r - 1]!;
      const to: number = rests[r]!;
      if (to - from < 2) continue;
      const run: HumanMinimumJerkSpline.IDerivatives =
        HumanMinimumJerkSpline.derivatives(
          times.slice(from, to + 1),
          coordinates.slice(from, to + 1).map((x: readonly number[]): number[] => [x[c]!]),
        );
      for (let k: number = from + 1; k < to; ++k) {
        velocities[k]![c] = run.velocities[k - from]![0]!;
        accelerations[k]![c] = run.accelerations[k - from]![0]!;
      }
    }
  }
  return { velocities, accelerations };
}

/*
 * Refuse a key path whose joint column passes its joint's range between the
 * keys. Each column's extrema on each segment are bracketed on `RANGE_GRID`
 * intervals and refined by Brent's method (Brent 1973) between the grid's
 * neighbours of the largest and of the least, so a peak between grid seconds
 * is found; a path that leaves the range is refused, never clamped, since a
 * clamp would change the authored pose.
 */
function admitRanges(
  body: IAutoMovieMotionHumanActionContext["body"],
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
  bones: readonly AutoMovieHumanoidBone[],
  keyed: readonly IKeyed<string>[],
): void {
  const segments: readonly HumanQuinticSegment.ISegment[] = viaSegments(
    times,
    coordinates,
  );
  segments.forEach((piece: HumanQuinticSegment.ISegment, s: number): void => {
    const step: number = piece.duration / RANGE_GRID;
    const grid: number[][] = Array.from(
      { length: RANGE_GRID + 1 },
      (_: unknown, g: number): number[] =>
        HumanQuinticSegment.position(piece, g * step),
    );
    bones.forEach((bone: AutoMovieHumanoidBone, b: number): void => {
      const limits: ReturnType<typeof AutoMovieEngineKinematics.getConstraint> =
        AutoMovieEngineKinematics.getConstraint(
          bone,
          readHumanBone(body, bone)?.constraint ?? null,
        );
      ([0, 1, 2] as const).forEach((axis: 0 | 1 | 2): void => {
        const range: AngleRange | null | undefined =
          axis === 0
            ? limits?.flexion
            : axis === 1
              ? limits?.abduction
              : limits?.twist;
        if (range === null || range === undefined) return;
        const column: number = 6 + 3 * b + axis;
        for (const sign of [1, -1] as const) {
          // The grid's extreme in this direction, refined between its
          // neighbours: sign 1 seeks the largest, -1 the least.
          let best: number = 0;
          for (let g: number = 1; g <= RANGE_GRID; ++g)
            if (sign * grid[g]![column]! > sign * grid[best]![column]!) best = g;
          const found: ReturnType<typeof minimizeHumanBrent> =
            minimizeHumanBrent(
              (seconds: number): number =>
                -sign * HumanQuinticSegment.position(piece, seconds)[column]!,
              Math.max(0, best - 1) * step,
              Math.min(RANGE_GRID, best + 1) * step,
              BRENT_SECONDS,
            );
          const extreme: number = Math.max(
            sign * grid[best]![column]!,
            -found.value,
          );
          const bound: number = sign > 0 ? range.max : -range.min;
          if (extreme <= bound + RANGE_TOLERANCE) continue;
          const at: number =
            -found.value > sign * grid[best]![column]! ? found.at : best * step;
          const nearest: number = at < piece.duration / 2 ? s : s + 1;
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `keys[${nearest}].posture`,
            value: keyed[nearest]!.at,
            feasible: {
              kind: "range",
              minimum: range.min,
              maximum: range.max,
              unit: "degrees",
            },
            reason: `between "${keyed[s]!.at}" and "${keyed[s + 1]!.at}" the ${bone}'s ${AXES[axis]} reaches ${(sign * extreme).toFixed(2)} degrees, ${(extreme - bound).toFixed(2)} past its ${sign > 0 ? "maximum" : "minimum"} of ${(sign * bound).toFixed(2)}`,
            fix: "keep the keys' angles farther from the range's end, space the keys farther apart, or stop at the key with a second key of the same posture",
          });
        }
      });
    });
  });
}

/*
 * Key coordinates with the given angle columns kept in one chart: each key's
 * angle moved by whole turns to lie within half a turn of the key before, so
 * the path between two headings is the short way round.
 */
function unwrapped(
  coordinates: readonly (readonly number[])[],
  angles: readonly number[],
): number[][] {
  const out: number[][] = coordinates.map((x: readonly number[]): number[] => [
    ...x,
  ]);
  for (let k: number = 1; k < out.length; ++k)
    for (const c of angles)
      out[k]![c] =
        out[k]![c]! - 360 * Math.round((out[k]![c]! - out[k - 1]![c]!) / 360);
  return out;
}
/*
 * The segment a second falls in: the last key at or before it, at most the
 * second-to-last key.
 */
function segment(times: readonly number[], seconds: number): number {
  let i: number = 0;
  while (i < times.length - 2 && seconds >= times[i + 1]!) ++i;
  return i;
}
