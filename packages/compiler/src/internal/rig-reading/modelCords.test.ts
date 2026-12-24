import { nclose } from "@automovie/config";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieCompiledModel, IAutoMovieRigLooseCord, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import { cordRest } from "./cordRest";
import { modelRig } from "./modelRig";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const frame = (x: number, y: number, z: number) => ({ translation: { x, y, z }, rotation: upright, scale: { x: 1, y: 1, z: 1 } });

const line: IAutoMovieCompiledModel.ILine = {
  id: "rope", radius: 0.005, section: null, length: 2,
  from: { type: "part", part: "mast", at: { x: 0, y: 0.5, z: 0 } },
  to: { type: "affordance", affordance: "eye" },
  matter: { stretch: 8000, bend: 0, twist: 0.001, damping: 0.1, source: "test" },
};

/** A rope of 2 m from a mast to the end of a boom, 1.2 m away. */
const crane: IModelSource = modelSource({
  affordances: [{ id: "eye", kind: "hook", rides: "slew", extent: null, frame: frame(1.2, 3, 0) }],
  features: [{ source: { path: ["mast"] }, partId: "mast", cells: [], frame: frame(0, 2.5, 0) }],
  fixedParts: ["mast", "rope"],
  frictions: { rope: [{ against: "steel", static: 0.2, kinetic: 0.2, source: "test" }] },
  joints: [{
    id: "slew", kind: "hinge", parent: null, parts: ["boom"], rest: frame(0.2, 3, 0),
    axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
  }],
  lines: [line],
  masses: { mast: 0, boom: 0, rope: 0.5 },
});

function read(source: IModelSource): { readonly rig: IMadeRig; readonly cord: IAutoMovieRigLooseCord | undefined; readonly warnings: number } {
  const result = modelRig(source);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const [cord] = result.value.loose ?? [];
  assert.ok(cord === undefined || cord.type === "cord");
  return { rig: result.value, cord, warnings: result.warnings?.length ?? 0 };
}

function pointsOf({ rest }: IAutoMovieRigLooseCord): readonly IAutoMovieVector3[] {
  return Array.from({ length: rest.length / 3 }, (_, index) => ({ x: rest[3 * index]!, y: rest[3 * index + 1]!, z: rest[3 * index + 2]! }));
}

const steps = (points: readonly IAutoMovieVector3[]): readonly number[] =>
  points.slice(1).map((point, index) => AutoMovieGeometryVector3.distance(points[index]!, point));

describe("The rest of a slack cord", (): void => {
  test("keeps its length in equal pieces and hangs below both ends", (): void => {
    for (const to of [{ x: 1.5, y: 0, z: 0 }, { x: 0.6, y: 0.8, z: 0.5 }, { x: 0, y: 0, z: 0 }]) {
      const points = cordRest({ x: 0, y: 0, z: 0 }, to, 2, 8)!;
      assert.equal(points.length, 9);
      for (const step of steps(points)) assert.ok(nclose(step, 0.25, 1e-9));
      assert.ok(points[4]!.y < to.y / 2 - 0.1);
    }
  });

  test("lies beside a span that is upright, straight in a tight one and nowhere in one that is too long", (): void => {
    const top: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const beside = cordRest({ x: 0, y: 0, z: 0 }, top, 1.5, 4)!;
    assert.ok(beside[2]!.z > 0.1 && steps(beside).every((step) => nclose(step, 0.375, 1e-9)));
    assert.deepEqual(cordRest({ x: 0, y: 0, z: 0 }, top, 1, 2), [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0.5, z: 0 }, top]);
    assert.equal(cordRest({ x: 0, y: 0, z: 0 }, top, 0.9, 4), null);
  });
});

describe("A line of a model with matter and a length", (): void => {
  test("is a cord between the two links that hold its ends", (): void => {
    const { rig, cord, warnings } = read(crane);
    assert.equal(warnings, 0);
    assert.ok(cord !== undefined);
    const points = pointsOf(cord);
    assert.ok(AutoMovieGeometryVector3.distance(points[0]!, { x: 0, y: 3, z: 0 }) < 1e-12);
    assert.ok(AutoMovieGeometryVector3.distance(points[points.length - 1]!, { x: 1.2, y: 3, z: 0 }) < 1e-12);
    assert.ok(nclose(steps(points).reduce((sum, step) => sum + step, 0), 2, 1e-9));
    assert.deepEqual(cord.fixed.map(({ link, points: own }) => [link, [...own]]), [["root", [0]], ["slew", [points.length - 1]]]);
    assert.deepEqual([cord.density, cord.radius, cord.stretch, cord.twist, cord.damping], [0.25, 0.005, 8000, 0.001, 0.1]);
    assert.equal(cord.material, "rope#surface");
    assert.deepEqual(rig.materials, [{ id: "rope#surface", pairs: [{ with: "steel", friction: 0.2 }] }]);
  });

  test("has fewer pieces the stiffer it is, and never less than two", (): void => {
    const count = (bend: number): number =>
      pointsOf(read({ ...crane, lines: [{ ...line, matter: { ...line.matter!, bend } }] }).cord!).length - 1;
    // Weight 0.25 · 9.80665 N/m. A stiffness of a thousandth of it bends over 0.1 m, so 0.05 m or 2 m / 32 is a piece.
    assert.equal(count(0.25 * 9.80665 * 1e-3), 32);
    // Bends over 0.4 m, so 0.2 m is a piece.
    assert.ok([10, 11].includes(count(0.25 * 9.80665 * 0.064)));
    assert.equal(count(1e6), 2);
  });

  test("becomes a round cord of the same cross section when it is flat", (): void => {
    const { cord, warnings } = read({ ...crane, lines: [{
      ...line, radius: null, section: { width: 0.04, thickness: 0.002, across: { x: 0, y: 0, z: 1 } },
    }] });
    assert.ok(nclose(Math.PI * cord!.radius ** 2, 0.04 * 0.002, 1e-12));
    assert.equal(warnings, 1);
  });

  test("is named and drawn only without matter, without a length and when it is too short", (): void => {
    for (const given of [{ matter: null }, { length: null }, { length: 1 }]) {
      const { cord, warnings } = read({ ...crane, lines: [{ ...line, ...given }] });
      assert.deepEqual([cord, warnings], [undefined, 1]);
    }
  });
});
