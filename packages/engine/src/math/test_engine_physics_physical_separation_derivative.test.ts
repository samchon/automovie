import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEnginePhysicalGeometry as Geometry,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";
import { capsuleBoxSeparation } from "../../../../tooling/test-runner/src/support/engine/capsuleBoxSeparation";

/**
 * Prepared self-separation rows follow local changes in signed distance.
 *
 * Scenarios:
 *
 * 1. For every sphere, capsule and box pair, a positive gap yields an inactive
 *    zero row even when probed into overlap.
 * 2. At exact native tangency the row is either inactive or matches the native
 *    first-order change. Within 1 mm of capsule-box tangency, the wire and
 *    contact distances agree with the exterior-axis oracle at 1e-9 m and 1e-6 m
 *    respectively. Overlaps deeper than 1e-6 m yield a contact receipt.
 * 3. In deep overlap, small rigid translations and rotations of either collider
 *    change the linear model as native signed distance changes.
 * 4. A slide that removes the overlap exposes the frozen witness as local only;
 *    re-linearizing at the new pose follows native distance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes linearized separation at clear, tangent and deeply overlapping shape pairs and the local validity of frozen witnesses.
 * @evidence contracts/development/testing.md#behavioral-verification Probes sphere, capsule and box pairs under rigid translations and rotations, then relinearizes after a slide clears overlap.
 * @evidence contracts/development/testing.md#independent-expectations Clear pairs keep a zero row. An independent axis-to-box minimization less the radius resolves near tangency. Native distance gives the comparison for local derivatives.
 */
