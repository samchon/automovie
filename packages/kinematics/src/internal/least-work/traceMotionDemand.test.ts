import assert from "node:assert/strict";
import { test } from "vitest";

import { findReads } from "../staging-reading/findReads";
import { CLOTHED_RIG } from "../test/CLOTHED_RIG";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { drawChain } from "../test/drawChain";
import { relateBodies } from "../test/relateBodies";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { traceMotionDemand } from "./traceMotionDemand";

test("a fitted sheet needs both moments and the motion of its carrier through release", () => {
  // Independent instants have no duration edges from the body's lifetime.
  const { staging } = relateBodies({
    bodies: [{ rig: CLOTHED_RIG }, { rig: drawChain("carrier", [{ length: 1 }]) }],
    instants: { fit: 0.25, free: 0.75 }, end: 1, relations: [],
  });
  const fit = 0;
  const free = 1;
  const fitting = {
    part: 0, layer: "linen", carrier: 1,
    from: staging.statements[fit]!.from, to: staging.statements[free]!.from,
  };
  const outputs = [{ body: 0, links: Int32Array.of(0), channels: new Int32Array(), from: 0, to: 1 }];
  const trace = (selected: boolean) => {
    const source = {
      ...staging,
      bodies: staging.bodies.map((one, body) => body === 0 && selected ? { ...one, fittings: [fitting] } : one),
    };
    return traceMotionDemand({ staging: source, reads: findReads(source), outputs });
  };
  const fitted = trace(true);
  const plain = trace(false);
  for (const number of [fit, free]) {
    assert.ok(fitted.statements.includes(number));
    assert.ok(plain.unread.includes(number), JSON.stringify({ number, plain }));
  }
  assert.ok(fitted.unknowns.some(({ unknown, from, to }) =>
    unknown.body === 1 && unknown.root && unknown.coordinates.includes(0) && from === 0 && to === 1));
  assert.ok(plain.unknowns.every(({ unknown }) => unknown.body === 0));
});

test("one demand crosses a shared tie once and reaches no independent or removed member", (): void => {
  for (const count of [8, 16]) {
    const { staging } = stateBodies({
      bodies: [{ rig: drawChain("arm", Array.from({ length: count + 1 }, () => ({ length: 0.1 }))) }],
      statements: [],
    });
    const reads = findReads(staging);
    const outputs = [{ body: 0, links: Int32Array.of(1), channels: new Int32Array(), from: 0, to: 1 }];
    let visits = 0;
    class Row extends Int32Array {
      public override [Symbol.iterator](): ReturnType<Int32Array[typeof Symbol.iterator]> {
        ++visits;
        return super[Symbol.iterator]();
      }
    }
    const row = new Row(Array.from({ length: count }, (_, i) => i + 1));
    const tie = { by: "coupling" as const, moves: true, reads: row, unknowns: row };
    const tied = traceMotionDemand({ staging, reads: { ...reads, ties: [tie] }, outputs });
    assert.equal(visits, 2, "one walk for incidence and one for the requested interval");
    assert.deepEqual(tied.unknowns.map(({ unknown }) => [...unknown.coordinates]), [Array.from({ length: count }, (_, i) => i)]);
    const apart = traceMotionDemand({ staging, reads, outputs });
    assert.deepEqual(apart.unknowns.map(({ unknown }) => [...unknown.coordinates]), [[0]]);
    const empty = traceMotionDemand({ staging, reads: { ...reads, ties: [tie] }, outputs: [] });
    assert.equal(visits, 2, "empty demand never visits any tie");
    assert.deepEqual(empty.unknowns, []);
  }
});

test("contact-sampling reports seed relation and body demand even when outputs are empty", (): void => {
  const { staging } = stateBodies({
    bodies: [
      { id: "deck", fixed: true, rig: GROUND_RIG },
      { id: "box", rig: drawChain("box", [{ length: 0.5 }]) },
    ],
    statements: [
      {
        type: "relation",
        id: "slide",
        meet: "surfaces",
        during: spanOf(atMoment("start")),
        a: onBody("deck", "top"),
        b: onBody("box", "tip"),
      },
    ],
  });
  const reads = findReads(staging);
  const relationIndex = staging.statements.findIndex((s) => s.statement.type === "relation");
  assert.ok(relationIndex >= 0);

  // Control without contact-sampling report: empty outputs demand neither statement nor body.
  const withoutReport = traceMotionDemand({ staging, reads, outputs: [] });
  assert.deepEqual([...withoutReport.statements], []);
  assert.deepEqual(withoutReport.unknowns, []);

  // With contact-sampling report: relation statement and its moving box root are demanded.
  const withReport = traceMotionDemand({
    staging: {
      ...staging,
      staging: {
        ...staging.staging,
        report: [{ type: "contact-sampling", statement: relationIndex, seconds: [0, 1], maxDistance: 0.75 }],
      },
    },
    reads,
    outputs: [],
  });
  assert.ok(withReport.statements.includes(relationIndex), "contact-sampling report must seed its relation");
  assert.ok(
    withReport.unknowns.some(({ unknown }) => unknown.body === 1 && unknown.root),
    "contact-sampling report must demand the moving body root",
  );
});
