import type { IAutoMovieCompilerRegistry } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { cubeModel } from "../test/saloonRooms";
import { createSession } from "./createSession";
import type { IServiceHost } from "./IServiceHost";
import type { IServices } from "./IServices";
import type { IPartModelQueries } from "./part-model/IPartModelQueries";
import { productionServices } from "./productionServices";

test.each([0, 1])("non-display part preparation releases the compile record after its last consumer before final trimming", (capacity) => {
  const afterPrepare: { readonly names: readonly string[]; readonly bytes: number }[] = [];
  let compileExecutions: number = 0;
  const services: IServices = {
    ...productionServices,
    parts(registry, host) {
      const wrappedHost: IServiceHost = Object.assign(
        Object.create(host) as IServiceHost,
        {
          openPartModelQueries(targetRegistry: IAutoMovieCompilerRegistry): IPartModelQueries {
            const queries = host.openPartModelQueries(targetRegistry);
            const prepare: IPartModelQueries["prepare"] = (context, key, poseRequest, service) => {
              const result = queries.prepare(context, key, poseRequest, service);
              afterPrepare.push({
                names: [...host.database.store.records.values()].map((record) => record.query.name),
                bytes: host.database.store.bytes,
              });
              return result;
            };
            const wrapped: IPartModelQueries = { ...queries, prepare };
            return wrapped;
          },
        },
      );
      return productionServices.parts(registry, wrappedHost);
    },
  };
  const session = createSession({
    capacity,
    observe({ type, name }) {
      if (type === "execute" && name === "partModel.compile") ++compileExecutions;
    },
  }, services);
  try {
    assert.ok(session.database.submit("", [cubeModel("part", 1)]).success);
    const view = session.open("");
    const request = (display: boolean) => ({
      ports: ["middle"], controls: [],
      model: display
        ? { tables: ["mesh"] as const, sites: [] }
        : { tables: [] as const, sites: [] },
    });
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

    afterPrepare.length = 0;
    compileExecutions = 0;
    const dry = view.parts.prepare("part", request(false));
    assert.ok(dry.success && dry.value !== null);
    assert.equal(afterPrepare.length, 1);
    const dryAfter = afterPrepare[0]!;
    assert.ok(!dryAfter.names.includes("partModel.compile"), JSON.stringify(dryAfter.names));
    assert.equal(compileExecutions, 1);
    const dryAnswer = dry.value.pose({});
    assert.ok(dryAnswer.success);
    assert.deepEqual(dryAnswer, freshPose(false));

    afterPrepare.length = 0;
    compileExecutions = 0;
    assert.deepEqual(dry.value.pose({}), dryAnswer);
    assert.equal(afterPrepare.length, 0);
    assert.equal(compileExecutions, 0);
    dry.value.close();
    const closed = dry.value.pose({});
    assert.ok(!closed.success);
    assert.ok(closed.errors.some((finding) => finding.kind === "stale"));
    assert.equal(session.database.store.records.size, 0);

    afterPrepare.length = 0;
    compileExecutions = 0;
    const shown = view.parts.prepare("part", request(true));
    assert.ok(shown.success && shown.value !== null);
    assert.equal(afterPrepare.length, 1);
    const shownAfter = afterPrepare[0]!;
    assert.ok(shownAfter.names.includes("partModel.compile"), JSON.stringify(shownAfter.names));
    assert.equal(compileExecutions, 1);
    const shownAnswer = shown.value.pose({});
    assert.ok(shownAnswer.success);
    assert.deepEqual(shownAnswer, dryAnswer);
    assert.deepEqual(shownAnswer, freshPose(true));
    shown.value.close();
    assert.equal(session.database.store.records.size, 0);
    assert.equal(session.database.store.bytes, 0);
    assert.ok(session.database.submit("", []).success);
    assert.equal(session.database.store.records.size, 0);
  } finally {
    session.database.close();
  }
});
