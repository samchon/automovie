import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateCapsule } from "./validateCapsule";

const bones: ReadonlySet<AutoMovieHumanoidBone> = new Set(["hips", "spine", "chest"]);
const reachable: readonly AutoMovieHumanoidBone[] = ["hips", "spine"];

describe("validateCapsule", (): void => {
  test("admits two distinct reachable bones with a positive radius", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    assert.equal(validateCapsule({ from: "hips", to: "spine", radius: 0.1 }, "$c", bones, reachable, collector), true);
    assert.deepEqual(collector.items, []);
  });

  test("reports an absent and an unreachable endpoint at their own fields", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    assert.equal(validateCapsule({ from: "head", to: "chest", radius: 0.1 }, "$c", bones, reachable, collector), false);
    assert.deepEqual(collector.items.map(({ kind, path, value }) => [kind, path, value]), [
      ["type", "$c.from", "head"],
      ["type", "$c.to", "chest"],
    ]);
  });

  test("reports equal endpoints and a non-positive radius", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    assert.equal(validateCapsule({ from: "hips", to: "hips", radius: 0 }, "$c", bones, reachable, collector), false);
    assert.deepEqual(collector.items.map(({ kind, path }) => [kind, path]), [
      ["type", "$c"],
      ["range", "$c.radius"],
    ]);
  });
});
