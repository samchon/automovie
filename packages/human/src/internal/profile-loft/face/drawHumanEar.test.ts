import assert from "node:assert/strict";

import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters, type IAutoMovieHumanPartFactories } from "../../../index";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_EAR_FACTORIES } from "./HUMAN_EAR_FACTORIES";
import { drawHumanFace } from "./drawHumanFace";

test.each(["smallWoman", "largeMan"] as const)("the ear and hollow retain every outline knot on %s", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const body = humanBodyAnatomyResolve(params);
  const head = humanHeadAnatomyResolve(params, body);
  const joints = humanCanonicalJointsOf(params);
  const baseline = drawHumanFace(joints, body, head, []);
  const sample = (reach: readonly number[]) => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const turns: number[] = [];
    const outline = HUMAN_EAR_FACTORIES.outline!;
    const inspect: IAutoMovieHumanPartFactories.IEar = {
      ...outline,
      prepare(input) {
        const ear = outline.prepare(input);
        return {
          ...ear,
          furrow(turn) {
            turns.push(turn);
            return ear.furrow(turn);
          },
        };
      },
    };
    const right = { factory: "inspect", revision: inspect.revision, reach };
    const parts = { ears: { right } };
    const factories = { ears: { inspect } };
    const author = AutoMovieHumanParameters.admit({ ...params, design: { parts } }, factories);
    assert.ok(author.success);
    const restored = AutoMovieHumanParameters.restore(author.value.identity, factories);
    assert.ok(restored.success);
    assert.deepEqual(restored.value.parameters.design?.parts, parts);
    const result = drawHumanFace(joints, body, head, notes, undefined, parts.ears, factories);
    assert.deepEqual(result.landmarks, baseline.landmarks);
    const ordered = [...new Set([72, reach.length].flatMap((n) =>
      Array.from({ length: n }, (_, i) => i / n)))].sort((a, b) => a - b);
    assert.deepEqual(turns, ordered);
    for (const id of ["ear", "earHollow"]) {
      assert.deepEqual(result.sketches[id], baseline.sketches[id]);
      for (const row of result.sketches[id + ".right"]!.rows) {
        assert.equal(row.length, ordered.length);
        for (const point of row)
          for (const coordinate of point) assert.ok(Math.abs(coordinate) < Infinity);
      }
    }
    return { sketches: result.sketches, notes };
  };
  const ring = Array<number>(241).fill(1);
  const uniform = sample(ring);
  for (const radius of [0.5, 2]) {
    const reach = ring.slice();
    reach[1] = radius;
    const changed = sample(reach);
    assert.notDeepEqual(changed.sketches["ear.right"], uniform.sketches["ear.right"]);
    assert.notDeepEqual(changed.sketches["earHollow.right"], uniform.sketches["earHollow.right"]);
  }
  const missed = sample([1, 0.01, 1, 1]);
  const findings = missed.notes.filter((note) => note.contract === "outline outside the concha");
  assert.equal(findings.length, 1);
  assert.equal(findings[0]!.node, "ear.right");
  assert.match(findings[0]!.detail, /mm/);
});
