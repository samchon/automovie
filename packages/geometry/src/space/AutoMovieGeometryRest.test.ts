import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSolidCore } from "../internal/model-runtime/modelSolidCore";
import { preparePoint } from "../internal/rigid-transforms/rigidTransform/preparePoint";
import { prepareAxisAngle } from "../internal/rotation/quaternion";
import { AutoMovieGeometryRest } from "./AutoMovieGeometryRest";

describe("How a thing lies on the ground", (): void => {
  const vector = (x: number = 0, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const near = (actual: number, expected: number): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-11, `${actual} is not ${expected}`);
  const place = (position: IAutoMovieVector3) => ({
    id: "solid", material: "wood", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const box = (halfExtents: IAutoMovieVector3, position: IAutoMovieVector3 = vector()): IAutoMoviePhysicalShape => ({
    ...place(position), kind: "box", halfExtents,
  });
  const ball = (radius: number, position: IAutoMovieVector3 = vector()): IAutoMoviePhysicalShape => ({
    ...place(position), kind: "sphere", radius,
  });
  const turned = prepareAxisAngle(vector(0, 0, 1));

  /** Settle a thing and check what holds for every rest: it touches the ground, and nothing goes through it. */
  const settle = (props: AutoMovieGeometryRest.IProps) => {
    const result = AutoMovieGeometryRest.settle(props);
    assert.ok(result.success);
    const { pose, contacts } = result.value;
    const point = preparePoint(pose);
    const lowest = Math.min(
      ...props.solids.flatMap((solid) => {
        const { points, radius } = modelSolidCore(solid);
        return points.map((own) => point(own).y - radius);
      }),
    );
    near(lowest, 0);
    return { contacts, center: point(props.centerOfMass), warnings: result.warnings ?? [] };
  };

  test("a box falls back on its face, or over its edge once its centre has passed it", (): void => {
    const solids = [box(vector(1, 0.5, 2))];
    // The centre is above the edge at a lean of atan(1 / 0.5), about 63 degrees.
    for (const [lean, height] of [[0, 0.5], [30, 0.5], [70, 1], [-70, 1], [180, 0.5]] as const) {
      const { contacts, center, warnings } = settle({ solids, centerOfMass: vector(), rotation: turned(lean) });
      near(center.y, height);
      assert.equal(contacts.length, 4);
      assert.equal(warnings.length, 0);
    }
  });

  test("a thing balanced on an edge falls and tells that it could fall the other way", (): void => {
    const { center, warnings } = settle({
      solids: [box(vector(1, 1, 1))], centerOfMass: vector(), rotation: turned(45),
    });
    near(center.y, 1);
    assert.equal(warnings.length, 1);
  });

  test("a pole with a head lies on its far end and on its head", (): void => {
    const pole: IAutoMoviePhysicalShape = { ...place(vector()), kind: "capsule", radius: 0.02, halfLength: 1 };
    const { contacts, center } = settle({
      solids: [pole, ball(0.1, vector(0, 1))], centerOfMass: vector(0, 0.3),
    });
    // The axis rises by 0.1 - 0.02 over its 2 metres, and the centre is 1.3 metres along it.
    near(center.y, 0.02 + (1.3 * 0.08) / 2);
    assert.equal(contacts.length, 2);
  });

  test("a chair of six solids tipped backward lies flat on its back, with its centre above it", (): void => {
    const leg = vector(0.02, 0.22, 0.02);
    const solids = [
      ...[-0.2, 0.2].flatMap((x) => [-0.2, 0.2].map((z) => box(leg, vector(x, 0.22, z)))),
      box(vector(0.22, 0.02, 0.22), vector(0, 0.46)),
      box(vector(0.22, 0.25, 0.02), vector(0, 0.73, -0.24)),
    ];
    const centerOfMass = vector(0, 0.5, -0.05);
    const standing = settle({ solids, centerOfMass });
    near(standing.center.y, 0.5);
    const { contacts, center } = settle({
      solids, centerOfMass, rotation: prepareAxisAngle(vector(-1))(60),
    });
    assert.equal(contacts.length, 4);
    assert.ok(center.y < 0.3);
    for (const axis of ["x", "z"] as const) {
      assert.ok(Math.min(...contacts.map((contact) => contact[axis])) < center[axis]);
      assert.ok(Math.max(...contacts.map((contact) => contact[axis])) > center[axis]);
    }
  });

  test("a ball whose mass lies low rights itself, and an even one stays as it is", (): void => {
    const low = settle({ solids: [ball(1)], centerOfMass: vector(0, -0.5), rotation: turned(90) });
    near(low.center.y, 0.5);
    assert.equal(low.contacts.length, 1);
    const even = settle({ solids: [ball(1)], centerOfMass: vector(), rotation: turned(90) });
    near(even.center.y, 1);
    assert.equal(even.warnings.length, 0);
  });

  test("a thing without a solid has no rest", (): void => {
    const result = AutoMovieGeometryRest.settle({ solids: [], centerOfMass: vector() });
    assert.equal(result.success, false);
    assert.equal(result.value, null);
  });

  test("preserves XZ center of mass, refuses nonfinite input, scales cleanly across N/2N solids and matches fresh across edit/undo", (): void => {
    for (const count of [4, 8] as const) {
      const solids = Array.from({ length: count }, (_, i) =>
        box(vector(0.2, 0.2, 0.2), vector((i - count / 2) * 0.5, 0.2, 0)),
      );
      const com = vector(0.15, 0.2, -0.05);
      const startRotation = turned(15);
      const startCom = preparePoint({ position: vector(), rotation: startRotation })(com);
      const base = settle({ solids, centerOfMass: com, rotation: startRotation });
      near(base.center.x, startCom.x);
      near(base.center.z, startCom.z);
      const tipped = settle({ solids, centerOfMass: com, rotation: turned(175) });
      assert.notDeepEqual(tipped.contacts, base.contacts);
      const restored = settle({ solids, centerOfMass: com, rotation: turned(15) });
      assert.deepEqual(restored, base);
    }
    const nonfinite = AutoMovieGeometryRest.settle({
      solids: [box(vector(1, 1, 1))],
      centerOfMass: vector(NaN, 0, 0),
    });
    assert.equal(nonfinite.success, false);
    assert.equal(nonfinite.value, null);
  });
});
