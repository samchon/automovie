import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypeRunnerSled } from "./AutoMovieArchetypeRunnerSled";
import { AutoMovieArchetypeSki } from "./AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard } from "./AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeVaultingPole } from "./AutoMovieArchetypeVaultingPole";

test("sets the rider and the six knees on a shorter sled", () => {
  const custom = AutoMovieArchetypeRunnerSled.part({
    length: 1.2, width: 0.5, height: 0.22, nose: 0.2, seat: 0.25, barDepth: 0.06,
    runnerWidth: 0.014, runnerHeight: 0.03, kneeLength: 0.04, kneeInset: 0.12,
    inset: 0.06, deckThickness: 0.024, steer: 7, massKg: 6.6,
    colors: { runners: "#1b4167", wood: "#a67630" },
  });
  const fixture = openPartFixture({ custom, stock: AutoMovieArchetypeRunnerSled.part({ model: "flexibleFlyer48" }) });
  try {
    const stock = fixture.extent("stock");
    assertNear(stock.max.z - stock.min.z, 48 * 0.0254, "short catalogue sled");
    assertNear(fixture.weigh("custom").mass, 6.6, "custom mass");
    assertTriple(fixture.port("custom", "top").at, [0, 0.22, -0.1], "deck");
    assertTriple(fixture.port("custom", "leftRail").at, [0.25, 0.22, -0.35], "seat");
    assertTriple(fixture.port("custom", "rightFoot").at, [-0.19, 0.208, 0.54], "bar");
    assert.deepEqual(tallyPartColors(fixture, "custom"), { "#1b4167": 10, "#a67630": 2 });
  } finally {
    fixture.close();
  }
  assert.deepEqual(custom.bends?.map((entry) => entry.part), ["sled/leftRunner", "sled/rightRunner"]);
  readPartPieces(custom, (extent) => {
    for (const side of ["left", "right"]) {
      const curl = `${side}Curl`;
      const rest = extent(curl);
      const left = extent(curl, { steering: 7 });
      const right = extent(curl, { steering: -7 });
      assert.ok(left.x.high > rest.x.high && right.x.low < rest.x.low, "the bent runner takes its curl");
      assertNear(left.x.high - rest.x.high, rest.x.low - right.x.low, "equal turns either way");
      assertNear(left.y.high, rest.y.high, "curl stays under the bar");
    }
    for (const side of ["left", "right"])
      for (const [station, z] of [["Rear", -0.48], ["Middle", -0.1], ["Front", 0.28]] as const) {
        const knee = extent(`${side}Knee${station}`);
        assertTriple([knee.x.size, knee.y.low, knee.y.high], [0.014, 0.03, 0.196], station);
        assertNear(knee.z.low, z - 0.02, "rear edge");
        assertNear(knee.z.high, z + 0.02, "front edge");
      }
  });
  readPart(custom, (sled) => {
    const left = sled.port("leftFoot", { steering: 7 }).at;
    const right = sled.port("rightFoot", { steering: -7 }).at;
    assertTriple(left, [-right[0], right[1], right[2]], "mirrored steering");
    sled.refuses({ steering: 7.1 }, { steering: -7.1 });
  });
});

test("places both holds below the tip of a custom vaulting pole", () => {
  const pole = AutoMovieArchetypeVaultingPole.part({
    length: 4.5, hold: 0.15, handLength: 0.12, spacing: 0.5,
    diameter: 0.04, massKg: 2.1, links: 15, turn: 150,
  });
  readPart(pole, (part) => {
    part.spans([-0.02, 0, -0.02], [0.02, 4.5, 0.02]);
    part.stands("topGrip", [0, 4.29, 0]);
    part.stands("lowerGrip", [0, 3.79, 0]);
    assertNear(part.weigh().mass, 2.1, "pole mass");
    // A hinge 4.06 m above the plant end lies between the hands.
    for (const bend14 of [-10, -5, 5, 10]) {
      const angle = bend14 * Math.PI / 180;
      part.shifts("topGrip", { bend14 }, [0, 0, 0]);
      assertTriple(part.port("lowerGrip", { bend14 }).at,
        [0, 4.06 - 0.27 * Math.cos(angle), -0.27 * Math.sin(angle)], "moving hand");
    }
    part.refuses({ bend1: 10.1 }, { bend14: -10.1 });
  });
});

