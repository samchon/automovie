import assert from "node:assert/strict";
import { test } from "vitest";

import { boxPiece } from "../../internal/templates/props-equipment/legacy/object-parts/boxPiece";
import { declareObjectPart } from "../../internal/templates/props-equipment/legacy/object-parts/declareObjectPart";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeEasel } from "./AutoMovieArchetypeEasel";

test("the easel weighs the canvas once from its box unless the painter states its mass", () => {
  const sizes = { width: 0.4, height: 0.5, depth: 0.02 };
  const estimated = AutoMovieArchetypeEasel.part(sizes);
  const measured = AutoMovieArchetypeEasel.part({ ...sizes, canvasMass: 0.7 });
  const total = AutoMovieArchetypeEasel.part({ ...sizes, kg: 6 });
  const stated = AutoMovieArchetypeEasel.part({ ...sizes, kg: 6, canvasMass: 0.4 });
  readObjects({ estimated, measured, total, stated }, ({ weigh }) => {
    assertNear(weigh("measured").mass - weigh("estimated").mass, 0.3, "canvas change");
    assertNear(weigh("total").mass, 6, "measured assembly");
    assert.deepEqual(weigh("total"), weigh("stated"));
  });
  for (const part of [estimated, total]) {
    const canvas = part.uses.canvas!.part;
    assert.ok(canvas.type === "leaf");
    assert.deepEqual(canvas.element.weight, { type: "density", kgPerM3: 100 });
  }
});

// The ledge reaches 30 mm past the canvas to either side and 50 mm before its middle. The third
// leg ends 515 mm behind it.
test("stands the easel on three feet and folds its third leg", () =>
  assertObjectPart(AutoMovieArchetypeEasel.part(), { kg: 6, size: [0.56, 1.85, 0.565], tolerance: 5e-4 }));

test("folds the third leg of the easel while the others stand", () =>
  readObjects({ easel: AutoMovieArchetypeEasel.part() }, ({ site }) => {
    const canvas = site("easel", "canvas");
    assertTriple(canvas.at, [0, 1.35, -0.01], "canvas");
    assertTriple(canvas.out, [0, 0, -1], "it faces the painter");
    assertTriple(canvas.along, [1, 0, 0], "across the canvas");
    assertTriple(site("easel", "backFoot").at, [0, 0, 0.5], "third foot at rest");
    // It hangs from the crossbar at 1.835 m, 25 mm behind the canvas' middle.
    const angle: number = (10 * Math.PI) / 180;
    const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
    assertTriple(
      site("easel", "backFoot", { fold: 10 }).at,
      [0, 1.835 - 1.835 * cosine - 0.475 * sine, 0.025 - 1.835 * sine + 0.475 * cosine],
      "third foot folded",
    );
    assertTriple(site("easel", "leftFoot", { fold: 10 }).at, [0.25, 0, 0.025], "left foot");
    assertTriple(site("easel", "rightFoot", { fold: 10 }).at, [-0.25, 0, 0.025], "right foot");
  }));

test("draws the canvas and the third leg of the easel", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeEasel.part(drawn), {
    width: {
      band: trialBand(0.3, 0.9),
      read: ({ extent }) => extent.max.x - extent.min.x - 0.06,
    },
    height: {
      band: trialBand(0.4, 1),
      read: ({ extent, site }) => 2 * (extent.max.y - site("canvas")[1] - 0.2),
    },
    centre: { band: trialBand(1.1, 1.5), read: ({ site }) => site("canvas")[1] },
    back: { band: trialBand(0.4, 0.7), read: ({ site }) => site("backFoot")[2] },
  }));

test("stands another board on the ledge of the easel", () => {
  const board = declareObjectPart({
    kg: 0.8,
    pieces: { board: boxPiece([0.7, 0.4, 0.02], { matter: "wood", at: [0, 0.2, 0] }) },
    sites: {
      canvas: {
        at: [0, 0.2, -0.01],
        surface: { type: "rectangle", width: 0.7, depth: 0.4 },
      },
    },
  });
  readObjects(
    { easel: AutoMovieArchetypeEasel.part({ canvas: board }), same: AutoMovieArchetypeEasel.part({ bar: 0.03 }) },
    ({ site, weigh, extent }) => {
      // The canvas' lower edge would stand at 1.05 m.
      assertTriple(site("easel", "canvas").at, [0, 1.25, -0.01], "face of the board");
      assert.ok(Math.abs(extent("easel").max.x - 0.35) <= 1e-6, "the board is wider");
      const same: number = weigh("same").mass;
      assert.ok(Math.abs(same - 6) <= 0.1, `${same} kg`);
      // The own canvas of 0.6 kg gives way to the board of 0.8 kg.
      assert.ok(Math.abs(weigh("easel").mass - same - 0.2) <= 1e-6);
    },
  );
});
