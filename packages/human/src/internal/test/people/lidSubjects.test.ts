import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanCaptureSkinHost } from "../../../executable/capture/IHumanCaptureSkinHost";
import type { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { drawHumanLids } from "../../profile-loft/face/drawHumanLids";
import { layHumanFace } from "../../profile-loft/face/layHumanFace";
import { layHumanTestNeck } from "../skin-rig/layHumanTestNeck";
import { subjects } from "./lidSubjects";

test("the matched adult crease depths reach both drawn lids through separate blink requests", async () => {
  const requests: { identity: string; spec: AutoMovieHumanPreparedSkin.IPrepareSpec }[] = [];
  const host: IHumanCaptureSkinHost = {
    location: { hostname: "127.0.0.1" },
    async fetch(_url, init) {
      if (init?.method !== "POST") return new Response(null, { status: 204 });
      assert.ok(typeof init.body === "string");
      requests.push(JSON.parse(init.body));
      throw new Error("captured blink request");
    },
  };
  const offered = subjects.onPage(host);
  assert.equal(Object.keys(offered).length, 12);
  for (const sex of ["female", "male"]) {
    const samples = [];
    for (const [fold, depth] of [["none", 0], ["faint", 1e-6], ["full", 1.5]] as const) {
      const name = `${sex[0]}-crease-${fold}`;
      assert.ok(offered[`${name}.shape.head`]);
      await assert.rejects(offered[`${name}@lash-matrix`]!.create(), /captured blink request/u);
      const { parameters, revision } = requests.at(-1)!.spec;
      assert.equal(revision, `${sex[0]}-average`);
      const measures = humanBodyAnatomyResolve(parameters);
      assert.equal(measures.sex, sex);
      const identity = humanHeadAnatomyResolve(parameters, measures);
      const joints = humanCanonicalJointsOf(parameters);
      const { head, lids } = layHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
      const expected = {
        palpebralFissureLength: 30, palpebralFissureHeight: 11,
        canthalTilt: 0, creaseHeight: 11, creaseDepth: depth,
      };
      assert.deepEqual(identity.face.eyePair, { left: expected, right: expected });
      const lid = lids[0];
      assert.deepEqual(lid.crease, { depth, height: depth ? 11 : 0 });
      const ring = drawHumanLids(head, lid);
      if (lids[1]) assert.deepEqual(drawHumanLids(head, lids[1]), ring);
      samples.push({ ring, width: lid.breadth(0, 1) });
    }
    const [plain, faint, full] = samples;
    // A tenth of a lid cell is the emergence allowance at the common skin.
    const limit = plain!.ring.detail / 10;
    assert.ok(Math.abs(faint!.width - plain!.width) < limit);
    assert.equal(faint!.ring.rows.length, plain!.ring.rows.length);
    for (const [i, row] of plain!.ring.rows.entries()) {
      assert.equal(faint!.ring.rows[i]!.length, row.length);
      for (const [j, [x, y, z]] of row.entries()) {
        const [a, b, c] = faint!.ring.rows[i]![j]!;
        assert.ok(Math.hypot(x - a, y - b, z - c) < limit);
      }
    }
    assert.ok(full!.width > plain!.width);
    assert.notDeepEqual(full!.ring, plain!.ring);
  }
  assert.equal(requests.length, 6);
  assert.equal(new Set(requests.map(({ identity }) => identity)).size, 6);
});
