import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { turnParent } from "../../../internal/test/part-changes/turnParent";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBroom } from "./AutoMovieArchetypeBroom";
import { AutoMovieArchetypeCraftTool } from "./AutoMovieArchetypeCraftTool";
import { AutoMovieArchetypeFishingRod } from "./AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeFoldingKnife } from "./AutoMovieArchetypeFoldingKnife";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeGardenTool } from "./AutoMovieArchetypeGardenTool";
import { AutoMovieArchetypeHammer } from "./AutoMovieArchetypeHammer";
import { AutoMovieArchetypeHandSaw } from "./AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";
import { AutoMovieArchetypeRake } from "./AutoMovieArchetypeRake";
import { AutoMovieArchetypeScissors } from "./AutoMovieArchetypeScissors";
import { AutoMovieArchetypeScrewdriver } from "./AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeShavingRazor } from "./AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeShear } from "./AutoMovieArchetypeShear";
import { AutoMovieArchetypeShovel } from "./AutoMovieArchetypeShovel";
import { AutoMovieArchetypeSpinningRod } from "./AutoMovieArchetypeSpinningRod";
import { AutoMovieArchetypeTableKnife } from "./AutoMovieArchetypeTableKnife";
import { AutoMovieArchetypeWoodStock } from "./AutoMovieArchetypeWoodStock";
import { AutoMovieArchetypeWoodworkingTool } from "./AutoMovieArchetypeWoodworkingTool";

type Point = readonly [x: number, y: number, z: number];

/** The greatest distance of the points from the plane of symmetry across one axis. */
const widest = (points: readonly Point[], axis: 0 | 1 | 2): number =>
  Math.max(...points.map((point) => Math.abs(point[axis])));

/** The points at one place along an axis. */
const at = (points: readonly Point[], axis: 0 | 1 | 2, value: number): readonly Point[] => {
  const found = points.filter((point) => Math.abs(point[axis] - value) <= 1e-7);
  assert.ok(found.length > 0, `nothing is drawn at ${value}`);
  return found;
};

test("isolates pad height from shaft diameter and turns the rake face with the shaft", () => {
  for (const [headHeight, shaftDiameter, socket] of [
    [0.05, 0.03, 0.092], [0.04, 0.04, 0.096],
  ] as const)
    readPartPieces(AutoMovieArchetypeMop.part({ headHeight, shaftDiameter }), (extent) => {
      const shaft = extent("shaft");
      assertNear(shaft.y.low, socket, "shaft socket");
      assertNear(shaft.x.size, shaftDiameter, "shaft gauge");
    });
  for (const tineGap of [1, 2]) {
    const rake = AutoMovieArchetypeRake.part({ width: 0.39, tines: 5, tineGap, headSize: 0.04, reach: 0.1, thickness: 0.01 });
    const raised = turnParent(rake, { xyz: [1, 2, 3], xyzw: [0.5, 0.5, 0.5, 0.5] });
    readObjects({ raised }, ({ site }) =>
      assertTriple(site("raised", "face").at, [1.12, 2, 3.005], "working edge"));
  }
});

test("tilts a longer cartridge on the same pivot at and between both stops", () => {
  const razor = AutoMovieArchetypeShavingRazor.part({
    length: 0.14, headHeight: 0.02, headLength: 0.018, bladeRise: 0.0005, pivot: 30,
  });
  readObjects({ razor }, ({ site }) => {
    for (const pivot of [0, 15, 30]) {
      const angle = pivot * Math.PI / 180;
      const face = site("razor", "face", { pivot });
      assertTriple(face.at, [
        0,
        0.0205 * Math.cos(angle) - 0.009 * Math.sin(angle),
        0.122 + 0.0205 * Math.sin(angle) + 0.009 * Math.cos(angle),
      ], "moving blades");
      assertTriple(face.out, [0, Math.cos(angle), Math.sin(angle)], "working face");
    }
  });
});

