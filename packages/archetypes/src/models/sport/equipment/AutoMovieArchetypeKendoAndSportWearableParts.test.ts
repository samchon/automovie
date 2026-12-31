import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeFootballFlag } from "./AutoMovieArchetypeFootballFlag";
import { AutoMovieArchetypeGlove } from "./AutoMovieArchetypeGlove";
import { AutoMovieArchetypeIceSkate } from "./AutoMovieArchetypeIceSkate";
import { AutoMovieArchetypeKendoDo } from "./AutoMovieArchetypeKendoDo";
import { AutoMovieArchetypeKendoKote } from "./AutoMovieArchetypeKendoKote";
import { AutoMovieArchetypeKendoMen } from "./AutoMovieArchetypeKendoMen";
import { AutoMovieArchetypeKendoTare } from "./AutoMovieArchetypeKendoTare";
import { AutoMovieArchetypeLandingMat } from "./AutoMovieArchetypeLandingMat";
import { AutoMovieArchetypeLariat } from "./AutoMovieArchetypeLariat";
import { AutoMovieArchetypePogoStick } from "./AutoMovieArchetypePogoStick";
import { AutoMovieArchetypeTransitionRack } from "./AutoMovieArchetypeTransitionRack";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-5,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

test("declares all four kendo armour pieces with struck targets and articulated hinges", () => {
  readPart(AutoMovieArchetypeKendoDo.part(), (kdo) => {
    near(kdo.weigh().mass, 1.2, "do mass");
    assert.deepEqual(kdo.sites(), ["hidariDo", "migiDo", "wear"]);
  });

  readPart(AutoMovieArchetypeKendoKote.part({ hand: "left" }), (kote) => {
    near(kote.weigh().mass, 0.25, "kote mass");
    assert.deepEqual(kote.sites(), ["kote", "wear"]);
    kote.refuses({ wrist: -5 });
  });

  readPart(AutoMovieArchetypeKendoMen.part({ bars: 6 }), (men) => {
    near(men.weigh().mass, 1.2, "men mass");
    assert.deepEqual(men.sites(), ["men", "tsuki", "wear"]);
    men.refuses({ throat: -5 });
  });

  readPart(AutoMovieArchetypeKendoTare.part(), (tare) => {
    near(tare.weigh().mass, 0.5, "tare mass");
    assert.deepEqual(tare.sites(), ["wear"]);
    tare.refuses({ hangMiddle: -5 });
  });
});

test("strikes either side of the do on the oval of its plate", () => {
  for (const [width, wrap, depth] of [[0.36, 0.16, 0.06], [0.44, 0.2, 0.08]] as const)
    readPart(AutoMovieArchetypeKendoDo.part({ width, wrap, depth, height: 0.4, plateHeight: 0.25 }), (plate) => {
      for (const [site, side] of [["hidariDo", 1], ["migiDo", -1]] as const) {
        const { at, out } = plate.port(site);
        // Halfway round from the front to the side of a quarter oval that starts at the back.
        near(at[0], side * (width / 2) * Math.SQRT1_2, `${site} across`);
        near(at[1], -0.2 + 0.125, `${site} up`);
        near(at[2], depth - wrap + wrap * Math.SQRT1_2, `${site} ahead`);
        assert.ok(side * out[0] > 0, `${site} faces its own side`);
      }
    });
});

test("spreads the thumb of a kote from the root of either hand's mitten", () => {
  for (const [hand, side] of [["left", -1], ["right", 1]] as const)
    for (const thumbSpread of [20, 50])
      readPartPieces(AutoMovieArchetypeKendoKote.part({
        hand, thumbSpread, width: 0.14, depth: 0.1, height: 0.3, cuffLength: 0.15,
        thumbDiameter: 0.04, thumbLength: 0.08, padThickness: 0.01,
      }), (extent) => {
        const angle: number = (thumbSpread * Math.PI) / 180;
        const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
        const { x, y } = extent("thumbTip");
        const what: string = `${hand} at ${thumbSpread} degrees`;
        near(side > 0 ? x.high : -x.low, 0.07 + 0.08 * sine + 0.02 * cosine, `${what} out`, 5e-4);
        near(y.high, 0.17 + 0.08 * cosine + 0.02 * sine, `${what} up`, 5e-4);
      });
});

