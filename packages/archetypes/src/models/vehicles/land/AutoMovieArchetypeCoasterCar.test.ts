import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCoasterCar as Car } from "./AutoMovieArchetypeCoasterCar";

test("a wider lap mounting moves both steel arms and leaves the seat in place", () => {
  const colors = { shell: "#337733", steel: "#bb9900", upholstery: "#113355", wheels: "#663300" };
  const car = (beside: number) => Car.part({
    restraint: true, colors, seatWidth: 0.6, seatAside: 0,
    build: { lap: { ...Car.CAR_BUILD.lap, beside } },
  });
  readObjects({ narrow: car(0.03), wide: car(0.08) }, ({ compiler, site }) => {
    for (const [id, reach] of [["narrow", 0.35], ["wide", 0.4]] as const) {
      const model = requireArchetypeFixture(compiler.parts.appearance(id));
      const paint = new Map(model.materials.map((m) => [m.id, m.baseColor.hex]));
      const colored = (hex: string) => model.parts.filter((part) => paint.get(part.material ?? "") === hex);
      assert.equal(colored(colors.shell).length, 4);
      assert.equal(colored(colors.upholstery).length, 3);
      assert.equal(colored(colors.wheels).length, 4);
      const steel = colored(colors.steel);
      assert.equal(steel.length, 4);
      const arms = steel.filter((piece) => AutoMovieGeometryModel.restExtent([piece]).max.y > 0.38);
      assert.equal(arms.length, 2);
      const { min, max } = AutoMovieGeometryModel.restExtent(arms);
      assert.ok(Math.abs(max.x - reach) < 1e-6 && Math.abs(min.x + reach) < 1e-6);
      const closed = site(id, "restraintBar").at;
      const raised = site(id, "restraintBar", { restraintRelease: 1, restraint: 60 }).at;
      assert.ok(raised[1] > closed[1]);
    }
    assert.deepEqual(site("narrow", "seat"), site("wide", "seat"));
  });
});

test("the stated overhead wheel clearance is required below the floor", () => {
  const car = (above: number) => Car.part({
    floorHeight: 0.375, wheelDiameter: 0.25,
    build: { floor: 0.1, wheelRoom: { above, beside: 0.01 } },
  });
  readObjects({ fits: car(0.024) }, ({ site }) => {
    assert.ok(Math.abs(site("fits", "boarding").at[1] - 0.375) < 1e-9);
  });
  refusePart(car(0.026), /wheels turn under the floor/);
});
