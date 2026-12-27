import type { IAutoMovieResolvedStaging, IAutoMovieResolvedStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { prepareCheck } from "./prepareCheck";

test("who holds each body is read once for all looks, and not before anybody asks", (): void => {
  const rests = meetAt("rests", spanOf(atMoment("begin"), atMoment("end")), onBody("cart", "top"), onBody("crate", "under"));
  withTimed(createDrive([rests]), (timed) => {
    // Only who asks for the holders reads which side of a relation leads.
    let leads: number = 0;
    const staging: IAutoMovieResolvedStaging = {
      ...timed.staging,
      statements: timed.staging.statements.map((one): IAutoMovieResolvedStatement => {
        const { statement } = one;
        return statement.type !== "relation" ? one : {
          ...one,
          statement: { ...statement, get lead() { ++leads; return statement.lead; } } as typeof statement,
        };
      }),
    };
    AutoMovieKinematicsHolderReading.read({ staging, schedule: timed.schedule });
    const once: number = leads;
    assert.ok(once > 0);

    leads = 0;
    const prepared = prepareCheck({ ...timed, staging });
    assert.equal(leads, 0);
    const { holders } = prepared.graph();
    const held = prepared.holders();
    assert.equal(prepared.graph().holders, holders);
    assert.equal(prepared.holders(), held);
    assert.equal(leads, once);
    // The crate has the relation that holds it.
    assert.ok(held.success && held.value.some(({ body, relations }) => body === 1 && relations.length === 1));
  });
});
