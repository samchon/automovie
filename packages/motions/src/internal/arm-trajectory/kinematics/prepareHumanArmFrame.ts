import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";
import {
  prepareBoundedHumanArmShape,
  type ReadBoundedHumanArmShape,
} from "../../arm-shape/HumanArmShapes";
import { prepareHumanArmShapeBox } from "../../arm-shape/prepareHumanArmShapeBox";
import type { IHumanBall } from "../../ball-play/IHumanBall";
import { group as autoMovieMotionHumanAuditTangleModelGroup } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/group";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { readHumanBone } from "../../body-kinematics/readHumanBone";
import type { IHumanColliderPlacementPlaced } from "../../collider-placement/IHumanColliderPlacementPlaced";
import { HumanColliderCorners } from "../../collider-placement/bounds/HumanColliderCorners";
import { prepareHumanColliderPlacementPlace } from "../../collider-placement/prepareHumanColliderPlacementPlace";
import { prepareHumanGripChain } from "../../grasp/prepareHumanGripChain";
import { prepareHumanShapeFramingSphere } from "../../pose-clearance/prepareHumanShapeFramingSphere";
import { HUMAN_ARM_TRAJECTORY_REACH } from "./HUMAN_ARM_TRAJECTORY_REACH";
import type { IHumanArmBase } from "./IHumanArmBase";
import type { IHumanArmHeld } from "./IHumanArmHeld";
import type { IHumanArmObstacle } from "./IHumanArmObstacle";
import type { IHumanArmPartnerFrame } from "./IHumanArmPartnerFrame";

/**
 * The frame of a base: what an arm is read against at one instant
 * (`IAutoMovieMotionHumanArmGeometry.IFrame`), built from a base: the shoulder's parent, the
 * fingertip, the shapes of the body and of another body in the arm's way, and
 * the arm's own colliders and their probes (the tangle audit's corners and bone
 * points) in the frame of the segment each rides on.
 * Parameter setup: The arm.
 * Parameter alone: Whether the arm is solved alone, so the other arm is in its way;
 * two arms solved together read each other through their own colliders.
 * Returns: The reader of the frame of the arm and solve at a base: the pose and
 * another body's colliders, the arms of the problem left out of what they hold.
 * A caller that already resolved the same owned pose may supply its bones. An
 * object the hand holds (`prepareHumanArmHeld`) is one more of the hand's
 * colliders, its part after every obstacle's, so it is read against every
 * segment but the arm's own, the holding hand and its digits among them.
 */
