import type {
  IAutoMoviePartModel,
  IAutoMovieModelLine,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBench } from "../../templates/gym/AutoMovieArchetypeBench";
import { AutoMovieArchetypeClimbingRope } from "../../templates/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeHeavyBag } from "../../templates/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeParallelBars } from "../../templates/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePlyoBox } from "../../templates/gym/AutoMovieArchetypePlyoBox";
import { AutoMovieArchetypeResistanceBand } from "../../templates/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeSpringboard } from "../../templates/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeStillRings } from "../../templates/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeTrampoline } from "../../templates/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeBall } from "../../templates/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeLariat } from "../../templates/sport/equipment/AutoMovieArchetypeLariat";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { asPartCase } from "./internal/asPartCase";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";

/** Authored values: no rope was measured. */
const MATTER: IAutoMovieModelLine.IMatter = {
  stretch: null, bend: 0.002, twist: 0.001, damping: 0.5, source: "Authored for this test.",
};

/** Authored values: no bed was measured. */
const CLOTH = {
  fabric: { bending: 5e-5, warp: 9000, weft: 9000 },
  source: "Authored for this test.",
} as const;

/** The sites that hold each limp part of a model. */
function held(declaration: IAutoMoviePartModel): Record<string, readonly string[]> {
  const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));
  const yields = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" }));
  return Object.fromEntries(
    Object.entries(yields).map(([part, give]) => [part, "held" in give ? give.held : []]),
  );
}

test("a rope, a strap or a bed is limp only when its matter is measured", (): void => {
  const { mass: ropeKg, ...rope } = GYM_INPUTS.climbingRope;
  const { mass: ringsKg, ringMass: ringKg, strapMass: strapKg, cableMass: cableKg, ...rings } = GYM_INPUTS.rings;
  const { mass: bedKg, ...bed } = GYM_INPUTS.trampoline;
  const { mass: lariatKg, ...lariat } = SPORT_INPUTS.lariat;
  for (const stiff of [
    asPartCase("climbingRope", AutoMovieArchetypeClimbingRope.part({ ...rope, massKg: ropeKg }), { seed: 1 }),
    asPartCase("stillRings", AutoMovieArchetypeStillRings.part({ ...rings, massKg: ringsKg, ringKg, strapKg, cableKg }), { seed: 1 }),
    asPartCase("trampoline", AutoMovieArchetypeTrampoline.part({ ...bed, massKg: bedKg }), { seed: 1 }),
    asPartCase("lariat", AutoMovieArchetypeLariat.part({ ...lariat, massKg: lariatKg }), { seed: 1 }),
  ])
    assert.deepEqual(held(stiff), {}, stiff.id);
  for (const length of [4, 6.5]) {
    const limp = asPartCase("climbingRope", AutoMovieArchetypeClimbingRope.part({ ...rope, massKg: ropeKg, length, matter: MATTER }), { seed: 1 });
    assert.deepEqual(new Set(Object.values(held(limp)).flat()), new Set(["anchor"]));
    const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(limp));
    assert.deepEqual(requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "joints" })), []);
  }
  assert.deepEqual(held(asPartCase("stillRings", AutoMovieArchetypeStillRings.part({ ...rings, massKg: ringsKg, ringKg, strapKg, cableKg, webbing: MATTER }), { seed: 1 })), {
    "left-strap": ["leftStrapTop", "leftStrapFoot"],
    "right-strap": ["rightStrapTop", "rightStrapFoot"],
  });
  assert.deepEqual(held(asPartCase("trampoline", AutoMovieArchetypeTrampoline.part({ ...bed, massKg: bedKg, cloth: CLOTH }), { seed: 1 })), {
    bed: ["leftHemEdge", "rightHemEdge", "frontHemEdge", "backHemEdge"],
  });
  assert.deepEqual(
    new Set(Object.values(held(asPartCase("lariat", AutoMovieArchetypeLariat.part({ ...lariat, massKg: lariatKg, turns: 4, matter: MATTER }), { seed: 1 }))).flat()),
    new Set(["eye", "tail"]),
  );
});