test("wraps the side of a tare round its seam with the flap that hangs there", () => {
  // Three belt panels 0.12 m wide and 20 mm deep, each with a flap 0.1 m wide and 10 mm
  // thick on the middle of its front.
  readPartPieces(AutoMovieArchetypeKendoTare.part({
    width: 0.36, depth: 0.02, padThickness: 0.01, flapWidth: 0.1, beltTurn: 40,
  }), (extent) => {
    for (const [cap, lower, side] of [["Left", "left", 1], ["Right", "right", -1]] as const)
      for (const turned of [40, 0]) {
        const state = { [`wrap${cap}`]: turned - 40 };
        const angle: number = (turned * Math.PI) / 180;
        const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
        const what: string = `${lower} at ${turned} degrees`;
        const panel = extent(`belt${cap}`, state);
        const flap = extent(`${lower}Flap`, state);
        const outside = ({ x }: typeof panel): number => (side > 0 ? x.high : -x.low);
        near(outside(panel), 0.06 + 0.12 * cosine + 0.02 * sine, `${what} belt`);
        near(panel.z.low, -0.12 * sine, `${what} belt behind`);
        near(outside(flap), 0.06 + 0.11 * cosine + 0.03 * sine, `${what} flap`);
        near(flap.z.low, 0.02 * cosine - 0.11 * sine, `${what} flap behind`);
      }
  });
});

test("ends the straps of a glove's web on the thumb of either hand", () => {
  // The web widens by 90 mm over 120 mm, so the thumb leans along a 3:4:5 triangle.
  for (const [hand, side] of [["left", 1], ["right", -1]] as const)
    readPartPieces(AutoMovieArchetypeGlove.part({
      hand, width: 0.2, thickness: 0.07, length: 0.3, heelLength: 0.07, corner: 0.008,
      webBottom: 0.03, webTop: 0.12, webDepth: 0.12, webGap: 0.01, webStraps: 2, webThickness: 0.004,
    }), (extent) => {
      for (const [strap, first, last] of [["web0", 0.005, 0.055], ["web1", 0.065, 0.115]] as const) {
        const { x, y, z } = extent(strap);
        const what: string = `${hand} ${strap}`;
        near(side > 0 ? x.low : -x.high, 0.1, `${what} on the palm`);
        near(side > 0 ? x.high : -x.low, 0.13 + 0.6 * last + 0.8 * 0.008, `${what} on the thumb`);
        near(z.low, -0.08 + 0.8 * first - 0.6 * 0.008, `${what} near corner`);
        near(z.high, -0.08 + last, `${what} far corner`);
        near(y.low, 0.031, `${what} inside`);
        near(y.high, 0.035, `${what} outside`);
      }
    });
});

for (const [kind, hand] of [["fielder", "left"], ["catcher", "right"]] as const) {
  const size = AutoMovieArchetypeGlove.REFERENCE[kind];
  test(`keeps the stalls flat between the two faces of the open ${kind} glove`, () => {
    const fixture = openPartFixture({ glove: AutoMovieArchetypeGlove.part({ kind, hand }) });
    try {
      const { min, max } = fixture.extent("glove");
      near(min.y, 0, "back");
      near(max.y, size.thickness! / 2, "palm");
    } finally {
      fixture.close();
    }
  });

  test(`the ${kind} glove leans its thumb along the widening web`, () => {
    const fixture = openPartFixture({ glove: AutoMovieArchetypeGlove.part({ kind, hand }) });
    try {
      const { min, max } = fixture.extent("glove");
      const angle = Math.atan2(size.webTop! - size.webBottom!, size.webDepth!);
      const run = size.thumbLength! - size.heelLength! - size.tipLength!;
      const root = size.width! / 2 + size.webBottom!;
      const edge = root + size.thumbWidth! * Math.cos(angle) + run * Math.sin(angle);
      near(hand === "left" ? max.x : -min.x, edge, "outside of thumb before the tip");
    } finally {
      fixture.close();
    }
  });
}

test("a measured lariat hangs from its eye and leaves the coils loose", () => {
  const matter = { stretch: null, bend: 0.005, twist: 0.002, damping: 0.8, source: "rope fixture" };
  const compiler = new AutoMovieCompiler();
  try {
    const rope = readPartProducts(compiler, AutoMovieArchetypeLariat.part({ matter, turns: 2, lengths: 8 }));
    assert.deepEqual(rope.errors, []);
    assert.deepEqual(rope.controls, {});
    near(rope.weight!.mass, 0.6, "measured lariat");
    const held = new Set<string>();
    const loose = new Set<string>();
    for (const [id, cord] of Object.entries(rope.yields!)) {
      assert.equal(cord.type, "cord");
      assert.deepEqual(cord.matter, matter);
      if (id.includes("coil")) {
        assert.deepEqual(cord.held, []);
        loose.add(id);
      } else {
        assert.match(id, /loop\/loop|strand/);
        assert.equal(cord.held.length, 1);
        held.add(cord.held[0]!);
      }
    }
    assert.equal(held.size, 2);
    assert.ok(loose.size >= 2);
  } finally {
    compiler.close();
  }
});

