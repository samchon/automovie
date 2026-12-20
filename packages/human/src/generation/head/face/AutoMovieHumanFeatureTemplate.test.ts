import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose, vclose } from "@automovie/config";

import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanFeatureTemplate } from "./AutoMovieHumanFeatureTemplate";

type Template = AutoMovieHumanFeatureTemplate.ITemplate;

const tuple = (v: readonly number[]): { x: number; y: number; z: number } => ({ x: v[0]!, y: v[1]!, z: v[2]! });
const near = (a: readonly number[], b: readonly number[], eps: number): boolean => vclose(tuple(a), tuple(b), eps);
const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

/** A synthetic straight feature on a segment's x axis. */
function straight(overrides: Partial<Template> = {}): Template {
  return {
    name: "probe",
    class: "bone",
    segment: "segment",
    centre: [12, 4, -3],
    along: [1, 0, 0],
    across: [0, 1, 0],
    extent: { along: 20, across: 8 },
    height: 3,
    ...overrides,
  };
}

/**
 * A feature placed on a segment, read over its footprint and joined to others.
 *
 * Scenarios:
 *
 * 1. A feature between two landmarks stands at their middle along the span,
 *    its across square to the span and to the outward direction; coincident
 *    landmarks and an outward direction along the span are refused.
 * 2. A person's ratios scale the feature's place and extent along and across,
 *    keep its height over the wall, and scale only a pad's height by tissue.
 * 3. Placing on a moved segment keeps the feature rigid with its bone.
 * 4. The bump is whole at the centre and meets the edge with no step, slope or
 *    bend; a squared footprint's plateau is whole inside and ends on its
 *    superellipse; an under-specified footprint is refused.
 * 5. A ridge reads its landmarks on its centre line from end to end, reads a
 *    point beyond an end past it, and stands the same height across its line
 *    wherever away from its ends.
 * 6. Unjoined features add; a branch meets its host at the smooth maximum
 *    `h + k / 6` and leaves the field untouched outside its footprint; a
 *    branch listed before its host is refused.
 */
