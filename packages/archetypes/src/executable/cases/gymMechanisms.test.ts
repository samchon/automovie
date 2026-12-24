import { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import type { IAutoMovieModelDeclaration, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { BICYCLE_INPUTS } from "./internal/BICYCLE_INPUTS";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const file = "src/executable/cases/gymMechanisms.test.ts";

function prepare(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["pose", "extent"], sites: publication.model.affordances.map(({ id }) => id),
  }));
  return { reader, dimensions: publication.model.dimensions };
}

function contacts(reader: IAutoMovieModelReader, state: IAutoMovieModelReader.IState) {
  const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
  return (name: string) => {
    const site = pose.affordances.find(({ id }) => id === name);
    assert.ok(site, name);
    return site.frame;
  };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);
}

test("both pedal plates remain level as the crank turns through the four quadrants", () => {
  for (const [declaration, centre, radius] of [
    [AutoMovieArchetypeExerciseBike.create({ location: { file, line: 41, column: 6 }, ...GYM_INPUTS.bike }, 1), 0.3, 0.17],
    [AutoMovieArchetypeBicycle.create({ location: { file, line: 42, column: 6 }, ...BICYCLE_INPUTS }, 1), 0.275, 0.1725],
  ] as const) {
    const { reader } = prepare(declaration);
    for (const [angle, sign] of [[0, 1], [90, 0], [180, -1], [270, 0], [360, 1]] as const) {
      const site = contacts(reader, { crank: [angle] });
      near(site("leftPedal").translation.y, centre + sign * radius);
      near(site("rightPedal").translation.y, centre - sign * radius);
      for (const id of ["leftPedal", "rightPedal"]) near(Math.abs(site(id).rotation.w), 1);
    }
  }
});

test("seat and handle travel independently while both stretchers stay fixed", () => {
  for (const legs of ["standard", "tall"] as const) {
    const { reader } = prepare(AutoMovieArchetypeRowingMachine.create({
      location: { file, line: 56, column: 32 }, ...GYM_INPUTS.rower, legs,
    }, 1));
    const rest = contacts(reader, {});
    for (const [seat, handle] of [[0.8, 0], [0, 1.1], [0.8, 1.1]] as const) {
      const end = contacts(reader, { seatTravel: [seat], handleTravel: [handle] });
      near(rest("seat").translation.z - end("seat").translation.z, seat);
      for (const grip of ["leftGrip", "rightGrip", "handle"])
        near(rest(grip).translation.z - end(grip).translation.z, handle);
      for (const foot of ["leftFoot", "rightFoot"]) assert.deepEqual(end(foot), rest(foot));
    }
  }
});

test("loop rotation carries the outer cable edge and leaves the handles fixed", () => {
  const inputs = { location: { file, line: 71, column: 18 }, ...GYM_INPUTS.rope };
  const { reader, dimensions } = prepare(AutoMovieArchetypeJumpRope.create({
    ...inputs, swing: { separation: 0.6, reach: 0.9 },
  }, 1));
  near(dimensions.stock!, 3.048);
  near(dimensions.length!, 1.2 + 0.3 * Math.PI);
  const rest = contacts(reader, {});
  const end = contacts(reader, { ropeTurn: [180] });
  // Half the maker's 3/32 in cable lies over its middle line.
  near(rest("cordTop").translation.y, 0.9 + (3 / 64) * 0.0254);
  near(end("cordTop").translation.y, -rest("cordTop").translation.y);
  for (const grip of ["leftGrip", "rightGrip"]) assert.deepEqual(end(grip), rest(grip));
  assert.ok(!compiler.model.compile(AutoMovieArchetypeJumpRope.create({
    ...inputs, swing: { separation: 0.6, reach: 1.5 },
  }, 1)).success);
  const half = prepare(AutoMovieArchetypeJumpRope.create({ ...inputs, swing: { separation: 0.6 } }, 1));
  near(half.dimensions.length!, 0.3 * Math.PI);
});