export function prepareHumanArmFrame(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  alone: boolean,
): (
  base: IHumanArmBase,
  resolved?: IAutoMovieResolvedBones,
  held?: IHumanArmHeld,
) => IAutoMovieMotionHumanArmGeometry.IFrame {
  const body: IAutoMovieMotionHumanBody = setup.body;
  const bones: IAutoMovieMotionHumanArmGeometry.ISetup["bones"] = setup.bones;
  const side: AutoMovieHumanSide = bones.upper.startsWith("left")
    ? "left"
    : "right";
  const other: IOtherArm =
    side === "left"
      ? { upper: "rightUpperArm", lower: "rightLowerArm", hand: "rightHand" }
      : { upper: "leftUpperArm", lower: "leftLowerArm", hand: "leftHand" };
  const parentBone: AutoMovieHumanoidBone | null = readHumanBone(
    body,
    bones.upper,
  )!.parent;
  const parentIndex: number =
    parentBone === null ? -1 : AutoMovieCoreBoneIndex[parentBone];
  const upperIndex: number = AutoMovieCoreBoneIndex[bones.upper];
  const lowerIndex: number = AutoMovieCoreBoneIndex[bones.lower];
  const handIndex: number = AutoMovieCoreBoneIndex[bones.hand];
  // The middle fingertip: the distal phalanx's end, its joint carried by
  // the phalanx's own tip offset (`humanGripChain`), the point the speed
  // bound reads. The distal joint alone stood a phalanx short of it.
  const distalBone: AutoMovieHumanoidBone =
    side === "left" ? "leftMiddleDistal" : "rightMiddleDistal";
  const distalIndex: number = AutoMovieCoreBoneIndex[distalBone];
  const tipOffset: IAutoMovieVector3 | undefined =
    readHumanBone(body, distalBone) === undefined
      ? undefined
      : prepareHumanGripChain(body, side)("Middle").tip;
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  function fingertip(
    distal: IAutoMovieResolvedBone,
    offset: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      distal.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(distal.worldRotation, offset),
    );
  }
  // The fingertip on another pose's fingers, in that pose's hand's frame.
  function carried(pose: IAutoMoviePose): IAutoMovieVector3 {
    const shaped: IAutoMovieResolvedBones = posed(pose);
    const carrier: IAutoMovieResolvedBone = shaped[handIndex]!;
    const last: IAutoMovieResolvedBone | undefined = shaped[distalIndex];
    return AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(carrier.worldRotation),
      last === undefined || tipOffset === undefined
        ? { x: 0, y: 0, z: 0 }
        : AutoMovieCoreVector3.subtract(
            fingertip(last, tipOffset),
            carrier.worldPosition,
          ),
    );
  }

  // The body's parts in the order its colliders are placed, each with what the
  // frame reads of it at every base: the arm's segment that carries it, or the
  // shapes an obstacle is bounded by. A segment the tangle audit reads against
  // the arm is kept unless it is the other arm's, solved too. The model's
  // parts and a base's placed segments come of one placement of the body's
  // collider segments (`prepareHumanColliderPlacement`) over one skeleton, so
  // the model's profile index belongs to the neutral segment and travels with
  // it through the posed placement.
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const parts: readonly IOwnPart[] = model.parts.map(
    (part: Part, index: number): IOwnPart => {
      const group: string = autoMovieMotionHumanAuditTangleModelGroup(
        part.bone,
      );
      const owner: IOwnPart["owner"] =
        part.bone === bones.upper
          ? 0
          : part.bone === bones.lower
            ? 1
            : group === bones.hand
              ? 2
              : undefined;
      const left: boolean =
        !alone &&
        (part.bone === other.upper ||
          part.bone === other.lower ||
          group === other.hand);
      return {
        owner,
        left,
        bounded:
          owner !== undefined || left
            ? []
            : part.shapes.map(
                (shape: Shape): ReadBoundedHumanArmShape =>
                  prepareBoundedHumanArmShape(
                    part.bone,
                    index,
                    shape,
                    prepareHumanArmShapeBox(shape),
                  ),
              ),
        spheres:
          owner === undefined
            ? []
            : part.shapes.map(prepareHumanShapeFramingSphere),
        part,
      };
    },
  );
  let nextPart: number = 0;
  const place = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    ({ bone }): number | undefined =>
      body.rest[AutoMovieCoreBoneIndex[bone as AutoMovieHumanoidBone]] === undefined
        ? undefined
        : nextPart++,
  );
  return (
    base: IHumanArmBase,
    resolved: IAutoMovieResolvedBones = posed(base.pose),
    held?: IHumanArmHeld,
  ): IAutoMovieMotionHumanArmGeometry.IFrame => {
    const parent: IAutoMovieResolvedBone | undefined =
      parentIndex < 0 ? undefined : resolved[parentIndex];
    if (parent === undefined)
      throw new Error(
        `The arm's shoulder ${bones.upper} needs a posed parent.`,
      );
    const hand: IAutoMovieResolvedBone = resolved[handIndex]!;
    const distal: IAutoMovieResolvedBone | undefined = resolved[distalIndex];
    const end: IAutoMovieVector3 =
      distal === undefined || tipOffset === undefined
        ? hand.worldPosition
        : fingertip(distal, tipOffset);
    const unturn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
      hand.worldRotation,
    );
    // The fingertip the speed bound reads, in the hand's frame: on the fingers
    // of the base's `tip` pose where it gives one, so the bound reads the hand
    // the arm carries and not a change of the fingers' shape, which no arm
    // joint makes; the shown fingers' own reach still bounds the corners read.
    const tip: IAutoMovieVector3 =
      base.tip === undefined
        ? AutoMovieCoreQuaternion.rotateVector(
            unturn,
            AutoMovieCoreVector3.subtract(end, hand.worldPosition),
          )
        : carried(base.tip);

    // Frame part indices keep the audit's own parts first, then each placed
    // external segment once. External parts share no own-body reference or
    // joint exclusions, even when their bone names match the body's. One
    // segment is one part however many goals of the group name it: two arms
    // laid on one partner each read the partner's colliders, equal records
    // that would otherwise be two parts and count each contact twice.
    const others: IHumanArmObstacle[] = [];
    // Keep the first occurrence of each source record for rest membership.
    const recordParts: Map<IAutoMovieMotionHumanColliders.IPlaced, number> = new Map();
    let uncompressed: Map<number, Set<AutoMovieHumanoidBone>> | undefined;
    for (const segment of base.others) {
      const known: number = others.findIndex(
        (kept: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          sameSegment(kept, segment),
      );
      if (known < 0) others.push(segment);
      else if (
        segment.boneProbes !== undefined &&
        others[known]!.boneProbes === undefined
      )
        others[known] = segment;
      if (!recordParts.has(segment))
        recordParts.set(
          segment,
          model.parts.length + (known < 0 ? others.length - 1 : known),
        );
      if (segment.uncompressed !== undefined) {
        const part: number = recordParts.get(segment)!;
        const bones: Set<AutoMovieHumanoidBone> = uncompressed?.get(part) ??
          new Set();
        for (const bone of segment.uncompressed) bones.add(bone);
        (uncompressed ??= new Map()).set(part, bones);
      }
    }
    // The parts the hand rests on: the base's own records among its others,
    // and the performer's own segments the hand is laid on with them, each
    // once.
    const restParts = new Set<number>();
    for (const segment of base.rests ?? []) {
      const part: number | undefined = recordParts.get(segment);
      if (part !== undefined) restParts.add(part);
    }
    const restsOwn = new Set(base.restsOwn ?? []);
    model.parts.forEach(({ bone }: Part, i: number): void => {
      if (restsOwn.has(bone)) restParts.add(i);
    });
    const resting: number[] = [...restParts];
    const shapes: IAutoMovieMotionHumanArmGeometry.IShape[] = [];
    const placed = place(resolved);

    // The arm's own colliders and their probes, the audit's corners, each
    // carried into the frame of the arm's segment it rides on.
    const surface: IAutoMovieMotionHumanArmGeometry.IFrameProbe[] = [];
    const colliders: IAutoMovieMotionHumanArmGeometry.IFrame["colliders"] = [];
    const corners: IAutoMovieMotionHumanArmGeometry.IFrame["body"] = [];
    const upper: ICarrier = {
      segment: "upper",
      frame: resolved[upperIndex]!,
      inverse: AutoMovieCoreQuaternion.inverse(
        resolved[upperIndex]!.worldRotation,
      ),
      points: [],
      far: 0,
    };
    const lower: ICarrier = {
      segment: "lower",
      frame: resolved[lowerIndex]!,
      inverse: AutoMovieCoreQuaternion.inverse(
        resolved[lowerIndex]!.worldRotation,
      ),
      points: [],
      far: 0,
    };
    const carriers: readonly [ICarrier, ICarrier, ICarrier] = [
      upper,
      lower,
      { segment: "hand", frame: hand, inverse: unturn, points: [], far: 0 },
    ];

    // One classification serves the arm's own colliders and the other segments'
    // shapes and probes. Obstacle probes are placed once the arm's own reach is
    // known, so a segment beyond it needs none.
    const obstacles: IHumanColliderPlacementPlaced<number | undefined>[] = [];
    placed.forEach(
      (segment): void => {
        const i: number | undefined = segment.prepared;
        if (i === undefined) return;
        const { owner, left, bounded, spheres, part }: IOwnPart = parts[i]!;
        if (owner === undefined) {
          if (left) return;
          obstacles.push(segment);
          for (const shape of bounded) shapes.push(shape(segment.pose));
          return;
        }
        const by: ICarrier = carriers[owner];
        const pose: IAutoMovieMotionHumanColliders.IPlaced["pose"] = {
          ...segment.pose,
          position: AutoMovieCoreQuaternion.rotateVector(
            by.inverse,
            AutoMovieCoreVector3.subtract(
              segment.pose.position,
              by.frame.worldPosition,
            ),
          ),
          rotation: AutoMovieCoreQuaternion.multiply(
            by.inverse,
            segment.pose.rotation,
          ),
        };
        colliders.push({
          owner: by.segment,
          bone: segment.bone,
          part: i,
          pose,
          shapes: segment.shapes,
        });
        // The collider's reach in its segment's frame, each shape's sphere.
        for (const framing of spheres) {
          const ball: IHumanBall = framing(pose);
          by.far = Math.max(
            by.far,
            AutoMovieCoreVector3.length(ball.centre) + ball.radius,
          );
        }
        // Every probe the audit reads the segment by: its colliders' corners
        // and the points along its bone, which alone catch a limb crossing
        // another between their corners (`AutoMovieMotionHumanAuditTangleModel.reference`).
        part.probes.forEach((
          probe: IAutoMovieVector3,
          corner: number,
        ): void => {
          const point: IAutoMovieVector3 =
            AutoMovieCoreQuaternion.rotateVector(
              by.inverse,
              AutoMovieCoreVector3.subtract(
                AutoMovieCoreVector3.add(
                  segment.pose.position,
                  AutoMovieCoreQuaternion.rotateVector(
                    segment.pose.rotation,
                    probe,
                  ),
                ),
                by.frame.worldPosition,
              ),
            );
          surface.push({
            point,
            owner: by.segment,
            bone: segment.bone,
            segment: i,
            corner,
          });
          by.points.push(point);
        });
      },
    );
    others.forEach(
      (segment: IAutoMovieMotionHumanColliders.IPlaced, i: number): void => {
        for (const shape of segment.shapes)
          shapes.push(
            prepareBoundedHumanArmShape(
              segment.bone,
              model.parts.length + i,
              shape,
              prepareHumanArmShapeBox(shape),
            )(segment.pose),
          );
      },
    );

    // Segments no human body carries (a prop, an animal) follow the other
    // bodies' parts, each named by its subject and part (`subject:part`): solids
    // read exactly against the arm's own colliders at each waypoint, by their
    // convex distance (`IShape.external`, `HumanArmTrajectoryOverlap.embedded`),
    // and swept by the arm's surface probes between waypoints; no corner of
    // theirs is probed.
    const externals: readonly IAutoMovieMotionHumanColliders.IExternal[] =
      base.externals ?? [];
    externals.forEach(
      (segment: IAutoMovieMotionHumanColliders.IExternal, i: number): void => {
        for (const shape of segment.shapes)
          shapes.push({
            ...prepareBoundedHumanArmShape(
              `${segment.subject}:${segment.part}`,
              model.parts.length + others.length + i,
              shape,
              prepareHumanArmShapeBox(shape),
            )(segment.pose),
            external: true,
            ...(segment.rigid === true ? { rigid: true as const } : {}),
            ...(segment.pressed === undefined
              ? {}
              : { pressed: segment.pressed }),
          });
      },
    );

    // The object the hand holds rides the hand at its offset from the grip,
    // one more of the hand's colliders and probes, its part after every
    // obstacle's: no own-body part is related to it, and the holding hand and
    // its digits, the arm's own, are never read against it.
    if (held !== undefined) {
      const part: number = model.parts.length +
        others.length +
        externals.length;
      const by: ICarrier = carriers[2];
      colliders.push({
        owner: by.segment,
        bone: bones.hand,
        part,
        pose: held.collider.pose,
        shapes: held.collider.shapes,
      });
      by.far = Math.max(by.far, held.far);
      held.probes.forEach((point: IAutoMovieVector3, corner: number): void => {
        surface.push({
          point,
          owner: by.segment,
          bone: bones.hand,
          segment: part,
          corner,
        });
        by.points.push(point);
      });
    }
    const bounds: IAutoMovieMotionHumanArmGeometry.IFrame["bounds"] = {
      upper: sphere(carriers[0].points),
      lower: sphere(carriers[1].points),
      hand: sphere(carriers[2].points),
    };

    // The body's corners the arm can come near at all: within its own
    // length, its widest segment and the pairs' reach of the shoulder.
    const shoulder: IAutoMovieVector3 = upper.frame.worldPosition;
    const length: number =
      AutoMovieCoreVector3.distance(lower.frame.worldPosition, shoulder) +
      AutoMovieCoreVector3.distance(
        hand.worldPosition,
        lower.frame.worldPosition,
      ) +
      AutoMovieCoreVector3.distance(end, hand.worldPosition);
    const around: number =
      length +
      Math.max(bounds.upper.radius, bounds.lower.radius, bounds.hand.radius) +
      HUMAN_ARM_TRAJECTORY_REACH;

    // Every probe of a segment lies within its extent of the segment's
    // origin (`IAutoMovieMotionHumanAuditTangleModel.IPart.extent`), so a
    // segment whose origin is farther than that beyond `around` has no
    // corner the filter below keeps, and none is placed.
    for (const segment of obstacles) {
      const i: number = segment.prepared!;
      const { part }: IOwnPart = parts[i]!;
      if (
        AutoMovieCoreVector3.distance(segment.pose.position, shoulder) -
          part.extent >=
        around + MARGIN
      )
        continue;
      part.probes.forEach((probe: IAutoMovieVector3, corner: number): void => {
        corners.push({
          point: AutoMovieCoreVector3.add(
            segment.pose.position,
            AutoMovieCoreQuaternion.rotateVector(segment.pose.rotation, probe),
          ),
          part: i,
          corner,
          bone: segment.bone,
        });
      });
    }
    others.forEach(
      (segment: IHumanArmObstacle, i: number): void => {
        let corner: number = 0;
        function include(probe: IAutoMovieVector3): void {
          corners.push({
            point: AutoMovieCoreVector3.add(
              segment.pose.position,
              AutoMovieCoreQuaternion.rotateVector(segment.pose.rotation, probe),
            ),
            part: model.parts.length + i,
            corner: corner++,
            bone: segment.bone,
          });
        }
        for (const shape of segment.shapes)
          for (const probe of HumanColliderCorners(shape))
            include(
              AutoMovieCoreVector3.add(
                shape.transform.position,
                AutoMovieCoreQuaternion.rotateVector(shape.transform.rotation, probe),
              ),
            );
        for (const probe of segment.boneProbes ?? []) include(probe);
      },
    );
    const near: IAutoMovieMotionHumanArmGeometry.IFrame["body"] =
      corners.filter(
        (c: IAutoMovieMotionHumanArmGeometry.IFrame["body"][number]): boolean =>
          AutoMovieCoreVector3.distance(c.point, shoulder) < around,
      );
    const frame: IHumanArmPartnerFrame = {
      ...(uncompressed === undefined ? {} : { uncompressed }),
      parent: {
        rotation: parent.worldRotation,
        position: parent.worldPosition,
      },
      shoulder,
      tip,
      surface,
      related: model.related,
      resting,
      bounds,
      colliders,
      shapes,
      body: near,
      reach: {
        upper: segmentReach(upper),
        lower: segmentReach(lower),
        hand: segmentReach(carriers[2]),
      },
    };
    return frame;
  };
}

