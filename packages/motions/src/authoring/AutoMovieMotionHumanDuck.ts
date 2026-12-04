import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_CROUCH_ANKLE } from "../internal/trunk-pose/HUMAN_TRUNK_POSE_CROUCH_ANKLE";
import { prepareHumanTrunkPoseCrouch } from "../internal/trunk-pose/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkPoseCrouched } from "../internal/trunk-pose/prepareHumanTrunkPoseCrouched";
import { prepareResolveHumanTrunk } from "../internal/trunk-pose/prepareResolveHumanTrunk";
import type { IHumanLimbKey } from "../internal/prepared-tracks/IHumanLimbKey";
import { prepareHumanJointTrack } from "../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../internal/prepared-tracks/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanColliderPlacementPlaced } from "../internal/collider-placement/IHumanColliderPlacementPlaced";
import { humanPostureHeading } from "../internal/body-kinematics/humanPostureHeading";
import { prepareHumanCollidersPlaced } from "../internal/collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";

/**
 * Lowers the head under an overhead edge (a lintel, a car's roof rail, a low
 * branch): the spine, the neck and the head bow first, and the hips drop into
 * the knees only when the full bow is not enough.
 *
 * Use it for a body that passes under something it would otherwise strike
 * with the head: walking through a low doorway, getting into or out of a car,
 * ducking a branch. It moves only the trunk, the head and, for a drop, the
 * hips and the legs; the law moves the root under the edge (a walk, a step, a
 * seat) as it would anyway. For a deliberate crouch with no edge to clear, use
 * `AutoMovieMotionHumanTrunk.crouch`; for a bow from the hips as a gesture,
 * `AutoMovieMotionHumanTrunk.bow`.
 *
 * The duck is the least that keeps every collider of the head a margin below
 * the edge's plane (the plane through the edge's point square to its normal):
 * each bowing joint (`BOW`) takes one share of the flexion its range leaves,
 * the least share that clears found by bisection; where the full bow does not
 * clear, the hips drop by the rest, a drop lowering the head one for one, with
 * the feet planted where the posture puts them. Skill and seed change nothing.
 */
export namespace AutoMovieMotionHumanDuck {
  /** The joints a duck bows, lumbar to the head: spine, chest, upper chest, neck, head. */
  export const BOW: readonly AutoMovieHumanoidBone[] = [
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
  ];

  /**
   * Bows a posture: each joint of `BOW` flexed by a share of the flexion its
   * range leaves.
   *
   * Use it to read or draw a bow of a stated depth; `prepareDepth` finds the share an
   * edge needs. A share of 0 returns the posture's own angles, 1 takes every
   * bowing joint to the end of its flexion range (the default humanoid
   * ranges); abduction and twist are kept. Pure. Refusals: none. Skill and
   * seed change nothing.
   *
   * Source: the joints' flexion ranges; no study fixes each joint's share of
   * a bow, so each takes the same share of what its range leaves.
   *
   * @param posture The posture.
   * @returns The reader, of the share of each joint's remaining flexion, 0 to
   *   1: the bowed posture.
   */
  export function prepareBowed(
    posture: IAutoMovieMotionHumanPosture,
  ): (share: number) => IAutoMovieMotionHumanPosture {
    const spine: (share: number) => IAngles = prepareFlexed(
      "spine",
      posture.joints.spine,
    );
    const chest: (share: number) => IAngles = prepareFlexed(
      "chest",
      posture.joints.chest,
    );
    const upperChest: (share: number) => IAngles = prepareFlexed(
      "upperChest",
      posture.joints.upperChest,
    );
    const neck: (share: number) => IAngles = prepareFlexed(
      "neck",
      posture.joints.neck,
    );
    const head: (share: number) => IAngles = prepareFlexed(
      "head",
      posture.joints.head,
    );
    return (share: number): IAutoMovieMotionHumanPosture => ({
      ...posture,
      joints: {
        ...posture.joints,
        spine: spine(share),
        chest: chest(share),
        upperChest: upperChest(share),
        neck: neck(share),
        head: head(share),
      },
    });
  }