describe("AutoMovieHumanFeatureTemplate", (): void => {
  test("stands a feature between two landmarks", (): void => {
    const from: AutoMovieVector3Tuple = [3, -2, 5];
    const to: AutoMovieVector3Tuple = [27, 8, -1];
    const outward: AutoMovieVector3Tuple = [0.2, -0.5, 4];
    const template: Template = AutoMovieHumanFeatureTemplate.between(from, to, {
      name: "span", class: "tendon", segment: "segment", outward, half: 6, height: 2,
    });
    const length: number = Math.hypot(24, 10, -6);
    assert.ok(near(template.centre, [15, 3, 2], 1e-12));
    assert.ok(near(template.along, [24 / length, 10 / length, -6 / length], 1e-12));
    assert.ok(nclose(dot(template.across, template.across), 1, 1e-12));
    assert.ok(nclose(dot(template.across, template.along), 0, 1e-12));
    assert.ok(nclose(dot(template.across, outward), 0, 1e-12));
    assert.ok(nclose(template.extent.along, length / 2, 1e-12));
    const span = { name: "span", class: "bone" as const, segment: "segment", outward, half: 6, height: 2 };
    assert.throws(() => AutoMovieHumanFeatureTemplate.between(from, from, span), /coincide/u);
    assert.throws(
      () => AutoMovieHumanFeatureTemplate.between(from, to, { ...span, outward: [24, 10, -6] }),
      /runs along its span/u,
    );
  });

  test("follows a person's skeleton and tissue by class", (): void => {
    const template: Template = straight();
    const change = { along: 1.25, across: 0.8, tissue: 1.6 };
    for (const kind of ["bone", "tendon", "pad"] as const) {
      const moved: Template = AutoMovieHumanFeatureTemplate.at({ ...template, class: kind }, change);
      assert.ok(near(moved.centre, [12 * 1.25, 4 * 0.8, -3], 1e-12));
      assert.deepEqual(moved.extent, { along: 25, across: 6.4 });
      assert.equal(moved.height, kind === "pad" ? 3 * 1.6 : 3);
    }
    assert.throws(() => AutoMovieHumanFeatureTemplate.at(template, { ...change, tissue: 0 }), /positive/u);
  });

  test("rides its segment's frame rigidly", (): void => {
    const [c, s] = [Math.cos(0.9), Math.sin(0.9)];
    const frame: IAutoMovieHumanSegmentFrame = {
      origin: [100, -50, 30],
      axes: [[c, s, 0], [-s, c, 0], [0, 0, 1]],
    };
    const template: Template = straight();
    const placed = AutoMovieHumanFeatureTemplate.place(template, frame);
    assert.ok(nclose(Math.hypot(...placed.centre.map((v, k) => v - frame.origin[k]!)), Math.hypot(12, 4, -3), 1e-12));
    assert.ok(near(placed.along, [c, s, 0], 1e-12));
    assert.ok(near(placed.across, [-s, c, 0], 1e-12));
    assert.ok(near(placed.normal, [0, 0, 1], 1e-12));
    assert.ok(near(AutoMovieHumanFeatureTemplate.direction(template), [0, 0, 1], 1e-12));
  });

  test("shapes its height with no crease at the footprint's edge", (): void => {
    const bump: Template = straight();
    const at = (x: number): number => AutoMovieHumanFeatureTemplate.height(bump, x, 0);
    assert.equal(at(0), 3);
    assert.equal(at(20), 0);
    assert.equal(AutoMovieHumanFeatureTemplate.height(bump, 0, -9), 0);
    // At 2e-3 mm inside the edge, 1 - r^2 is about 2e-4: the bump's value,
    // slope and bend there are about 2.4e-11, 3.6e-8 and 3.6e-5, where a C1
    // profile (1 - r^2)^2 would still read 1.2e-7, 1.2e-4 and 6e-2.
    const h: number = 1e-3;
    const edge: number = 20 - 2 * h;
    assert.ok(Math.abs(at(edge)) < 1e-10);
    assert.ok(Math.abs((at(edge + h) - at(edge - h)) / (2 * h)) < 1e-6);
    assert.ok(Math.abs((at(edge + h) - 2 * at(edge) + at(edge - h)) / (h * h)) < 1e-3);

    const plate: Template = straight({ squareness: 6, flat: 0.5 });
    assert.equal(AutoMovieHumanFeatureTemplate.height(plate, 9, 3), 3);
    for (const t of [0.2, 0.7, 1.3]) {
      // A point on the superellipse |x / 20|^6 + |y / 8|^6 = 1.
      const [x, y] = [20 * AutoMovieGeometryMath.pow(Math.cos(t), 1 / 3), 8 * AutoMovieGeometryMath.pow(Math.sin(t), 1 / 3)];
      assert.ok(Math.abs(AutoMovieHumanFeatureTemplate.height(plate, x * 0.999999, y * 0.999999)) < 1e-12);
      assert.equal(AutoMovieHumanFeatureTemplate.height(plate, x * 1.000001, y * 1.000001), 0);
    }
    assert.throws(() => AutoMovieHumanFeatureTemplate.height(straight({ squareness: 4 }), 0, 0), /takes a plateau/u);
    assert.throws(() => AutoMovieHumanFeatureTemplate.height(straight({ sides: [8, 5] }), 0, 0), /crease/u);
  });

  test("reads a ridge along its curved centre line", (): void => {
    const through: AutoMovieVector3Tuple[] = [[0, 0, 0], [18, 6, 0], [40, 4, 0], [60, -8, 0]];
    const ridge: Template = AutoMovieHumanFeatureTemplate.curve(through, {
      name: "ridge", class: "tendon", segment: "segment", outward: [0, 0, 1], half: 4, height: 2,
    });
    const a: number = ridge.extent.along;
    const xs: number[] = through.map((p: AutoMovieVector3Tuple): number => {
      const reading = AutoMovieHumanFeatureTemplate.read(ridge, p);
      assert.ok(nclose(reading.y, 0, 1e-9));
      return reading.x;
    });
    assert.ok(nclose(xs[0]!, -a, 1e-9) && nclose(xs.at(-1)!, a, 1e-9));
    assert.ok(xs.every((x: number, i: number): boolean => i === 0 || x > xs[i - 1]!));
    // Beyond the last landmark along its own direction the reading runs past +a.
    const beyond = AutoMovieHumanFeatureTemplate.read(ridge, [60 + 3 * 20, -8 - 3 * 12.2, 0]);
    assert.ok(beyond.x > a);
    const across: number[] = [-a / 3, 0, a / 3].map((x: number): number => AutoMovieHumanFeatureTemplate.height(ridge, x, 1.5));
    assert.ok(nclose(across[0]!, 2 * AutoMovieGeometryMath.pow(1 - (1.5 / 4) ** 2, 3), 1e-12));
    assert.ok(across.every((v: number): boolean => v === across[0]));
  });

  test("adds features and blends a branch onto its host", (): void => {
    const host: Template = straight({ name: "host", centre: [30, 0, 0], extent: { along: 40, across: 30 }, height: 5, flat: 0.9 });
    const other: Template = straight({ name: "other", centre: [30, 0, 0], height: 1.5 });
    const branchSpan = { name: "branch", class: "bone" as const, segment: "segment", outward: [0, 0, 1] as AutoMovieVector3Tuple, half: 3, height: 5, flat: 0.5 };
    const branch: Template = {
      ...AutoMovieHumanFeatureTemplate.curve([[10, 0, 0], [30, 1e-9, 0], [50, 0, 0]], branchSpan),
      joins: { template: "host", end: "start", blend: 2 },
    };
    const p: AutoMovieVector3Tuple = [30, 0, 0];
    const alone = (t: Template): number => {
      const reading = AutoMovieHumanFeatureTemplate.read(t, p);
      return AutoMovieHumanFeatureTemplate.height(t, reading.x, reading.y);
    };
    assert.ok(nclose(AutoMovieHumanFeatureTemplate.union([host, other], p), alone(host) + alone(other), 1e-12));
    assert.ok(nclose(AutoMovieHumanFeatureTemplate.union([host, branch], p), 5 + 2 / 6, 1e-9));
    const outside: AutoMovieVector3Tuple = [30, 20, 0];
    assert.equal(AutoMovieHumanFeatureTemplate.union([host, branch], outside), AutoMovieHumanFeatureTemplate.union([host], outside));
    assert.throws(() => AutoMovieHumanFeatureTemplate.union([branch, host], p), /not listed before it/u);
  });
});