/**
 * A segment's farthest read point from its joint, metres.
 */
function segmentReach(carrier: ICarrier): number {
  let far: number = carrier.far;
  for (const point of carrier.points)
    far = Math.max(far, AutoMovieCoreVector3.length(point));
  return far;
}

/**
 * A segment of the arm as a base poses it.
 */
interface ICarrier {
  /**
   * The segment.
   */
  segment: HumanArmSegment;

  /**
   * Its posed bone.
   */
  frame: IAutoMovieResolvedBone;

  /**
   * The inverse of that bone's world rotation.
   */
  inverse: IAutoMovieQuaternion;

  /**
   * The probes it carries, in its frame, metres.
   */
  points: IAutoMovieVector3[];

  /**
   * The farthest reach of its colliders' spheres from its joint, metres.
   */
  far: number;
}

/**
 * One of the body's parts as every base's frame reads it.
 */
interface IOwnPart {
  /**
   * The arm's segment that carries it, upper, lower then hand; none for an
   * obstacle.
   */
  owner: 0 | 1 | 2 | undefined;

  /**
   * Whether it is of the other arm, solved too, and left out.
   */
  left: boolean;

  /**
   * Its shapes at its segment's pose.
   */
  bounded: readonly ReadBoundedHumanArmShape[];

  /**
   * The bounding sphere of each of its shapes, from its pose.
   */
  spheres: readonly ReturnType<typeof prepareHumanShapeFramingSphere>[];