  /**
   * Finds how much one posture must duck under an edge: the bow's share and
   * the hips' drop.
   *
   * Use it to size a duck before planning one (a phase's length, a check that
   * an edge is passable); `under` applies it over a window.
   *
   * Inputs: `posture`, the posture at the instant under the edge; `edge`, the
   * edge's world frame, its origin on the underside, its +Y pointing down out
   * of it (toward the head) and its +X along the edge; `margin`, the gap kept
   * between the head and the underside's plane, metres (pass the defaults key
   * `duck.margin` for the usual gap).
   *
   * Result: `share` 0 and `drop` 0 when the head already clears; the least
   * `share` that clears (to the share that moves the head 1 mm) with `drop`
   * 0 when the bow alone clears; else `share` 1 and the `drop` in metres the
   * hips must sink. Pure. Skill and seed change nothing.
   *
   * Source: the least bow by bisection on the crown's height below the edge's
   * plane, the crown being the highest point of the head's colliders along
   * the edge's up; the drop in closed form, since a drop lowers the crown one
   * for one. The deepest drop is the shank tilted by the crouching ankle's
   * dorsiflexion and the thigh tilted to the hip's flexion range.
   *
   * @param body The body.
   * @param props The posture and the margin.
   * @returns The reader, of the edge: the duck.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `edge` where the full
   *   bow and the deepest crouch the legs allow with the heels flat leave the
   *   head above the margin, `feasible` the edge heights that pass: raise the
   *   edge to that height, or route the body beside it.
   */
  export function prepareDepth(
    body: IAutoMovieMotionHumanBody,
    props: Pick<IAutoMovieMotionHumanDuck.IDepth, "posture" | "margin">,
  ): (edge: IAutoMovieRigidTransform) => IAutoMovieMotionHumanDuck.IDuck {
    const bowed: (share: number) => IAutoMovieMotionHumanPosture =
      prepareBowed(props.posture);
    const clearance: (
      posture: IAutoMovieMotionHumanPosture,
    ) => (edge: IAutoMovieRigidTransform) => number = prepareClearance(body);
    const standing: (edge: IAutoMovieRigidTransform) => number = clearance(
      bowed(0),
    );
    const folded: (edge: IAutoMovieRigidTransform) => number = clearance(
      bowed(1),
    );
    const deepest: number = deepestDrop(body);
    return (edge: IAutoMovieRigidTransform): IAutoMovieMotionHumanDuck.IDuck => {
      const upright: number = standing(edge);
      if (upright >= props.margin) return { share: 0, drop: 0 };
      const full: number = folded(edge);
      if (full >= props.margin) {
        // The share at which the crown moves the contact tolerance.
        const resolution: number = CONTACT / Math.max(full - upright, CONTACT);
        const share: number = AutoMovieEngineMath.bracketedBisection(
          (s: number): boolean => clearance(bowed(s))(edge) < props.margin,
          0,
          1,
          resolution,
        );
        return { share, drop: 0 };
      }
      const drop: number = props.margin - full;
      if (drop > deepest) {
        // The edge's height along its up; it passes once raised by the excess.
        const height: number = AutoMovieEngineVector3.dot(
          edge.position,
          above(edge),
        );
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "edge",
          value: height,
          feasible: {
            kind: "range",
            minimum: height + drop - deepest,
            maximum: Infinity,
            unit: "m",
          },
          reason: `the head stays ${((drop - deepest) * 1000).toFixed(0)} mm too high under the edge with the spine, the neck and the head bowed fully and the hips at the deepest crouch the legs allow`,
          fix: "raise the edge to the feasible height, or pass beside it",
        });
      }
      return { share: 1, drop };
    };
  }

  /**
   * Ducks under an edge over a window, the head going down before the edge
   * arrives and coming up after it has passed.
   *
   * Inputs:
   *
   * - `edge`: the edge's frame target: its origin on the underside, its +Y
   *   pointing down from it, its +X along the edge.
   * - `from` and `to`: the instants the root starts under the edge and is
   *   clear on the far side.
   * - `margin`: the gap kept below the edge, metres; the defaults key
   *   `duck.margin` when absent.
   * - `lead`: seconds the duck grows before `from` and fades after `to`; the
   *   defaults key `duck.lead` when absent. The ramps stay inside the action,
   *   each at most half the widened window.
   *
   * The duck is keyed: it is fitted (`prepareDepth`) once at the end of the growing
   * ramp, on the edge read at that second, and once at the start of the
   * fading ramp, on the edge read then, each on the body the action is
   * entered with. Between the keys and on the ramps it moves on the
   * minimum-jerk curve between stops (Flash and Hogan 1985). The bow is added
   * to the trunk and the head beneath, so it rides whatever the body does
   * there. A drop places the root at the entry's place lowered by the drop,
   * and holds each foot on the ankle the entry stands it on, its knee fitted
   * once per key; so duck a body that travels under the edge by the bow, or
   * stop it under the edge before a drop.
   *
   * Result: an added joint track per bowing joint, and with a drop a root
   * track and both legs' limb tracks, each over the window widened by `lead`;
   * no event, contact or slot claim; the defaults it read (`duck.margin`,
   * `duck.lead`).
   *
   * @param context The occurrence's context.
   * @param props The phases, the edge, the window, the margin and the lead.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} As `prepareDepth` refuses an edge too low
   *   at a key, as `AutoMovieMotionHumanFrame.prepareAt` refuses the edge's target,
   *   and as a leg's fit refuses its planted ankle (axis under `keys[i]`).
   */
  export function under<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDuck.IUnder<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const margins: IAutoMovieMotionHumanDefault.INumbered | undefined =
      props.margin === undefined
        ? AutoMovieMotionHumanDefaults.number(context, { key: "duck.margin" })
        : undefined;
    const margin: number = props.margin ?? margins!.value;
    const leads: IAutoMovieMotionHumanDefault.INumbered | undefined =
      props.lead === undefined
        ? AutoMovieMotionHumanDefaults.number(context, { key: "duck.lead" })
        : undefined;
    const lead: number = props.lead ?? leads!.value;
    const start: number = Math.max(0, props.phases.time(props.start) - lead);
    const end: number = Math.min(
      props.phases.end,
      props.phases.time(props.end) + lead,
    );
    const ramp: number = Math.min(lead, (end - start) / 2);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const edge: (t: number) => IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, { target: props.edge });
    const depth: (
      edge: IAutoMovieRigidTransform,
    ) => IAutoMovieMotionHumanDuck.IDuck = prepareDepth(context.body, {
      posture: entry,
      margin,
    });
    const ducked: (
      duck: IAutoMovieMotionHumanDuck.IDuck,
    ) => IAutoMovieMotionHumanPosture = prepareDucked(context.body, entry);
    function fitted(t: number): IKey {
      const duck: IAutoMovieMotionHumanDuck.IDuck = depth(edge(t));
      return { time: t, posture: ducked(duck), duck };
    }
    const full: readonly IKey[] =
      end - ramp === start + ramp
        ? [fitted(start + ramp)]
        : [fitted(start + ramp), fitted(end - ramp)];
    const rest: readonly IKey[] =
      ramp > 0
        ? [start, end].map(
            (time: number): IKey => ({
              time,
              posture: entry,
              duck: { share: 0, drop: 0 },
            }),
          )
        : [];
    const keys: readonly IKey[] = [...full, ...rest].sort(
      (a: IKey, b: IKey): number => a.time - b.time,
    );
    const window: { start: number; end: number } = { start, end };
    const bow: IAutoMovieMotionHumanPreparedTrack[] = BOWED.map(
      ({ bone, angles }): IAutoMovieMotionHumanPreparedTrack => {
        const [bent, spread, turned] = angles(entry) ?? [0, 0, 0];
        return prepareHumanJointTrack({
          ...window,
          bone,
          blend: "add",
          angles: keys.map(
            (key: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const [f, a, w] = angles(key.posture) ?? [0, 0, 0];
              return {
                type: "stop",
                time: key.time,
                value: { x: f - bent, y: a - spread, z: w - turned },
              };
            },
          ),
        });
      },
    );
    const drops: boolean = keys.some((key: IKey): boolean => key.duck.drop > 0);
    return prepareHumanPart({
      tracks: drops ? [...bow, ...sunk(context, keys, window)] : bow,
      defaults: [margins, leads].flatMap(
        (
          numbered: IAutoMovieMotionHumanDefault.INumbered | undefined,
        ): IAutoMovieMotionHumanDefault.IUse[] =>
          numbered === undefined ? [] : [numbered.use],
      ),
    });
  }
}

