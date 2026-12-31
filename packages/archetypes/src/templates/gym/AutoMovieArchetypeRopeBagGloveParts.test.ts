import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertHighDetailKeeps } from "../../internal/test/archetypes/assertHighDetailKeeps";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { turnParent } from "../../internal/test/part-changes/turnParent";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBattleRope } from "./AutoMovieArchetypeBattleRope";
import { AutoMovieArchetypeBoxingGlove } from "./AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeClimbingRope } from "./AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeHeavyBag } from "./AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeResistanceBand } from "./AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeSuspensionTrainer } from "./AutoMovieArchetypeSuspensionTrainer";
import { AutoMovieArchetypeWoodenDummy } from "./AutoMovieArchetypeWoodenDummy";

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

test("cuts a semicircle without straight legs and rejects an undersized reach", () => {
  const rope = AutoMovieArchetypeJumpRope.part({
    handleLength: 0.16, gripDiameter: 0.026, stock: 1.4, cord: 0.004,
    swing: { separation: 0.8 }, colors: { handles: "#267544", cord: "#a35917" },
  });
  readPart(rope, (part) => {
    part.stands("leftGrip", [0.48, 0, 0]);
    part.stands("rightGrip", [-0.48, 0, 0]);
    part.stands("cordTop", [0, 0.402, 0]);
  });
  readPartPieces(rope, (extent) => {
    near(extent("leftHandle").y.size, 0.026, "handle diameter");
    near(extent("rightHandle").x.size, 0.16, "handle length");
  });
  const fixture = openPartFixture({ rope });
  try {
    assert.deepEqual(tallyPartColors(fixture, "rope"), { "#267544": 2, "#a35917": 1 });
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeJumpRope.part({ swing: { separation: 0.8, reach: 0.39 } }), /reach|halfSpan/);
});

test("distinguishes the two flat band runs from the two round tubes and their handles", () => {
  const tube = AutoMovieArchetypeResistanceBand.part({
    kind: "tube", diameter: 0.014, length: 1.4, strap: 0.1, strapDiameter: 0.008,
    handleLength: 0.15, handleDiameter: 0.04, stretch: 0.6, massKg: 0.54,
    colors: { handles: "#456874", band: "#942738" },
  });
  const loop = AutoMovieArchetypeResistanceBand.part({
    kind: "loop", length: 0.8, opening: 0.05, width: 0.04, thickness: 0.003,
    massKg: 0.32, colors: { band: "#ab2479" },
  });
  readPart(tube, (part) => {
    near(part.weigh().mass, 0.54, "tube");
    near(part.weigh().centre[0], 0, "balanced handles");
    part.stands("leftGrip", [0.8, 0.02, 0]);
    part.stands("rightGrip", [-0.8, 0.02, 0]);
    part.shifts("rightGrip", { rightStretch: 0.3 }, [-0.3, 0, 0]);
    part.shifts("leftGrip", { rightStretch: 0.3 }, [0, 0, 0]);
    part.refuses({ rightStretch: 0.601 });
  });
  readPart(loop, (part) => {
    near(part.weigh().mass, 0.32, "loop");
    near(part.weigh().centre[2], 0.4, "balanced bends");
    part.stands("near", [0, 0.028, 0]);
    part.stands("far", [0, 0.028, 0.8]);
  });
  const compiler = new AutoMovieCompiler();
  try {
    for (const part of [loop, tube]) {
      const result = readPartProducts(compiler, part);
      assert.deepEqual(result.errors, []);
      assert.equal(result.lines!.length, 2);
      for (const line of result.lines!) {
        if (part === loop) {
          near(line.section!.width, 0.04, "flat width");
          near(line.section!.thickness, 0.003, "flat thickness");
        } else near(line.radius!, 0.007, "tube radius");
      }
      const colors = new Set(Object.values(result.looks!).map((look) => look.color));
      assert.ok(colors.has(part === loop ? "#ab2479" : "#456874"));
    }
  } finally {
    compiler.close();
  }
});