test("allows stock for the complete lariat including the last turn of its tail", () => {
  const rope = { loop: 1, spoke: 0.7, diameter: 0.01, hondoLength: 0.1, turns: 2, coilRadius: 0.2 };
  // 1 m loop, 90 mm eye and two 400 mm coils, plus the strand sloping down 45 mm.
  const full = Math.PI * 1.89 + Math.hypot(0.7, 0.045);
  readPart(AutoMovieArchetypeLariat.part({ ...rope, length: full + 0.001 }), (built) =>
    near(built.port("spoke").at[2], 1.25, "accepted spoke"));
  refusePart(AutoMovieArchetypeLariat.part({ ...rope, length: full - 0.001 }), /lariat stock/);
  readPart(AutoMovieArchetypeLariat.part({ ...rope, turns: 1, length: full - 0.001 }), (built) =>
    near(built.port("coils").at[2], 1.55, "shorter coil"));
});

test("the lariat closes through the hondo as the hand takes up the rope", () => {
  const compiler = new AutoMovieCompiler();
  const colors = { rope: "#3f5612", hondo: "#ac4329" };
  const part = AutoMovieArchetypeLariat.part({
    loop: 1, hondoLength: 0.1, diameter: 0.01, turns: 2, lengths: 16,
    spoke: 0.7, slack: 0.15, coilRadius: 0.2, massKg: 0.52, colors,
  });
  const fixture = openPartFixture({ rope: part });
  try {
    const painted = tallyPartColors(fixture, "rope");
    assert.equal(painted[colors.hondo], 1);
    assert.ok(painted[colors.rope]! >= 4);
    near(fixture.weigh("rope").mass, 0.52, "whole rope");
    near(fixture.port("rope", "coils").at[2], 1.4, "slack beyond the hand");
    // At a vertex, each flat-ended strand projects its radius across half a turn step.
    const edge = 0.005 * Math.cos(Math.PI / 16);
    near(fixture.extent("rope").max.z, 1.8 + edge, "outside of the last coil");
    const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("rope", AutoMovieArchetypePart.use(part))));
    const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["extent", "mesh"], sites: [] }));
    const loop = model.model.parts.filter(({ id }) => id.includes("loop/loop")).map(({ id }) => id);
    assert.ok(loop.length > 0);
    assert.deepEqual(model.model.yields, {});
    readPart(part, (rope) => {
      const hand = rope.port("spoke").at[2];
      near(hand, 1.25, "hand beyond the eye");
      for (const close of [0, 0.225, 0.45]) {
        near(rope.follows("closing", "close", close), close / 0.45, "loop follower");
        near(rope.port("eye", { close }).at[2], 0.5 - close, "eye at edge");
        near(rope.port("spoke", { close }).at[2], hand + (2 * Math.PI - 1) * close, "taken up");
        const state = { close: [close] };
        const span = archetypeExtent(reader, "x", loop, state);
        const xs: number[] = [];
        for (const part of loop) {
          const { positions } = requireArchetypeFixture(reader.read({ type: "mesh", part, state })).mesh;
          for (let i = 0; i < positions.length; i += 3) xs.push(positions[i]!);
        }
        const diameter = 1 + 2 * edge - 2 * close;
        near(Math.max(...xs) - Math.min(...xs), diameter, "drawn loop");
        near(span.size, diameter, "diameter including both strands");
      }
      rope.refuses({ close: 0.451 });
    });
  } finally {
    fixture.close();
    compiler.close();
  }
});

test("binds the skate runner and hollow in metres", () => {
  const skate = AutoMovieArchetypePart.use(AutoMovieArchetypeIceSkate.part({
    blade: { dimension: "blade" }, thickness: { dimension: "thickness" },
    hollow: { dimension: "hollow" }, rocker: { dimension: "rocker" },
  }), {
    draw: {
      family: "runner",
      units: { blade: "m", thickness: "m", hollow: "m", rocker: "m" },
      fixed: { blade: 0.3, thickness: 0.004, hollow: 0.02, rocker: 3 },
    },
  });
  readPart(skate, (part) => {
    part.stands("leftEdge", [0.002, 0, 0]);
    part.stands("rightEdge", [-0.002, 0, 0]);
  });
  const compiler = new AutoMovieCompiler();
  try {
    const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("skate", skate)));
    const reader = requireArchetypeFixture(
      compiler.model.prepare(model, { tables: ["mesh"], sites: [] }),
    );
    const runner = model.model.parts.find(({ id }) => id.includes("runner"));
    assert.ok(runner);
    const { positions } = requireArchetypeFixture(
      reader.read({ type: "mesh", part: runner.id, state: {} }),
    ).mesh;
    for (const [z, y] of [[-0.15, 0.00385], [0, 0.0001], [0.15, 0.00385]] as const)
      assert.ok(positions.some((value, index) =>
        index % 3 === 1 && Math.abs(value - y) < 1e-7 && Math.abs(positions[index + 1]! - z) < 1e-7,
      ), `runner at ${z} m`);
  } finally {
    compiler.close();
  }
});