test("holds a broom and a mop at the heights that their author states", () => {
  const hands = { length: 1.5, upperGripHeight: 1.3, lowerGripHeight: 0.7, kg: 0.9 } as const;
  const mop = AutoMovieArchetypeMop.part({ ...hands, width: 0.4, headHeight: 0.04, headDepth: 0.15, shaftDiameter: 0.03 });
  assertObjectPart(mop, { kg: 0.9, size: [0.4, 1.5, 0.15] });
  readObjects({ broom: AutoMovieArchetypeBroom.part(hands), mop }, ({ site, weigh }) => {
    for (const id of ["broom", "mop"]) {
      assertTriple(site(id, "upperGrip").at, [0, 1.3, 0], `${id}'s upper hand`);
      assertTriple(site(id, "lowerGrip").at, [0, 0.7, 0], `${id}'s lower hand`);
      assertNear(weigh(id).mass, 0.9, `${id}'s mass`);
    }
  });
});

test("tapers no blank that its author gives one diameter on a longer grip", () => {
  const rod = AutoMovieArchetypeFishingRod.part({
    length: 2, gripLength: 0.2, shaftDiameter: 0.04, blankDiameter: 0.008, kg: 0.2,
  });
  assertObjectPart(rod, { kg: 0.2, size: [0.04, 2, 0.04] });
  readObjects({ rod }, ({ site }) =>
    assertTriple(site("rod", "grip").at, [0, 0.1, 0], "the middle of the grip"),
  );
  readPartPieces(rod, (extent) => {
    assertTriple([extent("handle").x.size, extent("bendLink").x.size, extent("bendLink").y.low],
      [0.04, 0.008, 0.2], "grip and blank");
  });
});

test("bows the handle of a forest axe behind a longer poll and longer cheeks", () => {
  const axe = AutoMovieArchetypeForestAxe.part({
    bow: 0.03, pollInset: 0.03, headLength: 0.17, headThickness: 0.024, bitThickness: 0.002,
    cheekLength: 0.05,
  });
  readObjects({ axe }, ({ site }) => {
    // The handle's radius of 15 mm and the inset lie behind its axis.
    assertTriple(site("axe", "edge").at, [0, 0.045, 0.17 - 0.045], "edge");
    assertTriple(site("axe", "grip").at, [0, (0.09 + 0.65) / 2, 0.03], "hold on the bow");
  });
  readPartPieces(axe, (extent, points) => {
    const head = points("head");
    for (const [z, half] of [[-0.045, 0.012], [0.005, 0.012], [0.125, 0.001]] as const)
      assertNear(widest(at(head, 2, z), 0), half, `half thickness at ${z}`);
    const { z, x } = extent("shaft");
    assertTriple([z.low, z.high, x.size], [-0.015, 0.045, 0.03], "bowed handle", 5e-4);
  }, "high");
});

test("weighs a forest axe by its own head and by the density of its handle", () =>
  readObjects(
    {
      light: AutoMovieArchetypeForestAxe.part({ headMass: 0.7 }),
      heavy: AutoMovieArchetypeForestAxe.part({ headMass: 0.95 }),
      dense: AutoMovieArchetypeForestAxe.part({ headMass: 0.7, handleDensity: 900 }),
    },
    ({ weigh }) => {
      const { mass } = weigh("light");
      assertRoundMass(weigh("heavy").mass - mass, 0.25);
      assertRoundMass(weigh("dense").mass - mass, 100 * Math.PI * 0.015 ** 2 * (0.65 - 0.09));
    },
  ));

test("holds a ball hammer over the stated length and joins the ball by the stated neck", () => {
  const hammer = AutoMovieArchetypeHammer.part({ peen: "ball", gripLength: 0.2, neckDiameter: 0.012, peenLength: 0.04 });
  readObjects({ hammer }, ({ site }) =>
    assertTriple(site("hammer", "grip").at, [0, 0.1, 0], "a longer hold at the butt"),
  );
  readPartPieces(hammer, (extent) => {
    const neck = extent("neck");
    // The ball of 30 mm ends the span of 110 mm, and the neck runs from its middle to the block.
    assertTriple([neck.x.size, neck.z.low, neck.z.high], [0.012, -0.04, -0.015], "neck");
  });
});

