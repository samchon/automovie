import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePoseResolution } from "./preparePoseResolution";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const UNIT_SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
// A 90° turn about +Z, its half angle's sine and cosine in binary64.
const QUARTER_TURN: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.sin(Math.PI / 4),
  w: Math.cos(Math.PI / 4),
};
// The canonical index of each fixture parent.
const INDEX: Readonly<Partial<Record<AutoMovieHumanoidBone, number>>> = {
  hips: 0,
  spine: 1,
  chest: 2,
};
const AXES: IAutoMovieJointAxes = {
  flexion: { x: 0, y: 0, z: 1 },
  abduction: { x: 1, y: 0, z: 0 },
  twist: { x: 0, y: 1, z: 0 },
};

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  translation: IAutoMovieVector3,
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    rest: { translation, rotation: IDENTITY, scale: UNIT_SCALE },
    constraint: null,
  };
}

// hips → spine → chest, and hips → leftUpperLeg.
const BONES: IAutoMovieBone[] = [
  bone("hips", null, { x: 0, y: 1, z: 0 }),
  bone("spine", "hips", { x: 0, y: 0.25, z: 0 }),
  bone("chest", "spine", { x: 0, y: 0.25, z: 0 }),
  bone("leftUpperLeg", "hips", { x: 0.1, y: -0.05, z: 0 }),
];
const SKELETON: IAutoMovieSkeleton = { id: "rig", bones: BONES };
const TOPOLOGY: IAutoMovieSkeletonTopology = {
  roots: [BONES[0]!],
  children: Object.assign([], {
    [INDEX.hips!]: [BONES[1]!, BONES[3]!],
    [INDEX.spine!]: [BONES[2]!],
  }),
  reachableBones: ["hips", "spine", "leftUpperLeg", "chest"],
};

function pose(
  joints: IAutoMoviePose["joints"],
  root: IAutoMoviePose["root"] = null,
): IAutoMoviePose {
  return { skeleton: "rig", root, joints };
}

function read(
  requested: readonly AutoMovieHumanoidBone[] | undefined,
  indexed: boolean,
  source: IAutoMoviePose,
): IAutoMovieResolvedBone[] {
  return preparePoseResolution(
    SKELETON,
    { spine: AXES },
    undefined,
    TOPOLOGY,
    requested,
    indexed,
  )(source);
}

describe("preparePoseResolution", () => {
  test("composes rest offsets under the root, parent first", () => {
    const bones: IAutoMovieResolvedBone[] = read(
      undefined,
      false,
      pose([], {
        translation: { x: 2, y: 0, z: 0 },
        rotation: IDENTITY,
        scale: UNIT_SCALE,
      }),
    );
    assert.deepStrictEqual(
      bones.map((own: IAutoMovieResolvedBone) => [own.bone, own.worldPosition]),
      [
        ["hips", { x: 2, y: 1, z: 0 }],
        ["spine", { x: 2, y: 1.25, z: 0 }],
        ["chest", { x: 2, y: 1.5, z: 0 }],
        ["leftUpperLeg", { x: 2.1, y: 0.95, z: 0 }],
      ],
    );
  });

  test("turns a child's offset by its parent's articulation", () => {
    // Spine flexes 90° about +Z, so the chest's +Y offset turns to −X.
    const [, spine, chest] = read(
      undefined,
      false,
      pose([{ bone: "spine", flexion: 90, abduction: 0, twist: 0 }]),
    );
    assert.deepStrictEqual(spine!.localRotation, QUARTER_TURN);
    const { x, y, z }: IAutoMovieVector3 = chest!.worldPosition;
    assert.ok(Math.abs(x + 0.25) <= 1e-15, `x ${x}`);
    assert.ok(Math.abs(y - 1.25) <= 1e-15, `y ${y}`);
    assert.equal(z, 0);
  });

  test("returns demanded bones only, in order or at canonical indices", () => {
    const source: IAutoMoviePose = pose([]);
    assert.deepStrictEqual(
      read(["chest"], false, source).map(
        (own: IAutoMovieResolvedBone) => own.bone,
      ),
      ["chest"],
    );
    const indexed: IAutoMovieResolvedBone[] = read(["chest"], true, source);
    assert.equal(indexed.length, INDEX.chest! + 1);
    assert.equal(indexed[INDEX.chest!]!.bone, "chest");
    assert.equal(indexed[INDEX.spine!], undefined);
  });

  test("takes a repeated bone's later joint", () => {
    const [, spine] = read(
      undefined,
      false,
      pose([
        { bone: "spine", flexion: 30, abduction: 0, twist: 0 },
        { bone: "spine", flexion: 90, abduction: 0, twist: 0 },
      ]),
    );
    assert.deepStrictEqual(spine!.localRotation, QUARTER_TURN);
  });

  test("refuses a malformed basis only where its bone's joint is read", () => {
    const reader: (source: IAutoMoviePose) => IAutoMovieResolvedBone[] =
      preparePoseResolution(
        SKELETON,
        { spine: { ...AXES, flexion: { x: 0, y: 0, z: 0 } } },
        undefined,
        TOPOLOGY,
        undefined,
        false,
      );
    assert.equal(reader(pose([])).length, 4);
    assert.throws(
      () => reader(pose([{ bone: "spine", flexion: 1, abduction: 0, twist: 0 }])),
      /jointToQuaternion axes/,
    );
  });

  test("reads no bone, rest frame or joint axis after preparation", () => {
    let reads: number = 0;
    const counted = <T extends object>(value: T): T =>
      new Proxy(value, {
        get(target: T, key: string | symbol, receiver: unknown): unknown {
          ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
    const reader: (source: IAutoMoviePose) => IAutoMovieResolvedBone[] =
      preparePoseResolution(
        { id: "rig", bones: BONES.map(counted) },
        { spine: counted(AXES) },
        undefined,
        TOPOLOGY,
        undefined,
        false,
      );
    reads = 0;
    const poses: IAutoMoviePose[] = [
      pose([]),
      pose([{ bone: "spine", flexion: 90, abduction: 0, twist: 0 }]),
      pose([{ bone: "spine", flexion: -20, abduction: 5, twist: 10 }]),
    ];
    // Repeated, reversed and interleaved reads.
    for (const source of [...poses, ...poses.slice().reverse(), poses[1]!, poses[0]!])
      reader(source);
    assert.equal(reads, 0);
  });

  test("returns fresh bones on every read", () => {
    const reader: (source: IAutoMoviePose) => IAutoMovieResolvedBone[] =
      preparePoseResolution(
        SKELETON,
        undefined,
        undefined,
        TOPOLOGY,
        undefined,
        false,
      );
    const first: IAutoMovieResolvedBone[] = reader(pose([]));
    const second: IAutoMovieResolvedBone[] = reader(pose([]));
    assert.deepStrictEqual(second, first);
    assert.notEqual(second[0]!.worldPosition, first[0]!.worldPosition);
  });
});
