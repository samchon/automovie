import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { cubeModel } from "../test/saloonRooms";
import { createSession } from "./createSession";
import { productionServices } from "./productionServices";

test.each([0, 1])("non-display part preparation releases intermediates under storage pressure while display repeats keep exact answers", (capacity) => {
  const samples: { readonly records: number; readonly bytes: number }[] = [];
  let session: ReturnType<typeof createSession>;
  const sample = (): void => {
    samples.push({
      records: session.database.store.records.size,
      bytes: session.database.store.bytes,
    });
  };
  session = createSession({
    capacity,
    observe(event, onComplete) {
      if (event.type === "execute" || event.type === "service") {
        sample();
        onComplete?.(() => sample());
      }
    },
  }, productionServices);
  try {
    assert.ok(session.database.submit("", [cubeModel("part", 1)]).success);
    const view = session.open("");
    const request = (display: boolean) => ({
      ports: ["middle"], controls: [],
      model: display
        ? { tables: ["mesh"] as const, sites: [] }
        : { tables: [] as const, sites: [] },
    });
    const prepare = (display: boolean) => {
      samples.length = 0;
      const result = view.parts.prepare("part", request(display));
      assert.ok(result.success && result.value !== null);
      const afterRequest = {
        records: session.database.store.records.size,
        bytes: session.database.store.bytes,
      };
      const peak = {
        records: Math.max(0, ...samples.map((one) => one.records)),
        bytes: Math.max(0, ...samples.map((one) => one.bytes)),
      };
      return { result, afterRequest, peak };
    };
    const freshPose = (display: boolean) => {
      using cold = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(cold.parts.replace([cubeModel("part", 1)]).success);
      const prepared = cold.parts.prepare("part", request(display));
      assert.ok(prepared.success && prepared.value !== null);
      try {
        return prepared.value.pose({});
      } finally {
        prepared.value.close();
      }
    };
    const dry = prepare(false);
    const dryAnswer = dry.result.value!.pose({});
    assert.ok(dryAnswer.success);
    assert.deepEqual(dryAnswer, freshPose(false));
    assert.deepEqual(dryAnswer.errors, freshPose(false).errors);
    assert.ok(dry.peak.records > 0);
    assert.ok(dry.peak.bytes > 0);
    assert.ok(dry.afterRequest.records <= dry.peak.records);
    assert.ok(dry.afterRequest.bytes <= dry.peak.bytes);
    if (capacity === 0) {
      assert.equal(dry.afterRequest.records, 0);
      assert.equal(dry.afterRequest.bytes, 0);
      assert.ok(dry.peak.records > dry.afterRequest.records);
      assert.ok(dry.peak.bytes > dry.afterRequest.bytes);
    }
    const beforeRepeat = {
      records: session.database.store.records.size,
      bytes: session.database.store.bytes,
    };
    assert.deepEqual(dry.result.value!.pose({}), dryAnswer);
    assert.deepEqual(dry.result.value!.pose({}), dryAnswer);
    assert.deepEqual({
      records: session.database.store.records.size,
      bytes: session.database.store.bytes,
    }, beforeRepeat);
    dry.result.value!.close();

    const shown = prepare(true);
    const shownAnswer = shown.result.value!.pose({});
    assert.ok(shownAnswer.success);
    assert.deepEqual(shownAnswer, dryAnswer);
    assert.deepEqual(shownAnswer, freshPose(true));
    assert.ok(shown.peak.records >= dry.peak.records);
    assert.ok(shown.peak.bytes >= dry.peak.bytes);
    assert.ok(shown.peak.records > 0);
    shown.result.value!.close();
    assert.ok(session.database.submit("", []).success);
    if (capacity === 0) {
      assert.equal(session.database.store.records.size, 0);
      assert.equal(session.database.store.bytes, 0);
    }
  } finally {
    session.database.close();
  }
});
