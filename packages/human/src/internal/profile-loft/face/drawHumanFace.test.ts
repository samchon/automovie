import assert from "node:assert/strict";

import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../../index";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { drawHumanFace } from "./drawHumanFace";

test.each(["smallWoman", "largeMan"] as const)("external ear profiles draw both sides and share each section once on %s", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const head = humanHeadAnatomyResolve(params, measures);
  const neck = layHumanTestNeck(joints, measures, head);
  const baseline = drawHumanFace(joints, measures, head, neck, []);
  const calls: string[] = [];
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  let traced: number = 0;
  const studio: IAutoMovieHumanPartFactories.IEar = {
    revision: "one", outline: false,
    prepare({ anatomical, side, measurements, tragion, skull, accuracyMm, report }) {
      calls.push(side);
      assert.deepEqual(measurements, head.earPair[side]);
      assert.deepEqual(tragion, baseline.landmarks.tragion);
      const skullAtEar: number = skull(tragion[1], tragion[2]);
      assert.ok(skullAtEar > 0);
      assert.equal(skull(tragion[1], tragion[2]), skullAtEar);
      assert.equal(accuracyMm, 0.25);
      const plate = anatomical();
      if (side === "left") return plate;
      report({ node: "ear", contract: "rim", detail: "The helix is narrower." });
      return {
        ...plate, helix: plate.helix / 2,
        furrow(turn) {
          ++traced;
          return plate.furrow(turn);
        },
      };
    },
  };
  const selection = { factory: "studio", revision: studio.revision };
  const result = drawHumanFace(joints, measures, head, neck, notes, undefined,
    { left: selection, right: selection }, { ears: { studio } }, 0.00025);
  assert.deepEqual(calls, ["left", "right"]);
  assert.deepEqual(result.landmarks, baseline.landmarks);
  assert.deepEqual(Object.keys(result.sketches), [
    "head", "ear", "earHollow", "ear.right", "earHollow.right", "lids", "globe",
    "nose", "noseWing", "columella", "nostril", "lips", "lipSlit",
  ]);
  assert.deepEqual(notes.filter((note) => note.contract === "rim").map((note) => note.node), ["ear.right"]);
  for (const [id, sketch] of Object.entries(baseline.sketches))
    assert.deepEqual(result.sketches[id], sketch);
  assert.notDeepEqual(result.sketches["ear.right"], baseline.sketches.ear);
  assert.equal(traced, result.sketches["ear.right"]!.rows[0]!.length);
  assert.equal(traced, result.sketches["earHollow.right"]!.rows[0]!.length);
});