test("the bed of a trampoline goes down to the floor and its springs follow", (): void => {
  const { model, reader } = prepareArchetype(
    asPartCase("case", AutoMovieArchetypeTrampoline.part({ ...GYM_INPUTS.trampoline, massKg: GYM_INPUTS.trampoline.mass }), { seed: 1 }),
  );
  const { height, bedThickness, dip } = model.dimensions as Record<string, number>;
  assertNear(dip!, height! - bedThickness!, "to the floor");
  const down = { dip: [0.5] };
  assertNear(archetypeExtent(reader, "y", ["bed"], down).high, height! - 0.5, "the bed");
  assertNear(archetypeExtent(reader, "y", ["rail-left"], down).high, archetypeExtent(reader, "y", ["rail-left"]).high, "the frame");
  const spring = requireArchetypeFixture(reader.read({
    type: "extent",
    state: down,
    parts: ["spring-left-1"],
    along: { x: 0, y: 1, z: 0 },
  }));
  assert.ok(spring.min < height! - 0.49, "a spring follows");
});

test("a band pulls back with its measured force at twice its length", (): void => {
  const { mass: loopKg, ...loop } = GYM_INPUTS.resistanceBand.loop;
  const { mass: tubeKg, ...tube } = GYM_INPUTS.resistanceBand.tube;
  /** Newtons with which each free end draws back, by how far it is drawn. */
  const pulls = (declaration: IAutoMoviePartModel, drawn: number): Record<string, number> => {
    const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));
    const rig = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "statedRig" }));
    return Object.fromEntries((rig?.coordinates ?? []).map(
      ({ coordinate, stiffness }) => [coordinate.of, stiffness! * drawn],
    ));
  };
  const flat = pulls(asPartCase("loop", AutoMovieArchetypeResistanceBand.part({ kind: "loop", ...loop, massKg: loopKg }), { seed: 1 }), 1.0414);
  assert.deepEqual(Object.keys(flat), ["stretch"]);
  assertNear(flat.stretch!, 289, "the loop");
  assert.deepEqual(pulls(asPartCase("tube", AutoMovieArchetypeResistanceBand.part({ kind: "tube", ...tube, massKg: tubeKg }), { seed: 1 }), 0.6), {});
  // Both halves carry one force, so each is drawn by its own 0.6 m.
  const halves = pulls(asPartCase("tube", AutoMovieArchetypeResistanceBand.part({ kind: "tube", ...tube, massKg: tubeKg, pull: 90 }), { seed: 1 }), 0.6);
  assert.deepEqual(Object.keys(halves), ["leftStretch", "rightStretch"]);
  assertNear(halves.leftStretch!, 90, "the left half");
  assertNear(halves.rightStretch!, 90, "the right half");
});

test("a lariat's loop closes as its hondo runs in, and the hand takes the rope", (): void => {
  const { mass: lariatKg, ...lariat } = SPORT_INPUTS.lariat;
  const { publication, reader } = prepareArchetype(
    asPartCase("lariat", AutoMovieArchetypeLariat.part({ ...lariat, massKg: lariatKg }), { seed: 1 }),
  );
  const close = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "joints" }))
    .find(({ id }) => id === "close");
  assert.ok(close !== undefined);
  const range = close.axes[0]?.range;
  assert.ok(range);
  assertNear(range[1], (lariat.loop - lariat.hondoLength) / 2, "until the loop is as small as its eye");
  const rest = archetypeExtent(reader, "z", ["hondo"]);
  const run = archetypeExtent(reader, "z", ["hondo"], { close: [0.1] });
  assertNear(run.high, rest.high - 0.1, "the hondo runs in");
});

