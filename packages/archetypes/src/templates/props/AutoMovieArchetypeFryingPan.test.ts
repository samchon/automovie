import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFryingPan } from "./AutoMovieArchetypeFryingPan";

const HELPER = { length: 0.04, width: 0.08, thickness: 0.01 } as const;

test("stands a skillet on its base with its mass", () => {
  assertObjectPart(AutoMovieArchetypeFryingPan.part(), { kg: 1.1 });
  assertObjectPart(AutoMovieArchetypeFryingPan.part({ helperHandle: HELPER, kg: 1.2 }), { kg: 1.2 });
});

test("raises the long handle of a skillet away from the wall behind its tang and bracket", () =>
  readObjects({ pan: AutoMovieArchetypeFryingPan.part() }, ({ site }) => {
    const from: number = 0.113 + 0.6 * 0.027 - 0.0015;
    const reach: number = 0.137 + 0.19 - from;
    const length: number = Math.hypot(reach, 0.035);
    const { at, out, along } = site("pan", "grip");
    assertTriple(at, [0, 0.03 + 0.59 * 0.035, from + 0.59 * reach], "grip");
    assertTriple(along, [0, 0.035 / length, reach / length], "along the handle");
    assertTriple(out, [0, reach / length, -0.035 / length], "from above");
    assertTriple(site("pan", "edge").at, [0, 0.05, 0], "rim");
  }));

test("gives a heavy skillet a loop opposite its long handle and rejects invalid builds", () => {
  readObjects(
    {
      plain: AutoMovieArchetypeFryingPan.part({ matter: "iron" }),
      held: AutoMovieArchetypeFryingPan.part({ matter: "iron", helperHandle: HELPER }),
    },
    ({ site, extent, weigh }) => {
      const { at, along } = site("held", "helperGrip");
      assertTriple(at, [0, 0.04, -(0.1346 + 0.035)], "helper");
      assertTriple(along, [1, 0, 0], "across the pan");
      assert.ok(Math.abs(extent("held").min.z + 0.1346 + HELPER.length) <= 1e-4, "reach");
      const foot: number = Math.sqrt(0.1346 ** 2 - 0.045 ** 2) - 0.003;
      const steel: number = 7850 * Math.PI * 0.005 ** 2 * (0.1 + 2 * (0.1696 - foot));
      const more: number = weigh("held").mass - weigh("plain").mass;
      assert.ok(Math.abs(more - steel) <= 1e-9, `${more} kg of loop`);
    },
  );
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeFryingPan.part({ floorDiameter: 0.28 }) }, ({ weigh }) => weigh("bad")),
    /sloped wall widens/,
  );
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeFryingPan.part({ handleLength: 0.09, build: { hold: 0.1 } }) }, ({ weigh }) => weigh("bad")),
    /whole hand fits/,
  );
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeFryingPan.part({ helperHandle: { length: 0.04, width: 0.11, thickness: 0.01 } }) }, ({ weigh }) => weigh("bad")),
    /rounded end/,
  );
});

test.each([0.02, 0.05])("the wood follows a %d m handle rise", (handleRise) =>
  readObjects({ pan: AutoMovieArchetypeFryingPan.part({ handleRise }) }, ({ site }) => {
    const reach = 0.1993;
    const length = Math.hypot(reach, handleRise);
    const grip = site("pan", "grip");
    assertTriple(grip.at, [0, 0.03 + 0.59 * handleRise, 0.1277 + 0.59 * reach], "wood centre");
    assertTriple(grip.along, [0, handleRise / length, reach / length], "handle axis");
    assertTriple(grip.out, [0, reach / length, -handleRise / length], "upper surface");
  }));

test.each([[0.3, 0.2, 0.03], [0.32, 0.2, 0.03], [0.32, 0.22, 0.03], [0.32, 0.22, 0.04]] as const)(
  "a %d m pan carries a level handle %d m long and %d m wide",
  (diameter, handleLength, handleWidth) => {
    const pan = AutoMovieArchetypeFryingPan.part({ diameter, handleLength, handleWidth, handleRise: 0, wallThickness: 0.004 });
    readPartPieces(pan, (extent) => {
      const handle = extent("handle");
      assertNear(handle.x.size, handleWidth, "wood across");
      assertNear(handle.z.high, diameter / 2 - 0.004 + handleLength, "end from the inner wall");
    });
    readObjects({ pan }, ({ site }) => {
      assertTriple(site("pan", "grip").along, [0, 0, 1], "level handle");
      assertTriple(site("pan", "edge").at, [0, 0.05, 0], "rim");
    });
  },
);
