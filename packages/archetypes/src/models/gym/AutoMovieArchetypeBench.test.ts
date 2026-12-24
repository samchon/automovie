import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBench } from "./AutoMovieArchetypeBench";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const LEGS = ["leg-left-front", "leg-left-back", "leg-right-front", "leg-right-back"] as const;

function prepare(seed: number) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeBench.create({
      location: { file: "src/models/gym/AutoMovieArchetypeBench.test.ts", line: 13, column: 5 },
      ...GYM_INPUTS.bench,
    }, seed),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  return { model: publication.model, reader };
}

function prepareAdjustable(changes: Partial<AutoMovieArchetypeBench.IAdjustableParams> = {}) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeBench.create({
      location: { file: "src/models/gym/AutoMovieArchetypeBench.test.ts", line: 29, column: 5 },
      ...GYM_INPUTS.adjustableBench, ...changes,
    }),
  ));
  const { model } = publication;
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["pose", "extent", "gap"], sites: model.affordances.map(({ id }) => id),
  }));
  const site = (id: string, state: IAutoMovieModelReader.IState = {}) => {
    const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
    const found = pose.affordances.find((candidate) => candidate.id === id);
    assert.ok(found, id);
    return found.frame.translation;
  };
  return { model, reader, site };
}

function near(actual: number, expected: number, what: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${what}: ${actual} instead of ${expected}`);
}

describe("AutoMovieArchetypeBench", (): void => {
  test("builds a flat bench of another make than the powerlifting rule's", (): void => {
    const location = { file: "src/models/gym/AutoMovieArchetypeBench.test.ts", line: 54, column: 22 };
    // A short, low and narrow step bench.
    const own = {
      kind: "flat", length: 0.9, width: 0.26, height: 0.35, mass: 9, pad: 0.04, leg: 0.02, inset: 0.1, seat: 0.25,
    } as const;
    const { model, reader, site, affordance } = prepareArchetype(AutoMovieArchetypeBench.create({ location, ...own }));
    near(archetypeExtent(reader, "z", ["pad"]).size, own.length, "length");
    near(archetypeExtent(reader, "x", ["pad"]).size, own.width, "width");
    near(archetypeExtent(reader, "y", ["pad"]).high, own.height, "height");
    near(archetypeExtent(reader, "y", ["pad"]).size, own.pad, "pad");
    near(model.properties!.mass, own.mass, "mass");
    near(site("seat").z, (own.length - own.seat) / 2, "seat at the front end");
    near(affordance("seat").depth!, own.seat, "seat");
    for (const id of LEGS) {
      near(archetypeExtent(reader, "y", [id]).low, 0, `${id} on the floor`);
      const x = archetypeExtent(reader, "x", [id]);
      near(Math.abs(x.low + x.high) / 2, own.width / 2 - own.leg, `${id} under the pad's edge`);
    }
    assertArchetypeFault(AutoMovieArchetypeBench.create({ location, ...own, leg: 0.07 }), /leg-\S+ enters .* into leg-/);
    assertArchetypeFault(AutoMovieArchetypeBench.create({ location, ...own, inset: 0.44 }), /leg-\S+ enters .* into leg-/);
    assertArchetypeFault(AutoMovieArchetypeBench.create({ location, ...own, inset: 0.01 }), /leg-\S+ reaches .* over the edge of a face of pad/);
  });

  test("gives only in its pads and only as it was measured", (): void => {
    const location = { file: "src/models/gym/AutoMovieArchetypeBench.test.ts", line: 81, column: 22 };
    const squeeze = {
      type: "squeeze", area: 0.03, readings: [{ load: 600, depth: 0.012 }], greatest: 0.04,
      source: "authored reading for this test",
    } as const;
    for (const given of [undefined, squeeze])
      for (const { parts } of [
        AutoMovieArchetypeBench.create({ location, ...GYM_INPUTS.bench, squeeze: given }, 1),
        AutoMovieArchetypeBench.create({ location, ...GYM_INPUTS.adjustableBench, squeeze: given }),
      ])
        for (const part of parts)
          assert.deepEqual(part.yields, part.id === "pad" || part.id.endsWith("-pad") ? given : undefined, part.id);
  });

  test("lays the two level pads at the stated height with the stated gap over a base on the floor", (): void => {
    for (const changes of [{}, { width: 0.36, height: 0.5, gap: 0.06, back: 0.9 }]) {
      const inputs = { ...GYM_INPUTS.adjustableBench, ...changes };
      const { model, reader } = prepareAdjustable(changes);
      const back = archetypeExtent(reader, "z", ["back-pad"]);
      const seat = archetypeExtent(reader, "z", ["seat-pad"]);
      near(back.size, inputs.back, "back");
      near(seat.size, inputs.seat, "seat");
      near(seat.low - back.high, inputs.gap, "gap");
      near(archetypeExtent(reader, "x", ["back-pad"]).size, inputs.width, "width");
      for (const id of ["back-pad", "seat-pad"]) near(archetypeExtent(reader, "y", [id]).high, inputs.height, id);
      for (const id of ["foot-front", "foot-rear", "spine"]) near(archetypeExtent(reader, "y", [id]).low, 0, id);
      near(archetypeExtent(reader, "y").low, 0, "nothing below the floor");
      near(model.properties!.mass, inputs.mass, "mass");
      near(model.masses["back-pad"]! + model.masses["seat-pad"]!, inputs.padMass, "pads");
    }
  });

  test("turns the back about its own axle both ways and carries its sites and nothing else", (): void => {
    const inputs = GYM_INPUTS.adjustableBench;
    const { site } = prepareAdjustable();
    const drop = inputs.pad + inputs.axle / 2;
    const axle = { y: inputs.height - drop, z: -(inputs.gap / 2 + inputs.backInset) };
    // The middle of the pad's top, from the axle at rest.
    const arm = { y: drop, z: -(inputs.back / 2 - inputs.backInset) };
    const seat = site("seat");
    for (const angle of [-inputs.decline, 0, 30, 45, inputs.incline]) {
      const turn = (angle * Math.PI) / 180;
      const state = { backAngle: [angle] };
      const surface = site("surface", state);
      near(surface.y, axle.y + arm.y * Math.cos(turn) - arm.z * Math.sin(turn), `${angle} height`);
      near(surface.z, axle.z + arm.z * Math.cos(turn) + arm.y * Math.sin(turn), `${angle} place`);
      assert.deepEqual(site("seat", state), seat);
      const [left, right] = [site("headLeft", state), site("headRight", state)];
      near(left.y, right.y, `${angle} the head end stays level across`);
      near(left.x - right.x, inputs.width / 2, `${angle} the hands stand half a pad apart`);
      if (angle > 0) assert.ok(left.y > surface.y, `${angle} the head end is up`);
      if (angle < 0) assert.ok(left.y < surface.y, `${angle} the head end is down`);
    }
  });

  test("raises the seat's front edge and leaves the back where it is", (): void => {
    const { site } = prepareAdjustable();
    const rest = site("seat");
    const back = site("surface");
    for (const angle of [8, 20, 30]) {
      const state = { seatAngle: [angle] };
      assert.ok(site("seat", state).y > rest.y, `${angle}`);
      assert.deepEqual(site("surface", state), back);
    }
  });

  test("keeps the two pads clear of each other and of the base through both travels", (): void => {
    const { reader } = prepareAdjustable();
    const base = ["foot-front", "foot-rear", "spine", "post", "yoke", "riser-left", "riser-right"];
    for (const backAngle of [-8, 0, 37.5, 60, 85])
      for (const seatAngle of [0, 20, 30]) {
        const state = { backAngle: [backAngle], seatAngle: [seatAngle] };
        const where = `${backAngle}, ${seatAngle}`;
        const pads = requireArchetypeFixture(reader.read({ type: "gap", state, from: ["back-pad"], to: ["seat-pad"] }));
        assert.ok(pads.metres > 0, `${where} between the pads`);
        const under = requireArchetypeFixture(reader.read({ type: "gap", state, from: ["back-pad", "seat-pad"], to: base }));
        assert.ok(under.metres > 0, `${where} over the base`);
      }
  });

  test("declines only as far as stated, fixes a seat without tilt and holds the shins only with a roller", (): void => {
    const plain = prepareAdjustable({ decline: 0, tilt: 0 });
    const joint = plain.model.affordances.find(({ id }) => id === "backAngle")!;
    assert.equal(joint.reverse ?? 0, 0);
    assert.equal(joint.travel, 85);
    for (const id of ["seatAngle", "legHold"])
      assert.ok(plain.model.affordances.every((site) => site.id !== id), id);
    const rollers = { rollerLength: 0.5, rollerDiameter: 0.1, rollerHeight: 0.25, rollerReach: 0.12 };
    const { model, site } = prepareAdjustable(rollers);
    const inputs = GYM_INPUTS.adjustableBench;
    const hold = site("legHold");
    near(hold.y, rollers.rollerHeight, "roller height");
    near(hold.z, inputs.gap / 2 + inputs.seat + rollers.rollerReach, "roller reach");
    const affordance = model.affordances.find(({ id }) => id === "legHold")!;
    near(affordance.radius!, rollers.rollerDiameter / 2, "roller radius");
    near(affordance.length!, rollers.rollerLength, "roller length");
  });

  test("reports pads that would turn into each other and a head end that would fall into the base", (): void => {
    for (const [changes, reason] of [
      [{ gap: 0.01 }, /pass each other/],
      [{ decline: 25 }, /stays above the base/],
    ] as const) {
      const faulty = compiler.model.compile(AutoMovieArchetypeBench.create({
        location: { file: "src/models/gym/AutoMovieArchetypeBench.test.ts", line: 151, column: 47 },
        ...GYM_INPUTS.adjustableBench, ...changes,
      }));
      const faults = requireDrawnFaults(faulty);
      assert.ok(faults.some((error) => reason.test(error.reason)));
    }
  });

  test("stands four legs from the floor to the pad's underside, inside the pad's footprint, the pad's top at the height", (): void => {
    for (const seed of [0, 1, 7]) {
      const bench = prepare(seed);
      const { height } = bench.model.dimensions;
      assert.ok(height !== undefined);
      const pad = { x: archetypeExtent(bench.reader, "x", ["pad"]), y: archetypeExtent(bench.reader, "y", ["pad"]), z: archetypeExtent(bench.reader, "z", ["pad"]) };
      assert.ok(Math.abs(pad.y.high - height) <= 1e-12, `${seed} the pad's top at the height`);
      for (const leg of LEGS) {
        const y = archetypeExtent(bench.reader, "y", [leg]);
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - pad.y.low) <= 1e-12, `${seed} ${leg} floor to pad`);
        const x = archetypeExtent(bench.reader, "x", [leg]);
        const z = archetypeExtent(bench.reader, "z", [leg]);
        assert.ok(x.low >= pad.x.low - 1e-12 && x.high <= pad.x.high + 1e-12 && z.low >= pad.z.low - 1e-12 && z.high <= pad.z.high + 1e-12, `${seed} ${leg} under the pad`);
      }
    }
  });

  test("seats the lifter on the pad's top at its front end and offers the whole pad as its surface", (): void => {
    const bench = prepare(2);
    const pad = { x: archetypeExtent(bench.reader, "x", ["pad"]), y: archetypeExtent(bench.reader, "y", ["pad"]), z: archetypeExtent(bench.reader, "z", ["pad"]) };
    const seat = bench.model.affordances.find(({ id }) => id === "seat")!;
    assert.ok(Math.abs(seat.frame.translation.y - pad.y.high) <= 1e-12, "on the pad's top");
    assert.ok(Math.abs(seat.frame.translation.z + (seat.depth ?? 0) / 2 - pad.z.high) <= 1e-12, "at the front end");
    const surface = bench.model.affordances.find(({ id }) => id === "surface")!;
    assert.ok(Math.abs((surface.depth ?? 0) - pad.z.size) <= 1e-12 && Math.abs((surface.width ?? 0) - pad.x.size) <= 1e-12, "the whole pad");
  });
});
