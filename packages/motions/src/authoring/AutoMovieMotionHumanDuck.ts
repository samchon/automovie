import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import type { IHumanLimbKey } from "../compose/prepared/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../compose/prepared/prepareHumanRootTrack";
import { resolveHumanTrunk } from "../compose/internal/resolveHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { poseBones } from "../posture/internal/poseBones";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";
import { prepareHumanCollidersPlaced } from "../posture/internal/prepareHumanCollidersPlaced";
import { HUMAN_TRUNK_POSE_CROUCH_ANKLE } from "../compose/internal/HUMAN_TRUNK_POSE_CROUCH_ANKLE";
import { prepareHumanTrunkPoseCrouch } from "../compose/internal/prepareHumanTrunkPoseCrouch";
import { humanTrunkPoseCrouched } from "../compose/internal/humanTrunkPoseCrouched";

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
   * Use it to read or draw a bow of a stated depth; `depth` finds the share an
   * edge needs. A share of 0 returns the posture's own angles, 1 takes every
   * bowing joint to the end of its flexion range (the default humanoid
   * ranges); abduction and twist are kept. Pure. Refusals: none. Skill and
   * seed change nothing.
   *
   * Source: the joints' flexion ranges; no study fixes each joint's share of
   * a bow, so each takes the same share of what its range leaves.
   *
   * @param posture The posture.
   * @param share The share of each joint's remaining flexion, 0 to 1.
   * @returns The bowed posture.
   */
  export function bowed(
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const bone of BOW) {
      const [flexion, abduction, twist] = joints[bone] ?? [0, 0, 0];
      const constraint: IAutoMovieJointConstraint | null =
        AutoMovieEngineKinematics.getConstraint(bone, null);
      const most: number = constraint?.flexion?.max ?? flexion;
      joints[bone] = [
        flexion + share * Math.max(0, most - flexion),
        abduction,
        twist,
      ];
    }
    return { ...posture, joints };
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
   * @param props The posture, the edge and the margin.
   * @returns The duck.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `edge` where the full
   *   bow and the deepest crouch the legs allow with the heels flat leave the
   *   head above the margin, `feasible` the edge heights that pass: raise the
   *   edge to that height, or route the body beside it.
   */
  export function depth(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanDuck.IDepth,
  ): IAutoMovieMotionHumanDuck.IDuck {
    function clear(share: number): number {
      return clearance(body, bowed(props.posture, share), props.edge);
    }
    const upright: number = clear(0);
    if (upright >= props.margin) return { share: 0, drop: 0 };
    const full: number = clear(1);
    if (full >= props.margin) {
      // The share at which the crown moves the contact tolerance.
      const resolution: number = CONTACT / Math.max(full - upright, CONTACT);
      const share: number = AutoMovieEngineMath.bracketedBisection(
        (s: number): boolean => clear(s) < props.margin,
        0,
        1,
        resolution,
      );
      return { share, drop: 0 };
    }
    const drop: number = props.margin - full;
    const deepest: number = deepestDrop(body);
    if (drop > deepest) {
      // The edge's height along its up; it passes once raised by the excess.
      const height: number = AutoMovieEngineVector3.dot(
        props.edge.position,
        above(props.edge),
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
   * The duck is keyed: it is fitted (`depth`) once at the end of the growing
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
   * @throws {AutoMovieMotionHumanRefusal} As `depth` refuses an edge too low
   *   at a key, as `AutoMovieMotionHumanFrame.at` refuses the edge's target,
   *   and as a leg's fit refuses its planted ankle (axis under `keys[i]`).
   */
  export function under<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanDuck.IUnder<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const margin: number = props.margin ?? read(context, "duck.margin", uses);
    const lead: number = props.lead ?? read(context, "duck.lead", uses);
    const opens: number = Math.max(0, props.phases.at(props.from) - lead);
    const closes: number = Math.min(
      props.phases.duration,
      props.phases.at(props.to) + lead,
    );
    const ramp: number = Math.min(lead, (closes - opens) / 2);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const full: readonly IKey[] = [opens + ramp, closes - ramp]
      .filter(
        (seconds: number, i: number, all: readonly number[]): boolean =>
          all.indexOf(seconds) === i,
      )
      .map((seconds: number): IKey => {
      const duck: IAutoMovieMotionHumanDuck.IDuck = depth(context.body, {
        posture: entry,
        edge: AutoMovieMotionHumanFrame.at(context, {
          target: props.edge,
          seconds,
        }),
        margin,
      });
      return { seconds, posture: ducked(context.body, entry, duck), duck };
    });
    const rest: readonly IKey[] =
      ramp > 0
        ? [opens, closes].map(
            (seconds: number): IKey => ({
              seconds,
              posture: entry,
              duck: { share: 0, drop: 0 },
            }),
          )
        : [];
    const keys: readonly IKey[] = [...full, ...rest].sort(
      (a: IKey, b: IKey): number => a.seconds - b.seconds,
    );
    const window: { from: number; to: number } = { from: opens, to: closes };
    const bow: IAutoMovieMotionHumanPreparedTrack[] = BOW.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack => {
        const [bent, spread, turned] = entry.joints[bone] ?? [0, 0, 0];
        return prepareHumanJointTrack({
          ...window,
          bone,
          blend: "add",
          angles: keys.map(
            (key: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const [f, a, t] = key.posture.joints[bone] ?? [0, 0, 0];
              return {
                type: "stop",
                time: key.seconds,
                value: { x: f - bent, y: a - spread, z: t - turned },
              };
            },
          ),
        });
      },
    );
    const drops: boolean = keys.some((key: IKey): boolean => key.duck.drop > 0);
    return prepareHumanPart({
      tracks: drops ? [...bow, ...sunk(context, keys, window)] : bow,
      defaults: uses,
    });
  }
}

