import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe } from "./AutoMovieArchetypeCanoe";
import { AutoMovieArchetypePullingBoat } from "./AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./AutoMovieArchetypeRowboat";

describe("AutoMovieArchetypeBoat forms", (): void => {
  test("a rowboat selects the rowboat kind and satisfies the shared model laws", (): void => {
    const direct = AutoMovieArchetypeBoat.create(
      { kind: "rowboat", id: "boat" },
      7,
    );
    const wrapped = AutoMovieArchetypeRowboat.create({ id: "boat" }, 7);
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.id, "boat");
    assert.deepEqual(wrapped.value.parts, direct.value.parts);
    assert.deepEqual(wrapped.value.dimensions, direct.value.dimensions);
    assert.deepEqual(inspectArchetypeModel(wrapped.value), []);
    const refused = AutoMovieArchetypeRowboat.create({ draft: -1 });
    assert.ok(!refused.success);
  });

  test("a canoe selects the canoe kind and refuses a nonpositive reach", (): void => {
    const direct = AutoMovieArchetypeBoat.create(
      { kind: "canoe", id: "canoe" },
      7,
    );
    const wrapped = AutoMovieArchetypeCanoe.create({ id: "canoe" }, 7);
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.id, "canoe");
    assert.deepEqual(wrapped.value.parts, direct.value.parts);
    assert.deepEqual(wrapped.value.dimensions, direct.value.dimensions);
    assert.deepEqual(inspectArchetypeModel(wrapped.value), []);
    const refused = AutoMovieArchetypeCanoe.create({ seatHeight: -1 });
    assert.ok(!refused.success);
  });

  test("a pulling boat selects the launch kind and refuses a nonpositive length", (): void => {
    const direct = AutoMovieArchetypeBoat.create(
      { kind: "launch", id: "launch" },
      7,
    );
    const wrapped = AutoMovieArchetypePullingBoat.create({ id: "launch" }, 7);
    assert.ok(direct.success && wrapped.success, JSON.stringify(wrapped));
    assert.equal(wrapped.value.id, "launch");
    assert.deepEqual(wrapped.value.parts, direct.value.parts);
    assert.deepEqual(wrapped.value.dimensions, direct.value.dimensions);
    assert.deepEqual(inspectArchetypeModel(wrapped.value), []);
    const refused = AutoMovieArchetypePullingBoat.create({ length: -1 });
    assert.ok(!refused.success);
  });

});