export async function test_engine_physics_physical_separation_derivative(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await Geometry.prepare();
  const shapes: IAutoMoviePhysicalShape[] = [
    {
      id: "surface",
      material: "solid",
      kind: "sphere",
      radius: 0.1,
      transform: {
        position: { x: 0.01, y: 0, z: -0.02 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
    {
      id: "surface",
      material: "solid",
      kind: "capsule",
      radius: 0.08,
      halfLength: 0.15,
      transform: {
        position: { x: 0, y: 0.02, z: 0 },
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
          x: 0,
          y: 0,
          z: 1,
        })(30),
      },
    },
    {
      id: "surface",
      material: "solid",
      kind: "box",
      halfExtents: { x: 0.1, y: 0.12, z: 0.09 },
      transform: {
        position: { x: -0.02, y: 0, z: 0.01 },
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
          x: 1,
          y: 0,
          z: 0,
        })(25),
      },
    },
  ];
  const approach: IAutoMovieVector3 = unit({ x: 1, y: 0.3, z: -0.2 });
  const first: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
      unit({ x: 1, y: 2, z: 3 }),
    )(23),
  };
  const secondRotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle(unit({ x: -2, y: 1, z: 1 }))(41);
  const probes: IAutoMovieRigidTransform[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ].flatMap((axis: IAutoMovieVector3): IAutoMovieRigidTransform[] => {
    const rotate = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    return [-1, 1].map(
      (sign): IAutoMovieRigidTransform => ({
        position: AutoMovieEngineVector3.scale(axis, sign * 0.001),
        rotation: rotate(sign * 0.05),
      }),
    );
  });
  const findings: string[] = [];
  for (const [index, a] of shapes.entries())
    for (const b of shapes.slice(index)) {
      const label: string = `${a.kind}-${b.kind}`;
      const firstCollider = { body: "a", bone: "root", shape: a };
      const secondCollider = { body: "b", bone: "root", shape: b };
      const linearize =
        AutoMovieEnginePhysics.prepareLinearizePhysicalSeparation(
          geometry,
          firstCollider,
          secondCollider,
        );
      const contact: (
        poseA: IAutoMovieRigidTransform,
        poseB: IAutoMovieRigidTransform,
      ) => IAutoMoviePhysicalShapePairContact =
        AutoMovieEnginePhysics.prepareShapePairContact(a, b);
      function place(distance: number): IAutoMovieRigidTransform {
      return {
        position: AutoMovieEngineVector3.add(
          first.position,
          AutoMovieEngineVector3.scale(approach, distance),
        ),
        rotation: secondRotation,
      };
    }
      function signed(
        poseA: IAutoMovieRigidTransform,
        poseB: IAutoMovieRigidTransform,
      ): number {
      return contact(poseA, poseB).distance;
    }
      let near: number = 0;
      let far: number = 1;
      for (let iteration: number = 0; iteration < 48; ++iteration) {
        const middle: number = (near + far) / 2;
        if (signed(first, place(middle)) < 0) near = middle;
        else far = middle;
      }
      const tangent: number = (near + far) / 2;
      if (a.kind === "capsule" && b.kind === "box") {
        const wire = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
          a,
          b,
        );
        const reverse = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
          b,
          a,
        );
        for (const step of [-10, -3, -1, 0, 1, 3, 10]) {
          const pose: IAutoMovieRigidTransform = place(tangent + step * PROBE);
          const expected: number = capsuleBoxSeparation(a, first, b, pose);
          const measured: number = signed(first, pose);
          const distance: number = wire(first, pose);
          const reversed: number = reverse(pose, first);
          const touching: boolean =
            geometry.contact(
              { ...firstCollider, pose: first },
              { ...secondCollider, pose },
              0,
            ) !== null;
          if (
            !(Math.abs(measured - expected) < NATIVE) ||
            !(Math.abs(distance - expected) <= PhysicalTolerance.ACCUMULATED) ||
            !(Math.abs(reversed - expected) <= PhysicalTolerance.ACCUMULATED) ||
            (expected < -NATIVE && !touching)
          )
            findings.push(
              `${label} ${step}e-4 native ${measured} wires ${distance}/${reversed} oracle ${expected} touching ${touching}`,
            );
        }
      }

      // 1. Separated colliders keep a zero row everywhere.
      const apart: IAutoMovieRigidTransform = place(tangent + 0.02);
      const inactive = linearize(first, apart);
      if (
        geometry.contact(
          { ...firstCollider, pose: first },
          { ...secondCollider, pose: apart },
          0,
        ) !== null ||
        inactive(first, apart) !== 0 ||
        inactive(first, place(tangent - 0.05)) !== 0
      )
        findings.push(`${label} positive gap is active`);

      // 2. Exact tangency is inactive or first-order exact.
      const touching: IAutoMovieRigidTransform = place(tangent);
      const separation: number = signed(first, touching);
      const boundary = linearize(first, touching);
      const pressed: IAutoMovieRigidTransform = place(tangent - 0.001);
      if (
        !(Math.abs(separation) < NATIVE) ||
        (separation >= 0
          ? boundary(first, pressed) !== 0
          : !(
              Math.abs(boundary(first, pressed) - signed(first, pressed)) <
              FIRST_ORDER
            ))
      )
        findings.push(
          `${label} tangency ${separation} model ${boundary(first, pressed)} native ${signed(first, pressed)}`,
        );

      // 3. Deep overlap follows native first-order change for each probe.
      const deep: IAutoMovieRigidTransform = place(tangent - 0.04);
      const depth: number = signed(first, deep);
      const model = linearize(first, deep);
      if (
        !(depth < -0.02) ||
        !(Math.abs(model(first, deep) - depth) < PhysicalTolerance.ROUNDING)
      )
        findings.push(`${label} current ${depth} ${model(first, deep)}`);
      for (const { position, rotation } of probes) {
        const moved: IAutoMovieRigidTransform = {
          position: AutoMovieEngineVector3.add(deep.position, position),
          rotation: deep.rotation,
        };
        const turnedA: IAutoMovieRigidTransform = turn(first, rotation);
        const turnedB: IAutoMovieRigidTransform = turn(deep, rotation);
        for (const { name, poseA, poseB } of [
          { name: "translate b", poseA: first, poseB: moved },
          { name: "rotate a", poseA: turnedA, poseB: deep },
          { name: "rotate b", poseA: first, poseB: turnedB },
        ]) {
          const error: number = Math.abs(
            model(poseA, poseB) - signed(poseA, poseB),
          );
          if (!(error < FIRST_ORDER))
            findings.push(
              `${label} ${name} ${JSON.stringify(position)}: ${error}`,
            );
        }
      }

      // 4. A frozen witness is local; refreshing follows the native measure.
      const normal: IAutoMovieVector3 = contact(first, deep).normal;
      const slid: IAutoMovieRigidTransform = {
        position: AutoMovieEngineVector3.add(
          deep.position,
          AutoMovieEngineVector3.scale(
            unit(AutoMovieEngineVector3.cross(normal, { x: 0, y: 1, z: 0 })),
            0.6,
          ),
        ),
        rotation: deep.rotation,
      };
      const refreshed = linearize(first, slid);
      if (
        !(signed(first, slid) > 0) ||
        !(model(first, slid) < -0.02) ||
        refreshed(first, slid) !== 0
      )
        findings.push(
          `${label} slide native ${signed(first, slid)} frozen ${model(first, slid)} refreshed ${refreshed(first, slid)}`,
        );
    }
  TestValidator.equals(
    "every shape pair's separation row follows native signed distance",
    findings,
    [],
  );

  /** Apply a probe rotation about the pose's origin. */
  function turn(
    pose: IAutoMovieRigidTransform,
    rotation: IAutoMovieRigidTransform["rotation"],
  ): IAutoMovieRigidTransform {
    return {
      position: pose.position,
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(rotation, pose.rotation),
      ),
    };
  }

  /** Normalize a nonzero direction. */
  function unit(vector: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      vector,
      1 / AutoMovieEngineVector3.length(vector),
    );
  }
}

/** The probe's step across a tangency, metres: a tenth of a millimetre. */
const PROBE: number = 1e-4;

/**
 * How far a native signed distance may stand from its closed form near a
 * tangency, metres: the native query's micrometre resolution.
 */
const NATIVE: number = 1e-6;

/**
 * How far the linear model may miss the native distance after a small rigid
 * motion, metres: its second-order remainder, the motion's square over the
 * shapes' radius of order 0.1 m, under 2e-5 for motions of about a millimetre.
 */
const FIRST_ORDER: number = 2e-5;
