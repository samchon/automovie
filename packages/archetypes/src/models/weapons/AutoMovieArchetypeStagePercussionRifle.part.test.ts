import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStagePercussionRifle } from "./AutoMovieArchetypeStagePercussionRifle";

const BREECH = 1.102 - 0.702;

test.each([
  ["bare", AutoMovieArchetypeStagePercussionRifle.part()],
  ["capped", AutoMovieArchetypeStagePercussionRifle.part({ cap: true })],
] as const)("lays the percussion rifle %s at the length and mass of Met 1974.10", (_, part) =>
  // Its comb lies 2 cm over the barrel's line, and the stock is 12 cm deep.
  assertObjectPart(part, { kg: 3.6571, size: [0.045, undefined, 1.102], foot: 0.02 - 0.12 }),
);

test("gives the percussion rifle every place and control of its create", () => {
  const part = AutoMovieArchetypeStagePercussionRifle.part({ cap: true });
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "butt", "cock", "foreEnd", "grip", "hammer", "mouth", "nipple", "ramrod", "slingFront",
    "slingRear", "trigger", "triggerFace",
  ]);
  assert.deepEqual(Object.keys(part.controls!).sort(), ["cock", "ramrod", "trigger"]);
});

test("places the cap, handholds, swivels and ramrod from the stated build", () => {
  const gun = AutoMovieArchetypeStagePercussionRifle.part({
    length: 1.2, barrel: 0.8, depth: 0.12, width: 0.05, cap: true,
    build: {
      comb: 0.024, butt: 0.08, radius: 0.016, bore: 0.014, plug: 0.04,
      pull: 0.34, handRoom: 0.06, wristDrop: 0.04, wristRadius: 0.017,
      gripDrop: 0.008, gripLength: 0.1, foreWidth: 0.8, foreDrop: 0.045,
      foreShort: 0.12, foreHold: 0.036, foreAt: 0.4, slingBack: 0.08,
    },
    lock: {
      nippleSide: 0.015, nippleFoot: 0.011, nippleHeight: 0.008, nippleAhead: 0.012,
      nipple: 0.003, cap: 0.001, rod: 0.004, play: 0.001, pipe: 0.002,
      pipeLength: 0.03, pipeBack: 0.04, cock: 45,
    },
  });
  readObjects({ gun }, ({ site }) => {
    assertTriple(site("gun", "grip").at, [0, -0.038, 0.34], "wrist");
    assertTriple(site("gun", "foreEnd").at, [0, -0.02825, 0.72], "forward hand");
    assertTriple(site("gun", "slingFront").at, [0, -0.045, 1], "front swivel");
    assertTriple(site("gun", "slingRear").at, [0, -0.096, 0.04], "rear swivel");
    assertTriple(site("gun", "nipple", { cock: 45 }).at, [-0.015, 0.019, 0.412], "cap seat");
    for (const ramrod of [0, 0.36, 0.72])
      assertTriple(site("gun", "ramrod", { ramrod }).at, [0, -0.022, 1.18 + ramrod], "ramrod");
  });
  readPartPieces(gun, (extent) => {
    assertNear(extent("fore-stock").x.size, 0.04, "fore width");
    assertNear(extent("fore-stock").z.size, 0.68, "fore length");
    assertNear(extent("nipple").x.size, 0.006, "nipple diameter");
    assertNear(extent("cap").x.size, 0.009, "cap outside");
  });
});

test("draws the hammer off the nipple by its spur", () =>
  readObjects({ gun: AutoMovieArchetypeStagePercussionRifle.part() }, ({ site }) => {
    // The nipple's top stands 16 mm over the barrel's line, a centimetre ahead of the breech.
    const nipple = [-0.012, 0.016, BREECH + 0.01] as const;
    assertTriple(site("gun", "nipple").at, nipple, "nipple");
    assertTriple(site("gun", "nipple", { cock: 50 }).at, nipple, "nipple of a cocked rifle");
    // At rest the spur stands 56 mm straight over the hammer's pivot.
    assertTriple(site("gun", "hammer").at, [-0.014, 0.044, BREECH - 0.03], "spur");
    const angle: number = (50 * Math.PI) / 180;
    assertTriple(
      site("gun", "hammer", { cock: 50 }).at,
      [-0.014, 0.056 * Math.cos(angle) - 0.012, BREECH - 0.03 - 0.056 * Math.sin(angle)],
      "drawn spur",
    );
  }));

test("draws the rifle's ramrod until its tail leaves the pipe", () =>
  readObjects({ gun: AutoMovieArchetypeStagePercussionRifle.part() }, ({ site }) => {
    // The rod reaches the breech plug, 3 cm ahead of the breech, and the pipe ends 2 cm behind the muzzle.
    const length: number = 0.702 - 0.03;
    const [x, y, z] = site("gun", "ramrod").at;
    assertTriple([x, y, z], [0, -0.0193, 1.102 - 0.01], "home");
    const drawn = site("gun", "ramrod", { ramrod: length - 0.02 }).at;
    assertTriple(drawn, [x, y, z + length - 0.02], "drawn");
    assert.ok(Math.abs(drawn[2] + 0.01 - length - (1.102 - 0.02)) <= 1e-9);
  }));

test("weighs a changed percussion rifle by its matter and a stated one as stated", () => {
  const trigger = (depth: number) => ({ build: { trigger: { width: 0.008, height: 0.02, depth } } });
  readObjects(
    {
      stated: AutoMovieArchetypeStagePercussionRifle.part({ barrel: 0.8, kg: 4 }),
      own: AutoMovieArchetypeStagePercussionRifle.part(trigger(0.006)),
      deeper: AutoMovieArchetypeStagePercussionRifle.part(trigger(0.008)),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 4) <= 1e-9);
      const more: number = MATTER_DENSITIES.steel * 0.008 * 0.02 * 0.002;
      assert.ok(Math.abs(weigh("deeper").mass - weigh("own").mass - more) <= 1e-9);
    },
  );
});
