import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeCanoePaddle } from "../../vehicles/AutoMovieArchetypeCanoePaddle";
import { drawPaddleBlade } from "./drawPaddleBlade";

type Paddle = ReturnType<
  AutoMovieArchetypeBuilder<AutoMovieArchetypeCanoePaddle.Affordance, AutoMovieArchetypeCanoePaddle.Dimension>["build"]
>;

/** A 0.5 m blade, 0.2 m wide with a 0.01 m ridge, from a shoulder at x 0.1 toward `direction`. */
function blade(direction: number): Paddle {
  const builder = new AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCanoePaddle.Affordance,
    AutoMovieArchetypeCanoePaddle.Dimension
  >({
    id: "paddle",
    name: "canoe paddle",
    material: "wood",
    draw: new AutoMovieArchetypeDrawSession("canoePaddle", AutoMovieArchetypeCanoePaddle.UNITS, undefined),
  });
  drawPaddleBlade(builder, "blade", 0.1, direction, 0.5, 0.2, 0.01, "#b7854d");
  return builder.build(1);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

/** A cell's extremes along X and Z. */
function extent(paddle: Paddle, id: string): { x: [number, number]; z: [number, number] } {
  const part: IAutoMovieModelPart | undefined = paddle.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined, `${id} is built`);
  assert.ok(part.geometry.type === "mesh", `${id} is a cell`);
  const p: number[] = part.geometry.mesh.positions;
  const xs: number[] = p.filter((_: number, i: number): boolean => i % 3 === 0);
  const zs: number[] = p.filter((_: number, i: number): boolean => i % 3 === 2);
  return { x: [Math.min(...xs), Math.max(...xs)], z: [Math.min(...zs), Math.max(...zs)] };
}

describe("drawPaddleBlade", (): void => {
  test("builds a cell per outline span and side, and nothing else", (): void => {
    assert.deepEqual(
      blade(1).parts.map((part: IAutoMovieModelPart): string => part.id),
      ["blade-0--1", "blade-0-1", "blade-1--1", "blade-1-1", "blade-2--1", "blade-2-1"],
    );
  });

  test("spans the shoulder to the 31 and 84 percent stations and the tip, widest at half the width", (): void => {
    const spans: readonly [number, number, number][] = [
      [0.1, 0.255, 0.1],
      [0.255, 0.52, 0.1],
      [0.52, 0.6, 0.094],
    ];
    spans.forEach(([from, to, half]: [number, number, number], i: number): void => {
      const right = extent(blade(1), `blade-${i}-1`);
      near(right.x[0], from);
      near(right.x[1], to);
      near(right.z[0], 0);
      near(right.z[1], half);
      const left = extent(blade(1), `blade-${i}--1`);
      near(left.z[0], -half);
      near(left.z[1], 0);
    });
  });

  test("runs the other way from the shoulder for a negative direction", (): void => {
    const tip = extent(blade(-1), "blade-2-1");
    near(tip.x[0], -0.4);
    near(tip.x[1], -0.32);
  });
});
