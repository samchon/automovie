import type { IAutoMovieResolvedReads, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { liftStage } from "../test/trial/liftStage";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { appendReads } from "./appendReads";
import { findReads } from "./findReads";

test("a column of meetings reads each rig's solid owners once", () => {
  for (const count of [8, 16]) {
    const rig = createBlockRig({ id: "block", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
    const { staging } = stateBodies({
      bodies: [{ rig, id: "left" }, { rig, id: "right" }],
      statements: Array.from({ length: count }, (_, i) => ({
        type: "meeting", id: String(i), during: spanOf(atMoment("start"), atMoment("last")),
        a: { bodies: ["left"], only: [{ body: "left", part: "blockSolid" }] },
        b: { bodies: ["right"], only: [{ body: "right", part: "blockSolid" }] },
        law: { type: "clear", margin: 0.1 },
      })),
    });
    let visits = 0;
    const admitted = staging.bodies[0]!.rig;
    const shared = { ...admitted, links: admitted.links.map((link) => ({
      ...link, get id() { ++visits; return link.id; },
    })) };
    const reads = findReads({ ...staging, bodies: staging.bodies.map((body) => ({ ...body, rig: shared })) });
    assert.deepEqual(reads, findReads(staging));
    assert.equal(reads.statements.at(-1)!.ends.length, 2);
    assert.equal(visits, 1);
  }
});

test("statements laid behind others are listed as if all were read at once", (): void => {
  const plain = liftStage({ way: 0, clear: 0, lands: false });
  const contact = (id: string) => meetAt(id, spanOf(atMoment("lands"), atMoment("end")), {
    type: "offset", from: onBody("ground", "floor"), by: TRIAL_ORIGIN,
  }, onBody("gantry", "face"));
  withTimed({ ...plain, statements: [...plain.statements, contact("one more"), contact("another")] }, ({ staging }): void => {
    const whole: IAutoMovieResolvedReads = findReads(staging);
    for (const added of [0, 1, 2]) {
      const first: IAutoMovieResolvedStaging = { ...staging, statements: staging.statements.slice(0, staging.statements.length - added) };
      const known: IAutoMovieResolvedReads = findReads(first);
      assert.ok(added === 0 || JSON.stringify(known.bodies) !== JSON.stringify(whole.bodies));
      assert.deepEqual(appendReads(staging, known), whole);
    }
  });
});

test("appending many wishes for one joint preserves the other rows of the inverted index", (): void => {
  for (const count of [8, 16]) {
    const { staging } = stateBodies({
      bodies: ["arm", "other"].map((id) => ({ rig: drawChain(id, [{ length: 1 }, { length: 1 }]) })),
      statements: Array.from({ length: count }, (_, i) => goalOnValue({
        id: `turn-${i}`, at: atMoment("last"), body: "arm", of: "joint-2", axis: "turn", value: i, spread: 20,
      })),
    });
    const before = findReads({ ...staging, statements: staging.statements.slice(0, -count) });
    const after = appendReads(staging, before);
    assert.deepEqual(after, findReads(staging));
    assert.equal(after.bodies[1], before.bodies[1]);
    assert.equal(after.bodies[0]!.coordinates[0], before.bodies[0]!.coordinates[0]);
    assert.equal(after.bodies[0]!.coordinates[1]!.length, count);
    assert.equal(appendReads(staging, after), after);
  }
});
