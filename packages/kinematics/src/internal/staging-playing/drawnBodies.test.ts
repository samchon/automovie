import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createBarrierStaging } from "../test/createBarrierStaging";
import { atMoment } from "../test/trial/atMoment";
import { spanOf } from "../test/trial/spanOf";
import { drawnBodies } from "./drawnBodies";

test("the drawn surface is read where a distance is kept to it, however deep the statement stands", (): void => {
  const plain: IAutoMovieStaging = createBarrierStaging();
  assert.deepEqual(drawnBodies(plain), new Set());
  // Every body keeps the general distance, so none can be ruled out.
  assert.equal(drawnBodies({ ...plain, clearance: { margin: 0.01 } }), null);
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
  // Two solids meet by their own surfaces, so that law reads nothing drawn.
  for (const [law, drawn] of [["clear", ["ball", "barrier"]], ["solid", []]] as const)
    for (const place of places)
      assert.deepEqual(drawnBodies({ ...plain, statements: [...plain.statements, place(meeting(law))] }), new Set(drawn));
  assert.equal(drawnBodies({ ...plain, statements: [{
    type: "meeting", id: "apart", during: spanOf(atMoment("closed")),
    a: { bodies: ["ball"] }, b: { bodies: [] }, law: { type: "clear" },
  }] }), null);
});
