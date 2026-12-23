import type {
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { multiply, rotateVector } from "../rotation/quaternion";
import { prepareSkinCorrectives } from "./prepareSkinCorrectives";
import { prepareSkinMesh } from "./prepareSkinMesh";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function turn(
  x: number,
  y: number,
  z: number,
  angle: number,
): IAutoMovieQuaternion {
  const scale: number = Math.sin(angle / 2) / Math.hypot(x, y, z);
  return { x: scale * x, y: scale * y, z: scale * z, w: Math.cos(angle / 2) };
}

function bone(
  name: "leftUpperArm" | "leftLowerArm" | "rightUpperArm" | "rightLowerArm",
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: rotation,
    worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: rotation,
  };
}

function rows(
  table: readonly (readonly (readonly [column: number, value: number])[])[],
): IAutoMovieMeshSkinCorrectives.IRows {
  const starts: number[] = [0];
  for (const row of table) starts.push(starts.at(-1)! + row.length);
  const entries: (readonly [number, number])[] = table.flat();
  return {
    starts: Uint32Array.from(starts),
    columns: Uint32Array.from(entries, ([column]): number => column),
    values: Float32Array.from(entries, ([, value]): number => value),
  };
}

/**
 * One elbow on a template of four vertices. Two units read opposite inputs, so
 * any bend wakes one and silences the other.
 */
function elbow(
  overrides: Partial<IAutoMovieMeshSkinCorrectives> = {},
): IAutoMovieMeshSkinCorrectives {
  return {
    network: {
      vertices: 4,
      hidden: rows([
        [
          [1, 1],
          [2, 0.5],
        ],
        [
          [1, -1],
          [2, -0.5],
        ],
      ]),
      output: rows([
        [
          [0, 0.5],
          [4, 0.25],
        ],
        [[8, 2]],
      ]),
      blend: rows([
        [[0, 1]],
        [
          [0, 0.5],
          [1, 0.5],
        ],
        [[1, 1]],
        [[0, 1]],
      ]),
    },
    joints: [
      {
        bone: "leftLowerArm",
        parent: "leftUpperArm",
        before: IDENTITY,
        after: IDENTITY,
      },
    ],
    swings: [],
    turns: [0, 0, 0, 1, 0, 0, 0, 1],
    carriers: ["leftUpperArm", "leftUpperArm"],
    moved: [1, 3],
    places: rows([
      [[0, 1]],
      [
        [2, 0.25],
        [1, 0.25],
        [0, 0.5],
      ],
    ]),
    ...overrides,
  };
}

/**
 * A skin of so many vertices with the network. Every vertex and every blend
 * slot rides the resting upper arm unless the joints say otherwise.
 */
function skinned(
  correctives: IAutoMovieMeshSkinCorrectives,
  vertexCount: number,
  change: Partial<IAutoMovieMeshSkin> = {},
): IAutoMovieMesh {
  const slots: number[] = Array.from({ length: 4 * vertexCount }, (_, i): number => (i % 4 === 0 ? 1 : 0));
  return {
    positions: Array.from({ length: 3 * vertexCount }, (_, i): number => 0.1 * ((i * i) % 7)),
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      joints: ["leftUpperArm"],
      boneIndices: slots.map((): number => 0),
      weights: slots,
      correctives,
      ...change,
    },
  };
}

const REST: readonly IAutoMovieResolvedBone[] = [
  bone("leftUpperArm", turn(1, 2, 3, 0.7)),
  bone("leftLowerArm", turn(1, 2, 3, 0.7)),
];

/** The elbow bent by a rotation of its own frame. */
function bend(rotation: IAutoMovieQuaternion): IAutoMovieResolvedBone[] {
  return [
    REST[0]!,
    bone("leftLowerArm", multiply(turn(1, 2, 3, 0.7), rotation)),
  ];
}

/**
 * What the first unit reads before its rectifier: the second column's first
 * component and half the first column's second one. The other unit reads the
 * opposite.
 */
