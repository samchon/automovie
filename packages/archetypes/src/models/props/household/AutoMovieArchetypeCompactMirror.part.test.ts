import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCompactMirror } from "./AutoMovieArchetypeCompactMirror";

test("lays a shut compact on its base and opens its lid", () => {
  assertObjectPart(AutoMovieArchetypeCompactMirror.part(), { kg: 0.09, size: [undefined, 0.0228, undefined] });
  readObjects({ compact: AutoMovieArchetypeCompactMirror.part() }, ({ site }) => {
    assertTriple(site("compact", "face").out, [0, -1, 0], "mirror in the shut lid");
    // Opened by 150 degrees, the mirror looks up and 30 degrees to the front.
    assertTriple(
      site("compact", "face", { lidHinge: 150 }).out,
      [0, Math.sqrt(3) / 2, 0.5],
      "mirror in the open lid",
    );
    const tab = site("compact", "lidTab");
    assertTriple(tab.at, [0, 0.01425, 0.96 * 0.041 + 0.3 * 0.0228], "tab of the shut lid");
    // The hinge lies at half the height behind the case, and the tab goes round it.
    const [axis, up] = [-(0.041 + 0.12 * 0.0228), 0.01425 - 0.0114] as const;
    const reach: number = tab.at[2] - axis;
    assertTriple(
      site("compact", "lidTab", { lidHinge: 90 }).at,
      [0, 0.0114 + reach, axis - up],
      "tab of the upright lid",
    );
    assertTriple(
      site("compact", "baseGrip", { lidHinge: 150 }).at,
      [0, 0, 0],
      "hold under the base",
    );
  });
});

test("opens the lid of a compact as far as its build says", () =>
  readObjects({ flat: AutoMovieArchetypeCompactMirror.part({ build: { opening: 180 } }) }, ({ site }) =>
    assertTriple(
      site("flat", "face", { lidHinge: 180 }).out,
      [0, 1, 0],
      "mirror beside its base",
    )));

test("lays a hand mirror on its back with its handle to the front", () => {
  const part = AutoMovieArchetypeCompactMirror.part({ kind: "handMirror" });
  assertObjectPart(part, { kg: 0.25, size: [undefined, 0.012, undefined] });
  readObjects({ mirror: part }, ({ site, extent }) => {
    // The glass lies on a back of three quarters of the thickness.
    assertTriple(site("mirror", "face").at, [0, 0.0096, 0], "glass");
    const grip = site("mirror", "grip");
    assertTriple(grip.at, [0, 0.006, 0.075 + 0.055], "hold of the handle");
    assertTriple(grip.along, [0, 0, 1], "way of the handle");
    const { max } = extent("mirror");
    assert.ok(Math.abs(max.z - 0.185) <= 1e-3, `end of the handle at ${max.z}`);
  });
});
