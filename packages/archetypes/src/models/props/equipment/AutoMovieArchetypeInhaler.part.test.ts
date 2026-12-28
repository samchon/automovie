import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeInhaler as Inhaler } from "./AutoMovieArchetypeInhaler";

test("stands an inhaler on its foot at its reference size and mass with a working canister slider", () => {
  const part = Inhaler.part();
  assertObjectPart(part, {
    kg: Inhaler.REFERENCE.mass,
    size: [Inhaler.REFERENCE.width, Inhaler.REFERENCE.height, Inhaler.REFERENCE.reach],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["canister", "grip", "mouthpiece", "rest"]);
});

test("slides the canister downward by travel and aims the mouthpiece along +Z", () =>
  readObjects({ inhaler: Inhaler.part() }, ({ site }) => {
    const rest = site("inhaler", "canister").at;
    const pressed = site("inhaler", "canister", { canister: Inhaler.REFERENCE.travel }).at;
    assertTriple(rest, [0, Inhaler.REFERENCE.height, 0], "canister rest");
    assertTriple(
      pressed,
      [0, Inhaler.REFERENCE.height - Inhaler.REFERENCE.travel, 0],
      "canister pressed",
    );
    assertTriple(site("inhaler", "mouthpiece").out, [0, 0, 1], "mouthpiece out");
    assertTriple(site("inhaler", "rest").out, [0, -1, 0], "rest out");
  }));
