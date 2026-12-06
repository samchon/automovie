import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import type { IHumanArmTrajectoryContextProblem } from "../kinematics/IHumanArmTrajectoryContextProblem";
import { compareHumanArmProblem } from "./compareHumanArmProblem";

type IProblem = Pick<IHumanArmTrajectoryContextProblem, "arms" | "bases">;
type IArmItem = IHumanArmTrajectoryContextProblem["arms"][number];

const ARM: IAutoMovieMotionHumanArmClearance.IArm = {
  upper: [10, 20, 30],
  lower: [40, 0, 5],
  hand: [0, 0, 0],
};

function site(x: number, overrides: Partial<ISite> = {}): ISite {
  return {
    point: { x, y: 1.2, z: 0.3 },
    contact: { x: 0, y: -0.08, z: 0 },
    disc: 0.001,
    ...overrides,
  };
}

function arm(side: AutoMovieHumanSide, overrides: Partial<IArmItem> = {}): IArmItem {
  return {
    side,
    rest: ARM,
    sites: [undefined, site(0.25), undefined],
    ...overrides,
  };
}

function pose(
  joints: IAutoMovieJointPose[] = [
    { bone: "spine", flexion: 5, abduction: null, twist: null },
    { bone: "chest", flexion: null, abduction: null, twist: 3 },
  ],
  root: IAutoMoviePose["root"] = {
    translation: { x: 0, y: 0.9, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
): IAutoMoviePose {
  return { skeleton: "human", root, joints };
}

function collider(x: number): IAutoMovieMotionHumanColliders.IPlaced {
  return {
    bone: "hips",
    pose: { position: { x, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    shapes: [],
  };
}

function problem(
  arms: readonly IArmItem[] = [arm("right"), arm("left")],
  base: Partial<IProblem["bases"][number]> = {},
): IProblem {
  const at: IProblem["bases"][number] = { pose: pose(), others: [], ...base };
  return { arms, bases: [at, at, at] };
}

/**
 * The order of `a` against `b`, and of `b` against `a`.
 */
function both(a: IProblem, b: IProblem): readonly [number, number] {
  return [compareHumanArmProblem(a, b), compareHumanArmProblem(b, a)];
}

describe("compareHumanArmProblem", () => {
  test("the leading side decides before any content", () => {
    // The left-led problem has the lesser site, yet the right-led image is first.
    const left: IProblem = problem([
      arm("left", { sites: [site(-1)] }),
      arm("right"),
    ]);
    const right: IProblem = problem([
      arm("right", { sites: [site(1)] }),
      arm("left"),
    ]);
    assert.deepStrictEqual(both(left, right), [1, -1]);
  });

  test("a problem equal to another orders as the same", () => {
    assert.deepStrictEqual(both(problem(), problem()), [0, 0]);
  });

  test("the joints are ordered by bone name, not by their listing", () => {
    const listed: IAutoMovieJointPose[] = pose().joints;
    assert.deepStrictEqual(
      both(
        problem(undefined, { pose: pose(listed) }),
        problem(undefined, { pose: pose([...listed].reverse()) }),
      ),
      [0, 0],
    );
  });

  // Each row: two problems differing in one quantity, the first the lesser.
  const rows: readonly (readonly [string, IProblem, IProblem])[] = [
    [
      "a site's point",
      problem([arm("right", { sites: [site(0.1)] }), arm("left")]),
      problem([arm("right", { sites: [site(0.2)] }), arm("left")]),
    ],
    [
      "an absent site before a present one",
      problem([arm("right", { sites: [undefined] }), arm("left")]),
      problem([arm("right", { sites: [site(-5)] }), arm("left")]),
    ],
    [
      "a site's contact",
      problem([
        arm("right", { sites: [site(0, { contact: { x: -0.01, y: 0, z: 0 } })] }),
        arm("left"),
      ]),
      problem([
        arm("right", { sites: [site(0, { contact: { x: 0.01, y: 0, z: 0 } })] }),
        arm("left"),
      ]),
    ],
    [
      "a free rotation before a fixed one",
      problem([arm("right", { sites: [site(0)] }), arm("left")]),
      problem([
        arm("right", {
          sites: [site(0, { rotation: { x: -1, y: 0, z: 0, w: 0 } })],
        }),
        arm("left"),
      ]),
    ],
    [
      "the second arm's site",
      problem([arm("right"), arm("left", { sites: [site(0.3)] })]),
      problem([arm("right"), arm("left", { sites: [site(0.4)] })]),
    ],
    [
      "a rest's angle",
      problem([arm("right", { rest: { ...ARM, upper: [9, 20, 30] } }), arm("left")]),
      problem([arm("right", { rest: { ...ARM, upper: [11, 20, 30] } }), arm("left")]),
    ],
    [
      "no anchor before an anchor",
      problem([arm("right"), arm("left")]),
      problem([arm("right", { anchor: ARM }), arm("left")]),
    ],
    [
      "no root before a root",
      problem(undefined, { pose: pose(undefined, null) }),
      problem(),
    ],
    [
      "a root's translation",
      problem(undefined, {
        pose: pose(undefined, {
          translation: { x: -0.5, y: 0.9, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        }),
      }),
      problem(),
    ],
    [
      "a neutral angle before a bent one",
      problem(undefined, {
        pose: pose([{ bone: "spine", flexion: null, abduction: null, twist: null }]),
      }),
      problem(undefined, {
        pose: pose([{ bone: "spine", flexion: -90, abduction: null, twist: null }]),
      }),
    ],
    [
      "a bone's name by code units",
      problem(undefined, {
        pose: pose([{ bone: "chest", flexion: 9, abduction: null, twist: null }]),
      }),
      problem(undefined, {
        pose: pose([{ bone: "spine", flexion: 0, abduction: null, twist: null }]),
      }),
    ],
    [
      "another body's collider",
      problem(undefined, { others: [collider(-1)] }),
      problem(undefined, { others: [collider(1)] }),
    ],
    [
      "fewer colliders before more",
      problem(undefined, { others: [collider(9)] }),
      problem(undefined, { others: [collider(9), collider(-9)] }),
    ],
    [
      "negative zero before positive zero",
      problem([arm("right", { sites: [site(-0)] }), arm("left")]),
      problem([arm("right", { sites: [site(0)] }), arm("left")]),
    ],
  ];
  for (const [name, lesser, greater] of rows)
    test(`orders by ${name}, strictly and reversed when exchanged`, () => {
      assert.deepStrictEqual(both(greater, lesser), [1, -1]);
    });

  test("an earlier quantity decides over a later one", () => {
    // Sites before rests: the lesser site wins over the greater rest.
    const sited: IProblem = problem([
      arm("right", { sites: [site(0.1)], rest: { ...ARM, upper: [99, 0, 0] } }),
      arm("left"),
    ]);
    const rested: IProblem = problem([
      arm("right", { sites: [site(0.2)], rest: { ...ARM, upper: [-99, 0, 0] } }),
      arm("left"),
    ]);
    assert.deepStrictEqual(both(sited, rested), [-1, 1]);
    // Bases before arms: the missing root wins over the lesser site.
    const armed: IProblem = problem(
      [arm("right", { sites: [site(0.1)] }), arm("left")],
      { pose: pose(undefined, { ...pose().root!, translation: { x: 9, y: 0, z: 0 } }) },
    );
    const based: IProblem = problem(
      [arm("right", { sites: [site(0.2)] }), arm("left")],
      { pose: pose(undefined, null) },
    );
    assert.deepStrictEqual(both(armed, based), [1, -1]);
  });
});