test("keeps the saw back opposite its working face at either detail", () => {
  const saw = AutoMovieArchetypeHandSaw.part({ length: 0.5, blade: 0.4, bladeWidth: 0.08, teeth: 20, toothDepth: 0.01 });
  readObjects({ saw }, ({ site }) => {
    assertTriple(site("saw", "face").at, [0, 0.3, 0.04], "tooth line");
    assertTriple(site("saw", "face").out, [0, 0, 1], "forward cut");
  });
  for (const detail of ["low", "high"] as const)
    readPartPieces(saw, (extent) => {
      const blade = extent("blade");
      assertNear(blade.z.low, -0.04, "back");
      assertNear(blade.z.high, 0.04, "working face");
    }, detail);
});

test("cuts the stated teeth and spreads the cheeks of a hand saw as stated", () =>
  readPartPieces(
    AutoMovieArchetypeHandSaw.part({
      length: 0.5, blade: 0.4, bladeWidth: 0.08, gripDiameter: 0.035, gripLength: 0.12,
      teeth: 20, toothDepth: 0.01, cheekDiameter: 0.016, cheekSpacing: 0.06,
    }),
    (_, points) => {
      const blade = points("blade");
      const heights = [...new Set(at(blade, 2, 0.04).map(([, y]) => y.toFixed(6)))].map(Number);
      heights.sort((a, b) => a - b);
      assert.equal(heights.length, 20);
      for (const [index, y] of heights.entries())
        assert.ok(Math.abs(y - 0.1 - (index + 0.5) * 0.02) <= 1e-6, `tooth ${index} at ${y}`);
      const depths = [...new Set(blade.map(([, , z]) => z.toFixed(6)))].map(Number);
      assert.deepEqual(depths.sort((a, b) => a - b), [-0.04, 0.03, 0.04]);
      // A cheek leaves the bar one bar's radius before its end, square to the line of the push,
      // and ends its own radius over the root of the blade.
      const push = Math.hypot(0.5, 0.08);
      for (const [name, side] of [["heelFront", 1], ["heelBack", -1]] as const) {
        const end = [0, 0.1 + 0.008, side * 0.03] as const;
        const rise = end[1] - 0.05 + (side * 0.0425 * 0.08) / push;
        const run = end[2] - (side * 0.0425 * 0.5) / push;
        const length = Math.hypot(rise, run);
        const over = points(name).map(([x, y, z]) => ({
          beyond: ((y - end[1]) * rise + (z - end[2]) * run) / length,
          away: Math.hypot(x, y - end[1], z - end[2]),
        }));
        assert.ok(over.every(({ beyond }) => beyond <= 1e-6), `${name} ends at the blade`);
        const cap = over.filter(({ beyond }) => Math.abs(beyond) <= 1e-6);
        assert.ok(cap.length >= 3, `${name} reaches the blade`);
        assert.ok(Math.abs(Math.max(...cap.map(({ away }) => away)) - 0.008) <= 1e-6, `${name} radius`);
      }
    },
    "high",
  ));

test("spreads the stated tines over the width of a rake", () =>
  readPartPieces(AutoMovieArchetypeRake.part({ width: 0.39, tines: 5, tineGap: 2 }), (extent) => {
    // Five tines and four gaps of two tines fill thirteen tines' width.
    for (const index of [0, 1, 2, 3, 4]) {
      const { x } = extent(`tine${index}`);
      assertTriple([x.size, (x.low + x.high) / 2, 0], [0.03, 0.18 - 0.09 * index, 0], `tine ${index}`);
    }
  }));

test("grinds the point of a screwdriver to its stated sizes", () => {
  const driver = AutoMovieArchetypeScrewdriver.part({
    tip: "slot", length: 0.25, blade: 0.08, shankDiameter: 0.006, gripLength: 0.08,
    tipLength: 0.012, tipThickness: 0.002, tipEdge: 0.001, tipWidth: 0.009,
  });
  readObjects({ driver }, ({ site }) =>
    assertTriple(site("driver", "grip").at, [0, 0.17 - 0.04, 0], "a shorter hold"),
  );
  readPartPieces(driver, (_, points) => {
    const tip = points("tip");
    for (const [y, width, depth] of [[0.238, 0.006, 0.002], [0.25, 0.009, 0.001]] as const) {
      const ring = at(tip, 1, y);
      assertTriple([2 * widest(ring, 0), 2 * widest(ring, 2), 0], [width, depth, 0], `at ${y}`);
    }
  }, "high");
});

