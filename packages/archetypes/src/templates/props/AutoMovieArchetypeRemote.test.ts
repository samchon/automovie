import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";

/** Front of the case and the stroke of its keys, 6 % of its thickness, metres. */
const FACE: number = 0.004625;
const STROKE: number = 0.06 * 0.00925;

// Apple's specification of the Apple TV 4K. The depth leaves out the keys.
test("stands the remote at its maker's size and mass", () =>
  assertObjectPart(AutoMovieArchetypeRemote.part(), { kg: 0.0696, size: [0.035, 0.136, 0.00925 + STROKE] }));

test("presses one round key of a remote flush with its front", () =>
  readObjects({ remote: AutoMovieArchetypeRemote.part() }, ({ site }) => {
    const pressed = { key0: STROKE };
    // Two columns stand 14 mm apart, and a row lies 12.25 mm below the one before.
    for (const [name, x, y, z] of [
      ["buttonPush", 0, 0.102, FACE + STROKE],
      ["keyPush0", -0.007, 0.0748, FACE],
      ["keyPush1", 0.007, 0.0748, FACE + STROKE],
      ["keyPush2", -0.007, 0.06255, FACE + STROKE],
      ["keyPush5", 0.007, 0.0503, FACE + STROKE],
    ] as const) {
      const read = site("remote", name, pressed);
      assertTriple(read.at, [x, y, z], name);
      assertTriple(read.out, [0, 0, 1], `${name} looks to the user`);
    }
    assertTriple(site("remote", "keyPush0").at, [-0.007, 0.0748, FACE + STROKE], "key0 at rest");
  }));

test("numbers a three-column remote by row and moves only its middle key", () => {
  const keys = { columns: 3, rows: 2, y: 0.5, across: 0.3, down: 0.4, diameter: 0.2 };
  const remote = AutoMovieArchetypeRemote.part({
    model: "siri", width: 0.04, height: 0.16, thickness: 0.01,
    build: { keys, travel: 0.08 },
  });
  readObjects({ remote }, ({ site }) => {
    for (const [key, x, y] of [
      ["keyPush0", -0.012, 0.08], ["keyPush1", 0, 0.08], ["keyPush2", 0.012, 0.08],
      ["keyPush3", -0.012, 0.064], ["keyPush4", 0, 0.064], ["keyPush5", 0.012, 0.064],
    ] as const) {
      assertTriple(site("remote", key).at, [x, y, 0.0058], key);
      assertTriple(site("remote", key, { key4: 0.0004 }).at,
        [x, y, key === "keyPush4" ? 0.0054 : 0.0058], `${key} at half stroke`);
    }
  });
  refusePart(AutoMovieArchetypeRemote.part({ build: { keys: { ...keys, rows: 1.5 } } }), /rows/);
  refusePart(AutoMovieArchetypeRemote.part({ build: { keys: { ...keys, columns: -1 } } }), /columns/);
});

test("enforces required positive specimen dimensions on remote", () => {
  const remote = AutoMovieArchetypeRemote.part({
    sizes: "specimen",
    width: 0.045,
    height: 0.17,
    thickness: 0,
    mass: 0.09,
  });
  const drawn = remote.uses.drawn;
  assert.equal(drawn?.draw?.limits?.thickness?.source, "The specimen has a thickness.");
  assert.equal(drawn?.bindings?.thickness, 0);
});
