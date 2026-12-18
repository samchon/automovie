import { nclose } from "@automovie/config";
import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { primitiveUnitInertia } from "./primitiveUnitInertia";

type Round = Extract<
  IAutoMoviePrimitiveShape,
  { type: "sphere" | "cylinder" | "cone" | "capsule" }
>;

/** Radius of a round solid's section at a height, and its half height. */
function outline(shape: Round): [half: number, at: (y: number) => number] {
  const { type, radius } = shape;
  if (type === "sphere")
    return [radius, (y) => Math.sqrt(Math.max(0, radius * radius - y * y))];
  const half: number = shape.height / 2;
  if (type === "cylinder") return [half, () => radius];
  // The base is at the top, as `cornerModelSolid` reads a cone.
  if (type === "cone") return [half, (y) => radius * ((y + half) / (2 * half))];
  return [
    half + radius,
    (y) => {
      const past: number = Math.max(0, Math.abs(y) - half);
      return Math.sqrt(Math.max(0, radius * radius - past * past));
    },
  ];
}

/** The moments of a pile of thin discs about its own centre of mass. */
function pile(shape: Round): IAutoMovieVector3 {
  const [half, at] = outline(shape);
  const count: number = 20_000;
  const step: number = (2 * half) / count;
  let mass: number = 0;
  let first: number = 0;
  let second: number = 0;
  let spin: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const y: number = -half + (i + 0.5) * step;
    const area: number = at(y) ** 2;
    mass += area;
    first += area * y;
    second += area * y * y;
    spin += (area * area) / 2;
  }
  const about: number = spin / mass;
  // A disc turns half as heavily about its diameter.
  const across: number = about / 2 + second / mass - (first / mass) ** 2;
  return { x: across, y: about, z: across };
}

describe("primitiveUnitInertia", () => {
  for (const shape of [
    { type: "sphere", radius: 0.7 },
    { type: "cylinder", radius: 0.3, height: 1.1 },
    { type: "cone", radius: 0.5, height: 0.9 },
    { type: "capsule", radius: 0.2, height: 0.8 },
    { type: "capsule", radius: 0.6, height: 0.1 },
  ] satisfies Round[])
    it(`weighs ${JSON.stringify(shape)} as a pile of thin discs`, () => {
      const found: IAutoMovieVector3 = primitiveUnitInertia(shape)!;
      const summed: IAutoMovieVector3 = pile(shape);
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(nclose(found[axis], summed[axis], 1e-7), axis);
    });

  it("turns a box heavily about its shortest side", () => {
    const { x, y, z } = primitiveUnitInertia({
      type: "box",
      width: 3,
      height: 2,
      depth: 1,
    })!;
    assert.ok(nclose(x, (4 + 1) / 12, 1e-12));
    assert.ok(nclose(y, (9 + 1) / 12, 1e-12));
    assert.ok(nclose(z, (9 + 4) / 12, 1e-12));
  });

  it("gives a plane none", () => {
    assert.equal(
      primitiveUnitInertia({ type: "plane", width: 1, depth: 1 } as never),
      null,
    );
  });
});
