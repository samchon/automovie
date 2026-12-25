import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsMotionAddition } from "./AutoMovieKinematicsMotionAddition";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

const constantCurve = (
  kind: IAutoMovieStagedCurve["kind"],
  values: readonly number[],
  end: number,
): IAutoMovieStagedCurve => ({
  kind,
  width: values.length as IAutoMovieStagedCurve["width"],
  times: Float64Array.of(0, end),
  coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
});

describe("AutoMovieKinematicsMotionAddition.tolerate", (): void => {
  test("computes factor tolerance inversely proportional to addition amplitude and returns empty when no addition follows a measure", (): void => {
    for (const scale of [0.1, 10]) {
      const rig: IAutoMovieRig = {
        type: "rig",
        id: `slider-${scale}`,
        links: [
          { id: "base", mass: null, solids: [] },
          { id: "head", mass: null, solids: [] },
        ],
        joints: [{
          id: "j",
          parent: "base",
          child: "head",
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: {
            type: "axes",
            axes: [{ id: "slide", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -10 * scale, most: 10 * scale }, rest: 0 }],
          },
        }],
      };
      const declared: IAutoMovieStaging = {
        type: "staging",
        id: `tol-${scale}`,
        tolerance: { distance: 1e-3 * scale, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [{ id: "bot", rig, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 2 } },
          {
            type: "addition",
            id: "plain-wave",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
            on: [{ type: "coordinate", coordinate: { body: "bot", of: "j", axis: "slide" }, factor: 2 * scale }],
            law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] },
            ramp: 0,
          },
          {
            type: "addition",
            id: "followed-wave",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
            on: [{ type: "coordinate", coordinate: { body: "bot", of: "j", axis: "slide" }, factor: 2 * scale }],
            law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] },
            ramp: 0,
            follows: {
              measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "bot" } },
              factors: [{ at: 0, factor: 0 }, { at: scale, factor: 1 }],
            },
          },
        ],
      };
      const staging = acceptStaged(readStaged(declared));
      const seconds = Float64Array.from(staging.moments, (m, i) => (i === 0 ? 0 : m.second ?? 2));
      const schedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0,
        interval: { start: 0, end: 2 },
        holder: -1,
        place: constantCurve("place", [0, 0, 0], 2),
        attitude: constantCurve("attitude", [0, 0, 0, 1], 2),
        coordinates: [null],
        still: Float64Array.of(0),
      }];
      const plainIdx = staging.statements.findIndex((s) => s.address.path[0] === "plain-wave");
      const followedIdx = staging.statements.findIndex((s) => s.address.path[0] === "followed-wave");
      assert.deepEqual(
        AutoMovieKinematicsMotionAddition.tolerate({
          staging,
          schedule,
          pieces,
          additions: Int32Array.of(plainIdx),
          tolerance: declared.tolerance,
        }),
        [],
      );
      const result = AutoMovieKinematicsMotionAddition.tolerate({
        staging,
        schedule,
        pieces,
        additions: Int32Array.of(followedIdx),
        tolerance: declared.tolerance,
      });
      assert.equal(result.length, 1);
      assert.equal(result[0]!.addition, followedIdx);
      // Tolerance (1e-3 * scale) / amplitude (2 * scale) = 5e-4, independent of spatial scale.
      assert.ok(result[0]!.factor > 0 && result[0]!.factor < 1e-2);
      assert.ok(Math.abs(result[0]!.factor - 5e-4) < 2e-4);
    }
  });
});
