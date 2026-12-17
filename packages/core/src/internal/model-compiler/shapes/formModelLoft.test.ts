import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelRoundSection,
  IAutoMovieModelShapeLoft,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelSolid } from "../IModelSolid";
import { formModelLoft } from "./formModelLoft";
import { sampleModelSection } from "./sampleModelSection";

function volume(solids: readonly IModelSolid[]): number {
  return solids.reduce((sum, solid): number => sum + solid.volume, 0);
}

/** Volume under a side surface seen from the origin, by its triangles. */
function cone(
  low: readonly IAutoMovieVector3[],
  high: readonly IAutoMovieVector3[],
): number {
  let sum: number = 0;
  low.forEach((a, i): void => {
    const b: IAutoMovieVector3 = low[(i + 1) % low.length]!;
    const c: IAutoMovieVector3 = high[(i + 1) % high.length]!;
    const d: IAutoMovieVector3 = high[i]!;
    sum += triple(a, c, b) + triple(a, d, c);
  });
  return sum / 6;
}

function triple(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number {
  return (
    a.x * (b.y * c.z - b.z * c.y) +
    a.y * (b.z * c.x - b.x * c.z) +
    a.z * (b.x * c.y - b.y * c.x)
  );
}

function square(half: number, y: number): IAutoMovieVector3[] {
  return [
    { x: half, y, z: half },
    { x: -half, y, z: half },
    { x: -half, y, z: -half },
    { x: half, y, z: -half },
  ];
}

function ring(radius: number, y: number): IAutoMovieModelRoundSection {
  return { y, radius, segments: 16 };
}

describe("formModelLoft", () => {
  it("fills the frustum between two squares", () => {
    const solids: IModelSolid[] = formModelLoft({
      type: "loft",
      outer: [square(2, 0), square(1, 3), square(1, 5)],
    });
    assert.equal(solids.length, 2);
    // A frustum of 4 by 4 to 2 by 2, then a straight block.
    assert.ok(nclose(solids[0]!.volume, (3 / 3) * (16 + 4 + 8), 1e-12));
    assert.ok(nclose(solids[1]!.volume, 8, 1e-12));
  });

  it("narrows to one point", () => {
    const tip: IAutoMovieVector3 = { x: 0, y: 3, z: 0 };
    const [solid] = formModelLoft({
      type: "loft",
      outer: [square(1, 0), [tip, tip, tip, tip]],
    });
    assert.ok(nclose(solid!.volume, 4, 1e-12));
  });

  it("keeps a flaring cup's wall to the volume between its two surfaces", () => {
    const shape: IAutoMovieModelShapeLoft = {
      type: "loft",
      closed: true,
      outer: [ring(0.9, 0), ring(1, 2)],
      inner: [ring(0.8, 0), ring(0.9, 2)],
    };
    const solids: IModelSolid[] = formModelLoft(shape);
    assert.equal(solids.length, 16);
    const area = (r: number): number => 8 * r ** 2 * Math.sin(Math.PI / 8);
    const frustum = (a: number, b: number): number =>
      (2 / 3) * (area(a) + area(b) + Math.sqrt(area(a) * area(b)));
    assert.ok(
      nclose(volume(solids), frustum(0.9, 1) - frustum(0.8, 0.9), 1e-12),
    );
  });

  it("pulls a spout out of a wall whose radial sides stay flat", () => {
    const lip = (radius: number): IAutoMovieModelRoundSection => ({
      ...ring(radius, 2),
      at: [
        { angle: 67.5, radius: radius + 0.1 },
        { angle: 90, radius: radius + 0.3 },
        { angle: 112.5, radius: radius + 0.1 },
      ],
    });
    const solids: IModelSolid[] = formModelLoft({
      type: "loft",
      closed: true,
      outer: [ring(0.9, 0), lip(1)],
      inner: [ring(0.85, 0), lip(0.95)],
    });
    const tip: IAutoMovieVector3 = { x: 0, y: 2, z: 1.3 };
    assert.ok(
      solids.some((solid): boolean =>
        solid.cell!.points.some((point): boolean => vclose(point, tip, 1e-12)),
      ),
    );
    // Each cell keeps between its two radial planes, so none overlaps another.
    solids.forEach((solid, i): void => {
      for (const { x, z } of solid.cell!.points) {
        const beside = (k: number): number =>
          z * Math.cos((k * Math.PI) / 8) - x * Math.sin((k * Math.PI) / 8);
        assert.ok(beside(i) > -1e-12 && beside(i + 1) < 1e-12);
      }
    });
  });

  it("closes a wall only when asked, or between stated angles", () => {
    const panel = (radius: number, y: number): IAutoMovieModelRoundSection => ({
      y,
      radius: { x: radius, z: radius / 2 },
      segments: 1,
      arc: { from: 45, to: 90 },
    });
    const solids: IModelSolid[] = formModelLoft({
      type: "loft",
      outer: [panel(2, 0), panel(3, 1)],
      inner: [panel(1.8, 0), panel(2.8, 1)],
    });
    assert.equal(solids.length, 1);
    for (const { x, z } of solids[0]!.cell!.points)
      assert.ok(x > -1e-12 && z > 0 && z >= x / 2 - 1e-12);
  });

  it("matches the closed surface through a round solid's corners", () => {
    const outer: IAutoMovieModelRoundSection[] = [ring(1, 1), ring(2, 4)];
    const [low, high] = outer.map(sampleModelSection);
    const caps = (points: readonly IAutoMovieVector3[], sign: number): number =>
      points.reduce(
        (sum, b, i): number =>
          sum +
          (sign * triple(points[0]!, b, points[(i + 1) % points.length]!)) / 6,
        0,
      );
    assert.ok(
      nclose(
        volume(formModelLoft({ type: "loft", outer })),
        Math.abs(cone(low!, high!) + caps(low!, 1) + caps(high!, -1)),
        1e-12,
      ),
    );
  });

  it("refuses sections that do not answer to one another", () => {
    const refuse = (
      shape: Omit<IAutoMovieModelShapeLoft, "type">,
      reason: RegExp,
    ): void =>
      assert.throws(() => formModelLoft({ type: "loft", ...shape }), reason);
    refuse({ outer: [square(1, 0)] }, /fewer than two/);
    refuse({ outer: [square(1, 0), ring(1, 1)] }, /differ/);
    refuse(
      { outer: [square(2, 0), square(2, 1)], inner: [square(1, 0)] },
      /differ/,
    );
    refuse({ outer: [square(2, 0), square(1, 0)] }, /./);
    refuse(
      { outer: [ring(1, 0), { ...ring(1, 1), at: [{ angle: 10, radius: 2 }] }] },
      /no corner at 10/,
    );
    refuse({ outer: [ring(1, 0), ring(0, 1)] }, /no positive length/);
    refuse(
      { outer: [[{ part: "hub" }, ...square(1, 0).slice(1)], square(1, 1)] },
      /not placed/,
    );
  });
});