  /**
   * The audit's part.
   */
  part: Part;
}

/**
 * The other arm's bones.
 */
interface IOtherArm {
  /**
   * The upper arm.
   */
  upper: AutoMovieHumanoidBone;

  /**
   * The forearm.
   */
  lower: AutoMovieHumanoidBone;

  /**
   * The hand, the group its digits are of.
   */
  hand: AutoMovieHumanoidBone;
}

/**
 * A part of the tangle audit's model.
 */
type Part = IAutoMovieMotionHumanAuditTangleModel.IModel["parts"][number];

/**
 * A collider's shape.
 */
type Shape = IAutoMovieMotionHumanColliders.IPlaced["shapes"][number];

/**
 * The slack a segment's sphere test keeps over the corner filter, metres: far
 * below any probe's spacing, far above the rounding of a rotated probe's
 * length, so the test leaves out only segments none of whose corners the filter
 * keeps.
 */
const MARGIN: number = 1e-9;

/**
 * Whether two records place one segment: equal bones, poses and shapes. Two
 * readings of one segment may carry equal shape lists that are not one record
 * (a mirrored side's, reflected per reading).
 */
function sameSegment(
  first: IAutoMovieMotionHumanColliders.IPlaced,
  second: IAutoMovieMotionHumanColliders.IPlaced,
): boolean {
  if (first === second) return true;
  return (
    first.bone === second.bone &&
    samePoint(first.pose.position, second.pose.position) &&
    sameTurn(first.pose.rotation, second.pose.rotation) &&
    (first.shapes === second.shapes ||
      (first.shapes.length === second.shapes.length &&
        first.shapes.every((shape: Shape, i: number): boolean =>
          sameShape(shape, second.shapes[i]!),
        )))
  );
}

