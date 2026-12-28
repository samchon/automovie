import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDrawnSizes } from "../../../internal/test/archetypes/assertDrawnSizes";
import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHurdle as Hurdle } from "./AutoMovieArchetypeHurdle";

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

test("stands a hurdle across the lane at its race's height", () => {
  readPart(Hurdle.part(), (hurdle) => {
    // 1.19 m wide, on feet of 30 mm that reach 0.6 m from behind the uprights.
    hurdle.spans([-0.595, 0, -0.585], [0.595, 1.067, 0.015]);
    // The edge on the runner's side of a bar 20 mm deep, 4 mm of it cut round.
    hurdle.stands("top", [0, 1.067, -0.006], [0, 1, 0]);
    assertTriple(hurdle.port("top").along, [-1, 0, 0], "top");
    hurdle.stands("bar", [0, 1.032, 0], [0, 0, -1]);
    assertTriple(hurdle.port("bar").along, [1, 0, 0], "bar");
    near(hurdle.weigh().mass, 10, "mass");
    near(hurdle.weigh().centre[0], 0, "even");
    hurdle.refuses(
      // To the end of its foot at 0.585 m and to the upright's side at 0.015 m.
      { leftWeight: 0.0051 }, { rightWeight: -0.4051 },
    );
  });
});

test("tilts the hurdle of every race under the weight that the rule asks for", () => {
  const fixture = openPartFixture(
    Object.fromEntries(Hurdle.CHOICES.kind.map((kind) => [kind, Hurdle.part({ kind })])),
  );
  try {
    for (const [kind, height] of [
      ["men110", 1.067], ["women100", 0.838], ["men400", 0.914], ["women400", 0.762],
    ] as const) {
      near(fixture.port(kind, "top").at[1], height, kind);
      // It turns about the far end of its feet, 15 mm behind the middle of the bar.
      const { mass, centre } = fixture.weigh(kind);
      const force: number = (mass * (0.015 - centre[2])) / height;
      assert.ok(force >= 3.6 && force <= 4, `${kind} tilts under ${force} kg`);
    }
  } finally {
    fixture.close();
  }
});

test("needs more force to tilt a hurdle whose weights slide toward the runner", () => {
  readPart(
    Hurdle.part({
      height: 0.5, width: 0.8, massKg: 3, footLength: 0.4, postThickness: 0.025, barHeight: 0.04,
      barDepth: 0.016, barEdge: 0.005, railHeight: 0.2, weightKg: 0.6, weightLength: 0.08,
      weightHeight: 0.05, weightSetback: 0.25, barKg: 0.1,
    }),
    (hurdle) => {
      hurdle.spans([-0.4, 0, -0.3875], [0.4, 0.5, 0.0125]);
      const rest = hurdle.weigh();
      near(rest.mass, 3, "mass");
      // Either weight has 40 mm to its side: 97.5 mm ahead and 197.5 mm back.
      hurdle.refuses({ leftWeight: 0.0976 }, { rightWeight: -0.1976 });
      hurdle.port("base", { leftWeight: 0.0975, rightWeight: -0.1975 });
    },
  );
  const [near110, far110] = [0.4, 0.5].map((weightSetback) => {
    const fixture = openPartFixture({ hurdle: Hurdle.part({ weightSetback }) });
    try {
      return fixture.weigh("hurdle").centre[2];
    } finally {
      fixture.close();
    }
  });
  // 7.4 of its 10 kg lie 0.1 m farther out.
  near(near110! - far110!, 0.074, "centre");
});

test("draws a hurdle's sizes from its rule, its pieces in their colors", () => {
  const { height, width } = Hurdle.BANDS.women100;
  assertDrawnSizes({
    height: {
      make: (up) => Hurdle.part({ kind: "women100", height: up }),
      band: height!,
      read: (fixture, id) => fixture.port(id, "top").at[1],
    },
    width: {
      make: (across) => Hurdle.part({ kind: "women100", width: across }),
      band: width!,
      read: (fixture, id) => 2 * fixture.extent(id).max.x,
    },
  });
  const own: string = "#0a141e";
  const fixture = openPartFixture({ hurdle: Hurdle.part({ colors: { bar: own } }) });
  try {
    assert.deepEqual(tallyPartColors(fixture, "hurdle"), {
      // The cross bar is painted like the uprights.
      [own]: 1, "#8a8d91": 3, "#2c2f33": 2, "#3b3f45": 2,
    });
    const taken = fixture.compiler.parts.update(
      A.model("hurdle", A.use(Hurdle.part({ kind: "women400" }))),
    );
    assert.ok(taken.success);
    near(fixture.port("hurdle", "top").at[1], 0.762, "another race");
  } finally {
    fixture.close();
  }
});

test("keeps the weight, the places and the size of field apparatus in high detail", () =>
  assertHighDetailKeeps({ hurdle: Hurdle.part() }));
