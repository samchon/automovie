import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY_TRANSFORM } from "../../../../../test/src/features/internal/IDENTITY_TRANSFORM";
import { joint } from "../../../../../test/src/features/internal/joint";
import { makePose } from "../../../../../test/src/features/internal/makePose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { mirroredPose } from "../arm-trajectory/human-arm-mirror/mirroredPose";
import type { IHumanLimbMirrorOrder } from "./IHumanLimbMirrorOrder";
import { prepareCompareHumanLimbMirror } from "./prepareCompareHumanLimbMirror";

type Goals = Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>;

/** A root standing 0.9 m up at a lateral offset. */
function root(x: number): IAutoMovieTransform {
  return { ...IDENTITY_TRANSFORM, translation: { x, y: 0.9, z: 0 } };
}

/** A pair of arm goals with the left hand at a height. */
function goals(height: number): Goals {
  return {
    left: { point: { x: 0.3, y: height, z: 0.2 }, bend: { x: 0.4, y: 1, z: 0 } },
    right: { point: { x: -0.3, y: 1, z: 0.2 }, bend: { x: -0.4, y: 1, z: 0 } },
  };
}

/** A pose whose mirror passes over its joint list are counted. */
function counted(pose: IAutoMoviePose): { pose: IAutoMoviePose; passes: () => number } {
  let passes: number = 0;
  const joints: IAutoMovieJointPose[] = Object.assign([...pose.joints], {
    map<T>(
      this: IAutoMovieJointPose[],
      each: (joint: IAutoMovieJointPose, index: number, all: IAutoMovieJointPose[]) => T,
    ): T[] {
      ++passes;
      return Array.prototype.map.call(this, each) as T[];
    },
  });
  return { pose: { ...pose, joints }, passes: () => passes };
}