/*
 * One key of a duck: its second, the entry posture ducked as that second's
 * edge needs, and the duck.
 */
interface IKey {
  /* Seconds of the action. */
  time: number;

  /* The ducked posture. */
  posture: IAutoMovieMotionHumanPosture;

  /* The duck. */
  duck: IAutoMovieMotionHumanDuck.IDuck;
}

/* A joint's flexion, abduction and twist, degrees. */
type IAngles = readonly [number, number, number];

/* The joints a duck bows, each with its angles in a posture. */
const BOWED: readonly {
  bone: AutoMovieHumanoidBone;
  angles: (posture: IAutoMovieMotionHumanPosture) => IAngles | undefined;
}[] = [
  { bone: "spine", angles: (posture) => posture.joints.spine },
  { bone: "chest", angles: (posture) => posture.joints.chest },
  { bone: "upperChest", angles: (posture) => posture.joints.upperChest },
  { bone: "neck", angles: (posture) => posture.joints.neck },
  { bone: "head", angles: (posture) => posture.joints.head },
];

/*
 * A joint's angles flexed by a share of the flexion its range leaves.
 */
function prepareFlexed(
  bone: AutoMovieHumanoidBone,
  angles: IAngles = [0, 0, 0],
): (share: number) => IAngles {
  const [flexion, abduction, twist] = angles;
  const constraint: IAutoMovieJointConstraint | null =
    AutoMovieEngineKinematics.getConstraint(bone, null);
  const most: number = constraint?.flexion?.max ?? flexion;
  const room: number = Math.max(0, most - flexion);
  return (share: number): IAngles => [flexion + share * room, abduction, twist];
}