test("shapes the two ski ends independently and weighs the ski by its length", () => {
  const ski = AutoMovieArchetypeSki.part({
    length: 1.6, linearMass: 0.9, tipLength: 0.25, tailLength: 0.15, tipRise: 0.052,
    tailRise: 0.018, tip: 0.13, tail: 0.11, endWidth: 0.08, endThickness: 0.006,
    contact: 1.05, waist: 0.09, stance: 0.04,
  });
  readPart(ski, (built) => assertNear(built.weigh().mass, 1.44, "linear mass"));
  readPartPieces(ski, (_, points) => {
    const deck = points("ski");
    for (const [z, width, height] of [
      [-0.8, 0.08, 0.052], [-0.55, 0.13, 0], [0.65, 0.11, 0], [0.8, 0.08, 0.018],
    ] as const) {
      const section = deck.filter(([, , along]) => Math.abs(along - z) < 1e-6);
      for (const x of [-width / 2, width / 2])
        for (const y of [height, height + 0.006])
          assert.ok(section.some(([u, v]) => Math.abs(u - x) < 1e-6 && Math.abs(v - y) < 1e-6),
            `section at ${z}`);
    }
  });
});

test("opens a ski heel about its back edge after release", () => {
  const ski = AutoMovieArchetypeSki.part({
    size: "163cm", waist: 0.09, camber: 0.006, thickness: 0.014, stance: 0.04,
    bindingLength: 0.08, bindingHeight: 0.04, bindingWidth: 0.06, soleLength: 0.3,
    heelLift: 60, massKg: 1.6, colors: { ski: "#ad341c", binding: "#243c41" },
  });
  const fixture = openPartFixture({ ski });
  try {
    assertNear(fixture.weigh("ski").mass, 1.6, "one ski");
    assertTriple(fixture.port("ski", "stance").at, [0, 0.02, 0.04], "stance");
    assertTriple(fixture.port("ski", "leftEdge").at, [-0.045, 0.006, 0.04], "edge");
    assert.deepEqual(tallyPartColors(fixture, "ski"), { "#ad341c": 1, "#243c41": 2 });
  } finally {
    fixture.close();
  }
  readPartPieces(ski, (extent) => {
    assertNear(extent("ski").z.size, 1.63, "listed length");
    for (const heelLift of [0, 30, 60]) {
      const heel = extent("heelPiece", { bindingRelease: 1, heelLift });
      const angle = heelLift * Math.PI / 180;
      assertNear(heel.y.high, 0.02 + 0.08 * Math.sin(angle) + 0.04 * Math.cos(angle), "heel top");
      assertNear(heel.x.size, 0.06, "width");
    }
  });
  readPart(ski, (part) => part.refuses({ bindingRelease: 1, heelLift: 61 }));
  const shut = { bindingRelease: 0, heelLift: 0 };
  const free = { bindingRelease: 1, heelLift: 0 };
  assertPartPlay(ski, [shut, { ...shut, heelLift: 30 }], "bindingReleaseCatch");
  assertPartPlay(ski, [shut, free, { ...free, heelLift: 60 }, free, shut]);
});

