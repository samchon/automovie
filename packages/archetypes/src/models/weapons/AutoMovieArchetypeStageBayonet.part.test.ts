import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeStageBayonet } from "./AutoMovieArchetypeStageBayonet";

test("stands the bayonet's blade over its socket at the stated build", () => {
  const part = AutoMovieArchetypeStageBayonet.part();
  assertObjectPart(part, { kg: 0.12, size: [undefined, 0.53, undefined], foot: -0.1 });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "mount", "tip"]);
  assert.deepEqual(Object.keys(part.controls ?? {}), []);
});

test("hangs a joined bayonet under the musket's line past its muzzle", () => {
  const joined = AutoMovieArchetypePart.assemble({
    base: "musket",
    uses: {
      musket: AutoMovieArchetypePart.use(AutoMovieArchetypeLongGun.part({ kind: "musket" })),
      bayonet: AutoMovieArchetypePart.use(AutoMovieArchetypeStageBayonet.part()),
    },
    joins: { fix: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("musket", "bayonet"), AutoMovieArchetypePart.ref("bayonet", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("musket", "base") },
    sites: {
      grip: AutoMovieArchetypePart.ref("bayonet", "grip"),
      mount: AutoMovieArchetypePart.ref("bayonet", "mount"),
      tip: AutoMovieArchetypePart.ref("bayonet", "tip"),
    },
  });
  readObjects({ joined, bayonet: AutoMovieArchetypeStageBayonet.part() }, ({ site, weigh }) => {
    assertTriple(site("joined", "mount").at, [0, 0, 1.473], "the tube's front end at the muzzle");
    assertTriple(site("joined", "grip").at, [0, 0, 1.473 - 0.05], "the tube over the barrel");
    assertTriple(site("joined", "tip").at, [0, -0.02, 1.473 + 0.43], "the point below the barrel");
    assertTriple(site("joined", "tip").out, [0, 0, 1], "the blade along the barrel");
    // The slot lies opposite the blade, so it takes the stud on top of the barrel.
    assertTriple(site("bayonet", "tip").at, [0, 0.43, 0.02], "the blade off the slot");
    assert.ok(Math.abs(weigh("joined").mass - 4.54 - 0.12) <= 1e-9);
  });
});

test("weighs a changed bayonet by its matter and a stated one as stated", () =>
  readObjects(
    {
      stated: AutoMovieArchetypeStageBayonet.part({ barrelRadius: 0.013, kg: 0.2 }),
      own: AutoMovieArchetypeStageBayonet.part({ blade: 0.43 }),
      longer: AutoMovieArchetypeStageBayonet.part({ blade: 0.53 }),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 0.2) <= 1e-9);
      // A pyramid 22 mm wide and 9 mm deep at its foot, 10 cm higher.
      const more: number = (4400 * 0.5 * 0.022 * 0.009 * 0.1) / 3;
      assert.ok(Math.abs(weigh("longer").mass - weigh("own").mass - more) <= 1e-9);
    },
  ));
