import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { partYields } from "../../../internal/test/parts/partYields";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHandkerchief } from "./AutoMovieArchetypeHandkerchief";

const ref = AutoMovieArchetypeHandkerchief.REFERENCE;

test("folds the reference handkerchief into eight layers with its full square mass", () => {
  const part = AutoMovieArchetypeHandkerchief.part();
  assertObjectPart(part, {
    kg: ref.sideLength * ref.sideLength * ref.arealMass,
    size: [0.25 * ref.sideLength, 8 * ref.thickness, 0.5 * ref.sideLength],
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "centerDab",
    "cornerPinch",
    "grip",
    "middlePinch",
    "pocketFold",
  ]);
  assert.ok("opened" in (part.controls ?? {}));
});

test("places packet sites and unfolds the handkerchief layers via opened", () => {
  const sheet = { fabric: { bending: 0.00002, shear: 30 }, source: "linen fixture" };
  const loose = AutoMovieArchetypeHandkerchief.part({ sheet, sideLength: 0.4, thickness: 0.001, arealMass: 0.125 });
  const folded = AutoMovieArchetypeHandkerchief.part();
  assert.deepEqual(Object.keys(partYields(folded)), []);
  const laws = Object.values(partYields(loose));
  assert.equal(laws.length, 1);
  const law = laws[0]!;
  assert.equal(law.type, "sheet");
  assert.deepEqual(law.fabric, sheet.fabric);
  assert.equal(law.source, sheet.source);
  assert.equal(law.along, "z");
  assert.deepEqual(law.held, []);
  assert.ok(!("opened" in (loose.controls ?? {})));
  readObjects({ folded, loose }, ({ site, sites, port, weigh }) => {
    assert.deepEqual([...sites("loose")].sort(), ["centerDab", "cornerPinch", "middlePinch"]);
    assertNear(weigh("loose").mass, 0.02, "linen square");
    assertTriple(site("loose", "centerDab").at, [0, 0.001, 0], "flat dab");
    assertTriple(site("loose", "cornerPinch").at, [0.2, 0.0005, 0.2], "flat corner");
    const stack: number = 8 * ref.thickness;
    assertTriple(site("folded", "centerDab").at, [0, stack, 0], "top dab");
    assertTriple(site("folded", "grip").at, [0, 0.5 * stack, 0.25 * ref.sideLength], "front grip");
    assertTriple(site("folded", "pocketFold").out, [0, 0, -1], "back fold");
    const shut = port("folded", "joint:quarterFold", { opened: 0 });
    const open = port("folded", "joint:quarterFold", { opened: 1 });
    assert.ok(Math.abs(shut.along[0] + open.along[0]) < 1e-6, "quarter fold opens 180 deg");
    for (const [joint, opened] of [
      ["quarterFold", 1 / 6], ["halfFold", 0.5], ["lengthFold1", 5 / 6],
    ] as const) {
      const start = port("folded", "joint:" + joint, { opened: 0 }).along;
      const halfway = port("folded", "joint:" + joint, { opened }).along;
      const end = port("folded", "joint:" + joint, { opened: 1 }).along;
      assertNear(start.reduce((dot, x, i) => dot + x * halfway[i]!, 0), 0, joint + " at 90 degrees");
      assertTriple(end, [-start[0], -start[1], -start[2]], joint + " at 180 degrees");
    }
  });
});