test("lays the stated blades evenly in the cartridge of a razor", () =>
  readPartPieces(
    AutoMovieArchetypeShavingRazor.part({
      length: 0.14, headWidth: 0.042, headHeight: 0.02, headLength: 0.018, blades: 4,
      bladeRise: 0.0005, build: { bladeLength: 0.9, bladeDepth: 0.06, bladeField: 0.8 },
    }),
    (extent) => {
      for (const index of [0, 1, 2, 3]) {
        const { x, y, z } = extent(`blade${index}`);
        assertTriple([x.size, y.low, y.high], [0.9 * 0.042, 0.02, 0.0205], `blade ${index}`);
        assertNear(z.size, 0.06 * 0.018, "depth of a blade");
        assertNear((z.low + z.high) / 2, 0.131 + (index - 1.5) * 0.2 * 0.018, `place of blade ${index}`);
      }
    },
  ));

test("joins the fork of a shovel at its stated sizes from the shaft to the bar", () => {
  const shovel = AutoMovieArchetypeShovel.part({
    length: 1.2, gripHeight: 0.13, crossbar: 0.14, forkHeight: 0.03, armThickness: 0.02,
    armDepth: 0.022, barDiameter: 0.03, bladeHeight: 0.32, sheet: 0.003, step: 0.02, dish: 0.03,
    kg: 2.5,
  });
  readObjects({ shovel }, ({ site, weigh }) => {
    assertNear(weigh("shovel").mass, 2.5, "mass");
    assertTriple(site("shovel", "grip").at, [0, 1.185, 0], "bar");
    assertTriple(site("shovel", "supportGrip").at, [0, (0.32 + 1.07) / 2, 0], "shaft");
    assertTriple(site("shovel", "step").at, [0, 0.32, 0.005], "tread");
  });
  readPartPieces(shovel, (extent) => {
    const read = (piece: string): readonly Point[] => {
      const { x, y, z } = extent(piece);
      return [[x.low, x.high, 0], [y.low, y.high, 0], [z.low, z.high, 0]];
    };
    for (const [piece, sizes] of [
      ["bridge", [[-0.07, 0.07, 0], [1.07, 1.1, 0], [-0.011, 0.011, 0]]],
      ["armLeft", [[0.05, 0.07, 0], [1.1, 1.185, 0], [-0.011, 0.011, 0]]],
      ["armRight", [[-0.07, -0.05, 0], [1.1, 1.185, 0], [-0.011, 0.011, 0]]],
      ["bar", [[-0.07, 0.07, 0], [1.17, 1.2, 0], [-0.015, 0.015, 0]]],
      ["tread", [[-0.11, 0.11, 0], [0.314, 0.32, 0], [-0.02, 0.03, 0]]],
    ] as const)
      for (const [axis, range] of read(piece).entries())
        assertTriple(range, sizes[axis]!, `${piece} along ${"xyz"[axis]}`);
  });
});

