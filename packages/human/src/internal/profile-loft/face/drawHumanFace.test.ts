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
    "head", "ear", "earHollow", "concha", "helix", "helixGroove", "conchaBack", "earCanal",
    "ear.right", "earHollow.right", "concha.right", "helix.right", "helixGroove.right", "conchaBack.right", "earCanal.right",
    "lids", "globe", "nose", "noseTip", "columella", "noseWing", "noseRim", "nostril", "lips", "lipSlit",
  ]);
  assert.deepEqual(notes.filter((note) => note.contract === "rim").map((note) => note.node), ["ear.right"]);
  for (const [id, sketch] of Object.entries(baseline.sketches))
    assert.deepEqual(result.sketches[id], sketch);
  assert.notDeepEqual(result.sketches["ear.right"], baseline.sketches.ear);
  assert.notDeepEqual(result.sketches["helix.right"], baseline.sketches.helix);
  assert.notDeepEqual(result.sketches["helixGroove.right"]!.rows, baseline.sketches.helixGroove!.rows);
  assert.notDeepEqual(result.sketches["conchaBack.right"], baseline.sketches.conchaBack);
  assert.deepEqual(result.sketches["earCanal.right"]!.rows, baseline.sketches.earCanal!.rows);
  assert.equal(traced, result.sketches["ear.right"]!.rows[0]!.length);
  assert.equal(traced, result.sketches["earHollow.right"]!.rows[0]!.length);
  const failed: IAutoMovieConstructionDiagnostic[] = [];
  const single = drawHumanFace(joints, measures, head, neck, failed, undefined,
    { left: selection, right: selection }, { ears: { studio: {
      ...studio,
      prepare(input) {
        if (input.side === "right") return studio.prepare(input);
        throw new RangeError("Missing pinna section.");
      },
    } } }, 0.00025);
  assert.deepEqual(single.sketches, result.sketches);
  assert.deepEqual(failed.filter(({ node }) => node.startsWith("ear")).map(({ node, contract }) => [node, contract]),
    [["ear", "requested ear profile"], ...notes.filter(({ node }) => node.startsWith("ear")).map(({ node, contract }) => [node, contract])]);
  assert.match(failed.find(({ contract }) => contract === "requested ear profile")!.detail, /studio@one.*Missing pinna section/);
  const altered: IAutoMovieConstructionDiagnostic[] = [];
  const restored = drawHumanFace(joints, measures, head, neck, altered, undefined,
    { left: selection, right: selection }, { ears: { studio: {
      ...studio,
      prepare(input) {
        if (input.side === "right") return studio.prepare(input);
        const plate = input.anatomical();
        assert.equal(plate, input.anatomical());
        Object.assign(plate.middle, { 0: Number.NaN });
        Object.assign(plate, { helix: Number.NaN });
        return plate;
      },
    } } }, 0.00025);
  assert.deepEqual(restored.sketches, result.sketches);
  assert.deepEqual(altered.map(({ node, contract }) => [node, contract]), failed.map(({ node, contract }) => [node, contract]));
  assert.match(altered.find(({ contract }) => contract === "requested ear profile")!.detail, /studio@one.*positive breadth/u);
  const delayed: IAutoMovieConstructionDiagnostic[] = [];
  let tracedUntil = 0;
  const sampled = drawHumanFace(joints, measures, head, neck, delayed, undefined,
    { left: selection, right: selection }, { ears: { studio: {
      ...studio,
      prepare(input) {
        if (input.side === "right") return studio.prepare(input);
        const plain = input.anatomical();
        return {
          ...plain,
          furrow(turn) {
            if (++tracedUntil === 3) throw new RangeError("Incomplete scapha.");
            return plain.furrow(turn);
          },
        };
      },
    } } }, 0.00025);
  assert.equal(tracedUntil, 3);
  assert.deepEqual(sampled.sketches, result.sketches);
  assert.deepEqual(delayed.map(({ node, contract }) => [node, contract]), failed.map(({ node, contract }) => [node, contract]));
  assert.match(delayed.find(({ contract }) => contract === "requested ear profile")!.detail, /studio@one.*Incomplete scapha/);
});
