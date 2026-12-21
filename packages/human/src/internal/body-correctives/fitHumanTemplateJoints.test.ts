import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import { test } from "vitest";

import type { IHumanBodyWeightRows } from "../body-weights/IHumanBodyWeightRows";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import { fitHumanTemplateJoints } from "./fitHumanTemplateJoints";

function turn(x: number, y: number, z: number, angle: number): Quaternion {
  return new Quaternion().setFromAxisAngle(
    new Vector3(x, y, z).normalize(),
    angle,
  );
}

function joint(
  carrier: AutoMovieSkinJoint,
  parent: number,
  position: AutoMovieVector3Tuple,
  rotation: Quaternion,
): IHumanBodyWeightSource.IJoint {
  return {
    carrier,
    parent,
    position,
    rotation: rotation.toArray() as AutoMovieQuaternionTuple,
  };
}

/** A chain under a virtual root, each joint with a bind frame of its own. */
const JOINTS: readonly IHumanBodyWeightSource.IJoint[] = [
  joint("hips", -1, [0, 0, 0], new Quaternion()),
  joint("leftUpperArm", 0, [0.1, 1.2, 0], turn(1, 2, 0, 0.4)),
  joint("leftLowerArm", 1, [0.1, 0.9, 0.05], turn(0, 1, 3, 1.3)),
  joint("leftHand", 2, [0.15, 0.6, 0.1], turn(2, 0, 1, -0.8)),
  joint("leftToes", 3, [0.2, 0.5, 0.1], turn(1, 1, 1, 2.1)),
];

/** Four vertices around each joint, off every plane through it. */
const POINTS: readonly (readonly [joint: number, place: Vector3])[] =
  JOINTS.flatMap(({ position }, j: number) =>
    (
      [
        [0.05, 0.01, 0.02],
        [-0.03, 0.06, 0.01],
        [0.02, -0.04, 0.07],
        [-0.06, -0.02, -0.05],
      ] as const
    ).map((offset): readonly [number, Vector3] => [
      j,
      new Vector3(...position).add(new Vector3(...offset)),
    ]),
  );

/** Each vertex belongs to one joint, beside a trace of the last one. */
const ROWS: IHumanBodyWeightRows = {
  starts: Uint32Array.from({ length: POINTS.length + 1 }, (_, v: number) => 2 * v),
  slots: Uint8Array.from(POINTS.flatMap(([j]) => [j, JOINTS.length - 2])),
  weights: Float32Array.from(POINTS.flatMap(() => [0.995, 0.005])),
};

/** Fit the chain after each joint has moved as `moves` say. */
function fit(moves: readonly ((place: Vector3) => Vector3)[]): Quaternion[] {
  return fitHumanTemplateJoints(JOINTS, ROWS, {
    normals: new Float64Array(3 * POINTS.length),
    template: {
      ...ROWS,
      joints: ROWS,
      indices: [],
      positions: Float32Array.from(POINTS.flatMap(([, p]) => p.toArray())),
    },
    positions: Float64Array.from(
      POINTS.flatMap(([j, p]) => moves[j]!(p.clone()).toArray()),
    ),
    spline: {
      linear: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      map(point: readonly number[], out: number[]): number[] {
        const place: Vector3 = new Vector3().fromArray(point);
        const j: number = JOINTS.findIndex(({ position }) =>
          new Vector3(...position).equals(place),
        );
        return moves[j]!(place).toArray(out);
      },
    },
    // The fit never asks the registered surface for a closest point.
    surface: {
      refit: refuse,
      query: refuse,
      isAdmissible: refuse,
      queryWithin: refuse,
    },
  }).map(({ x, y, z, w }: IAutoMovieQuaternion) => new Quaternion(x, y, z, w));
}

function refuse(): never {
  throw new Error("The fit asked for a closest point.");
}

/** Compare the turns from the bind pose, as the two signs of one rotation. */
function agree(fitted: readonly Quaternion[], turns: readonly Quaternion[]): void {
  turns.forEach((expected: Quaternion, j: number): void => {
    const [x, y, z, w] = JOINTS[j]!.rotation;
    const turned: Quaternion = expected.clone().multiply(new Quaternion(x, y, z, w));
    const gap: number = 1 - Math.abs(fitted[j]!.dot(turned));
    assert.ok(gap < 1e-9, `joint ${j} is off by ${gap}`);
  });
}

test("a template in its bind pose keeps its joints' frames, wherever it stands", (): void => {
  const still: Quaternion = new Quaternion();
  agree(
    fit(JOINTS.map(() => (place) => place.add(new Vector3(1, -2, 3)))),
    JOINTS.map(() => still),
  );
});

test("a bent joint turns itself and all it carries", (): void => {
  const bend: Quaternion = turn(2, -1, 1, 1.4);
  const centre: Vector3 = new Vector3(...JOINTS[2]!.position);
  const still: Quaternion = new Quaternion();
  const turns: Quaternion[] = [still, still, bend, bend, bend];
  const fitted: Quaternion[] = fit(
    turns.map(
      (q: Quaternion) =>
        (place: Vector3): Vector3 =>
          place.sub(centre).applyQuaternion(q).add(centre),
    ),
  );
  agree(fitted, turns);
});

test("a joint faces its child where the surface alone would not turn it there", (): void => {
  // The surface of the upper arm stays. Its child moves aside, so the arm
  // takes the shortest turn onto the child's new place.
  const aside: Vector3 = new Vector3(0.12, 0.03, -0.08);
  const moves = JOINTS.map(
    (_: IHumanBodyWeightSource.IJoint, j: number) =>
      (place: Vector3): Vector3 =>
        j < 2 ? place : place.add(aside),
  );
  const bone: Vector3 = new Vector3(...JOINTS[2]!.position).sub(
    new Vector3(...JOINTS[1]!.position),
  );
  const arc: Quaternion = new Quaternion().setFromUnitVectors(
    bone.clone().normalize(),
    bone.clone().add(aside).normalize(),
  );
  const still: Quaternion = new Quaternion();
  agree(fit(moves), [still, arc, still, still, still]);
});