test("strings the line of a spinning rod through evenly spaced guides on a whole blank", () => {
  const rod = AutoMovieArchetypeSpinningRod.part({
    length: 1.8, gripLength: 0.15, gripDiameter: 0.03, blankDiameter: 0.014, tipDiameter: 0.004,
    reelRise: 0.04, reelHeight: 0.04, spoolLength: 0.03, guides: 3, guide: 0.014, guideWire: 0.002,
    crank: 0.05, handleReach: 0.06, knobLength: 0.03, knobDiameter: 0.02, kg: 0.5,
  });
  readObjects({ rod }, ({ site, weigh }) => {
    assertNear(weigh("rod").mass, 0.5, "mass");
    assertTriple(site("rod", "grip").at, [0, 0.075, 0], "grip");
    assertTriple(site("rod", "crankGrip").at, [-0.045, 0.14, -0.07], "knob");
    assertTriple(site("rod", "tip").at, [0, 1.8, 0], "tip");
  });
  readPartPieces(rod, (extent) => {
    // The spool ends at 240 mm, a third of the way from there to the tip between two guides.
    const heights = [0.759, 1.279, 1.799] as const;
    const joints = [0.15, 0.759, 1.279, 1.8] as const;
    let from: number = 0.24;
    for (const [index, height] of heights.entries()) {
      const ring = extent(`guide${index}`);
      assertTriple([ring.x.size, ring.y.low, ring.y.high], [0.018, height - 0.001, height + 0.001], "ring");
      assertNear((ring.z.low + ring.z.high) / 2, -(0.007 + 0.007 + 0.002), "ring under the blank");
      const line = extent(`line${index}`);
      assertTriple([line.y.low, line.y.high, 0], [from, height, 0], `line ${index}`, 2e-4);
      from = height;
      const link = extent(`bowLink${index}`);
      assertTriple([link.y.low, link.y.high, 0], [joints[index]!, joints[index + 1]!, 0], `link ${index}`);
      // The blank narrows evenly from the grip to the tip.
      const wide = 0.014 - (0.01 * (joints[index]! - 0.15)) / 1.65;
      assertTriple([link.x.size, 0, 0], [wide, 0, 0], `width of link ${index}`);
    }
  });
});

test("rounds the end of a table knife over the width of its blade at four widths", () => {
  for (const width of [0.016, 0.018, 0.022, 0.026]) {
    const knife = AutoMovieArchetypeTableKnife.part({
      length: 0.23, blade: 0.11, bladeWidth: width, bladeThickness: 0.002, gripLength: 0.09,
    });
    readObjects({ knife }, ({ site }) =>
      assertTriple(site("knife", "grip").at, [0, 0.12 - 0.045, 0], "hold behind the blade"),
    );
    readPartPieces(knife, (extent, points) => {
      assertNear(extent("blade").x.size, 0.002, "thickness of the back");
      // A quarter oval leaves the straight edge along it and meets the back square.
      const edge = points("blade")
        .filter(([x, y]) => Math.abs(x) <= 1e-9 && y >= 0.23 - width - 1e-9)
        .map(([, y, z]) => [(y - 0.23 + width) / width, (z + width / 2 - 0.002) / (width - 0.002)] as const);
      for (const step of [0, 1, 2, 3, 4, 5]) {
        const turn = (step * Math.PI) / 10;
        assert.ok(
          edge.some(([along, up]) =>
            Math.abs(along - Math.sin(turn)) <= 1e-6 && Math.abs(up - Math.cos(turn)) <= 1e-6),
          `step ${step} of the round end`,
        );
      }
      // The surface between two steps keeps to the oval within a hundredth of its size.
      for (const [along, up] of edge)
        assert.ok(Math.abs(Math.hypot(along, up) - 1) <= 0.01, `edge at ${along}, ${up}`);
    }, "high");
  }
});

test("stands a sawhorse on four feet at its stated spread and span", () => {
  // Legs of 650 mm and 750 mm rise 600 mm to the middle of the beam.
  for (const [spread, rungRise, half, height] of [[0.5, 0.13, 0.2, 0.12], [0.9, 0.25, 0.3, 0.2]] as const) {
    const horse = AutoMovieArchetypeWoodStock.part({
      kind: "sawhorse", height: 0.63, length: 1, width: 0.12, beamDepth: 0.06, legDiameter: 0.04,
      spread, legSpan: 0.5, rungRise, rungDiameter: 0.03, kg: 6,
    });
    readObjects({ horse }, ({ weigh }) => assertNear(weigh("horse").mass, 6, "mass"));
    const turned = turnParent(horse, { xyz: [1, 2, 3], xyzw: [0.5, 0.5, 0.5, 0.5] });
    readPartPieces(turned, (extent) => {
      assertNear(extent("beam").z.high, 3.63, "raised support");
      for (const end of ["Left", "Right"]) {
        const rung = extent(`rung${end}`);
        assertTriple([rung.x.low, rung.x.high, rung.z.low], [1 - half, 1 + half, 3 + height - 0.015], end);
      }
    });
    readPartPieces(horse, (extent) => {
      const beam = extent("beam");
      assertTriple([beam.x.size, beam.y.low, beam.z.size], [1, 0.57, 0.12], "beam");
      for (const [end, side] of [["Left", 1], ["Right", -1]] as const) {
        for (const face of ["Front", "Back"]) {
          const leg = extent(`leg${end}${face}`);
          assertTriple([(leg.x.low + leg.x.high) / 2, leg.x.size, leg.y.low], [side * 0.25, 0.04, 0],
            `${end} ${face} leg on the floor`);
        }
        const rung = extent(`rung${end}`);
        assertTriple([(rung.x.low + rung.x.high) / 2, (rung.y.low + rung.y.high) / 2, rung.y.size],
          [side * 0.25, height, 0.03], `${end} rung`);
        assertTriple([rung.z.low, rung.z.high, 0], [-half, half, 0], `${end} rung between the legs`);
      }
    });
  }
});

