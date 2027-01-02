import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { quantity } from "../../internal/templates/gym/authored-measures/quantity";
import { assertDrawnExtent } from "../../internal/test/archetypes/assertDrawnExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeBench } from "./AutoMovieArchetypeBench";
import { AutoMovieArchetypeCurlBar } from "./AutoMovieArchetypeCurlBar";
import { AutoMovieArchetypeDumbbell } from "./AutoMovieArchetypeDumbbell";
import { AutoMovieArchetypeKettlebell } from "./AutoMovieArchetypeKettlebell";
import { AutoMovieArchetypeTrapBar } from "./AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeWeightPlate } from "./AutoMovieArchetypeWeightPlate";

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

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

/** Two openings of 60 degrees whose middles lie 20 degrees over level. */
const OPENINGS = { inner: 0.08, outer: 0.17, span: 60, rise: 20 } as const;

/** How far the matter of that plate lies under its axis: the web below is twice as wide. */
const HANG = 0.00751796;

test("stands a plate on its rim with its bore through the middle", () => {
  readPart(AutoMovieArchetypeWeightPlate.part(), (plate) => {
    plate.spans([-0.225, 0, -0.029], [0.225, 0.45, 0.029]);
    near(plate.weigh().mass, 25, "mass");
    assertTriple(plate.weigh().centre, [0, 0.225, 0], "centre");
    // Both holes look the same way, so that the next plate goes on like the first.
    plate.stands("bore", [0, 0.225, -0.029], [0, 0, 1]);
    plate.stands("next", [0, 0.225, 0.029], [0, 0, 1]);
    plate.stands("frontFace", [0, 0.225, 0.029], [0, 0, 1]);
    plate.stands("backFace", [0, 0.225, -0.029], [0, 0, -1]);
    plate.stands("topRimEdge", [0, 0.45, 0], [0, 1, 0]);
    plate.stands("leftRimEdge", [0.225, 0.225, 0], [1, 0, 0]);
    plate.stands("rightRimEdge", [-0.225, 0.225, 0], [-1, 0, 0]);
    assert.ok(!plate.sites().includes("leftMouth"), "a disc has no openings");
  });
  readPart(AutoMovieArchetypeWeightPlate.part({ openings: OPENINGS }), (plate) => {
    near(plate.weigh().mass, 25, "mass with openings");
    assertTriple(plate.weigh().centre, [0, 0.225 - HANG, 0], "centre with openings");
    // Between the opening's far edge and the rim.
    const y: number = 0.225 + 0.1975 * sine(20);
    plate.stands("leftMouth", [0.1975 * cosine(20), y, 0], [cosine(20), sine(20), 0]);
    plate.stands("rightMouth", [-0.1975 * cosine(20), y, 0], [-cosine(20), sine(20), 0]);
  });
});

test("weighs either barbell by its rule and hangs a plate upright on it", () => {
  for (const [kind, end, kg] of [["mens", 1.1, 20], ["womens", 1.005, 15]] as const)
    readPart(AutoMovieArchetypeBarbell.part({ kind }), (bar) => {
      bar.spans([-end, -0.025, -0.025], [end, 0.025, 0.025]);
      near(bar.weigh().mass, kg, kind);
      assertTriple(bar.weigh().centre, [0, 0, 0], kind);
      bar.stands("leftGrip", [0.3, 0, 0], [0, 0, -1]);
      bar.stands("rightGrip", [-0.3, 0, 0], [0, 0, -1]);
      bar.stands("leftSleeveMount", [0.685, 0, 0], [1, 0, 0]);
      bar.stands("rightEnd", [-end, 0, 0], [-1, 0, 0]);
    });
  const disc = { key: "disc", part: AutoMovieArchetypeWeightPlate.part({ openings: OPENINGS }), port: "bore" };
  readPart(AutoMovieArchetypeBarbell.part({ leftPlates: [disc], rightPlates: [disc] }), (bar) => {
    near(bar.weigh().mass, 70, "20 kg and two plates of 25 kg");
    // An upright plate has its wider web below.
    assertTriple(bar.weigh().centre, [0, (-50 * HANG) / 70, 0], "centre");
    bar.stands("leftSleeveMount", [0.743, 0, 0], [1, 0, 0]);
    bar.spans([-1.1, -0.225, -0.225], [1.1, 0.225, 0.225]);
  });
});

