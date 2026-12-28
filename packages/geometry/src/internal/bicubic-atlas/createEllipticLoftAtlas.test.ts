import type { IAutoMovieCreateEllipticLoftAtlas, IAutoMovieEllipticLoftSpan, IAutoMoviePlaneFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { circleArc } from "./circleArc";
import { createEllipticLoftAtlas } from "./createEllipticLoftAtlas";
import { selectCircleArc } from "./selectCircleArc";

const span = (lowerY: number, upperY: number, radius: [number, number, number, number] = [1, 1, 1, 1]): IAutoMovieEllipticLoftSpan => ({
  interval: { lowerY, upperY },
  radiusX: radius,
  radiusZ: [...radius],
  centreX: [0, 0, 0, 0],
  centreZ: [0, 0, 0, 0],
});
const input = (spans: IAutoMovieEllipticLoftSpan[]): IAutoMovieCreateEllipticLoftAtlas.IInput => ({
  loft: { spans },
  topologyDomain: "trunk",
  tolerance: 0.001,
  maxCells: 64,
  maxVertices: 512,
});

describe("createEllipticLoftAtlas", (): void => {
  test("rings each span row with twelve circle controls and four quarter patches", (): void => {
    const result = createEllipticLoftAtlas(input([span(0, 1, [2, 2, 2, 2])]));
    assert.ok(result.success);
    const { geometry, arcDeviationBound } = result.value;
    assert.equal(geometry.controls.length, 4 * 12);
    assert.deepEqual(geometry.patches.map((patch) => patch.id), ["span.0.arc.0", "span.0.arc.1", "span.0.arc.2", "span.0.arc.3"]);
    assert.deepEqual(geometry.patches[0]!.controlIds.slice(0, 4), [0, 1, 2, 3]);
    // The last quarter closes the ring back to the first control.
    assert.deepEqual(geometry.patches[3]!.controlIds.slice(0, 4), [9, 10, 11, 0]);
    assert.deepEqual(geometry.controls[0], { x: 2, y: 0, z: 0 });
    assert.deepEqual(geometry.controls[12 + 3], { x: 0, y: 1 / 3, z: -2 });
    assert.deepEqual(geometry.controls[36]!.y, 1);
    // Neighbouring quarters share one meridian side each.
    assert.equal(geometry.boundaryAuthorities!.length, 4 * 4 - 4);
    assert.equal(arcDeviationBound, circleArc(1).miss * 2);
  });

  test("takes as many arcs as the tolerance needs and stops at the rounding of a coordinate", (): void => {
    for (const tolerance of [1e-3, 1e-4, 1e-6, 1e-9, 1e-300]) {
      const result = createEllipticLoftAtlas({ ...input([span(0, 1), span(1, 2)]), tolerance });
      assert.ok(result.success);
      const { arcs, arcDeviationBound, geometry } = result.value;
      assert.equal(arcs % 4, 0);
      assert.ok(arcDeviationBound <= Math.max(tolerance, Number.EPSILON / 2));
      if (arcs > 4) assert.ok(circleArc(arcs / 4 - 1).miss > tolerance);
      assert.deepEqual([geometry.patches.length, geometry.controls.length], [2 * arcs, 7 * 3 * arcs]);
      // Every section closes on its first control.
      assert.equal(geometry.patches[arcs - 1]!.controlIds[3], geometry.patches[0]!.controlIds[0]);
    }
  });

  test("selects the exact arc count in constant evaluations instead of linear stepping", (): void => {
    for (const permitted of [1e-3, 1e-6, 1e-9, 1e-12, Number.EPSILON / 2]) {
      let calls: number = 0;
      const chosen = selectCircleArc(permitted, () => ++calls);
      let linearArcs: number = 1;
      let linearArc = circleArc(linearArcs);
      while (linearArc.miss > permitted) linearArc = circleArc(++linearArcs);
      assert.equal(chosen.arcs, linearArcs, `permitted=${permitted}`);
      assert.equal(chosen.arc.miss, linearArc.miss);
      assert.ok(calls <= 3, `expected <= 3 circleArc evaluations for permitted=${permitted}, got ${calls}`);
      if (permitted <= 1e-12)
        assert.ok(linearArcs >= 15, `positive control: linear stepping needed ${linearArcs} evaluations`);
    }
  });

  test("carries the sections round a bend and turns nothing for level frames", (): void => {
    const level = (y: number): IAutoMoviePlaneFrame => ({ origin: [0, y, 0], n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] });
    const plain = createEllipticLoftAtlas(input([span(0, 3)]));
    const framed = createEllipticLoftAtlas({ ...input([span(0, 3)]), frames: [level(0), level(3)] });
    assert.ok(plain.success && framed.success);
    plain.value.geometry.controls.forEach((control, i): void => {
      const other = framed.value.geometry.controls[i]!;
      assert.ok(Math.hypot(control.x - other.x, control.y - other.y, control.z - other.z) <= 1e-15);
    });
    // A quarter bend of radius 5 carries a tube of radius 1: the outer and
    // inner meridians end 6 and 4 from the axis at x = 5.
    const bent = createEllipticLoftAtlas({
      ...input([span(0, 1)]),
      frames: [level(0), { origin: [5, 5, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] }],
    });
    assert.ok(bent.success);
    const { controls } = bent.value.geometry;
    for (const [column, radius] of [[0, 4], [6, 6]] as const) {
      const row = [0, 1, 2, 3].map((r) => controls[12 * r + column]!);
      const middle = [row[0]!, row[1]!, row[1]!, row[1]!, row[2]!, row[2]!, row[2]!, row[3]!];
      const x: number = middle.reduce((sum, p) => sum + p.x / 8, 0);
      const y: number = middle.reduce((sum, p) => sum + p.y / 8, 0);
      assert.ok(Math.abs(Math.hypot(x - 5, y) - radius) <= radius * 3e-4);
    }
    refuses(createEllipticLoftAtlas({ ...input([span(0, 1)]), frames: [level(0)] }), /one frame for each station/);
  });

  test("shares the seam row between adjacent spans", (): void => {
    const result = createEllipticLoftAtlas(input([span(0, 1), span(1, 3)]));
    assert.ok(result.success);
    const { geometry } = result.value;
    assert.equal(geometry.controls.length, 4 * 12 + 3 * 12);
    assert.equal(geometry.patches.length, 8);
    // The second span's first row is the first span's last row.
    assert.deepEqual(geometry.patches[4]!.controlIds.slice(0, 4), [36, 37, 38, 39]);
  });

  test("refuses empty or unbudgeted lofts, gapped intervals, flat radii and broken seams", (): void => {
    refuses(createEllipticLoftAtlas(input([])), /^An ordered elliptic loft, identity and positive atlas budgets are required$/);
    refuses(createEllipticLoftAtlas({ ...input([span(0, 1)]), topologyDomain: " " }), /identity and positive atlas budgets/);
    refuses(createEllipticLoftAtlas(input([span(0, 1), span(1.5, 2)])), /^Elliptic loft intervals must be increasing and exactly adjacent$/);
    refuses(createEllipticLoftAtlas(input([span(1, 1)])), /^Elliptic loft intervals must be increasing and exactly adjacent$/);
    refuses(createEllipticLoftAtlas(input([span(0, 1, [1, 0, 1, 1])])), /^Elliptic radii need positive controls$/);
    refuses(
      createEllipticLoftAtlas(input([span(0, 1), span(1, 2, [2, 2, 2, 2])])),
      /^Adjacent elliptic profiles must share their endpoint coefficients exactly$/,
    );
  });
});

function refuses(result: ReturnType<typeof createEllipticLoftAtlas>, reason: RegExp): void {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.match(result.errors[0]!.reason, reason);
}