test("folds the sheet of a sanding block up its ends and narrows its back", () => {
  const block = AutoMovieArchetypeWoodworkingTool.part({
    kind: "sandingBlock", blockLength: 0.2, blockWidth: 0.08, blockHeight: 0.05, topInset: 0.006,
    sheetThickness: 0.001, sheetRise: 0.02, kg: 0.3,
  });
  assertObjectPart(block, { kg: 0.3, size: [0.08, 0.051, 0.2] });
  readPartPieces(block, (extent, points) => {
    const fold = extent("sheetFront");
    assertTriple([fold.y.low, fold.y.high, fold.z.high], [0.001, 0.021, 0.1], "folded end");
    const top = at(points("block"), 1, 0.051);
    assertTriple([widest(top, 0), widest(top, 2), 0], [0.034, 0.093, 0], "back for the hand");
  }, "high");
});

test("closes the corners of a longer tape case and stops its lock after the stated travel", () => {
  const tape = AutoMovieArchetypeWoodworkingTool.part({
    kind: "measuringTape", caseLength: 0.09, caseHeight: 0.08, cornerLength: 0.01,
    cornerHeight: 0.0085, buttonRise: 0.007, lockTravel: 0.004, kg: 0.35,
  });
  readObjects({ tape }, ({ site, weigh }) => {
    assertNear(weigh("tape").mass, 0.35, "mass");
    assertTriple(site("tape", "bladeLockPush", { bladeLock: 0.004 }).at, [0, 0.083, 0.054], "pressed");
    assert.throws(() => site("tape", "bladeLockPush", { bladeLock: 0.0041 }));
  });
  readPartPieces(tape, (extent) => {
    // Each leaning wall runs from the end of the level wall to the end of the upright one.
    const low = extent("caseLowCorner");
    const high = extent("caseHighCorner");
    assertTriple([low.y.low, low.z.high, extent("caseBottom").z.high], [0, 0.09, 0.08], "low corner");
    assertTriple([high.y.high, high.z.high, extent("caseTopFront").z.high], [0.08, 0.09, 0.08], "high corner");
    assertTriple([extent("caseChin").y.low, extent("caseFront").y.high, 0], [0.0085, 0.0715, 0], "front");
  });
});

test("scoops with a trowel of its author's sizes", () => {
  const trowel = AutoMovieArchetypeGardenTool.part({
    kind: "handTrowel", handleLength: 0.13, handleDiameter: 0.03, neckLength: 0.05,
    neckDiameter: 0.012, bladeLength: 0.18, bladeWidth: 0.08, bladeDepth: 0.03, bladeThickness: 0.002,
    kg: 0.2,
  });
  readObjects({ trowel }, ({ site, weigh }) => {
    assertNear(weigh("trowel").mass, 0.2, "mass");
    assertTriple(site("trowel", "scoopBlade").at, [0, 0.002, 0.27], "scoop");
    assertTriple(site("trowel", "grip").at, [0, 0.015, 0.065], "grip");
  });
  readPartPieces(trowel, (_, points) => {
    // The lips stand the scoop's depth over its own sheet of 2 mm.
    const scoop = points("blade");
    const mouth = at(scoop, 2, 0.18);
    assertTriple([widest(mouth, 0), widest(mouth, 1), widest(scoop, 2)], [0.04, 0.032, 0.36], "scoop");
    assertNear(Math.min(...scoop.map(([, y]) => y)), 0, "scoop on the ground");
    // The neck descends from the handle, so its round ends stand out by the slope of its own width.
    const neck = widest(points("neck"), 2);
    assert.ok(neck >= 0.13 + 0.05 + 0.012 - 1e-9 && neck <= 0.194, `neck inside the scoop: ${neck}`);
  }, "high");
});

