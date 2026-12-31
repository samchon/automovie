import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDrawnSizes } from "../../../internal/test/archetypes/assertDrawnSizes";
import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBaseballBat } from "./AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypeCricketBat } from "./AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeFieldHockeyStick } from "./AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeGolfClub } from "./AutoMovieArchetypeGolfClub";
import { AutoMovieArchetypeIceHockeyStick } from "./AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypePoloMallet } from "./AutoMovieArchetypePoloMallet";
import { AutoMovieArchetypeVaultingPole } from "./AutoMovieArchetypeVaultingPole";

const near = (
  actual: number,
  expected: number,
  what: string,
  tolerance: number = 1e-6,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${what}: ${actual} instead of ${expected}`,
  );

const INCH: number = 0.0254;
const [sine, cosine] = [Math.sin, Math.cos].map(
  (of) => (degrees: number): number => of((degrees * Math.PI) / 180),
) as [(degrees: number) => number, (degrees: number) => number];

test("stands a baseball bat on its knob with either hand's half of the handle", () => {
  readPart(AutoMovieArchetypeBaseballBat.part(), (bat) => {
    const length: number = 35.2 * INCH;
    bat.spans([-0.0325, 0, -0.0325], [0.0325, length, 0.0325]);
    // From the knob of 20 mm up to three tenths of the bat.
    const run: number = 0.3 * length - 0.02;
    bat.stands("grip", [0, 0.02 + run / 2, 0], [0, 0, -1]);
    bat.stands("primaryGrip", [0, 0.02 + 0.75 * run, 0], [0, 0, -1]);
    bat.stands("supportGrip", [0, 0.02 + 0.25 * run, 0], [0, 0, -1]);
    assertTriple(bat.port("grip").along, [0, 1, 0], "grip");
    // The ball meets it 5.5 in from the tip.
    bat.stands("face", [0, length - 5.5 * INCH, 0.0325], [0, 0, 1]);
    near(bat.weigh().mass, 33.9 * 0.028349523125, "mass");
    assert.deepEqual(bat.sites(), ["face", "grip", "primaryGrip", "supportGrip"]);
  });
  // A torpedo bat is thickest below its tip, so it balances nearer the hands.
  const fixture = openPartFixture({
    plain: AutoMovieArchetypeBaseballBat.part({ model: "t153", hands: 0.18 }),
    torpedo: AutoMovieArchetypeBaseballBat.part({ model: "t153", tipDiameter: 0.045, tipLength: 0.12, sweet: 0.15 }),
  });
  try {
    near(fixture.port("plain", "grip").at[1], 0.11, "a shorter grip");
    near(fixture.port("torpedo", "face").at[1], 35.2 * INCH - 0.15, "sweet spot");
    near(fixture.weigh("plain").mass, fixture.weigh("torpedo").mass, "mass");
    assert.ok(fixture.weigh("torpedo").centre[1] < fixture.weigh("plain").centre[1] - 0.005);
  } finally {
    fixture.close();
  }
});

test("bows the face of a cricket bat between its toe and its shoulders", () => {
  readPart(AutoMovieArchetypeCricketBat.part(), (bat) => {
    // The Laws' 96.52 cm by 10.8 cm; its spine lies 67 mm behind a face 12 mm back of 17.5 mm.
    bat.spans([-0.054, 0, -0.0615], [0.054, 0.9652, 0.0175]);
    const blade: number = 0.48 * 0.9652;
    bat.stands("grip", [0, (0.9652 + blade) / 2, 0], [0, 0, 1]);
    assertTriple(bat.port("grip").along, [0, 1, 0], "grip");
    // From 12 mm back at 0.2 m the face comes straight ahead to the shoulders.
    const left: number = (blade - 0.03 - blade / 2) / (blade - 0.03 - 0.2);
    bat.stands("blade", [0, blade / 2, 0.0175 - 0.012 * left], [0, 0, 1]);
    assertTriple(bat.port("blade").along, [1, 0, 0], "blade");
    near(bat.weigh().mass, 1.1, "mass");
    near(bat.weigh().centre[0], 0, "even");
  });
  // A blade that is thickest above its middle still has its face where the wood is.
  readPart(AutoMovieArchetypeCricketBat.part({ swell: 0.3 }), (bat) =>
    near(bat.port("blade").at[2], 0.0175 - 0.012 * ((0.24 * 0.9652) / 0.3), "face"));
});

test("bends the head of a field hockey stick to its toe at -X", () => {
  readPart(AutoMovieArchetypeFieldHockeyStick.part(), (stick) => {
    // A head 0.1 m long whose heel is flush with the shaft of 46 mm; a grip 30 mm thick.
    stick.spans([-0.077, 0, -0.03], [0.023, 1.05, 0]);
    stick.stands("grip", [0, 0.575, -0.015], [0, 0, 1]);
    assertTriple(stick.port("grip").along, [0, 1, 0], "grip");
    stick.stands("blade", [-0.027, 0.023, 0], [0, 0, 1]);
    assertTriple(stick.port("blade").along, [-1, 0, 0], "blade");
    near(stick.weigh().mass, 0.5, "mass");
    assert.ok(stick.weigh().centre[0] < 0, "the toe outweighs the heel");
  });
  readPart(AutoMovieArchetypeFieldHockeyStick.part({ toeLength: 0.12, length: 0.95, massKg: 0.6 }), (stick) => {
    stick.spans([-0.097, 0, -0.03], [0.023, 0.95, 0]);
    near(stick.weigh().mass, 0.6, "mass");
  });
});

test("keeps the shaft, neck and blade measurements on a straight ice hockey stick", () => {
  const stick = AutoMovieArchetypeIceHockeyStick.part({
    length: 1.5, neck: 0.1, lie: 90, reach: 0.3, curve: 0, bladeThickness: 0.012,
    width: 0.028, depth: 0.022, head: 0.07, massKg: 0.46,
  });
  readPart(stick, (built) => {
    near(built.weigh().mass, 0.46, "stick");
    built.stands("grip", [0, 0.8, 0]);
    built.stands("blade", [0.15, 0.035, 0.006]);
  });
  readPartPieces(stick, (extent) => {
    const shaft = extent("shaft");
    assertTriple([shaft.x.size, shaft.y.size, shaft.z.size], [0.028, 1.4, 0.022], "shaft");
    near(shaft.y.low, 0.1, "neck");
    const blade = extent("blade");
    assertTriple([blade.x.size, blade.y.size, blade.z.size], [0.3, 0.07, 0.012], "blade");
  });
});

test("leans the shaft of an ice hockey stick away from its toe by its lie", () => {
  const fixture = openPartFixture({
    left: AutoMovieArchetypeIceHockeyStick.part({ head: 0.06 }),
    right: AutoMovieArchetypeIceHockeyStick.part({ head: 0.06, hand: "right" }),
    flat: AutoMovieArchetypeIceHockeyStick.part({ head: 0.06, curve: 0, lie: 90 }),
  });
  try {
    for (const [id, toe] of [["left", 1], ["right", -1]] as const) {
      // Half way up 1.55 m of shaft from 80 mm over the heel, at 45 degrees.
      const reach: number = (0.08 + 0.775) * Math.SQRT1_2;
      const grip = fixture.port(id, "grip");
      assertTriple(grip.at, [-toe * reach, reach, 0], id);
      assertTriple(grip.out, [0, 0, 1], id);
      assertTriple(grip.along, [-toe * Math.SQRT1_2, Math.SQRT1_2, 0], id);
      const blade = fixture.port(id, "blade");
      assertTriple(blade.at, [toe * 0.16, 0.03, 0.03 / 4 + 0.0075], id);
      assertTriple(blade.along, [toe, 0, 0], id);
      const { min, max } = fixture.extent(id);
      near(min.y, 0, "flat on the ice");
      // The corner of the shaft's end is 1.63 m up it and 15 mm to its side.
      near(max.y, (1.63 + 0.015) * Math.SQRT1_2, "top");
      near(toe > 0 ? max.x : -min.x, 0.32, "toe", 2e-3);
      // The toe ends 30 mm ahead with half the blade's 15 mm before it.
      near(max.z, 0.0375, "curve", 2e-4);
      near(fixture.weigh(id).mass, 0.4, "mass");
    }
    near(fixture.weigh("left").centre[0], -fixture.weigh("right").centre[0], "mirrored");
    near(fixture.extent("flat").max.z, 0.0125, "a straight blade is thinner than the shaft");
    near(fixture.extent("flat").max.y, 1.63, "upright");
  } finally {
    fixture.close();
  }
});

test("keeps the measured head inside the club budget and sizes each shaft section", () => {
  const club = AutoMovieArchetypeGolfClub.part({
    kind: "iron", hand: "left", back: "leaning", lie: 60, loft: 25,
    length: 1.02, headWidth: 0.09, headHeight: 0.048, headDepth: 0.032,
    hoselDiameter: 0.018, hoselLength: 0.042, shaftDiameter: 0.012,
    gripDiameter: 0.026, gripLength: 0.24, massKg: 0.46, headKg: 0.29,
    colors: { head: "#364052", shaft: "#c8c9cb", grip: "#082429" },
  });
  const fixture = openPartFixture({ club });
  try {
    const masses = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "club" }, { type: "masses" },
    ));
    const head = Object.entries(masses).filter(([id]) => id.includes("head"));
    assert.equal(head.length, 1);
    near(head[0]![1], 0.29, "head", 1e-9);
    const other = Object.entries(masses).filter(([id]) => !id.includes("head"));
    near(other.reduce((sum, [, kg]) => sum + kg, 0), 0.17, "shaft, hosel and grip", 1e-9);
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "club" }, { type: "scene" },
    ));
    for (const [piece, paint] of [
      ["head", "#364052"], ["hosel", "#c8c9cb"], ["shaft", "#c8c9cb"], ["grip", "#082429"],
    ] as const) {
      const cells = scene.parts.filter(({ id }) => id.includes(piece));
      assert.ok(cells.length > 0, piece);
      for (const cell of cells)
        assert.equal(scene.materials.find(({ id }) => id === cell.material)?.baseColor.hex, paint, piece);
    }
    near(fixture.weigh("club").mass, 0.46, "whole club", 1e-9);
    assert.deepEqual(tallyPartColors(fixture, "club"), {
      "#364052": 1, "#c8c9cb": 2, "#082429": 1,
    });
    assertTriple(fixture.port("club", "primaryGrip").at, [0, 0.885, 0], "lower hand");
    assertTriple(fixture.port("club", "supportGrip").at, [0, 1.005, 0], "upper hand");
  } finally {
    fixture.close();
  }
  readPartPieces(club, (extent) => {
    const hosel = extent("hosel");
    near(hosel.x.size, 0.018, "hosel diameter");
    near(hosel.y.low, 0.069, "halfway up head");
    near(hosel.y.high, 0.135, "shaft joint");
    near(extent("shaft").x.size, 0.012, "shaft diameter");
    near(extent("shaft").y.size, 0.69, "length of exposed shaft");
    near(extent("grip").x.size, 0.026, "grip diameter");
    near(extent("grip").y.size, 0.24, "grip length");
  });
});

test("leans the face of a golf club by its loft and its sole by its lie", () => {
  readPart(AutoMovieArchetypeGolfClub.part({ kind: "iron" }), (iron) => {
    // A blade 20 mm deep and 50 mm high that leans back by 30 degrees.
    const fall: number = (0.05 * Math.tan(Math.PI / 6)) / 2;
    iron.spans([-0.075, 0, -0.01 - fall], [0.012, 37 * INCH, 0.01 + fall]);
    iron.stands("face", [-0.0375, 0.025, 0.01], [0, 0.5, Math.sqrt(0.75)]);
    assertTriple(iron.port("face").along, [1, 0, 0], "to the heel");
    iron.stands("head", [-0.0375, 0.025, 0], [0, -1, 0]);
    iron.stands("grip", [0, 37 * INCH - 0.13335, 0], [0, 0, -1]);
    // The lower hand is the one nearest the head.
    iron.stands("primaryGrip", [0, 37 * INCH - 0.75 * 0.2667, 0], [0, 0, -1]);
    iron.stands("supportGrip", [0, 37 * INCH - 0.25 * 0.2667, 0], [0, 0, -1]);
    near(iron.weigh().mass, 0.4, "mass");
  });
  readPart(AutoMovieArchetypeGolfClub.part({ hand: "left", lie: 56, length: 1.15 }), (driver) => {
    const [s, c] = [sine(34), cosine(34)];
    // It stands on the toe of a head 0.11 m wide, so its heel hangs over the ground.
    const heel: number = 0.11 * s;
    const face = driver.port("face");
    assertTriple(face.at, [0.055 * c + 0.03 * s, heel - 0.055 * s + 0.03 * c, 0.05], "face");
    assertTriple(face.along, [-c, s, 0], "to the heel");
    assertTriple(face.out, [sine(10.5) * s, sine(10.5) * c, cosine(10.5)], "face faces");
    driver.stands(
      "head",
      [0.055 * c + 0.03 * s, heel - 0.055 * s + 0.03 * c, 0],
      [0, -1, 0],
    );
    near(driver.port("grip").at[1], heel + 1.15 - 0.13335, "grip");
    near(driver.weigh().mass, 0.29, "mass");
  });
});

test("sets the head of each golf club on its toe at any lie, loft and back", () => {
  for (const [kind, back, width, depth, height, loft, lie] of [
    ["driver", "upright", 0.12, 0.1, 0.06, 12, 60],
    ["driver", "leaning", 0.12, 0.1, 0.06, 20, 50],
    ["iron", "leaning", 0.08, 0.03, 0.06, 45, 64],
    ["putter", "upright", 0.09, 0.03, 0.03, 4, 70],
  ] as const) {
    const what: string = `${kind} ${back}`;
    const fixture = openPartFixture({
      club: AutoMovieArchetypeGolfClub.part({
        kind, back, loft, lie, length: 1, gripDiameter: 0.02, hoselDiameter: 0.012,
        headWidth: width, headDepth: depth, headHeight: height,
      }),
    });
    try {
      const [s, c] = [cosine(lie), sine(lie)];
      // The heel hangs over the toe by what the head's width rises.
      const face = fixture.port("club", "face");
      assertTriple(
        face.at,
        [-(width * c + height * s) / 2, (width * s + height * c) / 2, depth / 2],
        what,
      );
      assertTriple(face.out, [-sine(loft) * s, sine(loft) * c, cosine(loft)], what);
      const { min, max } = fixture.extent("club");
      near(min.y, 0, `${what} stands on its toe`);
      near(max.y, width * s + 1, `${what} length`);
      const fall: number = (height * Math.tan((loft * Math.PI) / 180)) / 2;
      near(max.z, depth / 2 + fall, `${what} sole ahead`);
      near(min.z, -depth / 2 - (back === "upright" ? 0 : fall), `${what} back`);
    } finally {
      fixture.close();
    }
  }
});

test("leans the shaft of an ice hockey stick at another lie for either hand", () => {
  for (const [hand, toe] of [["left", 1], ["right", -1]] as const)
    readPart(AutoMovieArchetypeIceHockeyStick.part({
      hand, lie: 120, length: 1.5, neck: 0.1, reach: 0.3, head: 0.07, width: 0.04, curve: 0.02,
    }), (stick) => {
      const grip = stick.port("grip");
      // The middle of the shaft lies 0.8 m from the heel, 30 degrees off upright.
      assertTriple(grip.at, [-toe * 0.4, 0.8 * cosine(30), 0], hand);
      assertTriple(grip.along, [-toe * 0.5, cosine(30), 0], hand);
      assertTriple(stick.port("blade").at, [toe * 0.15, 0.035, 0.0125], hand);
    });
  const fixture = openPartFixture({
    stick: AutoMovieArchetypeIceHockeyStick.part({ lie: 120, length: 1.5, width: 0.04 }),
  });
  try {
    near(fixture.extent("stick").max.y, 1.5 * cosine(30) + 0.02 * 0.5, "top");
    near(fixture.extent("stick").min.y, 0, "flat on the ice");
  } finally {
    fixture.close();
  }
});

test("stands a polo mallet on the lower end of its head", () => {
  readPart(AutoMovieArchetypePoloMallet.part(), (mallet) => {
    mallet.stands("grip", [0, 1.1192, 0], [0, 0, -1]);
    mallet.stands("sling", [0, 1.1592, -0.0165], [0, 0, -1]);
    mallet.stands("head", [0, 0.0225, 0], [0, -1, 0]);
    mallet.stands("face", [0, 0.0225, 0.0225], [0, 0, 1]);
    near(mallet.weigh().mass, 0.45, "mass");
  });
  const fixture = openPartFixture({
    level: AutoMovieArchetypePoloMallet.part(),
    leaning: AutoMovieArchetypePoloMallet.part({ headLean: 30 }),
  });
  try {
    const { min, max } = fixture.extent("level");
    near(min.x, -0.105, "head");
    near(max.x, 0.105, "head");
    near(min.y, 0, "ground");
    // The ends of a head of 0.21 m have their middles 0.165 m apart.
    const lifted: number = (0.165 / 2) * 0.5;
    near(fixture.extent("leaning").min.y, 0, "ground", 5e-4);
    assertTriple(fixture.port("leaning", "head").at, [0, 0.0225 + lifted, 0], "head");
    assertTriple(fixture.port("leaning", "face").along, [cosine(30), 0.5, 0], "face");
    near(fixture.port("leaning", "grip").at[1], 1.1192 + lifted, "grip");
  } finally {
    fixture.close();
  }
});

test("whips the cane of a polo mallet between its head and its grip", () => {
  readPart(AutoMovieArchetypePoloMallet.part({ whip: { length: 0.4, turn: 40, links: 4 } }), (mallet) => {
    mallet.stands("head", [0, 0.0225, 0], [0, -1, 0]);
    near(mallet.weigh().mass, 0.45, "mass");
    // The highest of three hinges lies 0.3 m over the axis of the head.
    mallet.shifts("head", { whip3: 10 }, [0, 0.3 * (1 - cosine(10)), -0.3 * sine(10)]);
    mallet.shifts("grip", { whip1: 10, whip2: 10, whip3: 10 }, [0, 0, 0]);
    mallet.refuses({ whip1: 10.1 }, { whip3: -10.1 });
  });
});

test("bends a vaulting pole until its ends come as near as fibreglass survives", () => {
  readPart(AutoMovieArchetypeVaultingPole.part(), (pole) => {
    // 7 ft 8 in, the upper hand 0.1 m under the top.
    const length: number = 92 * INCH;
    const top: number = length - 0.1;
    pole.spans([-0.015, 0, -0.015], [0.015, length, 0.015]);
    pole.stands("tip", [0, 0, 0], [0, -1, 0]);
    pole.stands("topGrip", [0, top - 0.05, 0], [0, 0, -1]);
    pole.stands("lowerGrip", [0, top - 0.5, 0], [0, 0, -1]);
    pole.stands("shaftGrip", [0, length / 2, 0], [0, 0, -1]);
    near(pole.weigh().mass, 1.5, "mass");
    // Twelve links of 0.186 m turn by 190 degrees in all.
    const most: number = 190 / 12;
    const bent = Object.fromEntries(
      Array.from({ length: 11 }, (_, k) => [`bend${k + 1}`, most]),
    );
    const { at } = pole.port("tip", bent);
    near(at[0], 0, "in one plane");
    const chord: number = Math.hypot(at[1] - top, at[2]) / top;
    assert.ok(chord > 0.6 && chord < 0.61, `ends at ${chord} of the length`);
    // It bows toward +Z between the tip and the hand.
    const half = pole.port("shaftGrip", bent).at;
    const across: number = (half[2] * (top - at[1]) - at[2] * (top - half[1])) / (chord * top);
    assert.ok(across > 0.5, `bows ${across} m ahead`);
    pole.shifts("topGrip", bent, [0, 0, 0]);
    // The lower hand holds the tenth link.
    pole.shifts("lowerGrip", { bend9: most }, [0, 0, 0]);
    assert.ok(pole.port("lowerGrip", { bend10: most }).at[2] < -0.02);
    pole.refuses({ bend1: most + 0.01 }, { bend11: -most - 0.01 });
  });
  readPart(AutoMovieArchetypeVaultingPole.part({ series: "520", links: 2, turn: 60, hold: 0.2 }), (pole) => {
    const top: number = 205 * INCH - 0.2;
    pole.shifts("tip", { bend1: 30 }, [0, (top / 2) * (1 - cosine(30)), -top / 4]);
  });
});

test("draws the sizes of clubs and sticks from what is published", () => {
  assertDrawnSizes({
    driver: {
      make: (length) => AutoMovieArchetypeGolfClub.part({ kind: "driver", length }),
      band: AutoMovieArchetypeGolfClub.BANDS.driver.length!,
      read: (fixture, id) => fixture.extent(id).max.y,
    },
    putter: {
      make: (length) => AutoMovieArchetypeGolfClub.part({ kind: "putter", length }),
      band: AutoMovieArchetypeGolfClub.BANDS.putter.length!,
      read: (fixture, id) => fixture.extent(id).max.y,
    },
    head: {
      make: (head) => AutoMovieArchetypeIceHockeyStick.part({ head }),
      band: AutoMovieArchetypeIceHockeyStick.BANDS.head!,
      read: (fixture, id) => 2 * fixture.port(id, "blade").at[1],
    },
  });
});

test("paints swung implements piece by piece and takes a keyed edit", () => {
  const own: string = "#0a141e";
  const fixture = openPartFixture({
    baseball: AutoMovieArchetypeBaseballBat.part({ colors: { wood: own } }),
    cricket: AutoMovieArchetypeCricketBat.part({ colors: { handle: own } }),
    field: AutoMovieArchetypeFieldHockeyStick.part({ colors: { grip: own } }),
    ice: AutoMovieArchetypeIceHockeyStick.part({ colors: { shaft: own } }),
    golf: AutoMovieArchetypeGolfClub.part({ colors: { grip: own } }),
    polo: AutoMovieArchetypePoloMallet.part({ colors: { sling: own } }),
    vault: AutoMovieArchetypeVaultingPole.part({ links: 5, colors: { pole: own } }),
  });
  try {
    for (const [id, expected] of Object.entries({
      baseball: { [own]: 4 },
      cricket: { "#e8d3a1": 1, [own]: 1 },
      field: { "#2b5797": 4, [own]: 1 },
      ice: { "#1d1d1d": 2, [own]: 1 },
      // A driver's head is dark; the hosel is painted like the shaft.
      golf: { "#2c2f33": 1, "#8a8d91": 2, [own]: 1 },
      polo: { "#d9c7a0": 1, "#c8a86b": 1, "#2b2622": 1, [own]: 1 },
      vault: { [own]: 5 },
    }))
      assert.deepEqual(tallyPartColors(fixture, id), expected, id);
    const taken = fixture.compiler.parts.update(
      AutoMovieArchetypePart.model("golf", AutoMovieArchetypePart.use(AutoMovieArchetypeGolfClub.part({ kind: "putter", hand: "left", length: 0.9 }))),
    );
    assert.ok(taken.success);
    near(fixture.port("golf", "face").at[0], 0.05, "a left-handed putter");
    near(fixture.extent("golf").max.y, 0.9, "its length");
  } finally {
    fixture.close();
  }
});

test("keeps the weight, the places and the size of swung implements in high detail", () =>
  assertHighDetailKeeps({
    baseball: AutoMovieArchetypeBaseballBat.part(),
    torpedo: AutoMovieArchetypeBaseballBat.part({ tipDiameter: 0.045, tipLength: 0.12 }),
    flared: AutoMovieArchetypeBaseballBat.part({ tipDiameter: 0.069, tipLength: 0.05 }),
    cricket: AutoMovieArchetypeCricketBat.part(),
    field: AutoMovieArchetypeFieldHockeyStick.part(),
    ice: AutoMovieArchetypeIceHockeyStick.part(),
    driver: AutoMovieArchetypeGolfClub.part(),
    iron: AutoMovieArchetypeGolfClub.part({ kind: "iron", lie: 62 }),
    polo: AutoMovieArchetypePoloMallet.part(),
    vault: AutoMovieArchetypeVaultingPole.part({ links: 4 }),
  }));
