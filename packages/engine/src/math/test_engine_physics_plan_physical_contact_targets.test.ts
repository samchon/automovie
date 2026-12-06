import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEnginePhysicalGeometry as Geometry,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
  IAutoMoviePhysicalProfile as P,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalModelFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";

/**
 * `preparePlanPhysicalContactTargets`'s self-avoidance fit resolves a body's own
 * overlap through its free joint coordinates, holding the root, every anchor,
 * every joint range and the unrelated legs, and claims nothing it cannot
 * reach.
 *
 * Scenarios, the quadrupod's first leg folded -85 degrees about Z into the
 * third:
 *
 * 1. With the colliding branches recast as boxes, capsules or spheres, a native
 *    penetration over 2 cm is at least halved, the root, anchors, ranges and
 *    legs 1 and 3 kept.
 * 2. With the folded joint locked at its angle the free coordinates still halve
 *    the overlap, the lock kept.
 * 3. With every coordinate of legs 0 and 2 locked the targets and the penetration
 *    stay as they were.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes native self-contact fitting with fixed root, anchor and joint-lock constraints.
 * @evidence contracts/development/testing.md#behavioral-verification Folds one branch of a quadrupod into another, repeats with boxes, capsules and spheres, and progressively locks the relevant joints.
 * @evidence contracts/development/testing.md#independent-expectations Original native overlap exceeds 2 cm. Available coordinates must at least halve it; a fully locked pair keeps the original targets and penetration.
 */
