import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { stepAsideEquineStanceRows } from "./stepAsideEquineStanceRows";

import { EQUINE_STANCE_MARGIN } from "./EQUINE_STANCE_MARGIN";

const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: { leftFore: [], rightFore: [], leftHind: [], rightHind: [] },
  centre: { x: 0, y: 1, z: 0 },
  trunk: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  chain: (): readonly IAutoMovieVector3[] => [],
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

const START: IEquineStanceRowsState = {
  trunk: {
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    translation: { x: 0, y: 0, z: 0 },
  },
  anchors: {
    leftFore: { x: 0.25, y: 0, z: 0.625 },
    rightFore: { x: -0.25, y: 0, z: 0.625 },
    leftHind: { x: 0.25, y: 0, z: -0.625 },
    rightHind: { x: -0.25, y: 0, z: -0.625 },
  },
};

const CUE: AutoMovieArchetypeEquineStanceCue.IStepAside = {
  kind: "stepAside",
  side: "left",
  width: 0.2,
  from: 0,
  entry: 2,
  hold: 0,
  exit: 1,
};

const ORDER: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
  "leftFore",
  "leftHind",
  "rightFore",
  "rightHind",
];

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(
      actual.x - expected.x,
      actual.y - expected.y,
      actual.z - expected.z,
    ) < 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function anchor(limb: EquineBodyPoseLimb): IAutoMovieVector3 {
  if (limb.kind !== "placed") throw new Error("a stepped hoof never folds");
  return limb.anchor;
}

/**
 * The floor point's least distance inside the triangle, metres, negative
 * outside.
 */
function inside(
  point: IAutoMovieVector3,
  corners: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3],
): number {
  const [a, b, c] = corners;
  const turn: number = Math.sign(
    (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x),
  );
  const edges: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [
    [a, b],
    [b, c],
    [c, a],
  ];
  return Math.min(
    ...edges.map(
      ([p, q]: readonly [IAutoMovieVector3, IAutoMovieVector3]): number =>
        (turn *
          ((q.x - p.x) * (point.z - p.z) - (q.z - p.z) * (point.x - p.x))) /
        Math.hypot(q.x - p.x, q.z - p.z),
    ),
  );
}

describe("stepAsideEquineStanceRows", (): void => {
  const plan: IEquineStanceRowsPlan = stepAsideEquineStanceRows(
    BODY,
    START,
    CUE,
  );

  test("ends with every hoof and the trunk moved the width to the side", (): void => {
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS)
      near(plan.end.anchors[limb], {
        ...START.anchors[limb],
        x: START.anchors[limb].x + 0.2,
      });
    near(plan.end.trunk.translation, { x: 0.2, y: 0, z: 0 });
    const settled: IEquineBodyPoseGoal = plan.goal(2);
    near(settled.trunk.translation, { x: 0.2, y: 0, z: 0 });
    for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS)
      near(anchor(settled.limbs[limb]), plan.end.anchors[limb]);
  });

  test("lifts the near pair first, each hoof once, over its own quarter", (): void => {
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    assert.deepEqual(
      plan.events.map((event: IEquineStanceRowsEvent): string => event.label),
      ORDER.flatMap((limb: AutoMovieArchetypeQuadrupedBody.Limb): string[] => [
        `${limb}Off`,
        `${limb}On`,
      ]),
    );
    for (const [index, event] of plan.events.entries()) {
      const k: number = Math.floor(index / 2);
      const want: number = index % 2 === 0 ? (k + 0.35) / 4 : (k + 1) / 4;
      assert.ok(Math.abs(share(event.time) - want) < 1e-9);
      assert.equal(event.entry, true);
    }
    // Each quarter keys its release and its swing's middle, then the entry's
    // and the exit's ends.
    assert.equal(plan.keys.length, 10);
    for (const [index, key] of plan.keys.entries()) {
      const want: number =
        index >= 8
          ? index - 7
          : (Math.floor(index / 2) + (index % 2 === 0 ? 0.35 : 0.675)) / 4;
      assert.ok(Math.abs(key - want) < 1e-15, `key ${index}`);
    }
  });

  test("swings each hoof on a lifted arc to its moved anchor", (): void => {
    // Halfway through the first hoof's swing it is halfway across and at the
    // full lift.
    const half: IEquineBodyPoseGoal = plan.goal(0.675 / 4);
    const swung: IAutoMovieVector3 = anchor(half.limbs.leftFore);
    assert.ok(Math.abs(swung.x - 0.35) < 1e-9);
    assert.ok(Math.abs(swung.y - 0.08) < 1e-9);
    assert.equal(swung.z, 0.625);
    near(anchor(half.limbs.rightFore), START.anchors.rightFore);
    near(anchor(plan.goal(0.25).limbs.leftFore), plan.end.anchors.leftFore);
  });

  test("carries the centre of mass inside the three planted hooves before each lift", (): void => {
    for (const [k, lifted] of ORDER.entries()) {
      const goal: IEquineBodyPoseGoal = plan.goal((k + 0.5) / 4);
      const planted: IAutoMovieVector3[] = AutoMovieArchetypeQuadrupedBody.LIMBS.filter(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): boolean =>
          limb !== lifted,
      ).map(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): IAutoMovieVector3 =>
          anchor(goal.limbs[limb]),
      );
      const [a, b, c] = planted;
      if (a === undefined || b === undefined || c === undefined)
        return assert.fail("three hooves stay planted");
      assert.ok(
        inside(pointEquineBodyPose(goal.trunk, BODY.centre), [a, b, c]) >=
          EQUINE_STANCE_MARGIN - 1e-12,
        lifted,
      );
    }
  });
});
