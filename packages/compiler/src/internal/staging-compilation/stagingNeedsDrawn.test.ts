import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createBarrierStaging } from "../test/createBarrierStaging";
import { atMoment } from "../test/trial/atMoment";
import { spanOf } from "../test/trial/spanOf";
import { drawnBodies } from "./drawnBodies";
import { stagingNeedsDrawn } from "./stagingNeedsDrawn";

test("the drawn surface is read where a distance is kept to it, however deep the statement stands", (): void => {
  const plain: IAutoMovieStaging = createBarrierStaging();
  assert.equal(stagingNeedsDrawn(plain), false);
  assert.equal(stagingNeedsDrawn({ ...plain, clearance: { margin: 0.01 } }), true);
  const meeting = (type: "clear" | "solid"): IAutoMovieStagingStatement => ({
    type: "meeting", id: "apart", during: spanOf(atMoment("closed")), a: { bodies: ["ball"] }, b: { bodies: ["barrier"] }, law: { type },
  });
  const places: readonly ((one: IAutoMovieStagingStatement) => IAutoMovieStagingStatement)[] = [
    (one) => one,
    (one) => ({ type: "group", id: "within", statements: [one] }),
    (one) => ({ type: "choice", id: "within", at: atMoment("open"), groups: [{ id: "first", statements: [] }, { id: "second", statements: [one] }] }),
    (one) => ({
      type: "cycle", id: "within", from: atMoment("closed"), period: { least: 1, most: 1 },
      until: { type: "moment", at: atMoment("open"), pass: "finished" }, members: [{ phase: 0, statements: [one] }],
    }),
  ];
  for (const place of places) {
    const statement = place(meeting("clear"));
    assert.deepEqual(drawnBodies({ ...plain, statements: [statement] }), new Set(["ball", "barrier"]));
  }
  assert.equal(drawnBodies({ ...plain, statements: [{
    type: "meeting", id: "apart", during: spanOf(atMoment("closed")),
    a: { bodies: ["ball"] }, b: { bodies: [] }, law: { type: "clear" },
  }] }), null);
  // Two solids meet by their own surfaces, so that law reads nothing drawn.
  for (const law of ["clear", "solid"] as const)
    assert.deepEqual(places.map((place) => stagingNeedsDrawn({ ...plain, statements: [...plain.statements, place(meeting(law))] })), places.map(() => law === "clear"));
});