test("declares baseball glove, ice skate, flag, landing mat, lariat, pogo stick and transition rack", () => {
  readPart(AutoMovieArchetypeGlove.part({ kind: "fielder" }), (fielder) => {
    near(fielder.weigh().mass, 0.6, "fielder mass");
    assert.deepEqual(fielder.sites(), ["hand", "pocket"]);
    fielder.refuses({ fold: -10 });
  });
  readPart(AutoMovieArchetypeGlove.part({ kind: "catcher", hand: "right" }), (mitt) => {
    near(mitt.weigh().mass, 0.8, "catcher mass");
    assert.deepEqual(mitt.sites(), ["hand", "pocket"]);
  });

  readPart(AutoMovieArchetypeIceSkate.part(), (skate) => {
    near(skate.weigh().mass, 0.7, "skate mass");
    assert.deepEqual(skate.sites(), ["blade", "boot", "leftEdge", "rightEdge"]);
    skate.refuses({ ankle: -5 });
  });

  readPart(AutoMovieArchetypeFootballFlag.part(), (flag) => {
    near(flag.weigh().mass, 0.02, "flag mass");
    assert.deepEqual(flag.sites(), ["grip", "mount", "tip"]);
    flag.refuses({ fold1: 90 });
  });

  readPart(AutoMovieArchetypeLandingMat.part({ kind: "poleVault", frontPads: true }), (mat) => {
    near(mat.weigh().mass, 450, "mat mass");
    assert.deepEqual(mat.sites(), ["top"]);
  });

  const foamMat = AutoMovieArchetypeLandingMat.part({
    kind: "highJump",
    foam: {
      area: 0.25,
      readings: [{ load: 700, depth: 0.22 }],
      greatest: 0.45,
      source: "high-jump mat compression test",
    },
  });
  readPart(foamMat, (mat) => {
    near(mat.weigh().mass, 450, "foam mat mass");
    assert.deepEqual(mat.sites(), ["top"]);
  });
  const bedUse = foamMat.uses["mat/bed"];
  assert.ok(bedUse !== undefined && "type" in bedUse.part && bedUse.part.type === "leaf");
  assert.equal(bedUse.part.yields?.type, "squeeze");
  assert.equal(bedUse.part.drawing, undefined);

  readPart(AutoMovieArchetypeLariat.part({ turns: 3 }), (rope) => {
    near(rope.weigh().mass, 0.6, "lariat mass");
    assert.deepEqual(rope.sites(), ["coils", "eye", "hondo", "loop", "spoke", "tail"]);
    rope.refuses({ close: -0.05 });
  });

  readPart(AutoMovieArchetypePogoStick.part(), (pogo) => {
    near(pogo.weigh().mass, 3.5, "pogo mass");
    assert.deepEqual(pogo.sites(), ["foot", "leftGrip", "leftPedal", "rightGrip", "rightPedal"]);
    const rest = pogo.port("foot").at;
    const pushed = pogo.port("foot", { tip: 0.1 }).at;
    near(pushed[1] - rest[1], 0.1, "tip slides up");
    pogo.refuses({ tip: -0.01 });
  });

  readPart(AutoMovieArchetypeTransitionRack.part(), (rack) => {
    near(rack.weigh().mass, 15, "rack mass");
    assert.deepEqual(rack.sites(), ["bar"]);
    rack.stands("bar", [0, 0.8, 0], [0, 1, 0]);
  });
});

test("keeps mass, places and size of kendo and sport equipment parts in high detail", () =>
  assertHighDetailKeeps({
    kendoDo: AutoMovieArchetypeKendoDo.part(),
    kendoKote: AutoMovieArchetypeKendoKote.part(),
    kendoMen: AutoMovieArchetypeKendoMen.part({ bars: 6 }),
    kendoTare: AutoMovieArchetypeKendoTare.part(),
    fielderGlove: AutoMovieArchetypeGlove.part({ kind: "fielder" }),
    catcherGlove: AutoMovieArchetypeGlove.part({ kind: "catcher" }),
    iceSkate: AutoMovieArchetypeIceSkate.part(),
    footballFlag: AutoMovieArchetypeFootballFlag.part(),
    landingMat: AutoMovieArchetypeLandingMat.part({ kind: "poleVault", frontPads: true }),
    lariat: AutoMovieArchetypeLariat.part({ turns: 2 }),
    pogoStick: AutoMovieArchetypePogoStick.part(),
    transitionRack: AutoMovieArchetypeTransitionRack.part(),
  }));
