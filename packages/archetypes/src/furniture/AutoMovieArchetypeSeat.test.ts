import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSeat as Seat } from "../index";

describe("Seat producers", (): void => {
  test("use the dining midpoint and replay a seeded height", (): void => {
    const at = (seed?: number): number =>
      Seat.create({ kind: "dining" }, seed).affordance("seat").frame.translation.y;
    assert.ok(Math.abs(at() - 0.4435) <= 1e-12);
    const sampled: number = at(31);
    assert.ok(sampled >= 0.43 && sampled <= 0.457);
    assert.equal(at(31), sampled);

    // Old saved records carry seed text; the public producer takes a number.
    const saved = Seat.create({ kind: "dining" }, "31" as unknown as number);
    assert.deepEqual(saved.dimensions, Seat.create({ kind: "dining" }, 31).dimensions);
  });

  test("respect an authored dining height and report the source band on refusal", (): void => {
    assert.equal(Seat.create({ kind: "dining", seatHeight: 0.44 }).dimensions.seatHeight, 0.44);
    for (const seatHeight of [0.5, Infinity])
      assert.throws(
        () => Seat.create({ kind: "dining", seatHeight }),
        {
          name: "AutoMovieArchetypeRefusal",
          kind: "parameter",
          archetype: "seat",
          axis: "seatHeight",
          value: seatHeight,
          feasible: { kind: "range", minimum: 0.43, maximum: 0.457, unit: "m" },
        },
      );
  });

  test("place seating sites at the centres of a two-place bench", (): void => {
    const bench = Seat.create({ kind: "bench" });
    assert.ok(Math.abs(bench.affordance("seat").width! - 1.22) <= 1e-12);
    for (const [ratio, x] of [[0.25, -0.305], [0.75, 0.305]] as const) {
      const at: IAutoMovieVector3 = bench.site("seat", ratio).translation;
      assert.ok(Math.hypot(at.x - x, at.y - 0.4575, at.z) <= 1e-12);
    }
  });

  test("allocate one seat width per authored place", (): void => {
    const fixtures = [
      { kind: "dining", places: 1 },
      { kind: "bench", places: 3 },
    ] as const satisfies readonly Seat.IParams[];
    for (const params of fixtures) {
      const seat = Seat.create(params, 31);
      const width: number = params.places * seat.dimensions.seatWidth!;
      assert.ok(Math.abs(seat.affordance("seat").width! - width) <= 1e-12);
    }
  });

  test("position the bar-stool footrest relative to the requested seat", (): void => {
    const stool = Seat.create({ kind: "barStool", seatHeight: 0.78 });
    assert.ok(Math.abs(stool.affordance("footrest").frame.translation.y - 0.3365) <= 1e-12);
  });

  test("realize both height and width endpoints as upright stool discs", (): void => {
    for (const [kind, seatHeight, seatWidth] of [
      ["stool", 0.43, 0.3],
      ["stool", 0.457, 0.35],
      ["barStool", 1.067 - 12 * 0.0254, 0.3],
      ["barStool", 1.067 - 10 * 0.0254, 0.35],
    ] as const) {
      const disc = Seat.create({ kind, seatHeight, seatWidth }).shapes().find((shape) => shape.id === "seat");
      assert.ok(disc?.kind === "hull");
      const { x, y, z, w } = disc.transform.rotation;
      assert.ok(Math.hypot(x, y, z, Math.abs(w) - 1) <= 1e-9);
      const width: number[] = disc.points.map((point): number => point.x);
      const top: number = disc.transform.position.y + Math.max(...disc.points.map((point): number => point.y));
      assert.ok(Math.abs(top - seatHeight) <= 1e-9);
      assert.ok(Math.abs(Math.max(...width) - Math.min(...width) - seatWidth) <= 1e-9);
    }
  });
});