test("springboard rows project each spring from its own base station to the turning deck", () => {
  const board = prepareArchetype(asPartCase("case", AutoMovieArchetypeSpringboard.part({
    massKg: GYM_INPUTS.springboard.mass, rows: [0.75, 1], springs: 2, press: 3,
  }), { seed: 1 }));
  const { length, width, base, crest } = board.model.dimensions as Record<string, number>;
  assert.equal(board.model.spans.length, 4);
  for (const [row, share] of [0.75, 1].entries())
    for (const [column, offset] of [-0.25, 0.25].entries()) {
      const id = `spring-${row + 1}-${column + 1}`;
      const rest = board.line(id);
      const pressed = board.line(id, { press: [3] });
      assertNear(rest.from.x, offset * width!, "column across the board");
      assertNear(rest.from.y, base!, "foot on the base");
      assertNear(rest.from.z, share * crest! - length! / 2, "row from the run-up edge");
      assert.deepEqual(pressed.from, rest.from);
      assertNear(pressed.to.x, rest.from.x, "vertical cast across");
      assertNear(pressed.to.z, rest.from.z, "vertical cast along");
      assert.ok(pressed.length > 0 && pressed.length < rest.length);
    }
});

test("a trampoline uses the requested number of springs on each hem", () => {
  const springs = { side: 5, end: 3, radius: 0.007 };
  const bed = prepareArchetype(asPartCase("case", AutoMovieArchetypeTrampoline.part({
    ...GYM_INPUTS.trampoline, massKg: GYM_INPUTS.trampoline.mass, springs,
  }), { seed: 1 }));
  const lines = requireArchetypeFixture(archetypeFamilyCompiler.model.product(bed.publication, { type: "lines" }));
  assert.equal(lines.length, 16);
  for (const [edge, count] of [["left", 5], ["right", 5], ["front", 3], ["back", 3]] as const) {
    for (let i = 1; i <= count; ++i) {
      const name = `spring-${edge}-${i}`;
      assert.equal(lines.find(({ id }) => id === name)?.radius, springs.radius);
      const rest = bed.line(name);
      const moved = bed.line(name, { dip: [0.1] });
      assertNear(rest.from.y - moved.from.y, 0.1, "bed hook");
      assert.deepEqual(moved.to, rest.to);
    }
  }
});

test("the rope starts lying on the ground only beyond its anchor height", () => {
  const { mass: ropeKg, ...input } = { ...GYM_INPUTS.climbingRope, anchor: 4 };
  for (const length of [3, 4, 5]) {
    const rope = prepareArchetype(asPartCase("rope", AutoMovieArchetypeClimbingRope.part({ ...input, massKg: ropeKg, length }), { seed: 1 }));
    const lies = length > input.anchor;
    const foot = lies ? input.diameter / 2 : input.anchor - length;
    assertNear(rope.site("line").y, (input.anchor + foot) / 2, "middle of the hanging span");
    assertNear(rope.affordance("line").length!, input.anchor - foot, "length in reach");
    assert.equal(rope.model.parts.some(({ id }) => id === "tail" || id.endsWith("/tail")), lies);
    for (const joint of ["swing", "sway"])
      assert.equal(rope.model.affordances.some(({ id }) => id === joint), !lies);
  }
});

test("a measured squeeze follows only the pad or the suspended bag", () => {
  const squeeze = {
    type: "squeeze", area: 0.02, readings: [{ load: 50, depth: 0.01 }],
    greatest: 0.02, source: "Authored for this test.",
  } as const;
  const { mass: benchKg, ...benchInput } = GYM_INPUTS.bench;
  const bench = prepareArchetype(asPartCase("bench", AutoMovieArchetypeBench.part({ ...benchInput, massKg: benchKg, squeeze }), { seed: 1 }));
  const benchYields = requireArchetypeFixture(archetypeFamilyCompiler.model.product(bench.publication, { type: "yields" }));
  assert.equal(Object.keys(benchYields).length, 1);
  assert.deepEqual(Object.values(benchYields)[0], squeeze);
  assert.ok(Object.keys(benchYields)[0]!.includes("pad"));
  const { mass: bagKg, ...bagInput } = GYM_INPUTS.heavyBag;
  const bag = prepareArchetype(asPartCase("bag", AutoMovieArchetypeHeavyBag.part({
    ...bagInput, massKg: bagKg, squeeze, chain: { strands: 3, length: 0.5, diameter: 0.01, mass: 2.4 },
  }), { seed: 1 }));
  const bagYields = requireArchetypeFixture(archetypeFamilyCompiler.model.product(bag.publication, { type: "yields" }));
  assert.equal(Object.keys(bagYields).length, 1);
  assert.deepEqual(Object.values(bagYields)[0], squeeze);
  assert.ok(Object.keys(bagYields)[0]!.includes("bag"));
  assertNear(bag.model.properties!.mass, 45, "bag including its three chains");
  const chain = Object.entries(bag.model.masses).filter(([id]) => /chain\d+$/.test(id));
  assert.equal(chain.length, 3);
  for (const [, mass] of chain) assertNear(mass, 0.8, "one third of the hanging hardware");
});

