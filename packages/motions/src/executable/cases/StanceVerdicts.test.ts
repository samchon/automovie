import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { StanceVerdicts } from "./StanceVerdicts";

describe("executable stance verdicts", () => {
  /**
   * The stance captures' verdicts: a joint's displayed clinical angles and the
   * included angle at a middle joint via compiler segment tilt.
   *
   * Scenarios:
   *
   * 1. A knee flexed 40 with its other angles unset reads (40, 0, 0), and a hip the
   *    pose omits reads zeros.
   * 2. Included knee angle requests compiler `compareFrames` `tilt` between two
   *    segments both starting at the middle joint (`leftLowerLeg -> leftUpperLeg`
   *    and `leftLowerLeg -> leftFoot`), and `includedRange` requests both extrema.
   */
  test("reads clinical joint angles from retained performance samples and delegates included angles to compiler segment tilt", () => {
    const shown: Pick<IAutoMoviePerformanceReader, "read"> = {
      read: ({ filmSecond }) => ({
        success: true,
        value: {
          filmSecond,
          performers: [
            {
              id: "a",
              placement: null,
              frames: [],
              bones: null,
              polygon: null,
              root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
              motion: {
                pose: {
                  skeleton: "s",
                  root: null,
                  joints: [
                    { bone: "leftLowerLeg", flexion: 40, abduction: null, twist: null },
                  ],
                },
                expression: null,
              },
              clinical: null,
              velocity: null,
              angularVelocity: null,
              surfaces: [],
              bindings: [],
              travel: [],
              limbs: [],
              layers: [],
              coverage: null,
            },
          ],
          shapes: [],
          flights: [],
          inHand: [],
          groupContacts: [],
          effects: [],
        },
      }),
    };
    assert.deepStrictEqual(
      [
        StanceVerdicts.joint(shown, "a", "leftLowerLeg", 1.5),
        StanceVerdicts.joint(shown, "a", "leftUpperLeg", 2),
      ],
      [
        [40, 0, 0],
        [0, 0, 0],
      ],
      "set, unset and omitted",
    );

    const requests: IAutoMovieCompilerMotion.IFrameComparison[] = [];
    const audit: Pick<IAutoMovieCompilerMotion["audit"], "compareFrames"> = {
      compareFrames: (_reader, request) => {
        requests.push(request);
        const value = request.extremum === "minimum" ? 88 : request.extremum === "maximum" ? 92 : 90;
        return { success: true, value: { value, filmSecond: 0 } };
      },
    };
    const motion = { audit };
    const reader = shown as IAutoMoviePerformanceReader;
    const angle = StanceVerdicts.included(
      { motion, reader },
      "a",
      "leftUpperLeg",
      "leftLowerLeg",
      "leftFoot",
      { filmSecond: 0 },
    );
    assert.ok(nclose(angle, 90, 1e-9), "the right angle at the knee");
    assert.deepStrictEqual(requests[0], {
      first: { type: "segment", performer: "a", bones: ["leftLowerLeg", "leftUpperLeg"] },
      second: { type: "segment", performer: "a", bones: ["leftLowerLeg", "leftFoot"] },
      measure: "tilt",
      at: { filmSecond: 0 },
    });

    const sampling: IAutoMovieCompilerMotion.ISampling = {
      interval: { start: 1, end: 2.5 },
      rate: { numerator: 24, denominator: 1 },
    };
    const range = StanceVerdicts.includedRange(
      { motion, reader },
      "a",
      "leftUpperLeg",
      "leftLowerLeg",
      "leftFoot",
      sampling,
    );
    assert.ok(nclose(range.min.value, 88, 1e-9));
    assert.ok(nclose(range.max.value, 92, 1e-9));
    assert.equal(requests[1]?.extremum, "minimum");
    assert.equal(requests[2]?.extremum, "maximum");
  });
});
