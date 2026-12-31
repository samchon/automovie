import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../test/archetypes/assertTriple";
import { assertObjectPart } from "../../../test/parts/assertObjectPart";
import { readObjects } from "../../../test/parts/readObjects";
import { AutoMovieArchetypeTissue } from "./AutoMovieArchetypeTissue";

const ref = AutoMovieArchetypeTissue.REFERENCE;

test("lays the reference tissue flat at its size and mass", () =>
  assertObjectPart(AutoMovieArchetypeTissue.part(), {
    kg: ref.mass,
    size: [ref.width, ref.thickness, ref.length],
  }));

test("centres the pinch grip and upper wiping face on the tissue", () =>
  readObjects({ tissue: AutoMovieArchetypeTissue.part() }, ({ site }) => {
    assertTriple(site("tissue", "grip").at, [0, 0.5 * ref.thickness, 0], "grip");
    assertTriple(site("tissue", "face").at, [0, ref.thickness, 0], "face");
    assertTriple(site("tissue", "face").out, [0, 1, 0], "face up");
    assert.deepEqual(Object.keys(AutoMovieArchetypeTissue.part().sites!).sort(), ["face", "grip"]);
  }));