test("FIG rail height refers to the upper edge and the oval section clears both supports", () => {
  const { reader, dimensions } = prepare(AutoMovieArchetypeParallelBars.create({
    location: { file, line: 90, column: 30 }, ...GYM_INPUTS.parallel.parallelBars,
  }, 1));
  for (const side of ["left", "right"]) {
    const rail = [`bar-${side}`];
    const vertical = archetypeExtent(reader, "y", rail);
    near(vertical.high, dimensions.top!);
    near(vertical.size, dimensions.rise!);
    near(archetypeExtent(reader, "x", rail).size, dimensions.diameter!);
    for (const end of ["front", "back"])
      near(archetypeExtent(reader, "y", [`upright-${side}-${end}`]).high, vertical.low);
  }
});

test("the left suspension swings without carrying the other ring or the beam", () => {
  const declaration = AutoMovieArchetypeStillRings.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 106, column: 23 },
    ...GYM_INPUTS.rings, innerHeight: 2.9, diameter: 0.028, suspension: 3, spacing: 0.5,
  }, 1);
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  near(model.properties!.mass, 147);
  for (const side of ["left", "right"]) {
    const ringMass = model.parts
      .filter(({ name }) => name === `${side}-ring`)
      .reduce((sum, { id }) => sum + (model.masses[id] ?? 0), 0);
    near(ringMass, 0.3);
    near(model.masses[`${side}-strap`]!, 0.15);
    near(model.masses[`${side}-cable`]!, 0.3);
  }
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["pose"], sites: ["leftPivot", "leftGrip", "rightGrip"],
  }));
  const rest = contacts(reader, {});
  near(rest("leftPivot").translation.y, 5.9);
  near(rest("leftGrip").translation.y, 2.886);
  near(rest("leftGrip").translation.x, 0.25);
  near(rest("rightGrip").translation.x, -0.25);
  for (const angle of [-30, 30]) {
    const moved = contacts(reader, { leftPivot: [angle] });
    assert.deepEqual(moved("rightGrip"), rest("rightGrip"));
    const grip = moved("leftGrip").translation;
    near(grip.x, 0.25);
    near(grip.y, 5.9 - 3.014 * Math.sqrt(3) / 2);
    near(grip.z, angle > 0 ? -1.507 : 1.507);
  }
});

test("a rope may touch the floor and lays what is longer on it, but cannot lack a length", () => {
  const input = GYM_INPUTS.climbingRope;
  const { reader } = prepare(AutoMovieArchetypeClimbingRope.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 141, column: 30 },  ...input, length: input.anchor }));
  near(archetypeExtent(reader, "y", ["rope"]).low, 0);
  const longer = prepare(AutoMovieArchetypeClimbingRope.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 143, column: 26 },  ...input, length: 5.01 })).reader;
  near(archetypeExtent(longer, "y", ["tail"]).low, 0);
  near(archetypeExtent(longer, "y", ["rope"]).size + archetypeExtent(longer, "z", ["tail"]).size, 5.01);
  const result = compiler.model.compile(AutoMovieArchetypeClimbingRope.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 146, column: 41 },  ...input, length: 0 }));
  const faults = requireDrawnFaults(result);
  assert.ok(faults.some(({ segments }) => segments.includes("length")));
});

test("handholds and physical supports must fit the measured apparatus", () => {
  for (const declaration of [
    AutoMovieArchetypeBalancePole.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 150, column: 5 },  ...GYM_INPUTS.balancePole, length: 0.71 }),
    AutoMovieArchetypeBalancePole.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 151, column: 5 },  ...GYM_INPUTS.balancePole, grip: 0.1 }),
    AutoMovieArchetypeTightrope.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 152, column: 5 },  ...GYM_INPUTS.tightrope, overhang: 0.01 }),
    AutoMovieArchetypeStilt.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 153, column: 5 },  ...GYM_INPUTS.stilt, platform: 0.65 }),
    AutoMovieArchetypeStilt.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 154, column: 5 },  ...GYM_INPUTS.stilt, width: 0.04 }),
  ]) requireDrawnFaults(compiler.model.compile(declaration), declaration.name);
});

test("the mat sizes preserve the manufacturer's paired measurements", () => {
  for (const [size, length, width] of [["74in", 74, 24], ["73.2in", 73.2, 24.3]] as const) {
    const { reader } = prepare(AutoMovieArchetypeExerciseMat.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 162, column: 32 },  kind: "gym", size }, 1));
    near(archetypeExtent(reader, "x").size, width * 0.0254);
    near(archetypeExtent(reader, "z").size, length * 0.0254);
  }
  for (const [size, length, mass] of [["71in", 71, 3.4], ["85in", 85, 4.3]] as const) {
    const declaration = AutoMovieArchetypeExerciseMat.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 167, column: 25 },  kind: "yoga", size }, 1);
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    near(model.dimensions.length!, length * 0.0254);
    near(model.properties!.mass, mass);
  }
});

