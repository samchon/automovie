import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLure } from "./AutoMovieArchetypeLure";

test("applies the selected finish to the drawn parts at both detail levels", () =>
  assertPartColorChange((color) => AutoMovieArchetypeLure.part({ colors: { hooks: color } })));

const ref = AutoMovieArchetypeLure.REFERENCE;

test("declares the fishing lure with swinging hooks and eye at +Z", () => {
  const part = AutoMovieArchetypeLure.part();
  const minY: number =
    -AutoMovieArchetypeLure.BUILD.hangs.frontHook.down * ref.thickness - 0.35 * ref.length - 0.05 * ref.thickness;
  assertObjectPart(part, {
    kg: ref.mass,
    size: [undefined, undefined, ref.length],
    foot: minY,
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.controls!).sort(), ["frontHook", "rearHook"]);
  readObjects({ lure: part }, ({ site }) => {
    assertTriple(site("lure", "eye").at, [0, 0, 0.5 * ref.length], "eye");
    assertTriple(site("lure", "eye").out, [0, 0, 1], "eye forward");
  });
});

test("hangs the hooks below the two stated eyes on the body", () =>
  readObjects({
    lure: AutoMovieArchetypeLure.part({
      length: 0.1, thickness: 0.02, lip: 0.015, hook: 0.025, wire: 0.001,
      build: {
        points: 2,
        hangs: {
          frontHook: { ahead: 0.2, down: 0.5 },
          rearHook: { ahead: -0.35, down: 0.25 },
        },
      },
      colors: { body: "#829a36", hooks: "#838383", lip: "#e9ab40" },
    }),
  }, ({ site }) => {
    assertTriple(site("lure", "eye").at, [0, 0, 0.05], "line eye");
    assertTriple(site("lure", "frontHookBend").at, [0, -0.035, 0.02], "front hook");
    assertTriple(site("lure", "rearHookBend").at, [0, -0.03, -0.035], "rear hook");
  }));