test("releases the two snowboard straps independently and reverses both highbacks", () => {
  const params = {
    length: 1.6, waist: 0.26, stance: 0.6, padHeight: 0.02, padDepth: 0.14, opening: 110,
    thickness: 0.014, hip: 0.31, tip: 0.18, rise: 0.04, endLength: 0.22, instep: 0.14,
    strapWidth: 0.06, strapThickness: 0.007, backHeight: 0.23, backThickness: 0.012,
    massKg: 3.2, colors: { deck: "#296458", pads: "#408cb2", straps: "#112244" },
  } as const;
  for (const goofy of [false, true]) {
    const deck = AutoMovieArchetypeSnowboard.part({ ...params, goofy });
    const fixture = openPartFixture({ deck });
    try {
      assert.deepEqual(tallyPartColors(fixture, "deck"), {
        "#296458": 1, "#408cb2": 2, "#112244": 4,
      });
    } finally {
      fixture.close();
    }
    for (const [side, other] of [["front", "rear"], ["rear", "front"]] as const) {
      const shut = { frontBuckle: 0, rearBuckle: 0, frontStrap: 0, rearStrap: 0 };
      const free = { ...shut, [side + "Buckle"]: 1 };
      assertPartPlay(deck, [shut, free, { ...free, [side + "Strap"]: 90 }, free, shut]);
      assertPartPlay(deck, [shut, free, { ...free, [other + "Strap"]: 20 }], other + "BuckleCatch");
    }
    readPart(deck, (part) => {
      part.stands("frontBinding", [0, 0.034, -0.3]);
      part.stands("rearBinding", [0, 0.034, 0.3]);
      assertNear(part.weigh().mass, 3.2, "custom board");
      part.refuses({ frontBuckle: 1, frontStrap: 111 }, { rearBuckle: 1, rearStrap: 111 });
    });
    readPartPieces(deck, (extent, points) => {
      const skin = points("deck");
      for (const [z, width, bottom] of [[0, 0.26, 0], [0.58, 0.31, 0], [0.8, 0.18, 0.04]] as const)
        for (const side of [-1, 1])
          for (const y of [bottom, bottom + 0.014])
            assert.ok(skin.some(([x, h, station]) => Math.abs(x - side * width / 2) < 1e-6 &&
              Math.abs(h - y) < 1e-6 && Math.abs(station - z) < 1e-6), `deck at ${z}`);
      for (const side of ["front", "rear"]) {
        const back = extent(`${side}Highback`);
        assertNear(back.x.low, goofy ? 0.118 : -0.13, side);
        assertNear(back.y.high, 0.264, "back height");
        const rest = extent(`${side}StrapBody`);
        assertNear(rest.x.size, 0.06, "strap width");
        assertNear(rest.y.high, 0.174, "instep");
        const lifted = extent(`${side}StrapBody`, { [side + "Buckle"]: 1, [side + "Strap"]: 90 });
        assertNear(lifted.y.high, 0.174, "strap reaches up by the pad depth");
        assert.ok(lifted.z.high > rest.z.high);
      }
    });
  }
});

test("divides a vaulting pole at the drawn hold and keeps its top fixed", () => {
  const pole = AutoMovieArchetypeVaultingPole.part({
    length: { dimension: "shaft" }, hold: { dimension: "over" },
    handLength: { dimension: "palm" }, spacing: { dimension: "apart" },
    turn: 60, links: 3,
  });
  assert.equal(pole.bends?.length, 1);
  assert.equal(pole.bends?.[0]?.part, "pole/rod");
  readPart(AutoMovieArchetypePart.use(pole, {
    draw: {
      family: "holds", units: { shaft: "m", over: "m", palm: "m", apart: "m" },
      fixed: { shaft: 3.2, over: 0.2, palm: 0.12, apart: 1.2 },
    },
  }), (part) => {
    part.stands("topGrip", [0, 2.94, 0]);
    part.stands("lowerGrip", [0, 1.74, 0]);
    part.shifts("topGrip", { bend2: 20 }, [0, 0, 0]);
    const angle = Math.PI / 9;
    part.shifts("tip", { bend2: 20 }, [0, 2 - 2 * Math.cos(angle), -2 * Math.sin(angle)]);
    part.refuses({ bend2: 20.01 });
  });
  refusePart(AutoMovieArchetypeVaultingPole.part({ links: 2.5 }), /links|integer/i);
});