test("a box's board thickness reaches both caps and leaves room inside the walls", () => {
  const box = prepareArchetype(asPartCase("case", AutoMovieArchetypePlyoBox.part({ ...GYM_INPUTS.plyo, massKg: GYM_INPUTS.plyo.mass, board: 0.024 }), { seed: 1 }));
  for (const cap of ["lid", "bottom"]) {
    assertNear(archetypeExtent(box.reader, "y", [cap]).size, 0.024, "board thickness");
    assertNear(archetypeExtent(box.reader, "x", [cap]).size, GYM_INPUTS.plyo.width - 0.048, "inside width");
  }
});

test("parallel bars publish the rail's impact sound and keep the hand spacing", () => {
  for (const rail of ["wood", "metal"] as const) {
    const { mass: barsKg, ...input } = GYM_INPUTS.parallel.parallelBars;
    const bars = prepareArchetype(asPartCase("bars", AutoMovieArchetypeParallelBars.part({ ...input, massKg: barsKg, rail }), { seed: 1 }));
    assert.equal(requireArchetypeFixture(archetypeFamilyCompiler.model.product(bars.publication, { type: "acoustic" })), rail);
    assertNear(Math.abs(bars.site("leftGrip").x - bars.site("rightGrip").x), input.spacing, "grip spacing");
  }
});

test("a supplied ball form carries its own impact and rolling response", () => {
  const ball = prepareArchetype(asPartCase("ball", AutoMovieArchetypeBall.part({
    diameter: 0.21, massKg: 0.45, shape: "sphere", material: "rubber",
    restitution: 0.7, rolling: 0.008,
  }), { seed: 1 }));
  assertNear(ball.affordance("grip").aperture!, 0.21, "grip across the sphere");
  assert.equal(requireArchetypeFixture(archetypeFamilyCompiler.model.product(ball.publication, { type: "restitution" })), 0.7);
  const contact = requireArchetypeFixture(archetypeFamilyCompiler.model.product(ball.publication, { type: "outcome" }));
  assert.equal(contact?.rolling, 0.008);
});

test("Springboard reports the original springs count before expanding its members", () => {
  for (const springs of [0, 2.5, 0x1_0000_0000]) {
    const result = archetypeFamilyCompiler.model.compile(
      asPartCase("case", AutoMovieArchetypeSpringboard.part({ massKg: GYM_INPUTS.springboard.mass, springs }), { seed: 1 }),
    );
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "springs" && value === springs), JSON.stringify(result.errors));
  }
});

test("Trampoline reports the original sideSprings count before expanding its members", () => {
  for (const sideSprings of [0, 2.5, 0x1_0000_0000]) {
    const result = archetypeFamilyCompiler.model.compile(
      asPartCase("case", AutoMovieArchetypeTrampoline.part({ ...GYM_INPUTS.trampoline, massKg: GYM_INPUTS.trampoline.mass, springs: { side: sideSprings, end: 3 } }), { seed: 1 }),
    );
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "sideSprings" && value === sideSprings), JSON.stringify(result.errors));
  }
});