/**
 * Whether two shapes have one kind, transform and dimensions or hull points.
 */
function sameShape(first: Shape, second: Shape): boolean {
  if (
    !samePoint(first.transform.position, second.transform.position) ||
    !sameTurn(first.transform.rotation, second.transform.rotation)
  )
    return false;
  switch (first.kind) {
    case "sphere":
      return second.kind === "sphere" && same(first.radius, second.radius);
    case "capsule":
      return (
        second.kind === "capsule" &&
        same(first.radius, second.radius) &&
        same(first.halfLength, second.halfLength)
      );
    case "box":
      return (
        second.kind === "box" &&
        samePoint(first.halfExtents, second.halfExtents)
      );
    case "hull": {
      if (second.kind !== "hull") return false;
      const { points }: typeof second = second;
      return (
        first.points === points ||
        (first.points.length === points.length &&
          first.points.every(
            (a: IAutoMovieVector3, i: number): boolean =>
              a === points[i] ||
              (a.x === points[i]!.x &&
                a.y === points[i]!.y &&
                a.z === points[i]!.z),
          ))
      );
    }
  }
}

/**
 * Whether two points have equal coordinates.
 */
function samePoint(
  first: IAutoMovieVector3,
  second: IAutoMovieVector3,
): boolean {
  return (
    same(first.x, second.x) &&
    same(first.y, second.y) &&
    same(first.z, second.z)
  );
}

/**
 * Whether two numbers read the same, two that are no number included.
 */
function same(first: number, second: number): boolean {
  return (
    first === second || (Number.isNaN(first) && Number.isNaN(second))
  );
}

/**
 * Whether two rotations have equal components.
 */
function sameTurn(
  first: IAutoMovieQuaternion,
  second: IAutoMovieQuaternion,
): boolean {
  return (
    same(first.x, second.x) &&
    same(first.y, second.y) &&
    same(first.z, second.z) &&
    same(first.w, second.w)
  );
}

/**
 * A sphere about points: their mean and the farthest one's distance.
 */
function sphere(points: readonly IAutoMovieVector3[]): IHumanBall {
  const scale: number = 1 / Math.max(1, points.length);
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const p of points) {
    x += p.x * scale;
    y += p.y * scale;
    z += p.z * scale;
  }
  const centre: IAutoMovieVector3 = { x, y, z };
  let radius: number = 0;
  for (const p of points) {
    radius = Math.max(radius, AutoMovieCoreVector3.distance(p, centre));
  }
  return { centre, radius };
}