/*
 * One key of a duck: its second, the entry posture ducked as that second's
 * edge needs, and the duck.
 */
interface IKey {
  /* Action seconds. */
  seconds: number;

  /* The ducked posture. */
  posture: IAutoMovieMotionHumanPosture;

  /* The duck. */
  duck: IAutoMovieMotionHumanDuck.IDuck;
}

/* The bones whose colliders form the head. */
const HEAD: ReadonlySet<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(
  ["head"],
);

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
  window: { from: number; to: number },
): IAutoMovieMotionHumanPreparedTrack[] {
  const poses: IAutoMoviePose[] = keys.map(
    (key: IKey): IAutoMoviePose =>
      AutoMovieMotionHumanPose.resolve(context, key.posture, context.entry.pose),
  );
  const root: IAutoMovieMotionHumanPreparedTrack = prepareHumanRootTrack({
    ...window,
    position: keys.map(
      (key: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        type: "stop",
        time: key.seconds,
        value: key.posture.root,
      }),
    ),
    rotation: keys.map(
      (key: IKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        type: "stop",
        time: key.seconds,
        value: humanPostureHeading(key.posture),
      }),
    ),
  });
  const legs: IAutoMovieMotionHumanPreparedTrack[] = (
    ["left", "right"] as const
  ).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedTrack =>
      prepareHumanLimbTrack({
        ...window,
        body: context.body,
        limb: `${side}Leg`,
        command: "AutoMovieMotionHumanDuck.under",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: keys.map(
          (key: IKey, i: number): IHumanLimbKey => {
            const bones: ReadonlyMap<
              AutoMovieHumanoidBone,
              IAutoMovieResolvedBone
            > = poseBones(
              context.body,
              poses[i]!,
              undefined,
              new Set<AutoMovieHumanoidBone>([
                `${side}LowerLeg`,
                `${side}Foot`,
              ]),
            );
            const foot: IAutoMovieResolvedBone = bones.get(`${side}Foot`)!;
            return {
              type: "stop",
              time: key.seconds,
              pose: poses[i]!,
              goal: {
                point: foot.worldPosition,
                rotation: foot.worldRotation,
                bend: bones.get(`${side}LowerLeg`)!.worldPosition,
                reach: "exact",
              },
            };
          },
        ),
      }),
  );
  return [root, ...legs];
}

/*
 * How far the head's crown lies below an edge's plane, metres: the plane's
 * height along the edge's up less the highest point of the head's colliders.
 */
function clearance(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  edge: IAutoMovieMotionHumanDuck.IEdge,
): number {
  const up: IAutoMovieVector3 = above(edge);
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    resolveHumanTrunk(body, posture, posture.joints, undefined, HEAD);
  let crown: number = -Infinity;
  for (const part of prepareHumanCollidersPlaced(body, HEAD)(bones))
    for (const shape of part.shapes)
      crown = Math.max(
        crown,
        AutoMovieEnginePhysics.physicalShapeSpan(part.pose, shape, up)[1],
      );
  return AutoMovieEngineVector3.dot(edge.position, up) - crown;
}

/*
 * A posture ducked by a solved duck: bowed by its share, then, with a drop,
 * crouched by it with the feet planted where the posture puts them
 * (`prepareHumanTrunkPoseCrouch`).
 */
function ducked(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  duck: IAutoMovieMotionHumanDuck.IDuck,
): IAutoMovieMotionHumanPosture {
  const bow: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanDuck.bowed(
    posture,
    duck.share,
  );
  if (duck.drop === 0) return bow;
  return humanTrunkPoseCrouched(
    prepareHumanTrunkPoseCrouch(
      { body, standing: bow, depth: duck.drop, pitch: 0 },
      null,
    ),
    bow,
    1,
  );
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
function above(edge: IAutoMovieMotionHumanDuck.IEdge): IAutoMovieVector3 {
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

/* A numeric default, its use reported. */
function read(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const numbered: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key });
  uses.push(numbered.use);
  return numbered.value;
}
