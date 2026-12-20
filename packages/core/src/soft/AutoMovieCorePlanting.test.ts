import { AutoMovieCorePlanting } from "./AutoMovieCorePlanting";
import { nclose, qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePruningEnvelope,
  IAutoMovieVector3,
} from "@automovie/interface";

describe("AutoMovieCorePlanting", (): void => {
  test("plantingContainsPoint tests a point against a pruning envelope", (): void => {
    assert.equal(
      AutoMovieCorePlanting.plantingContainsPoint(
        { kind: "none" },
        { x: 100, y: 100, z: 100 },
      ),
      true,
      "no envelope",
    );
    const box: IAutoMoviePruningEnvelope = {
      kind: "box",
      min: { x: 0, y: 0, z: 0 },
      max: { x: 1, y: 1, z: 1 },
    };
    assert.equal(
      AutoMovieCorePlanting.plantingContainsPoint(box, { x: 1, y: 1, z: 1 }) &&
        !AutoMovieCorePlanting.plantingContainsPoint(box, { x: 1.5, y: 0.5, z: 0.5 }),
      true,
      "the closed box",
    );
    const sphere: IAutoMoviePruningEnvelope = {
      kind: "sphere",
      center: { x: 0, y: 0, z: 0 },
      radius: 1,
    };
    assert.equal(
      AutoMovieCorePlanting.plantingContainsPoint(sphere, { x: 0.6, y: 0.8, z: 0 }) &&
        !AutoMovieCorePlanting.plantingContainsPoint(sphere, { x: 1, y: 1, z: 0 }),
      true,
      "the closed sphere",
    );
  });

  test("finds where a unit ray leaves the pruning envelope", (): void => {
    const box: IAutoMoviePruningEnvelope = {
      kind: "box",
      min: { x: 0, y: 0, z: 0 },
      max: { x: 1, y: 1, z: 1 },
    };
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    assert.equal(
      nclose(
        AutoMovieCorePlanting.plantingPruningDistance(box, { x: 0.5, y: 0.2, z: 0.5 }, up, 2) ?? -1,
        0.8,
        1e-15,
      ),
      true,
      "the box exit",
    );
    const sphere: IAutoMoviePruningEnvelope = {
      kind: "sphere",
      center: { x: 0, y: 0, z: 0 },
      radius: 1,
    };
    assert.deepEqual(
      AutoMovieCorePlanting.plantingPruningDistance(
        sphere,
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        2,
      ),
      1,
      "the sphere exit",
    );
    assert.deepEqual(
      AutoMovieCorePlanting.plantingPruningDistance(
        box,
        { x: 0.5, y: 0.2, z: 0.5 },
        up,
        0.5,
      ),
      null,
      "a segment ending inside",
    );
    assert.deepEqual(
      AutoMovieCorePlanting.plantingPruningDistance(
        { kind: "none" },
        { x: 0, y: 0, z: 0 },
        up,
        2,
      ),
      null,
      "no envelope",
    );
  });

  test("plantingYaw turns a sample by the rational circle and blends from identity by amount", (): void => {
    // Sample 1/4 doubles to t = 1/2: (1 - t^2, 2t) / (1 + t^2) = (0.6, 0.8).
    assert.equal(
      qclose(
        AutoMovieCorePlanting.plantingYaw(0.37, 0),
        { x: 0, y: 0, z: 0, w: 1 },
        1e-15,
      ),
      true,
      "no jitter",
    );
    assert.equal(
      qclose(
        AutoMovieCorePlanting.plantingYaw(0.25, 1),
        { x: 0, y: 0.8, z: 0, w: 0.6 },
        1e-15,
      ),
      true,
      "the rational circle at t = 1/2",
    );
    assert.equal(
      qclose(
        AutoMovieCorePlanting.plantingYaw(0, 1),
        { x: 0, y: 0, z: 0, w: 1 },
        1e-15,
      ),
      true,
      "the zero sample",
    );
  });
});