/** Goals whose hand points are counted as they are read. */
function watched(pair: Goals): { goals: Goals; reads: AutoMovieHumanSide[] } {
  const reads: AutoMovieHumanSide[] = [];
  const watch = (side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal => ({
    get point(): IAutoMovieVector3 {
      reads.push(side);
      return pair[side].point;
    },
    bend: pair[side].bend,
  });
  return { goals: { left: watch("left"), right: watch("right") }, reads };
}

describe("prepareCompareHumanLimbMirror", () => {
  // A pose that is its own mirror image: a midline root, a midline flexion
  // and the two upper arms alike, listed left first so the image lists them
  // right first.
  const symmetric: IAutoMoviePose = makePose(
    [
      joint("leftUpperArm", { flexion: 20, abduction: 10 }),
      joint("spine", { flexion: 5 }),
      joint("rightUpperArm", { flexion: 20, abduction: 10 }),
    ],
    root(0),
  );
  const twisted: IAutoMoviePose = makePose(
    [...symmetric.joints, joint("chest", { twist: 3 })],
    root(0),
  );
  const bones: readonly AutoMovieHumanoidBone[] = [
    "chest",
    "leftUpperArm",
    "rightUpperArm",
    "spine",
  ];

  for (const [name, compare] of [
    ["sorted", prepareCompareHumanLimbMirror()],
    ["ranked", prepareCompareHumanLimbMirror(bones)],
  ] as const) {
    const order = (pose: IAutoMoviePose, pair: Goals, reflected: Goals): number =>
      compare(pose, pair, reflected).order;

    test(`${name}: equals a problem to itself whatever its joint order`, () => {
      assert.equal(order(symmetric, goals(1), goals(1)), 0);
      assert.equal(
        order({ ...symmetric, joints: [...symmetric.joints].reverse() }, goals(1), goals(1)),
        0,
      );
    });

    test(`${name}: orders the root, then the joints, then the left and right goals`, () => {
      // The root first: x = 1 against its image's -1, whatever the goals.
      assert.equal(order({ ...symmetric, root: root(1) }, goals(1), goals(2)), 1);
      assert.equal(order({ ...symmetric, root: root(-1) }, goals(2), goals(1)), -1);
      // The joints next: the chest's twist 3 against its image's -3.
      assert.equal(order(twisted, goals(1), goals(2)), 1);
      // The left goal by value, 9 before 10, then the right goal.
      assert.deepEqual(
        [order(symmetric, goals(9), goals(10)), order(symmetric, goals(10), goals(9))],
        [-1, 1],
      );
      const right: Goals = goals(1);
      assert.equal(
        order(symmetric, goals(1), { ...right, right: { ...right.right, bend: { x: -0.4, y: 2, z: 0 } } }),
        -1,
      );
    });

    test(`${name}: reverses when a problem and its image are exchanged`, () => {
      for (const [pose, pair, reflected] of [
        [symmetric, goals(1), goals(2)],
        [{ ...symmetric, root: root(0.25) }, goals(1), goals(1)],
        [twisted, goals(2), goals(1)],
        [{ ...twisted, root: null }, goals(1), goals(1)],
      ] as const) {
        const forward: number = order(pose, pair, reflected);
        assert.notEqual(forward, 0);
        assert.equal(order(mirroredPose(pose), reflected, pair), -forward);
      }
    });
  }

  test("leaves absent and function entries out and puts null and a prefix first", () => {
    const compare = prepareCompareHumanLimbMirror();
    const order = (left: IAutoMovieHumanLimbGoal): number => {
      const pair: Goals = goals(1);
      return compare(symmetric, { ...pair, left }, pair).order;
    };
    const plain: IAutoMovieHumanLimbGoal = goals(1).left;
    assert.equal(order({ ...plain, reach: undefined }), 0);
    assert.equal(
      order(Object.assign({ ...plain }, { describe: (): string => "goal" }) as IAutoMovieHumanLimbGoal),
      0,
    );
    // A goal that extends the image's by an entry orders after it.
    assert.equal(order({ ...plain, planted: false }), 1);
    // A null angle orders before any number.
    const unbent: IAutoMoviePose = makePose(
      [joint("spine", { flexion: 5 }), joint("chest", { abduction: 0 })],
      root(0),
    );
    assert.equal(compare(unbent, goals(1), goals(1)).order, 0);
    const nulled: IAutoMoviePose = makePose(
      [joint("leftUpperArm"), joint("rightUpperArm", { flexion: 0 })],
      root(0),
    );
    // The pose's left arm is unflexed, null, and the image's is the pose's
    // right one, flexed 0.
    assert.equal(compare(nulled, goals(1), goals(1)).order, -1);
  });

  test("mirrors no joint and reads no goal when the roots differ", () => {
    const compare = prepareCompareHumanLimbMirror(bones);
    const read = counted({ ...symmetric, root: root(1) });
    const pair = watched(goals(1));
    const chosen: IHumanLimbMirrorOrder = compare(read.pose, pair.goals, goals(2));
    assert.equal(chosen.order, 1);
    assert.equal(read.passes(), 0);
    assert.deepEqual(pair.reads, []);
    // The image is built at its first read and kept.
    const image: IAutoMoviePose = chosen.image();
    assert.equal(read.passes(), 1);
    assert.equal(chosen.image(), image);
    assert.equal(read.passes(), 1);
    assert.deepEqual(image, mirroredPose({ ...symmetric, root: root(1) }));
  });

  test("mirrors the joints once for both the comparison and the image", () => {
    const compare = prepareCompareHumanLimbMirror(bones);
    const read = counted(symmetric);
    const chosen: IHumanLimbMirrorOrder = compare(read.pose, goals(1), goals(2));
    assert.equal(chosen.order, -1);
    assert.equal(read.passes(), 1);
    assert.deepEqual(chosen.image(), mirroredPose(symmetric));
    chosen.image();
    assert.equal(read.passes(), 1);
  });

  test("reads the right goal only when the left goals agree", () => {
    const compare = prepareCompareHumanLimbMirror();
    const differ = watched(goals(1));
    assert.equal(compare(symmetric, differ.goals, goals(2)).order, -1);
    assert.deepEqual(differ.reads, ["left"]);
    const agree = watched(goals(1));
    assert.equal(compare(symmetric, agree.goals, goals(1)).order, 0);
    assert.deepEqual(agree.reads, ["left", "right"]);
  });
});
