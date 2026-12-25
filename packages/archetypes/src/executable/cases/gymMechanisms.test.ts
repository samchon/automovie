import { EXERCISE_MAT_SIZES } from "../../internal/training-apparatus/EXERCISE_MAT_SIZES";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { TRAMPOLINE_BANDS } from "../../internal/training-apparatus/TRAMPOLINE_BANDS";
import { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import type { IAutoMovieModelDeclaration, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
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

afterAll(() => compiler.close());

function prepare(
  declaration: IAutoMovieModelDeclaration,
  tables: IAutoMovieModelReader.IPreparation["tables"] = ["pose", "extent"],
  includeSites: boolean = tables.includes("pose"),
) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables,
    sites: includeSites ? publication.model.affordances.map(({ id }) => id) : [],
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
    [AutoMovieArchetypeExerciseBike.create({ ...GYM_INPUTS.bike }, 1), 0.3, 0.17],
    [AutoMovieArchetypeBicycle.create({ ...BICYCLE_INPUTS }, 1), 0.275, 0.1725],
  ] as const) {
    const { reader } = prepare(declaration, ["pose"]);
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
      ...GYM_INPUTS.rower, legs,
    }, 1), ["pose"]);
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
  const inputs = { ...GYM_INPUTS.rope };
  const { reader, dimensions } = prepare(AutoMovieArchetypeJumpRope.create({
    ...inputs, swing: { separation: 0.6, reach: 0.9 },
  }, 1), ["pose"]);
  near(dimensions.stock!, 3.048);
  near(dimensions.length!, 1.2 + 0.3 * Math.PI);
  const rest = contacts(reader, {});
  const end = contacts(reader, { ropeTurn: [180] });
  // Half the maker's 3/32 in cable lies over its middle line.
  near(rest("cordTop").translation.y, 0.9 + (3 / 64) * AutoMovieArchetypeUnits.INCH);
  near(end("cordTop").translation.y, -rest("cordTop").translation.y);
  for (const grip of ["leftGrip", "rightGrip"]) assert.deepEqual(end(grip), rest(grip));
  assert.ok(!compiler.model.compile(AutoMovieArchetypeJumpRope.create({
    ...inputs, swing: { separation: 0.6, reach: 1.5 },
  }, 1)).success);
  const half = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeJumpRope.create({ ...inputs, swing: { separation: 0.6 } }, 1),
  ));
  near(half.model.dimensions.length!, 0.3 * Math.PI);
});

test("FIG rail height refers to the upper edge and the oval section clears both supports", () => {
  const { reader, dimensions } = prepare(AutoMovieArchetypeParallelBars.create({
    ...GYM_INPUTS.parallel.parallelBars,
  }, 1), ["extent"], false);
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
  const declaration = AutoMovieArchetypeStillRings.create({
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
  const { reader } = prepare(AutoMovieArchetypeClimbingRope.create({ ...input, length: input.anchor }), ["extent"], false);
  near(archetypeExtent(reader, "y", ["rope"]).low, 0);
  const longer = prepare(AutoMovieArchetypeClimbingRope.create({ ...input, length: 5.01 }), ["extent"], false).reader;
  near(archetypeExtent(longer, "y", ["tail"]).low, 0);
  near(archetypeExtent(longer, "y", ["rope"]).size + archetypeExtent(longer, "z", ["tail"]).size, 5.01);
  const result = compiler.model.compile(AutoMovieArchetypeClimbingRope.create({ ...input, length: 0 }));
  const faults = requireDrawnFaults(result);
  assert.ok(faults.some(({ segments }) => segments.includes("length")));
});

test("handholds and physical supports must fit the measured apparatus", () => {
  for (const declaration of [
    AutoMovieArchetypeBalancePole.create({ ...GYM_INPUTS.balancePole, length: 0.71 }),
    AutoMovieArchetypeBalancePole.create({ ...GYM_INPUTS.balancePole, grip: 0.1 }),
    AutoMovieArchetypeTightrope.create({ ...GYM_INPUTS.tightrope, overhang: 0.01 }),
    AutoMovieArchetypeTightrope.create({ ...GYM_INPUTS.tightrope, overhang: 0.01, sag: 0.12 }),
    AutoMovieArchetypeTightrope.create({ ...GYM_INPUTS.tightrope, diameter: 0.14 }),
    AutoMovieArchetypeTightrope.create({ ...GYM_INPUTS.tightrope, diameter: 0.14, sag: 0.12 }),
    AutoMovieArchetypeStilt.create({ ...GYM_INPUTS.stilt, platform: 0.65 }),
    AutoMovieArchetypeStilt.create({ ...GYM_INPUTS.stilt, width: 0.04 }),
  ]) requireDrawnFaults(compiler.model.compile(declaration), declaration.name);

  // Modest span-relative sag (6.25% of 8 m span) passes when above floor, fails when it reaches below floor.
  requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeTightrope.create({ ...GYM_INPUTS.tightrope, height: 0.4, sag: 0.3 }),
    ),
  );
  const grounded = requireDrawnFaults(
    compiler.model.compile(
      AutoMovieArchetypeTightrope.create({ ...GYM_INPUTS.tightrope, height: 0.4, sag: 0.5 }),
    ),
    "tightrope sagged into floor",
  );
  assert.ok(
    grounded.some(({ reason }) => reason.includes("below") && reason.includes("wireSag at 0.5")),
    grounded.map(({ reason }) => reason).join("; "),
  );
});

