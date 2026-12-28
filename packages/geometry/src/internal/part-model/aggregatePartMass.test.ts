import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ModelIssues } from "../model-runtime/ModelIssues";
import { identity } from "../rigid-transforms/transform/identity";
import type { IPartMassContribution } from "./IPartMassContribution";
import { aggregatePartMass } from "./aggregatePartMass";

describe("aggregatePartMass", () => {
  test("caches link frame inversion once per unique link across many parts with equal mass properties", () => {
    let translationReads: number = 0;
    const armRaw: IAutoMovieTransform = {
      translation: { x: 0.4, y: 0.2, z: -0.1 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const rootRaw: IAutoMovieTransform = identity();
    const wrapFrame = (frame: IAutoMovieTransform): IAutoMovieTransform =>
      new Proxy(frame, {
        get(target, prop, receiver) {
          if (prop === "translation") translationReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      });

    const contributions: IPartMassContribution[] = [];
    for (let i: number = 0; i < 16; ++i) {
      contributions.push({
        partId: `root-${i}`,
        link: "root",
        mass: 0.5,
        centerOfMass: { x: i * 0.1, y: 0, z: 0 },
        inertia: { x: 1e-3, y: 1e-3, z: 1e-3 },
        inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
        path: ["root", i],
      });
      contributions.push({
        partId: `arm-${i}`,
        link: "arm",
        mass: 0.25,
        centerOfMass: { x: 0.4, y: 0.2 + i * 0.05, z: -0.1 },
        inertia: { x: 5e-4, y: 5e-4, z: 5e-4 },
        inertiaRotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        path: ["arm", i],
      });
    }

    const plainFrames: Map<string, IAutoMovieTransform> = new Map([
      ["root", rootRaw],
      ["arm", armRaw],
    ]);
    const trackedFrames: Map<string, IAutoMovieTransform> = new Map([
      ["root", wrapFrame(rootRaw)],
      ["arm", wrapFrame(armRaw)],
    ]);

    const issuesA: ModelIssues = new ModelIssues();
    const issuesB: ModelIssues = new ModelIssues();
    const expected = aggregatePartMass(contributions, plainFrames, issuesA);
    const actual = aggregatePartMass(contributions, trackedFrames, issuesB);
    assert.deepEqual(issuesB.errors, []);
    assert.deepEqual(actual, expected);
    assert.ok(actual.properties !== null);
    assert.ok(Math.abs(actual.properties.mass - 12) < 1e-12);
    assert.ok(Math.abs(actual.linkProperties["root"]!.mass - 8) < 1e-12);
    assert.ok(Math.abs(actual.linkProperties["arm"]!.mass - 4) < 1e-12);

    // Work-count guard (NM47): 32 contributions across 2 unique links invert each linkFrame once (<= 2 reads, not 32).
    assert.ok(
      translationReads <= 2,
      `expected <= 2 linkFrame translation reads across 32 parts on 2 links, got ${translationReads}`,
    );
  });
});