test("rises each leaf of a seedling outward from its own side of the stem", () =>
  readPartPieces(
    AutoMovieArchetypeGardenTool.part({
      kind: "seedlingPlug", rootHeight: 0.07, stemHeight: 0.1, stemDiameter: 0.006, leafLength: 0.06,
      leafWidth: 0.03,
    }),
    (_, points) => {
      // A leaf rises by half of its run and is a twenty-fifth of its width thick.
      const slope = Math.hypot(1, 0.5);
      for (const [name, axis, side, share, foot] of [
        ["leafLeft", 0, 1, 1, 0.14],
        ["leafRight", 0, -1, 1, 0.14],
        ["leafFront", 2, 1, 0.75, 0.165],
        ["leafBack", 2, -1, 0.75, 0.165],
      ] as const) {
        const leaf = points(name);
        const [length, half] = [0.06 * share, 0.0006 * share];
        const out = Math.max(...leaf.map((point) => side * point[axis]));
        const up = Math.max(...leaf.map(([, y]) => y));
        assertTriple(
          [out, up, widest(leaf, axis === 0 ? 2 : 0)],
          [0.003 + (length + 0.5 * half) / slope, foot + (0.5 * length + half) / slope, 0.015 * share],
          name,
        );
      }
    },
    "high",
  ));

test("turns the opening of a scissors' thumb ring with its half and takes an author's rings", () => {
  const own = { length: 0.2, blade: 0.09, ring: 0.024, bow: 0.005, opening: 40 } as const;
  const ring = AutoMovieArchetypeShear.ringHandle({ ringBore: 0.03, rimWidth: 0.006 });
  const plain = AutoMovieArchetypeScissors.part({ ...own, bowHeight: 0.008, screw: 0.007, kg: 0.1 });
  readObjects(
    { plain, mounted: AutoMovieArchetypeScissors.part({ ...own, fingerHandle: ring, thumbHandle: ring }) },
    ({ site, weigh }) => {
      assertNear(weigh("plain").mass, 0.1, "mass");
      for (const pivot of [0, 20, 40]) {
        const turn = (pivot * Math.PI) / 180;
        for (const id of ["plain", "mounted"]) {
          const thumb = site(id, "thumbRing", { pivot });
          assertTriple(thumb.out, [0, 1, 0], "a thumb goes down through it");
          const finger = site(id, "fingerRing", { pivot });
          assertTriple(finger.out, [0, 1, 0], "a finger goes down through it");
        }
        assertTriple(site("plain", "thumbRing", { pivot }).along, [Math.sin(turn), 0, Math.cos(turn)], "thumb");
        assertTriple(site("plain", "fingerRing", { pivot }).along, [0, 0, 1], "finger");
      }
      // The shank of 76 mm ends beside the pivot by the outer radius of the scissors' own ring.
      assertTriple(site("mounted", "fingerRing").at, [0.017, -0.001, -0.076 - 0.021], "finger's ring");
      assertTriple(site("mounted", "thumbRing").at, [-0.017, 0.001, -0.076 - 0.021], "thumb's ring");
    },
  );
  const left = AutoMovieArchetypeScissors.part({ ...own, handedness: "left", fingerHandle: ring, thumbHandle: ring });
  readObjects({ left }, ({ site }) => {
    for (const pivot of [0, 20, 40]) {
      const angle = pivot * Math.PI / 180;
      assertTriple(site("left", "fingerRing", { pivot }).at,
        [-0.017, -0.001, -0.097], "left-handed finger ring");
      assertTriple(site("left", "thumbRing", { pivot }).at, [
        0.017 * Math.cos(angle) + 0.097 * Math.sin(angle),
        0.001,
        0.017 * Math.sin(angle) - 0.097 * Math.cos(angle),
      ], "left-handed thumb ring");
    }
  });
  readPartPieces(plain, (extent) =>
    assertTriple([extent("screw").x.size, extent("fingerRing").y.size, extent("thumbRing").y.size],
      [0.007, 0.008, 0.008], "screw and bows"),
  );
});

