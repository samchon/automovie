import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBodyFitRowsReading } from "../IHumanBodyFitRowsReading";
import { prepareHumanFitGoalsRows } from "./prepareHumanFitGoalsRows";
import { prepareHumanFitGoalsSlopes } from "./prepareHumanFitGoalsSlopes";

function bonesAt(places: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>>): IAutoMovieResolvedBone[] {
  const bones: IAutoMovieResolvedBone[] = [];
  for (const [bone, worldPosition] of Object.entries(places) as [AutoMovieHumanoidBone, IAutoMovieVector3][])
    bones[AutoMovieEngineBoneIndex[bone]] = {
      bone,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition,
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  return bones;
}

interface IEqual {
  key: string;
  read: number;
  goal: number;
  coef: number[];
  weight: number;
  upper?: number;
}

describe("prepareHumanFitGoalsRows", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones = bonesAt({
    leftUpperLeg: { x: 0.1, y: 1, z: 0.05 },
    leftLowerLeg: { x: 0.1, y: 0.55, z: 0.1 },
    leftFoot: { x: 0.12, y: 0.12, z: -0.05 },
  });
  const at: IHumanBodyFitRowsReading = {
    parts: [], members: [], points: [], turns: [], lows: [], owners: [], heights: [], spots: [], of: [],
    bones,
    angles: [1.25],
    centre: { x: 0.1, y: 0.9, z: 0.2 },
    written: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} },
  };
  const motions: IAutoMovieMotionHumanJacobian.IMotion[] = [
    { linear: { x: 0, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 0 }, moves: ["leftFoot"] },
    { linear: { x: 1, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: ["leftLowerLeg"] },
  ];
  const moves = motions.map((m) => m.moves);
  const angle: IAutoMovieMotionHumanFitGoals.IAngle = {
    points: [[{ bone: "leftUpperLeg" }], [{ bone: "leftLowerLeg" }], [{ bone: "leftFoot" }]],
    degrees: { type: "range", minimum: 60, maximum: 120 },
    price: 3,
  };
  function collect(run: (equal: (key: string, f: (r: IHumanBodyFitRowsReading) => number, goal: number, coef: number[], weight: number, upper?: number) => void) => void): IEqual[] {
    const rows: IEqual[] = [];
    run((key, f, goal, coef, weight, upper) => rows.push({ key, read: f(at), goal, coef, weight, ...(upper === undefined ? {} : { upper }) }));
    return rows;
  }

  test("writes an angle row between its radian bounds, scaled per variable unit and millimetre", () => {
    const rows = collect((equal) =>
      prepareHumanFitGoalsRows({ body, units: [0.01, 2], angles: [angle] }, moves, 1000)({ at, motions, price: 1 }, equal),
    );
    const slopes: number[] = prepareHumanFitGoalsSlopes(moves, angle)(bones, motions);
    assert.deepEqual(rows, [
      {
        key: "angle:0",
        read: 1.25,
        goal: (60 * Math.PI) / 180,
        coef: [slopes[0]! * 0.01 * 1000, slopes[1]! * 2 * 1000],
        weight: 3,
        upper: (120 * Math.PI) / 180,
      },
    ]);
  });

  test("writes one centre row per held axis from the given columns, at the fit's price", () => {
    const columns: IAutoMovieVector3[] = [{ x: 0.5, y: 0, z: 0.25 }, { x: 0, y: 1, z: 0 }];
    const rows = collect((equal) =>
      prepareHumanFitGoalsRows(
        { body, units: [1, 1], angles: [], centre: { point: { x: 0.3, y: 1, z: -0.4 }, axes: [{ type: "axis", axis: "x" }, { type: "direction", direction: { x: 0, y: 0, z: -2 } }] } },
        moves,
        1000,
      )({ at, motions, price: 7 }, equal, () => columns),
    );
    assert.deepEqual(rows, [
      { key: "centre:0", read: 0.1, goal: 0.3, coef: [500, 0], weight: 7 },
      { key: "centre:1", read: -0.2, goal: 0.4, coef: [-250, 0], weight: 7 },
    ]);
  });

  test("defers a refused bound to the step that writes it", () => {
    const run = prepareHumanFitGoalsRows(
      { body, units: [1, 1], angles: [{ ...angle, degrees: { type: "exact", value: 190 } }] },
      moves,
      1000,
    );
    assert.throws(() => run({ at, motions, price: 1 }, () => undefined));
  });
});