test("slants the four grips of a curl bar opposite ways", () => {
  const run: number = Math.hypot(0.13, 0.045);
  const [level, fall] = [0.13 / run, 0.045 / run];
  readPart(AutoMovieArchetypeCurlBar.part(), (bar) => {
    near(bar.weigh().mass, 13.6, "mass");
    // From the sleeves' ends, and from the low bends up to the sleeves.
    bar.spans([-0.69215, -0.05925, -0.0249], [0.69215, 0.0249, 0.0249]);
    for (const [grip, x, along] of [
      ["leftInnerGrip", 0.115, -fall],
      ["leftOuterGrip", 0.245, fall],
      ["rightInnerGrip", -0.115, fall],
      ["rightOuterGrip", -0.245, -fall],
    ] as const) {
      bar.stands(grip, [x, -0.0225, 0], [0, 0, -1]);
      assertTriple(bar.port(grip).along, [level, along, 0], grip);
    }
    bar.stands("leftSleeveMount", [0.42545, 0, 0], [1, 0, 0]);
  });
});

test("puts a handle of the trap bar at either hand of whoever stands in it", () => {
  readPart(AutoMovieArchetypeTrapBar.part(), (bar) => {
    near(bar.weigh().mass, 27.2, "mass");
    bar.spans([-1.12395, -0.02425, -0.38095], [1.12395, 0.117, 0.38095]);
    bar.stands("leftGrip", [0.3175, 0, 0], [1, 0, 0]);
    bar.stands("rightGrip", [-0.3175, 0, 0], [-1, 0, 0]);
    bar.stands("leftHighGrip", [0.3175, 0.1, 0], [1, 0, 0]);
    assertTriple(bar.port("rightGrip").along, [0, 0, 1], "a handle runs ahead");
    const [x, y, z] = bar.weigh().centre;
    near(x, 0, "centre aside");
    near(z, 0, "centre ahead");
    assert.ok(y > 0 && y < 0.05, `the raised handles lift the centre to ${y}`);
  });
  readPart(AutoMovieArchetypeTrapBar.part({ raise: false }), (bar) => {
    near(bar.weigh().mass, 27.2, "mass without raised handles");
    assertTriple(bar.weigh().centre, [0, 0, 0], "level");
    assert.ok(!bar.sites().includes("leftHighGrip"));
  });
});

test("lays a dumbbell on its heads and stands a kettlebell on its foot", () => {
  readPart(AutoMovieArchetypeDumbbell.part(), (bell) => {
    near(bell.weigh().mass, 8, "dumbbell");
    assertTriple(bell.weigh().centre, [0, 0.057, 0], "dumbbell");
    bell.spans([-0.1105, 0, -0.057], [0.1105, 0.114, 0.057]);
    bell.stands("grip", [0, 0.057, 0], [0, 0, -1]);
    assertTriple(bell.port("grip").along, [1, 0, 0], "grip");
  });
  readPart(AutoMovieArchetypeKettlebell.part(), (bell) => {
    near(bell.weigh().mass, 16, "kettlebell");
    bell.spans([-0.105, 0, -0.105], [0.105, 0.28, 0.105]);
    bell.stands("grip", [0, 0.264, 0], [0, 1, 0]);
    bell.stands("leftGrip", [0.03, 0.264, 0], [0, 1, 0]);
    // From 0.17745 m, where the ball is 76 mm from its axis, up to 0.248 m under the bar.
    bell.stands("leftHornGrip", [0.076, 0.212725, 0], [1, 0, 0]);
    bell.stands("rightHornGrip", [-0.076, 0.212725, 0], [-1, 0, 0]);
    assertTriple(bell.port("rightHornGrip").along, [0, -1, 0], "horn");
    const [x, y] = bell.weigh().centre;
    near(x, 0, "kettlebell aside");
    assert.ok(y > 0.105 && y < 0.14, `the handle lifts the centre to ${y}`);
  });
  readPart(AutoMovieArchetypeKettlebell.part({ base: false, massKg: 8 }), (ball) => {
    near(ball.weigh().mass, 8, "a ball without a foot");
    ball.stands("base", [0, 0, 0]);
  });
});