test("the rhythmic ball has a minimum mass without a guessed upper cutoff", () => {
  for (const mass of [0.4, 0.43]) {
    const declaration = AutoMovieArchetypeRhythmicBall.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 176, column: 25 },  mass }, 1);
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    near(model.properties!.mass, mass);
  }
  const faulty = compiler.model.compile(AutoMovieArchetypeRhythmicBall.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 180, column: 42 },  mass: 0.399 }, 1));
  const faults = requireDrawnFaults(faulty);
  assert.ok(faults.some(({ segments }) => segments.includes("mass")));
});

test("the regulation frame includes the rail diameter outside the bed", () => {
  for (const railRadius of [0.025, 0.035]) {
    const { reader } = prepare(AutoMovieArchetypeTrampoline.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 190, column: 32 },  ...GYM_INPUTS.trampoline, railRadius }, 1));
    near(archetypeExtent(reader, "x").size, 2.91);
    near(archetypeExtent(reader, "z").size, 5.05);
    near(archetypeExtent(reader, "y", ["bed"]).high, 1.155);
  }
});

test("every spring of a trampoline runs from the bed to its rail", () => {
  const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeTrampoline.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 200, column: 37 }, ...GYM_INPUTS.trampoline, springs: { side: 5, end: 3 } }, 1)));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  const middle = (axis: "x" | "y" | "z", part: string): number => {
    const { low, high } = archetypeExtent(reader, axis, [part]);
    return (low + high) / 2;
  };
  for (const [side, count, out, sign] of [
    ["left", 5, "x", 1], ["right", 5, "x", -1], ["front", 3, "z", 1], ["back", 3, "z", -1],
  ] as const) {
    const bed = archetypeExtent(reader, out, ["bed"]);
    const along = out === "x" ? "z" : "x";
    const edge = archetypeExtent(reader, along, ["bed"]);
    for (let index = 1; index <= count; ++index) {
      const id = `spring-${side}-${index}`;
      const spring = archetypeExtent(reader, out, [id]);
      const inner = sign > 0 ? spring.low : spring.high;
      assert.ok(inner > bed.low - 1e-9 && inner < bed.high + 1e-9, `${id} holds the bed`);
      near(sign > 0 ? spring.high : spring.low, middle(out, `rail-${side}`));
      near(middle("y", id), middle("y", `rail-${side}`));
      assert.ok(middle(along, id) > edge.low - 1e-9 && middle(along, id) < edge.high + 1e-9, id);
    }
  }
  assert.equal(Object.keys(publication.model.masses).filter((id) => id.startsWith("spring-")).length, 16);
});

test("the two measured pole masses are part of each sled's unloaded weight", () => {
  for (const [model, pounds] of [["Slice", 65], ["Echo Dog", 87]] as const) {
    const declaration = AutoMovieArchetypeSled.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 199, column: 25 },  ...GYM_INPUTS.sled, model });
    const result = requireArchetypeFixture(compiler.model.compile(declaration)).model;
    near(result.masses.leftPole!, 2.3);
    near(result.masses.rightPole!, 2.3);
    near(result.masses.base!, pounds * 0.45359237 - 4.6);
  }
});

test("each wooden arm contact follows the mounted specimen's top rim", () => {
  for (const shoulder of [1.2, 1.4]) {
    const { reader } = prepare(AutoMovieArchetypeWoodenDummy.create({ location: { file: "src/executable/cases/gymMechanisms.test.ts", line: 209, column: 32 },  ...GYM_INPUTS.woodenDummy, shoulder }));
    const at = contacts(reader, {});
    for (const id of ["armLeft", "armRight", "armMiddle"]) {
      near(at(id).translation.y, archetypeExtent(reader, "y", [id]).high);
      near(at(id).translation.y, shoulder + 0.025 - (id === "armMiddle" ? 0.24 : 0));
    }
  }
});