test("the mat sizes preserve the manufacturer's paired measurements", () => {
  for (const [size, length, width] of [["74in", 74, 24], ["73.2in", 73.2, 24.3]] as const) {
    const { reader } = prepare(AutoMovieArchetypeExerciseMat.create({ kind: "gym", size }, 1), ["extent"], false);
    near(archetypeExtent(reader, "x").size, width * AutoMovieArchetypeUnits.INCH);
    near(archetypeExtent(reader, "z").size, length * AutoMovieArchetypeUnits.INCH);
  }
  for (const [size, length, mass] of [["71in", 71, EXERCISE_MAT_SIZES.yoga["71in"].mass], ["85in", 85, EXERCISE_MAT_SIZES.yoga["85in"].mass]] as const) {
    const declaration = AutoMovieArchetypeExerciseMat.create({ kind: "yoga", size }, 1);
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    near(model.dimensions.length!, length * AutoMovieArchetypeUnits.INCH);
    near(model.properties!.mass, mass);
  }
});

test("the regulation frame includes the rail diameter outside the bed", () => {
  for (const railRadius of [0.025, 0.035]) {
    const { reader } = prepare(AutoMovieArchetypeTrampoline.create({ ...GYM_INPUTS.trampoline, railRadius }, 1), ["extent"], false);
    near(archetypeExtent(reader, "x").size, 2.91);
    near(archetypeExtent(reader, "z").size, 5.05);
    near(archetypeExtent(reader, "y", ["bed"]).high, TRAMPOLINE_BANDS.height!.value);
  }
});

test("every spring of a trampoline runs from the bed to its rail", () => {
  const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeTrampoline.create({ ...GYM_INPUTS.trampoline, springs: { side: 5, end: 3 } }, 1)));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  const middle = (axis: "x" | "y" | "z", part: string): number => {
    const { low, high } = archetypeExtent(reader, axis, [part]);
    return (low + high) / 2;
  };
  const lineExtent = (axis: "x" | "y" | "z", id: string) =>
    requireArchetypeFixture(reader.read({
      type: "extent",
      state: {},
      parts: [id],
      along: { x: 0, y: 0, z: 0, [axis]: 1 },
    }));
  const lineMiddle = (axis: "x" | "y" | "z", id: string): number => {
    const { min, max } = lineExtent(axis, id);
    return (min + max) / 2;
  };
  for (const [side, count, out, sign] of [
    ["left", 5, "x", 1], ["right", 5, "x", -1], ["front", 3, "z", 1], ["back", 3, "z", -1],
  ] as const) {
    const bed = archetypeExtent(reader, out, ["bed"]);
    const along = out === "x" ? "z" : "x";
    const edge = archetypeExtent(reader, along, ["bed"]);
    for (let index = 1; index <= count; ++index) {
      const id = `spring-${side}-${index}`;
      const spring = lineExtent(out, id);
      const inner = sign > 0 ? spring.min : spring.max;
      assert.ok(inner > bed.low - 1e-9 && inner < bed.high + 1e-9, `${id} holds the bed`);
      near(sign > 0 ? spring.max : spring.min, middle(out, `rail-${side}`));
      near(lineMiddle("y", id), middle("y", `rail-${side}`));
      assert.ok(lineMiddle(along, id) > edge.low - 1e-9 && lineMiddle(along, id) < edge.high + 1e-9, id);
    }
  }
  assert.equal(Object.keys(publication.model.masses).filter((id) => id.startsWith("spring-")).length, 16);
});

test("the two measured pole masses are part of each sled's unloaded weight", () => {
  for (const [model, pounds] of [["Slice", 65], ["Echo Dog", 87]] as const) {
    const declaration = AutoMovieArchetypeSled.create({ ...GYM_INPUTS.sled, model });
    const result = requireArchetypeFixture(compiler.model.compile(declaration)).model;
    near(result.masses.leftPole!, GYM_INPUTS.sled.poleMass);
    near(result.masses.rightPole!, GYM_INPUTS.sled.poleMass);
    near(result.masses.base!, pounds * AutoMovieArchetypeUnits.POUND - 2 * GYM_INPUTS.sled.poleMass);
  }
});

test("each wooden arm contact follows the mounted specimen's top rim", () => {
  for (const shoulder of [1.2, 1.4]) {
    const { reader } = prepare(AutoMovieArchetypeWoodenDummy.create({ ...GYM_INPUTS.woodenDummy, shoulder }));
    const at = contacts(reader, {});
    for (const [site, part] of [
      ["leftArm", "armLeft"],
      ["rightArm", "armRight"],
      ["armMiddle", "armMiddle"],
    ] as const) {
      near(at(site).translation.y, archetypeExtent(reader, "y", [part]).high);
      near(at(site).translation.y, shoulder + GYM_INPUTS.woodenDummy.armRadius - (site === "armMiddle" ? GYM_INPUTS.woodenDummy.upperDrop : 0));
    }
  }
});