test("takes up just the web above each measured yoke", () => {
  const trainer = AutoMovieArchetypeSuspensionTrainer.part({
    height: 2.5, anchor: 0.2, length: 1.3, spread: 0.5, webbing: 0.04, thickness: 0.004,
    yoke: 0.16, handleLength: 0.18, handleDiameter: 0.04, cradle: 0.18,
    colors: { handles: "#346689", straps: "#674838" },
  });
  readPart(trainer, (part) => {
    for (const [end, x] of [["left", 0.25], ["right", -0.25]] as const) {
      part.stands(`${end}Grip`, [x, 1, 0]);
      part.stands(`${end}Cradle`, [x, 0.84, 0]);
      for (const slack of [0.55, 1.1])
        part.shifts(`${end}Grip`, { [`${end}Slack`]: slack }, [0, slack, 0]);
      part.refuses({ [`${end}Slack`]: 1.101 });
    }
  });
  readPartPieces(trainer, (extent) => {
    near(extent("yokeMin").z.size, 0.004, "yoke thickness");
    near(extent("handle").y.size, 0.04, "handle diameter");
  });
  const fixture = openPartFixture({ trainer });
  try {
    const colors = tallyPartColors(fixture, "trainer");
    assert.equal(colors["#346689"], 2);
    assert.ok(colors["#674838"]! > 0);
    const rig = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "trainer" }, { type: "statedRig" },
    ));
    for (const name of ["leftGrip", "rightGrip"]) {
      const span = rig?.sites?.find(({ id }) => id === name)?.surface;
      assert.ok(span?.type === "line");
      near(span.radius!, 0.02, name);
      near(Math.abs(span.points[1]!.x - span.points[0]!.x), 0.18, name);
    }
  } finally {
    fixture.close();
  }
});

test("moves the two battle rope ends independently under a turned anchor", () => {
  const rope = AutoMovieArchetypeBattleRope.part({ diameter: 0.04, hand: 0.2, massKg: 12 });
  const moved = turnParent(rope, { xyz: [1, 2, 3], xyzw: [0.5, 0.5, 0.5, 0.5] });
  const fixture = openPartFixture({ rope, moved });
  try {
    const [x, y, z] = fixture.weigh("rope").centre;
    assertTriple(fixture.weigh("moved").centre, [1 + z, 2 + x, 3 + y], "rotated centre");
    for (const end of ["left", "right"]) {
      const grip = `${end}Grip`;
      const [a, b, c] = fixture.port("rope", grip).at;
      for (const draw of [0, 0.25, 0.5])
        assertTriple(fixture.port("moved", grip, { [`${end}Draw`]: draw }).at,
          [1 + c + draw, 2 + a, 3 + b], grip);
    }
  } finally {
    fixture.close();
  }
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, rope);
    assert.deepEqual(product.errors, []);
    assert.equal(product.lines!.length, 2);
    for (const line of product.lines!) near(line.radius!, 0.02, line.id);
    const model = AutoMovieArchetypePart.model("battle", AutoMovieArchetypePart.use(rope));
    const moments = requireArchetypeFixture(compiler.model.product(model, { type: "moments" }));
    assert.ok(Object.values(moments).some(({ inertia }) => inertia.x > 0 && inertia.y > 0 && inertia.z > 0));
    for (const { inertia } of Object.values(moments))
      assert.ok(inertia.x >= 0 && inertia.y >= 0 && inertia.z >= 0);
  } finally {
    compiler.close();
  }
});