const { mass, padMass, ...sizes } = GYM_INPUTS.adjustableBench;
const adjustable: AutoMovieArchetypeBench.IAdjustablePartParams = { ...sizes, massKg: mass, padKg: padMass };

test("lies a flat bench along Z and seats its sitter at the front end", () => {
  readPart(AutoMovieArchetypeBench.part(), (bench) => {
    near(bench.weigh().mass, 30, "mass");
    bench.spans([-0.1525, 0, -0.625], [0.1525, 0.435, 0.625]);
    bench.stands("top", [0, 0.435, 0], [0, 1, 0]);
    bench.stands("seat", [0, 0.435, 0.625], [0, 1, 0]);
    bench.stands("edge", [0.1525, 0.435, 0], [1, 0, 0]);
    const [x, , z] = bench.weigh().centre;
    assertTriple([x, 0, z], [0, 0, 0], "evenly on its legs");
  });
});

test("raises and lowers the two pads of an adjustable bench on their axles", () => {
  readPart(AutoMovieArchetypeBench.part(adjustable), (bench) => {
    near(bench.weigh().mass, 52, "mass");
    bench.spans([-0.33, 0, -1.095], [0.33, 0.44, 0.365]);
    bench.stands("top", [0, 0.44, -0.548], [0, 1, 0]);
    bench.stands("seat", [0, 0.44, 0.308], [0, 1, 0]);
    bench.stands("leftHeadGrip", [0.075, 0.415, -1.078], [0, 0, -1]);
    // The axles lie 60 mm under the pads' top, 98 mm behind the middle and 168 mm ahead of it.
    const back = (angle: number) => {
      const top = bench.port("top", { backAngle: angle });
      assertTriple(
        top.at,
        [
          0,
          0.38 + 0.06 * cosine(angle) + 0.45 * sine(angle),
          -0.098 + 0.06 * sine(angle) - 0.45 * cosine(angle),
        ],
        `back at ${angle}`,
      );
      assertTriple(top.out, [0, cosine(angle), sine(angle)], `back at ${angle} faces`);
    };
    back(85);
    back(-8);
    const front = bench.port("seat", { seatAngle: 30 });
    assertTriple(
      front.at,
      [0, 0.38 + 0.06 * cosine(30) + 0.14 * sine(30), 0.168 - 0.06 * sine(30) + 0.14 * cosine(30)],
      "seat raised",
    );
    assert.deepEqual(bench.port("top", { seatAngle: 30 }), bench.port("top"));
    bench.refuses({ backAngle: 86 }, { backAngle: -9 }, { seatAngle: 31 }, { seatAngle: -1 });
  });
  const roller = { length: 0.6, diameter: 0.1, height: 0.38, reach: 0.12 };
  readPart(AutoMovieArchetypeBench.part({ ...adjustable, roller }), (bench) => {
    bench.stands("legRest", [0, 0.38, 0.428], [0, 0, -1]);
    near(bench.weigh().mass, 52, "mass with a roller");
  });
});

test("draws a flat bench from the middle of its rule to both ends", () => {
  const { width, height } = AutoMovieArchetypeBench.BANDS.flat;
  const part: IAutoMoviePartAssembly = AutoMovieArchetypeBench.part({
    width: quantity("width"),
    height: quantity("height"),
  });
  const use = (values?: Readonly<Record<string, number>>) =>
    AutoMovieArchetypePart.use(part, {
      draw: {
        family: "bench",
        units: { width: "m", height: "m" },
        unseeded: "midpoint",
        bands: { width: width!, height: height! },
      },
      ...(values === undefined ? {} : { values }),
    });
  const fixture = openPartFixture({
    middle: use(),
    least: use({ width: 0.29, height: 0.42 }),
    most: use({ width: 0.32, height: 0.45 }),
  });
  try {
    for (const [id, wide, high] of [
      ["middle", 0.305, 0.435],
      ["least", 0.29, 0.42],
      ["most", 0.32, 0.45],
    ] as const) {
      const { min, max } = fixture.extent(id);
      near(max.x - min.x, wide, `${id} width`);
      near(max.y, high, `${id} height`);
      near(min.y, 0, `${id} on the floor`);
      near(fixture.weigh(id).mass, 30, `${id} mass`);
    }
  } finally {
    fixture.close();
  }
});