test("fits the slot, the pin and the blade's own outline of a folding knife", () => {
  const knife = AutoMovieArchetypeFoldingKnife.part({
    blade: 0.09, handle: 0.115, setback: 0.01, thickness: 0.016, slot: 0.004, pinRadius: 0.003,
    spacerHeight: 0.004, bladeWidth: 0.016, shape: { tip: 0.5, blunt: 0.05 }, kg: 0.12,
  });
  readObjects({ knife }, ({ weigh }) => assertNear(weigh("knife").mass, 0.12, "mass"));
  readPartPieces(knife, (extent, points) => {
    const [left, right] = [extent("scaleLeft"), extent("scaleRight")];
    assertTriple([left.x.low, right.x.high, left.x.high - right.x.low], [0.002, -0.002, 0.016], "slot");
    for (const blade of [0, 45, 90, 135, 180]) {
      const moving = extent("blade", { blade });
      assert.ok(moving.x.low > right.x.high && moving.x.high < left.x.low, `blade slot at ${blade}`);
    }
    const pin = extent("pin");
    assertTriple([pin.x.size, pin.y.size, pin.z.size], [0.016, 0.006, 0.006], "pin");
    const spacer = extent("spacer");
    assertTriple([spacer.x.size, spacer.y.size, spacer.y.low], [0.004, 0.004, -0.011], "spacer");
    // The point lies half way from the middle of the blade to its spine, a twentieth either way.
    const heights = at(points("blade"), 2, 0.015).map(([, y]) => y);
    assertTriple([Math.min(...heights), Math.max(...heights), 0], [0.0036, 0.0044, 0], "point");
  }, "high");
});

test("swells a brush to its belly and opens the eye of a needle at its stated width", () => {
  readPartPieces(AutoMovieArchetypeCraftTool.part({ belly: 0.006, bellyHeight: 0.01 }), (_, points) => {
    const hairs = points("hairs");
    for (const [z, radius] of [[0.278, 0.004], [0.288, 0.006], [0.3, 0.0015]] as const)
      assertTriple([widest(at(hairs, 2, z), 0), 0, 0], [radius, 0, 0], `tuft at ${z}`);
  });
  readPartPieces(
    AutoMovieArchetypeCraftTool.part({ kind: "needle", radius: 0.0005, eye: 0.002, eyeWidth: 0.0006, flat: 0.0012 }),
    (extent) => {
      const left = extent("eyeLeft");
      const right = extent("eyeRight");
      assertTriple([left.x.low, left.x.high, left.y.size], [0.0003, 0.0005, 0.0012], "left wall");
      assertTriple([right.x.low, right.x.high, left.z.high], [-0.0005, -0.0003, 0.003], "right wall");
      // A web of the shaft's radius closes the eye at either end.
      assertTriple([extent("eyeButt").z.high, extent("eyeHead").z.low, 0], [0.0005, 0.0025, 0], "eye");
    },
  );
  readObjects({ brush: AutoMovieArchetypeCraftTool.part({ give: 0.011 }) }, ({ site }) => {
    for (const lean of [-15, 0, 15]) {
      const angle = lean * Math.PI / 180;
      assertTriple(site("brush", "tip", { lean }).at,
        [0, -0.022 * Math.sin(angle), 0.278 + 0.022 * Math.cos(angle)], "partly bent hairs");
    }
  });
  // Hairs of 22 mm cannot bring their end 30 mm aside.
  refusePart(AutoMovieArchetypeCraftTool.part({ give: 0.03 }), /asin/);
});