/* The bones whose colliders form the head. */
const HEAD: readonly AutoMovieHumanoidBone[] = ["head"];

/* The contact tolerance a crown is placed to, metres. */
const CONTACT: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;

/*
 * A drop's root and legs over the keys: the root at each key's ducked place
 * and heading, and each foot's ankle and turn where the key's posture,
 * resolved on the entry pose, puts them, its knee fitted at the key.
 */
function sunk(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IKey[],
  window: { start: number; end: number },
): IAutoMovieMotionHumanPreparedTrack[] {
  const resolve: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    AutoMovieMotionHumanPose.prepareResolve(context, context.entry.pose);
  const poses: IAutoMoviePose[] = keys.map((key: IKey): IAutoMoviePose =>
    resolve(key.posture),
  );
  const root: IAutoMovieMotionHumanPreparedTrack = prepareHumanRootTrack({
    ...window,
    position: keys.map(
      (key: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        type: "stop",
        time: key.time,
        value: key.posture.root,
      }),
    ),
    rotation: keys.map(
      (key: IKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        type: "stop",
        time: key.time,
        value: humanPostureHeading(key.posture),
      }),
    ),
  });
  const legs: IAutoMovieMotionHumanPreparedTrack[] = (
    ["left", "right"] as const
  ).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedTrack => {
      const left: boolean = side === "left";
      const knee: AutoMovieHumanoidBone = left
        ? "leftLowerLeg"
        : "rightLowerLeg";
      const ankle: AutoMovieHumanoidBone = left ? "leftFoot" : "rightFoot";
      const lower: number = left
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg;
      const end: number = left
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot;
      const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
        context.body,
        [knee, ankle],
      );
      return prepareHumanLimbTrack({
        ...window,
        body: context.body,
        limb: `${side}Leg`,
        command: "AutoMovieMotionHumanDuck.under",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: keys.map(
          (key: IKey, i: number): IHumanLimbKey => {
            const bones: IAutoMovieResolvedBones = posed(poses[i]!);
            const foot: IAutoMovieResolvedBone = bones[end]!;
            return {
              type: "stop",
              time: key.time,
              pose: poses[i]!,
              goal: {
                point: foot.worldPosition,
                rotation: foot.worldRotation,
                bend: bones[lower]!.worldPosition,
                reach: "exact",
              },
            };
          },
        ),
      });
    },
  );
  return [root, ...legs];
}