test("paints the steel, the discs and the pads of a load apart", () => {
  const own: string = "#0a141e";
  const disc = { key: "disc", part: AutoMovieArchetypeWeightPlate.part({ color: own }), port: "bore" };
  const fixture = openPartFixture({
    barbell: AutoMovieArchetypeBarbell.part({ colors: { sleeves: "#0a141f" }, leftPlates: [disc] }),
    dumbbell: AutoMovieArchetypeDumbbell.part({ colors: { heads: own } }),
    kettlebell: AutoMovieArchetypeKettlebell.part({ colors: { body: own } }),
    curlBar: AutoMovieArchetypeCurlBar.part(),
    trapBar: AutoMovieArchetypeTrapBar.part(),
    flat: AutoMovieArchetypeBench.part({ colors: { pads: own } }),
    adjustable: AutoMovieArchetypeBench.part({ ...adjustable, colors: { pads: own } }),
  });
  try {
    const barbell = tallyPartColors(fixture, "barbell");
    assert.equal(barbell[own], 1, "one plate");
    assert.ok(barbell["#0a141f"]! > 0 && barbell["#0a141f"]! % 2 === 0, "both sleeves alike");
    assert.equal(barbell["#b8bcc2"], 1, "one shaft");
    assert.deepEqual(tallyPartColors(fixture, "dumbbell"), { "#b8bcc2": 1, [own]: 2 });
    // The ball and its foot; the handle, two horns and two corners.
    assert.deepEqual(tallyPartColors(fixture, "kettlebell"), { "#b8bcc2": 5, [own]: 2 });
    assert.deepEqual(Object.keys(tallyPartColors(fixture, "curlBar")), ["#b8bcc2"]);
    // A dark frame between two bright sleeves.
    assert.equal(tallyPartColors(fixture, "trapBar")["#b8bcc2"], 2, "both sleeves");
    assert.deepEqual(Object.keys(tallyPartColors(fixture, "trapBar")).sort(), ["#2f3236", "#b8bcc2"]);
    assert.equal(tallyPartColors(fixture, "flat")[own], 1, "one pad");
    assert.equal(tallyPartColors(fixture, "adjustable")[own], 2, "a back and a seat");
    for (const id of ["barbell", "flat", "adjustable"])
      assert.equal(tallyPartColors(fixture, id).none, undefined, id);
  } finally {
    fixture.close();
  }
});

test("keeps the weight, the places and the size of a load in high detail", () => {
  const plates = [{ key: "disc", part: AutoMovieArchetypeWeightPlate.part(), port: "bore" }];
  const parts: Readonly<Record<string, IAutoMoviePartAssembly>> = {
    barbell: AutoMovieArchetypeBarbell.part({ leftPlates: plates }),
    curlBar: AutoMovieArchetypeCurlBar.part(),
    trapBar: AutoMovieArchetypeTrapBar.part(),
    dumbbell: AutoMovieArchetypeDumbbell.part(),
    kettlebell: AutoMovieArchetypeKettlebell.part(),
    plate: AutoMovieArchetypeWeightPlate.part({ openings: OPENINGS }),
    bench: AutoMovieArchetypeBench.part(),
    adjustable: AutoMovieArchetypeBench.part(adjustable),
  };
  const fixture = openPartFixture(
    Object.fromEntries(
      Object.entries(parts).flatMap(([name, part]) => [
        [name, AutoMovieArchetypePart.use(part)],
        [`${name}/high`, AutoMovieArchetypePart.use(part, { detail: "high" })],
      ]),
    ),
  );
  try {
    for (const [name, part] of Object.entries(parts)) {
      assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
      for (const port of Object.keys(part.ports ?? {}))
        assert.deepEqual(
          fixture.port(`${name}/high`, port),
          fixture.port(name, port),
          `${name} ${port}`,
        );
      const { plain, drawn } = assertDrawnExtent(fixture, name, `${name}/high`);
      for (const axis of ["x", "y", "z"] as const) {
        const reach: number = 0.03 * (plain.max[axis] - plain.min[axis]);
        near(drawn.min[axis], plain.min[axis], `${name} drawn from ${axis}`, reach);
        near(drawn.max[axis], plain.max[axis], `${name} drawn to ${axis}`, reach);
      }
    }
  } finally {
    fixture.close();
  }
});
