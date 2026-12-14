import { nclose } from "@automovie/config";
import type {
  IAutoMovieMeshTopology,
  IAutoMovieProfilePoint,
  IAutoMoviePropBox,
  IAutoMoviePropSpec,
  IAutoMoviePropSupportFace,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert, describe, test } from "vitest";

import { AutoMovieCoreProp } from "../../film/AutoMovieCoreProp";
import { AutoMovieCoreGeometry } from "../../geometry/AutoMovieCoreGeometry";
import { table } from "../test/engine/propPlacementFixtures/table";

describe("roundedRectangleProfile", () => {
  test("retains the four tangent spans and bounds each chord", () => {
    const profile: IAutoMovieProfilePoint[] =
      AutoMovieCoreGeometry.roundedRectangleProfile({
        width: 2,
        height: 1,
        radius: 0.2,
        segments: 4,
      });
    assert.equal(profile.length, 20);
    let horizontal: number = 0;
    let vertical: number = 0;
    // Distance from the inset rectangle to a point on or outside its edge.
    function offset(x: number, y: number): number {
      return Math.hypot(
        Math.max(0, Math.abs(x) - 0.8),
        Math.max(0, Math.abs(y) - 0.3),
      );
    }
    for (let i: number = 0; i < profile.length; ++i) {
      const a: IAutoMovieProfilePoint = profile[i]!;
      const b: IAutoMovieProfilePoint = profile[(i + 1) % profile.length]!;
      assert.ok(a.x * b.y > a.y * b.x);
      assert.ok(nclose(offset(a.x, a.y), 0.2, 1e-14));
      if (a.y === b.y) {
        ++horizontal;
        assert.ok(nclose(Math.abs(a.y), 0.5, 1e-14));
        assert.ok(nclose(Math.abs(b.x - a.x), 1.6, 1e-14));
      } else if (a.x === b.x) {
        ++vertical;
        assert.ok(nclose(Math.abs(a.x), 1, 1e-14));
        assert.ok(nclose(Math.abs(b.y - a.y), 0.6, 1e-14));
      } else {
        const gap: number = 0.2 - offset((a.x + b.x) / 2, (a.y + b.y) / 2);
        assert.ok(gap > 0 && gap < 0.00385);
      }
      const opposite: IAutoMovieProfilePoint = profile[(i + 10) % 20]!;
      assert.ok(nclose(a.x, -opposite.x, 1e-14));
      assert.ok(nclose(a.y, -opposite.y, 1e-14));
    }
    assert.equal(horizontal, 2);
    assert.equal(vertical, 2);
  });

  test("extrudes sharp, rounded, stadium and circular sections without repeated tangencies", () => {
    // Two chords per quadrant inscribe a regular octagon of area 2 sqrt(2) r².
    const octagon: number = Math.SQRT1_2;
    for (const [width, height, radius, count, area] of [
      [2, 1, 0, 4, 2],
      [2, 1, 0.2, 12, 1.84 + 0.08 * Math.SQRT2],
      [2, 1, 0.5, 10, 1 + octagon],
      [1, 2, 0.5, 10, 1 + octagon],
      [1, 1, 0.5, 8, octagon],
    ] as const) {
      const profile: IAutoMovieProfilePoint[] =
        AutoMovieCoreGeometry.roundedRectangleProfile({ width, height, radius, segments: 2 });
      assert.equal(profile.length, count);
      const topology: IAutoMovieMeshTopology = AutoMovieCoreGeometry.inspectMeshTopology(
        AutoMovieCoreGeometry.extrudeProfile({ profile, depth: 0.04 }),
      );
      assert.ok(topology.watertight);
      assert.ok(nclose(topology.volume, area * 0.04, 1e-13));
    }
  });

  test("a rotated tabletop supports the straight rim but leaves the cut corner clear", () => {
    const profile: IAutoMovieProfilePoint[] =
      AutoMovieCoreGeometry.roundedRectangleProfile({
        width: 2,
        height: 1,
        radius: 0.2,
        segments: 4,
      });
    const spec: IAutoMoviePropSpec = table();
    // Rotate XY into XZ and put the upper cap at the local top height, 0.3 m.
    spec.model.parts[0]!.geometry = {
      type: "mesh",
      mesh: AutoMovieCoreGeometry.extrudeProfile({ profile, depth: 0.04 }),
    };
    spec.model.parts[0]!.transform = {
      translation: { x: 0, y: 0.28, z: 0 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    };
    spec.model.affordances![0]!.extent = profile.map(
      (p: IAutoMovieProfilePoint): IAutoMovieVector3 => ({ x: p.x, y: 0, z: p.y }),
    );
    const face: IAutoMoviePropSupportFace | null = AutoMovieCoreProp.propSupportFace({
      target: { kind: "prop-affordance", prop: "table", affordance: "top" },
      environments: [],
      props: [spec],
      set: [
        {
          node: "table",
          model: "table",
          position: { x: 0, y: 0.3, z: 0 },
          rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        },
      ],
    });
    if (face === null) throw new Error("missing rotated tabletop support");
    const gap: (bounds: IAutoMoviePropBox) => number | null =
      AutoMovieCoreProp.preparePropSupportGap(face);
    const inside: number | null = gap({
      min: { x: 0.1, y: 0.6, z: 0.97 },
      max: { x: 0.12, y: 0.65, z: 0.99 },
    });
    assert.ok(inside !== null && nclose(inside, 0, 1e-12));
    assert.strictEqual(
      gap({
        min: { x: 0.47, y: 0.6, z: 0.97 },
        max: { x: 0.49, y: 0.65, z: 0.99 },
      }),
      null,
    );
  });

  test("refuses invalid spans, radii and allocation counts", () => {
    const base: AutoMovieCoreGeometry.IRoundedRectangleProfile = {
      width: 2,
      height: 1,
      radius: 0.2,
      segments: 1,
    };
    for (const change of [
      { width: 0 },
      { width: Infinity },
      { height: NaN },
      { height: -1 },
      { radius: Infinity },
      { radius: NaN },
      { radius: -0.001 },
      { radius: 0.501 },
      { width: 0.3 },
      { segments: 0 },
      { segments: 1.5 },
      { segments: Infinity },
      { segments: 4097 },
    ])
      assert.throws(
        () => AutoMovieCoreGeometry.roundedRectangleProfile({ ...base, ...change }),
        /half-width|half-height|corner radius|corner segments|strict convexity/,
      );
    assert.throws(
      () => AutoMovieCoreGeometry.roundedRectangleProfile({ ...base, radius: 1e-20 }),
      /strict convexity/,
    );
    for (const segments of [1, 4096])
      assert.equal(
        AutoMovieCoreGeometry.roundedRectangleProfile({ ...base, segments }).length,
        4 * (segments + 1),
      );
  });
});
