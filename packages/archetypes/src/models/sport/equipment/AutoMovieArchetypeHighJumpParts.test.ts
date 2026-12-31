import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDrawnSizes } from "../../../internal/test/archetypes/assertDrawnSizes";
import { assertHighDetailKeeps } from "../../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHighJump } from "./AutoMovieArchetypeHighJump";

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

test("lays a high jump's bar on two supports, its top at the height jumped", () => {
  readPart(AutoMovieArchetypeHighJump.part({ height: 1.5 }), (jump) => {
    // Uprights 4.04 m apart and 50 mm thick on feet of 0.4 m by 0.8 m, 0.1 m over the bar.
    jump.spans([-2.245, 0, -0.4], [2.245, 1.6, 0.4]);
    // Half of a bar 30 mm thick under its top.
    jump.stands("bar", [0, 1.485, 0], [0, 1, 0]);
    assertTriple(jump.port("bar").along, [1, 0, 0], "bar");
    assert.deepEqual(jump.sites(), ["bar"]);
    // 18 kg of uprights and the most that the rule lets a bar weigh.
    near(jump.weigh().mass, 20, "mass");
    near(jump.weigh().centre[0], 0, "even");
    near(jump.weigh().centre[2], 0, "over its feet");
  });
});

test("holds a vaulter's bar on pegs beyond a box sunk in the runway", () => {
  readPart(AutoMovieArchetypeHighJump.part({ kind: "poleVault", height: 4 }), (vault) => {
    // The bar 0.4 m past the zero line.
    vault.stands("bar", [0, 3.985, 0.4], [0, 1, 0]);
    // A floor 1 m long down to 0.2 m, in a box that opens 1.08 m before the line.
    vault.stands("box", [0, -0.2, Math.sqrt(1 - 0.2 ** 2) - 1.08], [0, 1, 0]);
    near(vault.weigh().mass, 60.25, "mass");
    near(vault.weigh().centre[0], 0, "even");
  });
  const fixture = openPartFixture({
    vault: AutoMovieArchetypeHighJump.part({ kind: "poleVault", crossbar: false }),
    jump: AutoMovieArchetypeHighJump.part({ crossbar: false }),
    boxed: AutoMovieArchetypeHighJump.part({ box: true, crossbar: false }),
  });
  try {
    // The plates of the box are 20 mm thick and reach under the foot of its stop board.
    near(fixture.extent("vault").min.y, -0.22, "sunk");
    near(fixture.extent("vault").min.z, -1.08, "the box's front");
    near(fixture.extent("jump").min.y, 0, "no box");
    near(fixture.extent("boxed").min.y, -0.22, "a box of one's own choice");
    assert.deepEqual(fixture.sites("jump"), []);
    near(fixture.weigh("jump").mass, 18, "without its bar");
    // The bar's own port, where a loose one lies.
    assertTriple(fixture.port("jump", "bar").at, [0, 0.985, 0], "bar");
  } finally {
    fixture.close();
  }
});

test("slopes the floor of a vaulting box down to the depth that its author states", () => {
  // Floors of 0.5 m and 1.3 m that fall 0.3 m and 0.5 m run 0.4 m and 1.2 m along the runway.
  for (const [boxFloor, boxDepth, run] of [[0.5, 0.3, 0.4], [1.3, 0.5, 1.2]] as const)
    readPart(AutoMovieArchetypeHighJump.part({
      kind: "poleVault", boxFloor, boxDepth, boxLength: run + 0.1,
    }), (vault) => vault.stands("box", [0, -boxDepth, -0.1], [0, 1, 0]));
});

test("declares a crossbar of its own that lies on the flats of its ends", () => {
  readPart(AutoMovieArchetypeHighJump.crossbarPart(), (bar) => {
    // 4 m long; 30 mm thick, and ends of half a round of 32.5 mm on their flat face.
    bar.spans([-2, -0.015, -0.01625], [2, 0.01625, 0.01625]);
    bar.stands("bar", [0, 0, 0], [0, 1, 0]);
    near(bar.weigh().mass, 2, "mass");
  });
  readPart(AutoMovieArchetypeHighJump.crossbarPart({ kind: "poleVault", barKg: 1.8 }), (bar) => {
    near(bar.weigh().mass, 1.8, "its own weight");
    near(bar.weigh().centre[0], 0, "even");
  });
});

test("draws the sizes of a vertical jump from the rules", () => {
  const { length, diameter } = AutoMovieArchetypeHighJump.BANDS.highJump;
  const { setback, span, boxLength, boxDepth } = AutoMovieArchetypeHighJump.BANDS.poleVault;
  assertDrawnSizes({
    length: {
      make: (long) => AutoMovieArchetypeHighJump.crossbarPart({ length: long }),
      band: length!,
      read: (fixture, id) => 2 * fixture.extent(id).max.x,
    },
    diameter: {
      make: (thick) => AutoMovieArchetypeHighJump.crossbarPart({ diameter: thick }),
      band: diameter!,
      read: (fixture, id) => -2 * fixture.extent(id).min.y,
    },
    setback: {
      make: (beyond) => AutoMovieArchetypeHighJump.part({ kind: "poleVault", setback: beyond }),
      band: setback!,
      read: (fixture, id) => fixture.port(id, "bar").at[2],
    },
    span: {
      // Uprights that carry supports stand the span apart, outside them 50 mm and 175 mm of foot.
      make: (apart) => AutoMovieArchetypeHighJump.part({ kind: "poleVault", holds: "supports", span: apart }),
      band: span!,
      read: (fixture, id) => 2 * (fixture.extent(id).max.x - 0.225),
    },
    boxLength: {
      make: (long) => AutoMovieArchetypeHighJump.part({ kind: "poleVault", boxLength: long }),
      band: boxLength!,
      read: (fixture, id) => -fixture.extent(id).min.z,
    },
    boxDepth: {
      make: (deep) => AutoMovieArchetypeHighJump.part({ kind: "poleVault", boxDepth: deep }),
      band: boxDepth!,
      read: (fixture, id) => -fixture.port(id, "box").at[1],
    },
  });
});

test("paints a vertical jump piece by piece and takes a keyed edit", () => {
  const own: string = "#0a141e";
  const fixture = openPartFixture({
    jump: AutoMovieArchetypeHighJump.part({ colors: { bar: own } }),
    vault: AutoMovieArchetypeHighJump.part({ kind: "poleVault" }),
  });
  try {
    assert.deepEqual(tallyPartColors(fixture, "jump"), {
      // Either side has a foot, an upright and a support.
      "#d8d2c4": 6, [own]: 1, "#2c2f33": 2,
    });
    assert.deepEqual(tallyPartColors(fixture, "vault"), {
      // Either side has a foot, an upright, an arm, a peg and its backing; four plates of the box.
      "#d8d2c4": 10, "#e8c547": 1, "#2c2f33": 2, "#4a4d52": 4,
    });
    const taken = fixture.compiler.parts.update(
      AutoMovieArchetypePart.model("jump", AutoMovieArchetypePart.use(AutoMovieArchetypeHighJump.part({ height: 2.45 }))),
    );
    assert.ok(taken.success);
    near(fixture.port("jump", "bar").at[1], 2.435, "raised");
  } finally {
    fixture.close();
  }
});

test("keeps the weight, the places and the size of a vertical jump in high detail", () =>
  assertHighDetailKeeps({
    jump: AutoMovieArchetypeHighJump.part(),
    vault: AutoMovieArchetypeHighJump.part({ kind: "poleVault" }),
    bar: AutoMovieArchetypeHighJump.crossbarPart(),
  }));