test("declares battle rope, climbing rope, jump rope, resistance band and suspension trainer", () => {
  readPart(AutoMovieArchetypeBattleRope.part(), (rope) => {
    near(rope.weigh().mass, 11.34, "battle rope mass");
    assert.deepEqual(rope.sites(), ["anchor", "leftGrip", "rightGrip"]);
    const rest = rope.port("leftGrip").at;
    const drawn = rope.port("leftGrip", { leftDraw: 0.5 }).at;
    assert.ok(drawn[2] > rest[2], "draw brings handle toward anchor");
  });

  readPart(AutoMovieArchetypeClimbingRope.part(), (rope) => {
    near(rope.weigh().mass, 3.6, "climbing rope mass");
    assert.deepEqual(rope.sites(), ["anchor", "line"]);
    rope.stands("anchor", [0, 5, 0], [0, 1, 0]);
    rope.refuses({ swing: 95 });
  });

  readPart(AutoMovieArchetypeClimbingRope.part({ anchor: 3, length: 4.5 }), (longRope) => {
    near(longRope.weigh().mass, 3.6, "tailing climbing rope mass");
    assert.deepEqual(longRope.sites(), ["anchor", "line"]);
  });

  readPart(AutoMovieArchetypeJumpRope.part(), (straight) => {
    near(straight.weigh().mass, 0.15, "straight jump rope mass");
    assert.deepEqual(straight.sites(), ["leftGrip", "rightGrip"]);
  });

  readPart(AutoMovieArchetypeJumpRope.part({ swing: { separation: 0.7, reach: 1.1 } }), (swung) => {
    near(swung.weigh().mass, 0.15, "swung jump rope mass");
    assert.deepEqual(swung.sites(), ["cordTop", "leftGrip", "rightGrip"]);
    const top = swung.port("cordTop").at;
    const low = swung.port("cordTop", { ropeTurn: 180 }).at;
    assert.ok(low[1] < 0 && top[1] > 1, "ropeTurn swings loop under handles");
  });

  readPart(AutoMovieArchetypeResistanceBand.part({ opening: 0.04 }), (loop) => {
    near(loop.weigh().mass, 0.4, "loop band mass");
    assert.deepEqual(loop.sites(), ["far", "farLoop", "near", "nearLoop", "tread"]);
    const rest = loop.port("far").at;
    const stretched = loop.port("far", { stretch: 0.5 }).at;
    near(stretched[2] - rest[2], 0.5, "loop stretch travel");
    loop.refuses({ stretch: 1.6 });
  });

  readPart(AutoMovieArchetypeResistanceBand.part({ kind: "tube" }), (tube) => {
    near(tube.weigh().mass, 0.35, "tube band mass");
    assert.deepEqual(tube.sites(), ["leftGrip", "rightGrip", "tread"]);
    tube.refuses({ leftStretch: 1.6 });
  });

  readPart(AutoMovieArchetypeSuspensionTrainer.part(), (trx) => {
    near(trx.weigh().mass, 1, "suspension trainer mass");
    assert.deepEqual(trx.sites(), ["hang", "leftCradle", "leftGrip", "rightCradle", "rightGrip"]);
    trx.stands("hang", [0, 2.4, 0], [0, 1, 0]);
  });
});

test("declares heavy bag, boxing glove and wooden dummy with mounts and controls", () => {
  readPart(
    AutoMovieArchetypeHeavyBag.part({
      chain: { length: 0.4, diameter: 0.01, mass: 2, strands: 4 },
    }),
    (bag) => {
      near(bag.weigh().mass, 45, "heavy bag total mass");
      assert.deepEqual(bag.sites(), ["hook", "target"]);
      bag.stands("hook", [0, 0, 0], [0, 1, 0]);
      bag.refuses({ swing: 95 });
    },
  );

  readPart(AutoMovieArchetypeBoxingGlove.part({ hand: "right", weight: "12oz" }), (glove) => {
    assert.ok(glove.weigh().mass > 0.33 && glove.weigh().mass < 0.35, "12oz glove mass");
    assert.deepEqual(glove.sites(), ["face", "wear"]);
  });

  readPart(
    AutoMovieArchetypeWoodenDummy.part({
      mount: { ...AutoMovieArchetypeWoodenDummy.REFERENCE.mount, give: 0.03 },
      play: 3,
    }),
    (dummy) => {
      near(dummy.weigh().mass, 35, "wooden dummy mass");
      assert.deepEqual(dummy.sites(), ["armMiddle", "leftArm", "leg", "rightArm", "trunk"]);
      const rest = dummy.port("trunk").at;
      const given = dummy.port("trunk", { trunkGive: 0.02 }).at;
      near(rest[2] - given[2], 0.02, "trunk gives back along -Z");
      dummy.refuses({ trunkGive: 0.04 }, { armLeftSway: 4 });
    },
  );
});

test("keeps mass, places and size of rope, bag, glove and dummy parts in high detail", () =>
  assertHighDetailKeeps({
    battleRope: AutoMovieArchetypeBattleRope.part(),
    climbingRope: AutoMovieArchetypeClimbingRope.part(),
    jumpRope: AutoMovieArchetypeJumpRope.part({ swing: { separation: 0.7, reach: 1.1 } }),
    loopBand: AutoMovieArchetypeResistanceBand.part({ opening: 0.04 }),
    tubeBand: AutoMovieArchetypeResistanceBand.part({ kind: "tube" }),
    suspensionTrainer: AutoMovieArchetypeSuspensionTrainer.part(),
    heavyBag: AutoMovieArchetypeHeavyBag.part({ chain: { length: 0.4, diameter: 0.01, mass: 2 } }),
    boxingGlove: AutoMovieArchetypeBoxingGlove.part({ hand: "left" }),
    woodenDummy: AutoMovieArchetypeWoodenDummy.part({ mount: AutoMovieArchetypeWoodenDummy.REFERENCE.mount }),
  }));