/*
 * How far the head's crown lies below an edge's plane, metres: the plane's
 * height along the edge's up less the highest point of the head's colliders.
 */
function prepareClearance(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (edge: IAutoMovieRigidTransform) => number {
  type Span = ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSpan>;
  const place: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced<readonly Span[]>[] =
    prepareHumanCollidersPlaced(
      body,
      HEAD,
      (segment: IAutoMovieMotionHumanColliders.ISegment): readonly Span[] =>
        segment.shapes.map((shape: IAutoMoviePhysicalShape): Span =>
          AutoMovieEnginePhysics.preparePhysicalShapeSpan(shape),
        ),
    );
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, HEAD);
  return (posture: IAutoMovieMotionHumanPosture) => {
    const parts: IHumanColliderPlacementPlaced<readonly Span[]>[] = place(
      trunk(posture, posture.joints),
    );
    return (edge: IAutoMovieRigidTransform): number => {
      const up: IAutoMovieVector3 = above(edge);
      let crown: number = -Infinity;
      for (const part of parts)
        for (const span of part.prepared)
          crown = Math.max(crown, span(part.pose, up)[1]);
      return AutoMovieEngineVector3.dot(edge.position, up) - crown;
    };
  };
}

/*
 * A posture ducked by a solved duck: bowed by its share, then, with a drop,
 * crouched by it with the feet planted where the posture puts them
 * (`prepareHumanTrunkPoseCrouch`).
 */
function prepareDucked(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): (
  duck: IAutoMovieMotionHumanDuck.IDuck,
) => IAutoMovieMotionHumanPosture {
  const bowed: (share: number) => IAutoMovieMotionHumanPosture =
    AutoMovieMotionHumanDuck.prepareBowed(posture);
  return (
    duck: IAutoMovieMotionHumanDuck.IDuck,
  ): IAutoMovieMotionHumanPosture => {
    const bow: IAutoMovieMotionHumanPosture = bowed(duck.share);
    if (duck.drop === 0) return bow;
    return prepareHumanTrunkPoseCrouched(
      prepareHumanTrunkPoseCrouch(
        { body, standing: bow, depth: duck.drop, pitch: 0 },
        null,
      ),
    )(bow, 1);
  };
}

/*
 * The deepest drop of the hips the legs allow with the heels flat: from the
 * straight leg's height to the shank tilted by the crouching ankle's
 * dorsiflexion and the thigh tilted to the hip's flexion range.
 */
function deepestDrop(body: IAutoMovieMotionHumanBody): number {
  const ankle: number = Math.min(
    HUMAN_TRUNK_POSE_CROUCH_ANKLE,
    flexion("leftFoot"),
  );
  const hip: number = flexion("leftUpperLeg");
  const radians: number = Math.PI / 180;
  return (
    body.measure.shank * (1 - Math.cos(ankle * radians)) +
    body.measure.thigh * (1 - Math.cos(hip * radians))
  );
}

/* The direction up out of an edge's underside: its frame's -Y. */
function above(edge: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(edge.rotation, { x: 0, y: -1, z: 0 }),
  );
}

/* A joint's flexion range's end, degrees. */
function flexion(bone: AutoMovieHumanoidBone): number {
  return (
    AutoMovieEngineKinematics.getConstraint(bone, null)?.flexion?.max ?? 0
  );
}