function read(rotation: IAutoMovieQuaternion): number {
  return (
    rotateVector(rotation, { x: 0, y: 1, z: 0 }).x +
    0.5 * rotateVector(rotation, { x: 1, y: 0, z: 0 }).y
  );
}

function close(actual: ArrayLike<number>, expected: ArrayLike<number>): void {
  assert.equal(actual.length, expected.length);
  for (let i: number = 0; i < actual.length; ++i)
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) < 1e-7,
      `component ${i} is ${actual[i]}, not ${expected[i]}`,
    );
}

describe("prepareSkinCorrectives", (): void => {
  test("one hidden layer of rectified units displaces what each vertex follows", (): void => {
    const place = prepareSkinCorrectives(skinned(elbow(), 5), REST);
    for (const rotation of [
      turn(0, 0, 1, 1.2),
      turn(0, 0, 1, -1.2),
      turn(2, 1, -3, 2),
    ]) {
      const z: number = read(rotation);
      const [a, b]: [number, number] = [Math.max(0, z), Math.max(0, -z)];
      assert.ok(a + b > 0.1);
      // Vertex 1 follows template vertex 0. Vertex 3 mixes 2, 1 and 0.
      close(place(bend(rotation)), [
        0, 0, 0,
        0.5 * a, 0, 0,
        0, 0, 0,
        0.5 * 0.5 * a, 0.25 * 0.25 * a, 0.25 * 2 * b,
        0, 0, 0,
      ]);
    }
  });

  test("a slot's displacements take its scale", (): void => {
    const rotation: IAutoMovieQuaternion = turn(0, 0, 1, -1.2);
    const plain: Float64Array = prepareSkinCorrectives(skinned(elbow(), 5), REST)(bend(rotation)).slice();
    const scaled = prepareSkinCorrectives(skinned(elbow({ scales: [2, 0.5] }), 5), REST)(bend(rotation));
    // Vertex 1 follows template vertex 0, which slot 0 carries alone.
    assert.ok(plain.some((x: number): boolean => x !== 0));
    close(scaled.subarray(3, 6), plain.slice(3, 6).map((x: number): number => 2 * x));
    // Vertex 3 takes component z from template vertex 2, which slot 1 carries.
    assert.ok(Math.abs(scaled[11]! - 0.5 * plain[11]!) < 1e-7);
  });

  test("a skin at rest keeps its place, whatever the network says there", (): void => {
    // The template's own bind differs from this rest by a radian.
    const after: IAutoMovieQuaternion = turn(0, 0, 1, 1);
    const place = prepareSkinCorrectives(
      skinned(elbow({ joints: [{ ...elbow().joints[0]!, after }] }), 4),
      REST,
    );
    for (const x of place(REST)) assert.equal(x, 0);
    const rotation: IAutoMovieQuaternion = turn(0, 0, 1, -1.8);
    const before: number = read(after);
    const posed: number = read(multiply(rotation, after));
    const first: number = Math.max(0, posed) - Math.max(0, before);
    const second: number = Math.max(0, -posed) - Math.max(0, -before);
    assert.ok(first !== 0 && second !== 0);
    const offsets: Float64Array = place(bend(rotation));
    close(offsets.subarray(3, 6), [0.5 * first, 0, 0]);
    close(offsets.subarray(9, 12), [0.25 * first, 0.0625 * first, 0.5 * second]);
    // The evaluator returns to rest after a pose.
    for (const x of place(REST)) assert.equal(Math.abs(x), 0);
  });

  test("a listed bone is read without its twist", (): void => {
    const axis: IAutoMovieVector3 = { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 };
    const untwisted = prepareSkinCorrectives(
      skinned(elbow({
        swings: [{ bone: "leftLowerArm", parent: "leftUpperArm", axis }],
      }), 4),
      REST,
    );
    const whole = prepareSkinCorrectives(skinned(elbow(), 4), REST);
    const swing: IAutoMovieQuaternion = turn(1, -1, 2, 1.1);
    const twisted: IAutoMovieQuaternion = multiply(swing, turn(1, 1, 0, 0.9));
    const expected: Float64Array = whole(bend(swing)).slice();
    close(untwisted(bend(twisted)), expected);
    const gaps: number[] = Array.from(
      whole(bend(twisted)),
      (x: number, i: number): number => Math.abs(x - expected[i]!),
    );
    assert.ok(Math.max(...gaps) > 0.01);
  });

  test("displacements turn with the skin's rest pose by the template's blend", (): void => {
    const first: IAutoMovieQuaternion = turn(0, 1, 0, 0.9);
    const second: IAutoMovieQuaternion = turn(1, 0, 1, -0.6);
    const place = prepareSkinCorrectives(
      skinned(elbow({
        turns: [first, second].flatMap(({ x, y, z, w }) => [x, y, z, w]),
      }), 4),
      REST,
    );
    for (const rotation of [turn(0, 0, 1, 1.2), turn(0, 0, 1, -1.2)]) {
      const z: number = read(rotation);
      const a: number = Math.max(0, z);
      const b: number = Math.max(0, -z);
      const at0: IAutoMovieVector3 = rotateVector(first, { x: 0.5 * a, y: 0, z: 0 });
      const at1: IAutoMovieVector3[] = [first, second].map(
        (q: IAutoMovieQuaternion): IAutoMovieVector3 =>
          rotateVector(q, { x: 0, y: 0.5 * 0.25 * a, z: 0 }),
      );
      const at2: IAutoMovieVector3 = rotateVector(second, { x: 0, y: 0, z: 2 * b });
      const offsets: Float64Array = place(bend(rotation));
      close(offsets.subarray(3, 6), [at0.x, at0.y, at0.z]);
      close(
        offsets.subarray(9, 12),
        (["x", "y", "z"] as const).map(
          (k): number =>
            0.25 * at2[k] + 0.25 * (at1[0]![k] + at1[1]![k]) + 0.5 * at0[k],
        ),
      );
    }
  });

  test.each(["linear", "dual-quaternion"] as const)(
    "a place between two joints takes its corners' displacements as the pose turns them under %s blending",
    (method): void => {
      // Corner 0 rides the upper arm, corner 1 both and corner 2 a helper of
      // the lower arm, so the corners of one triangle part by the whole bend.
      const forearm: IAutoMovieHelperBone = {
        bone: "leftLowerArmTwist1",
        parent: "leftLowerArm",
        rest: { translation: { x: 0, y: -0.1, z: 0 }, rotation: turn(3, 1, 2, 0.8), scale: { x: 1, y: 1, z: 1 } },
        constraint: { flexion: null, abduction: null, twist: { min: -90, max: 90 } },
      };
      const joints: AutoMovieSkinJoint[] = ["leftUpperArm", "leftLowerArm", "leftLowerArmTwist1"];
      const shares: number[] = [0.3, 0.45, 0.25];
      const correctives: IAutoMovieMeshSkinCorrectives = elbow({
        network: {
          ...elbow().network,
          blend: rows([[[0, 1]], [[0, 0.4], [1, 0.6]], [[2, 1]], [[0, 1]]]),
        },
        turns: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
        carriers: joints,
        moved: [0],
        places: rows([shares.map((share, i): [number, number] => [i, share])]),
      });
      const mesh: IAutoMovieMesh = skinned(correctives, 1, {
        joints,
        method,
        boneIndices: [0, 1, 2, 0],
        weights: [0.5, 0.25, 0.25, 0],
      });
      const plain: IAutoMovieMesh = { ...mesh, skin: { ...mesh.skin!, correctives: undefined } };
      const [corrected, bare] = [mesh, plain].map((m) => prepareSkinMesh(m, REST, [forearm]));
      const own: IAutoMovieQuaternion = turn(3, 1, 2, 0.8);
      const twisted: IAutoMovieQuaternion = turn(0, 1, 0, 0.7);
      for (const rotation of [turn(0, 0, 1, 2.5), turn(2, 1, -3, -2.3)]) {
        const posed: IAutoMovieResolvedBone[] = bend(rotation);
        const helperPoses: IAutoMovieHelperPose[] = [
          { bone: forearm.bone, flexion: null, abduction: null, twist: (0.7 * 180) / Math.PI },
        ];
        const inverse = ({ x, y, z, w }: IAutoMovieQuaternion): IAutoMovieQuaternion => ({ x: -x, y: -y, z: -z, w });
        const base: IAutoMovieQuaternion = turn(1, 2, 3, 0.7);
        // From rest to pose: none, the bend, and the bend with the twist.
        const lower: IAutoMovieQuaternion = multiply(multiply(base, rotation), inverse(base));
        const outer: IAutoMovieQuaternion = multiply(
          multiply(multiply(base, rotation), multiply(own, twisted)),
          inverse(multiply(base, own)),
        );
        const z: number = read(rotation);
        const [a, b]: [number, number] = [Math.max(0, z), Math.max(0, -z)];
        const first: IAutoMovieVector3 = { x: 0.5 * a, y: 0, z: 0 };
        const second: IAutoMovieVector3 = { x: 0, y: 0.25 * a, z: 0 };
        const [mid, last] = [rotateVector(lower, second), rotateVector(outer, { x: 0, y: 0, z: 2 * b })];
        const [up, down] = [corrected!, bare!].map((place) => place(posed, undefined, helperPoses));
        close(
          up!.map((x: number, i: number): number => x - down![i]!),
          (["x", "y", "z"] as const).map((k): number =>
            shares[0]! * first[k] + shares[1]! * (0.4 * second[k] + 0.6 * mid[k]) + shares[2]! * last[k]),
        );
      }
    },
  );

  test("a reflected pose displaces the reflected skin alike", (): void => {
    // Vertex 3 reflects vertex 1. The network reads the left elbow alone.
    const correctives: IAutoMovieMeshSkinCorrectives = elbow({
      places: rows([
        [
          [0, 0.5],
          [1, 0.25],
        ],
        [
          [2, 0.25],
          [1, 0.25],
          [0, 0.125],
          [3, 0.375],
        ],
      ]),
      reflection: [1, 0],
      carriers: ["leftUpperArm", "rightLowerArm"],
    });
    const reflect = ({ x, y, z, w }: IAutoMovieQuaternion): IAutoMovieQuaternion => ({ x: -x, y: -y, z, w });
    const pose = (left: IAutoMovieQuaternion, right: IAutoMovieQuaternion): IAutoMovieResolvedBone[] => [
      bone("leftUpperArm", IDENTITY),
      bone("leftLowerArm", left),
      bone("rightUpperArm", IDENTITY),
      bone("rightLowerArm", right),
    ];
    const place = prepareSkinCorrectives(skinned(correctives, 4, {
      joints: ["leftUpperArm", "leftLowerArm", "rightLowerArm"],
      boneIndices: [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0],
      weights: [1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0],
    }), pose(IDENTITY, IDENTITY));
    const [left, right] = [turn(0, 0, 1, 1.2), turn(2, 1, -3, 2)];
    const straight: Float64Array = place(pose(left, right)).slice();
    const turned: Float64Array = place(pose(reflect(right), reflect(left))).slice();
    assert.ok(Math.max(...straight.map(Math.abs)) > 0.05);
    for (const [from, to] of [[1, 3], [3, 1]] as const)
      close(turned.subarray(3 * to, 3 * to + 3), [
        straight[3 * from]!, straight[3 * from + 1]!, -straight[3 * from + 2]!,
      ]);
  });

  test("a pose without a bone the network reads is refused", (): void => {
    assert.throws(
      (): unknown => prepareSkinCorrectives(skinned(elbow(), 4), [REST[0]!]),
      /leftLowerArm/u,
    );
  });
});
