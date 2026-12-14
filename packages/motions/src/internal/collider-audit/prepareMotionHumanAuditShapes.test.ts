import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { prepareArm } from "./auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareMotionHumanAuditShapes } from "./prepareMotionHumanAuditShapes";

const FOREARM: RegExp = /^left(LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;

describe("prepareMotionHumanAuditShapes", () => {
  test("reuses cached prepared shapes by array reference and tracks allHulls", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const partShapes: readonly IAutoMoviePhysicalShape[] =
      body.tangle.parts[0]!.shapes;
    const first = prepareMotionHumanAuditShapes(partShapes);
    const second = prepareMotionHumanAuditShapes(partShapes);
    assert.equal(first, second);
    assert.equal(first.shapes, partShapes);

    const cloned: readonly IAutoMoviePhysicalShape[] = [...partShapes];
    const distinct = prepareMotionHumanAuditShapes(cloned);
    assert.notEqual(distinct, first);
    assert.equal(distinct.balls.length, first.balls.length);

    const sphere: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "probe-sphere",
      material: "skin",
      radius: 0.05,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const mixed = prepareMotionHumanAuditShapes([...partShapes, sphere]);
    assert.equal(mixed.allHulls, false);
    assert.notEqual(mixed.distances[mixed.distances.length - 1], undefined);
    assert.equal(mixed.localHulls[mixed.localHulls.length - 1], undefined);
    assert.equal(mixed.bounds.length, mixed.shapes.length * 6);
  });

  test("pre-transformed localHulls and bounds match shape-space hull face planes", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const partShapes: readonly IAutoMoviePhysicalShape[] =
      body.tangle.parts[0]!.shapes;
    const prepared = prepareMotionHumanAuditShapes(partShapes);
    for (let s: number = 0; s < partShapes.length; ++s) {
      const shape = partShapes[s]!;
      if (shape.kind !== "hull") continue;
      const planes = prepared.localHulls[s]!;
      const faces = prepared.hulls[s]!;
      const inv = prepared.inverses[s]!;
      assert.equal(planes.length, faces.length * 4);
      const b: number = s * 6;
      const probe: IAutoMovieVector3 = prepared.balls[s]!.centre;
      assert.ok(
        probe.x >= prepared.bounds[b]! &&
          probe.x <= prepared.bounds[b + 3]! &&
          probe.y >= prepared.bounds[b + 1]! &&
          probe.y <= prepared.bounds[b + 4]! &&
          probe.z >= prepared.bounds[b + 2]! &&
          probe.z <= prepared.bounds[b + 5]!,
      );
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inv,
        AutoMovieEngineVector3.subtract(probe, shape.transform.position),
      );
      for (let f: number = 0; f < faces.length; ++f) {
        const face = faces[f]!;
        const expected: number =
          face.offset - AutoMovieEngineVector3.dot(face.normal, local);
        const o: number = f * 4;
        const actual: number =
          planes[o + 3]! -
          (planes[o]! * probe.x +
            planes[o + 1]! * probe.y +
            planes[o + 2]! * probe.z);
        assert.ok(
          Math.abs(actual - expected) < 1e-12,
          `shape ${s} face ${f}: ${actual} vs ${expected}`,
        );
      }
    }
  });

  test("isolates prepareArm shared workspace across reentrant exceeded predicates", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const still: IAutoMovieResolvedBones = preparePoseBones(body)(
      prepareResolveHumanPosture(body)(
        prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0),
      ).pose,
    );
    const by: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      still[AutoMovieEngineBoneIndex.chest]!.worldPosition,
      still[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
    );
    const tangled: IAutoMovieResolvedBones = still.map((bone) =>
      bone !== undefined && FOREARM.test(bone.bone)
        ? {
            ...bone,
            worldPosition: AutoMovieEngineVector3.add(bone.worldPosition, by),
          }
        : bone,
    );

    const readLeft = prepareArm(body, "left");
    const expectedTangled: number = readLeft(tangled);
    const expectedStill: number = readLeft(still);
    assert.ok(expectedTangled > 0);
    assert.equal(expectedStill, 0);

    let nestedStill: number = -1;
    let nestedTangled: number = -1;
    const outer: number = readLeft(tangled, undefined, (degrees: number): boolean => {
      if (nestedStill < 0) {
        nestedStill = readLeft(still);
        nestedTangled = readLeft(tangled);
      }
      return degrees > 0;
    });
    assert.equal(nestedStill, 0);
    assert.ok(Object.is(nestedTangled, expectedTangled));
    assert.ok(outer > 0 && outer <= expectedTangled);
    // Subsequent call after reentrant exit remains bit-exact.
    assert.ok(Object.is(readLeft(tangled), expectedTangled));
    assert.ok(Object.is(readLeft(still), 0));
  });
});
