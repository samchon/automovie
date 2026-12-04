import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineJacobian, AutoMovieEngineKinematics } from "../index";

const RADIAN_PER_DEGREE: number = Math.PI / 180;

describe("AutoMovieEngineJacobian", () => {
  test("differentiates point and direction columns in degrees and folds a coupled joint", () => {
    const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const variables: AutoMovieEngineJacobian.IVariable[] = [
      { axis, origin: { x: 2, y: 1, z: 3 } },
      { axis, origin: { x: 4, y: 1, z: 3 } },
    ];
    const point: IAutoMovieVector3 = { x: 4, y: 3, z: 3 };
    const direction: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const coupling: AutoMovieEngineJacobian.ICoupling = {
      driver: 0,
      driven: 1,
      ratio: -0.5,
    };
    const coupledPoint = AutoMovieEngineJacobian.preparePoint({
      couplings: [coupling],
    });
    const coupledDirection = AutoMovieEngineJacobian.prepareDirection({
      couplings: [coupling],
    });
    coupling.ratio = 3;
    const r = RADIAN_PER_DEGREE;
    const compare = (
      actual: IAutoMovieVector3[],
      expected: readonly [number, number][],
    ): void => {
      assert.equal(actual.length, expected.length);
      for (const [i, [x, y]] of expected.entries()) {
        assert.ok(Math.abs(actual[i]!.x - x) <= 1e-12);
        assert.ok(Math.abs(actual[i]!.y - y) <= 1e-12);
        assert.ok(Math.abs(actual[i]!.z) <= 1e-12);
      }
    };
    // At a right angle the proximal lever has both horizontal and vertical components.
    compare(AutoMovieEngineJacobian.preparePoint({})(variables, point), [
      [-2 * r, 2 * r],
      [-2 * r, 0],
    ]);
    compare(
      AutoMovieEngineJacobian.prepareDirection({})(variables, direction),
      [
        [-r, 0],
        [-r, 0],
      ],
    );
    compare(coupledPoint(variables, point), [
      [-r, 2 * r],
      [0, 0],
    ]);
    compare(coupledDirection(variables, direction), [
      [-r / 2, 0],
      [0, 0],
    ]);
  });
});

describe("prepareFitDigitDescent", () => {
  for (const analytic of [false, true])
    test(
      analytic
        ? "probes only the missing column"
        : "probes both numerical columns",
      () => {
        let reads = 0;
        let opening = true;
        const fit = AutoMovieEngineKinematics.prepareFitDigitDescent(2, {
          step: 0.01,
          project: (angles) =>
            angles.map((angle) => Math.max(-30, Math.min(30, angle))),
          read: ([a, b]) => {
            ++reads;
            return {
              primary: [a! - 12, 2 * b! + 16],
              secondary: [],
              jacobianColumns: analytic ? () => [[1, 0], undefined] : undefined,
            };
          },
          tolerance: (_angles, rows) => {
            if (opening) assert.equal(reads, analytic ? 3 : 5);
            opening = false;
            assert.deepEqual(
              rows.map((row) => row.map((x) => Math.round(x * 1e6) / 1e6)),
              [
                [1, 0],
                [0, 2],
              ],
            );
            return 0;
          },
        });
        const [a, b] = fit([0, 0]);
        assert.equal(opening, false);
        assert.ok(Math.abs(a! - 12) <= 0.01);
        assert.ok(Math.abs(b! + 8) <= 0.01);
      },
    );
});