export async function test_engine_physics_plan_physical_contact_targets(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await Geometry.prepare();
  const foldRotation = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 0,
    z: 1,
  })(-85);

  /** The fold: upper-0 and its descendants turn -85 degrees about Z. */
  function fold(model: P): Poses {
    const targets: Poses = Object.fromEntries(
      model.segments.map((segment) => [segment.bone, segment.neutral]),
    );
    return AutoMovieEnginePhysics.prepareSetPhysicalTargetJointRotation(
      model.joints.find((joint) => joint.child === "upper-0")!,
      ["upper-0", "lower-0", "support-0"],
    )(targets, foldRotation);
  }
  /** The self-avoidance fit with the root held at its actual pose. */
  function plan(model: P, targets: Poses): Poses {
    return AutoMovieEnginePhysics.preparePlanPhysicalContactTargets({
      body: "mechanism",
      profiles: { mechanism: model },
      selfAvoidance: { iterations: 24, tolerance: 0.0001 },
      geometry,
      floor: -10,
    })({
      targets,
      actual: { mechanism: structuredClone(targets) },
      bindings: [],
    }).targets;
  }
  /** Every declared coordinate of the named joints locked at its angle. */
  function lock(model: P, targets: Poses, children: readonly string[]): P {
    return {
      ...model,
      joints: model.joints.map((joint: IAutoMoviePhysicalJoint) => {
        if (!children.includes(joint.child)) return joint;
        const measure =
          AutoMovieEnginePhysics.prepareMeasurePhysicalJointLimits(joint);
        const angles = measure(
          targets[joint.parent]!,
          targets[joint.child]!,
        );
        return {
          ...joint,
          axes: joint.axes.map((axis) => {
            const angle: number = angles.find(
              (e) => e.axis === axis.axis,
            )!.angle;
            return { ...axis, minimum: angle, maximum: angle };
          }),
        };
      }),
    };
  }
  /** The largest position or quaternion component change over shared bones. */
  function moved(from: Poses, to: Poses): number {
    let result: number = 0;
    for (const [bone, pose] of Object.entries(from)) {
      const next: IAutoMovieRigidTransform = to[bone]!;
      const sign: number =
        pose.rotation.x * next.rotation.x +
          pose.rotation.y * next.rotation.y +
          pose.rotation.z * next.rotation.z +
          pose.rotation.w * next.rotation.w <
        0
          ? -1
          : 1;
      result = Math.max(
        result,
        AutoMovieEngineVector3.distance(pose.position, next.position),
        ...(["x", "y", "z", "w"] as const).map((axis) =>
          Math.abs(pose.rotation[axis] - sign * next.rotation[axis]),
        ),
      );
    }
    return result;
  }
  /** The root, the anchors, the ranges and the untouched legs as declared. */
  function admitted(
    model: P,
    initial: Poses,
    poses: Poses,
    still: readonly string[],
  ): boolean {
    return (
      moved({ body: initial.body! }, { body: poses.body! }) <= KEPT &&
      model.joints.every((joint: IAutoMoviePhysicalJoint): boolean => {
        const parent = poses[joint.parent]!;
        const child = poses[joint.child]!;
        const gap: number = AutoMovieEngineVector3.distance(
          AutoMovieEngineVector3.add(
            parent.position,
            AutoMovieEngineQuaternion.rotateVector(
              parent.rotation,
              joint.parentFrame.position,
            ),
          ),
          AutoMovieEngineVector3.add(
            child.position,
            AutoMovieEngineQuaternion.rotateVector(
              child.rotation,
              joint.childFrame.position,
            ),
          ),
        );
        return (
          gap < KEPT &&
          AutoMovieEnginePhysics.prepareMeasurePhysicalJointLimits(joint)(
            parent,
            child,
          ).every((entry): boolean => entry.violation < KEPT)
        );
      }) &&
      still.every((leg: string): boolean =>
        ["upper", "lower", "support"].every(
          (part: string): boolean =>
            moved(
              { [`${part}-${leg}`]: initial[`${part}-${leg}`]! },
              { [`${part}-${leg}`]: poses[`${part}-${leg}`]! },
            ) <= KEPT,
        ),
      )
    );
  }
  /** The worst native penetration across the profile's enabled pairs. */
  function preparePenetration(model: P): (poses: Poses) => number {
    const candidates = model.segments.flatMap((segment, index) =>
      model.segments
        .slice(index + 1)
        .filter(
          (other) =>
            !AutoMovieEnginePhysics.isPhysicalProfilePairExcluded(
              model,
              segment.bone,
              other.bone,
            ),
        )
        .flatMap((other) =>
          segment.shapes.flatMap((a) =>
            other.shapes.map(
              (b) =>
                [
                  { body: "mechanism", bone: segment.bone, shape: a },
                  { body: "mechanism", bone: other.bone, shape: b },
                ] as const,
            ),
          ),
        ),
    );
    return (poses: Poses): number =>
      candidates.reduce(
        (maximum, [a, b]) =>
          Math.max(
            maximum,
            -(
              geometry.contact(
                { ...a, pose: poses[a.bone]! },
                { ...b, pose: poses[b.bone]! },
                0,
              )?.separation ?? 0
            ),
          ),
        0,
      );
  }

  // 1. Recast branches.
  const recasts: [
    string,
    (shape: IAutoMoviePhysicalShape) => IAutoMoviePhysicalShape,
  ][] = [
    ["box", (shape) => shape],
    [
      "capsule",
      (shape) => ({
        id: shape.id,
        material: shape.material,
        transform: shape.transform,
        kind: "capsule",
        radius: 0.05,
        halfLength: 0.175,
      }),
    ],
    [
      "sphere",
      (shape) => ({
        id: shape.id,
        material: shape.material,
        transform: shape.transform,
        kind: "sphere",
        radius: 0.12,
      }),
    ],
  ];
  for (const [kind, recast] of recasts) {
    const original: P = PhysicalModelFixtures.quadrupod();
    const profile: P = {
      ...original,
      segments: original.segments.map(
        (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment =>
          segment.bone === "lower-0" || segment.bone === "upper-2"
            ? { ...segment, shapes: segment.shapes.map(recast) }
            : segment,
      ),
    };
    const folded: Poses = fold(profile);
    const penetration = preparePenetration(profile);
    const before: number = penetration(folded);
    const fitted: Poses = plan(profile, folded);
    TestValidator.predicate(
      `${kind} branches resolved`,
      before > 0.02 &&
        penetration(fitted) < before / 2 &&
        admitted(profile, folded, fitted, ["1", "3"]),
    );
  }

  // 2-3. Locks.
  const profile: P = PhysicalModelFixtures.quadrupod();
  const folded: Poses = fold(profile);
  const penetration = preparePenetration(profile);
  const before: number = penetration(folded);
  const partial: P = lock(profile, folded, ["upper-0"]);
  const steered: Poses = plan(partial, folded);
  TestValidator.predicate(
    "around a locked joint",
    penetration(steered) < before / 2 &&
      admitted(partial, folded, steered, ["1", "3"]),
  );
  const sealed: P = lock(
    profile,
    folded,
    ["0", "2"].flatMap((leg) =>
      ["upper", "lower", "support"].map((part) => `${part}-${leg}`),
    ),
  );
  const stuck: Poses = plan(sealed, folded);
  TestValidator.predicate(
    "an unreachable overlap is not claimed",
    Math.abs(penetration(stuck) - before) < KEPT &&
      moved(folded, stuck) < KEPT,
  );
}

/** How far an anchor, a range or an untouched bone may move, rounding. */
const KEPT: number = 1e-9;

/** Poses by bone. */
type Poses = Record<string, IAutoMovieRigidTransform>;
