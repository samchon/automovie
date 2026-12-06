import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { IHumanArmTrajectoryContextProblem } from "../kinematics/IHumanArmTrajectoryContextProblem";
import { isHumanArmMirrorLeftFirst } from "./isHumanArmMirrorLeftFirst";

type IProblem = Pick<IHumanArmTrajectoryContextProblem, "arms" | "bases">;

const ARM: IAutoMovieMotionHumanArmClearance.IArm = {
  upper: [10, 20, 30],
  lower: [40, 0, 5],
  hand: [0, 0, 0],
};

/**
 * A problem of arms on given sides, the first arm's site at `x`.
 */
function problem(sides: readonly AutoMovieHumanSide[], x: number = 0.25): IProblem {
  const base: IProblem["bases"][number] = {
    pose: { skeleton: "human", root: null, joints: [] },
    others: [],
  };
  return {
    bases: [base],
    arms: sides.map(
      (side: AutoMovieHumanSide, a: number): IProblem["arms"][number] => ({
        side,
        rest: ARM,
        sites: [
          { point: { x: a === 0 ? x : 0, y: 1.2, z: 0.3 }, contact: { x: 0, y: 0, z: 0 }, disc: 0 },
        ],
      }),
    ),
  };
}

describe("isHumanArmMirrorLeftFirst", () => {
  test("without an image, a problem led by the left arm is solved as its mirror", () => {
    const rows: readonly (readonly AutoMovieHumanSide[])[] = [
      ["left"],
      ["right"],
      ["left", "right"],
      ["right", "left"],
    ];
    assert.deepStrictEqual(
      rows.map((sides: readonly AutoMovieHumanSide[]): boolean =>
        isHumanArmMirrorLeftFirst(problem(sides)),
      ),
      [true, false, true, false],
    );
  });

  test("with an image, the problem is solved as its mirror exactly where the image orders first", () => {
    const lesser: IProblem = problem(["right", "left"], 0.1);
    const greater: IProblem = problem(["right", "left"], 0.2);
    assert.deepStrictEqual(
      [
        isHumanArmMirrorLeftFirst(greater, () => lesser),
        isHumanArmMirrorLeftFirst(lesser, () => greater),
      ],
      [true, false],
    );
  });

  test("of a problem and its distinct image exactly one is solved as itself", () => {
    const pairs: readonly (readonly [IProblem, IProblem])[] = [
      [problem(["right", "left"], -0), problem(["right", "left"], 0)],
      [problem(["left", "right"]), problem(["right", "left"])],
      [problem(["right"], 1), problem(["right"], -1)],
    ];
    for (const [a, b] of pairs)
      assert.equal(
        Number(isHumanArmMirrorLeftFirst(a, () => b)) +
          Number(isHumanArmMirrorLeftFirst(b, () => a)),
        1,
      );
  });

  test("a problem equal to its image is its own representative", () => {
    assert.equal(
      isHumanArmMirrorLeftFirst(problem(["right", "left"]), () => problem(["right", "left"])),
      false,
    );
  });

  test("does not invoke image when the leading arm side decides", () => {
    for (const sides of [["left"], ["right"], ["left", "right"]] as const) {
      let imageCalls: number = 0;
      const result: boolean = isHumanArmMirrorLeftFirst(problem(sides), () => {
        ++imageCalls;
        return problem(["right", "left"]);
      });
      assert.equal(imageCalls, 0);
      assert.equal(result, sides[0] === "left");
    }

    let pairImageCalls: number = 0;
    isHumanArmMirrorLeftFirst(problem(["right", "left"], 0.2), () => {
      ++pairImageCalls;
      return problem(["right", "left"], 0.1);
    });
    assert.equal(pairImageCalls, 1);
  });
});
