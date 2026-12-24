import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeCableMachine } from "./AutoMovieArchetypeCableMachine";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const location = { file: "src/models/gym/AutoMovieArchetypeCableMachine.test.ts", line: 12, column: 18 };
const { column, crossover, pulldown, row } = GYM_INPUTS.cableMachine;
type Params = Omit<AutoMovieArchetypeCableMachine.IParams, "location">;

function prepare(params: Params) {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeCableMachine.create({ location, ...params }),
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

describe("AutoMovieArchetypeCableMachine", (): void => {
  test("stands every machine of the family on the floor at its height and weight", (): void => {
    for (const params of [column, crossover, pulldown, row]) {
      const { model, reader } = prepare(params);
      near(archetypeExtent(reader, "y").low, 0, "floor");
      near(archetypeExtent(reader, "y", model.parts.map(({ id }) => id).filter((id) => id.startsWith("top"))).high, params.height, "height");
      near(model.properties!.mass, params.mass, "mass");
      const lifted = model.parts.map(({ id }) => id).filter((id) => id.startsWith("stack-lifted"));
      near(lifted.reduce((sum, id) => sum + model.masses[id]!, 0), lifted.length * params.selected, "chosen weight");
    }
  });

  test("raises the chosen plates by the draw over the ratio and leaves the others", (): void => {
    for (const params of [column, pulldown]) {
      const { reader } = prepare(params);
      const rest = archetypeExtent(reader, "y", ["stack-lifted"]);
      const resting = archetypeExtent(reader, "y", ["stack-resting"]);
      near(rest.size, params.stackHeight * params.selected / params.stackMass, "share of the stack");
      near(rest.low, resting.high, "stands on the rest");
      for (const share of [0.25, 1]) {
        const state = { draw: [share * params.draw] };
        near(archetypeExtent(reader, "y", ["stack-lifted"], state).low - rest.low, share * params.draw / params.ratio, `${share}`);
        assert.deepEqual(archetypeExtent(reader, "y", ["stack-resting"], state), resting);
      }
      const top = archetypeExtent(reader, "y", ["stack-lifted"], { draw: [params.draw] }).high;
      assert.ok(top <= params.height - params.tube + 1e-9, "under the top beam");
    }
  });

  test("runs the handle out toward the user and up or down from the pulley at any height", (): void => {
    const { site } = prepare(column);
    const { low, high, hang, reach } = column;
    near(site("grip").y, low - hang, "hangs at rest");
    near(site("grip").z, -reach, "ahead of the column");
    near(site("grip", { carriage: [high - low] }).y, high - hang, "goes up with the carriage");
    const pulled = site("grip", { carriage: [0.6], aim: [90], draw: [0.7] });
    near(pulled.y, low + 0.6, "level pull");
    near(pulled.z, -reach - hang - 0.7, "toward the user");
    const aside = site("grip", { swing: [90], aim: [90], draw: [0.7] });
    near(aside.y, low, "level to the side");
    near(aside.x, -hang - 0.7, "to the right");
    near(aside.z, -reach, "beside the pulley");
    const twisted = site("grip", { twist: [90] });
    near(twisted.x, 0, "a twist turns the handle in its place");
    near(twisted.y, low - hang, "under the pulley");
    const lifted = site("grip", { aim: [180], draw: [0.7] });
    near(lifted.y, low + hang + 0.7, "curl from the low pulley");
  });

  test("gives a crossover two columns that work on their own", (): void => {
    const { reader, site } = prepare(crossover);
    near(site("leftGrip").x, crossover.spacing / 2, "left at +X");
    near(site("rightGrip").x, -crossover.spacing / 2, "right at -X");
    near(archetypeExtent(reader, "x").size, crossover.spacing + crossover.width, "whole width");
    const state = { leftDraw: [1], leftCarriage: [0.5] };
    assert.deepEqual(site("rightGrip", state), site("rightGrip"));
    const right = archetypeExtent(reader, "y", ["stack-lifted-right"]);
    assert.deepEqual(archetypeExtent(reader, "y", ["stack-lifted-right"], state), right);
    near(
      archetypeExtent(reader, "y", ["stack-lifted-left"], state).low - archetypeExtent(reader, "y", ["stack-lifted-left"]).low,
      1 / crossover.ratio, "left stack",
    );
  });

  test("seats a pulldown under its bar with the thighs held, both hands on the bar", (): void => {
    const { model, reader, site } = prepare(pulldown);
    const { seat, hands } = pulldown;
    near(site("seat").y, seat.height, "seat height");
    near(site("seat").z, -seat.ahead, "seat place");
    near(site("leftGrip").x - site("rightGrip").x, hands, "hands apart");
    const under = archetypeExtent(reader, "y", ["knee-roller"]).low - seat.height;
    near(under, seat.knees.rise - seat.knees.diameter / 2, "room for the thighs");
    assert.ok(site("kneeHold").z > site("seat").z, "over the thighs, ahead of the seat");
    assert.ok(model.affordances.every(({ id }) => id !== "carriage"), "the pulley is fixed");
  });

  test("stands a rower's feet on two plates with the cable free between them", (): void => {
    const { reader, site } = prepare(row);
    const { seat } = row;
    assert.ok(site("leftFoot").x > 0 && site("rightFoot").x < 0);
    near(site("leftFoot").x - site("rightFoot").x, seat.plates.gap + seat.plates.width, "feet apart");
    const plates = requireArchetypeFixture(reader.read({
      type: "gap", state: {}, from: ["plate-left"], to: ["plate-right"],
    }));
    near(plates.metres, seat.plates.gap, "free width");
    assert.ok(site("leftFoot").z > site("seat").z, "the legs reach forward from the seat");
  });

  test("builds the guide, the carriage, the pulley and the roller's post at an author's own sizes", (): void => {
    const own = {
      rod: 0.025, rodSpacing: 0.2, carriageHeight: 0.16, carriageDepth: 0.05, pulleyWidth: 0.03, pulleyArm: 0.03,
    } as const;
    const { reader } = prepare({
      ...pulldown, ...own, seat: { ...pulldown.seat, knees: { ...pulldown.seat.knees, post: 0.045 } },
    });
    const size = (axis: "x" | "y" | "z", part: string): number => archetypeExtent(reader, axis, [part]).size;
    near(size("x", "rod-left"), own.rod, "rod");
    near(
      archetypeExtent(reader, "x", ["rod-left"]).low - archetypeExtent(reader, "x", ["rod-right"]).high,
      own.rodSpacing - own.rod, "between the rods",
    );
    near(size("y", "carriage"), own.carriageHeight, "carriage height");
    near(size("z", "carriage"), own.carriageDepth, "carriage depth");
    near(size("x", "pulley"), own.pulleyWidth, "pulley's breadth");
    near(size("x", "pulley-arm"), own.pulleyArm, "pulley's arm");
    near(size("x", "knee-post"), 0.045, "roller's post");
  });

  test("lifts the whole stack, and reports more than it, a stack that hits the top and a handle on the floor", (): void => {
    const full = prepare({ ...column, selected: column.stackMass });
    assert.ok(full.model.parts.every(({ id }) => id !== "stack-resting"));
    for (const [change, reason] of [
      [{ selected: column.stackMass + 5 }, undefined],
      [{ stackHeight: 1.6 }, /under the top beam at the full draw/],
      [{ hang: 0.4 }, /clear of the floor/],
      [{ reach: 0.05 }, /turns clear of its carriage/],
      [{ rodSpacing: column.stackWidth }, /rods run through the plates/],
    ] as const) {
      const faulty = compiler.model.compile(AutoMovieArchetypeCableMachine.create({ location, ...column, ...change }));
      const faults = requireDrawnFaults(faulty);
      if (reason === undefined)
        assert.ok(faults.some(({ segments }) => segments.at(-1) === "selected"));
      else assert.ok(faults.some((error) => reason.test(error.reason)));
    }
  });
});
