import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageWorm } from "./AutoMovieArchetypeStageWorm";

describe("AutoMovieArchetypeStageWorm", (): void => {
  test("shares the worm's weight among positive part masses under its scene id", (): void => {
    const worm = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeStageWorm.create({ ...LONG_TOOL_INPUTS.worm, id: "battery/worm" }, 1))).model;
    const parts: [string, number][] = Object.entries(worm.masses);
    assert.ok(parts.length > 0);
    for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
    const whole: number = parts.reduce((sum: number, [, mass]: [string, number]): number => sum + mass, 0);
    assert.ok(Math.abs(whole - worm.properties!.mass) <= 1e-12, `${whole} is not ${worm.properties!.mass}`);
    assert.equal(worm.id, "battery/worm");
  });

  test("winds two pointed branches round an open middle up to the neck", (): void => {
    for (const params of [{}, OWN_LONG_TOOL_INPUTS.worm]) {
      const declaration = AutoMovieArchetypeStageWorm.create(params, 1);
      const { model, reader } = prepareStationery(declaration);
      const { length, ironLength, socketLength, coilDiameter, branchDiameter, ironMass, shaftDiameter } =
        model.dimensions;
      const same = (actual: number, expected: number, label: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
      const branch = (id: string): string[] =>
        Object.keys(model.masses).filter((part) => part.startsWith(id));
      const [left, right] = [branch("branchLeft"), branch("branchRight")];
      assert.ok(left.length > 1 && left.length === right.length);
      const room: number = ironLength! - socketLength!;
      for (const parts of [left, right]) {
        same(archetypeExtent(reader, "y", parts).low, 0, "a point on the ground");
        const top: number = archetypeExtent(reader, "y", parts).high;
        assert.ok(top >= room && top <= room + 0.5 * branchDiameter!, "up into the neck");
      }
      const around = archetypeExtent(reader, "x", [...left, ...right]);
      assert.ok(around.size <= coilDiameter! + 1e-9, "inside the exterior circle");
      assert.ok(around.size >= coilDiameter! - branchDiameter!, "as wide as it");
      const crossed = crossedFaces(declaration);
      const up = (x: number): number =>
        crossed([...left, ...right], { x, y: -0.01, z: 0 }, { x, y: 0.8 * room, z: 0 });
      assert.equal(up(0), 0, "wadding enters the open middle");
      assert.ok(up(0.5 * (coilDiameter! - branchDiameter!)) >= 4, "a branch winds past itself");
      same(archetypeExtent(reader, "y", ["socket"]).size, socketLength!, "the socket");
      same(archetypeExtent(reader, "y").high, length!, "the length");
      same(archetypeExtent(reader, "x", ["staff"]).size, shaftDiameter!, "the staff");
      same(
        [...left, ...right, "socket"].reduce((sum, id) => sum + model.masses[id]!, 0),
        ironMass!,
        "the iron's weight",
      );
      const shaft = stationerySite(model, "grip");
      same(shaft.length!, length! - ironLength!, "the staff above the iron");
      same(stationerySite(model, "face").frame.translation.y, 0, "the working end");
    }
  });

  test("reports an iron as heavy as the whole, branches without room and a closed middle", (): void => {
    for (const [change, reason] of [
      [{ ironMass: 1.4 }, "The staff has a weight of its own."],
      [{ socketLength: 0.19 }, "The branches stand below the socket."],
      [{ coilDiameter: 0.02 }, "The two branches wind round an open middle."],
    ] as const)
      assertArchetypeFault(
        AutoMovieArchetypeStageWorm.create({ ...OWN_LONG_TOOL_INPUTS.worm, ...change }),
        reason,
      );
  });

  test("winds the branches to a custom build's turns and wound share", (): void => {
    const stock = prepareStationery(
      AutoMovieArchetypeStageWorm.create({ ...OWN_LONG_TOOL_INPUTS.worm }, 1),
    );
    const custom = prepareStationery(
      AutoMovieArchetypeStageWorm.create(
        { ...OWN_LONG_TOOL_INPUTS.worm, build: { turns: 1.25, wound: 0.8 } },
        1,
      ),
    );
    const branchesOf = (model: typeof stock.model) =>
      Object.keys(model.masses).filter((id) => id.startsWith("branchLeft"));
    assert.ok(branchesOf(custom.model).length > 1);
    assert.notEqual(branchesOf(custom.model).length, branchesOf(stock.model).length);
  });
});
