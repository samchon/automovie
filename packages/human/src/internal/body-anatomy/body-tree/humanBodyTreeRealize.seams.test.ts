import { AutoMovieCoreSolidChain } from "@automovie/core";
import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionJoin,
  IAutoMovieHumanBodyTree,
  IAutoMovieLoftContract,
  IAutoMovieSolidSurface,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { test } from "vitest";

import { humanNativeSourceLawCreate } from "../../conic/native-source-law/humanNativeSourceLawCreate";
import { makeCylinderPart } from "../../test/geometry/makeCylinderPart";
import { humanBodyTreeJoin } from "./humanBodyTreeJoin";
import { humanBodyTreeRealize } from "./humanBodyTreeRealize";

test.each([0.85, 1.15])("scaled neck and shoulder share both incident charts at %s", (scale: number): void => {
  const limits: IAutoMovieHumanBodyTree.ILimits = {
    count: 32, tolerance: 1e-6, grazing: 0.01, gap: 1,
  };
  const sources: Map<string, IAutoMovieViewPart> = new Map();
  // Orthogonal conic axes give a closed shoulder intersection and an
  // independently measurable elliptical neck at the trunk's upper end.
  for (const part of [
    makeCylinderPart("trunk", [0, 0, 0], [0, 200, 0], [1, 0, 0], 50, [0, 100, 200]),
    makeCylinderPart("head", [0, 200, 0], [0, 300, 0], [1, 0, 0], 50, [0, 50, 100]),
    makeCylinderPart("arm", [0, 130, 0], [150, 130, 0], [0, 1, 0], 20, [0, 75, 150]),
  ]) {
    // The neck continuation uses the four-quarter boundary law. All
    // contacts of these ellipses lie on their axes by construction.
    assert.ok(part.fullness.kind === "top");
    if (part.name !== "arm")
      part.fullness = { kind: "top", shoulders: part.fullness.shoulders };
    sources.set(part.name, humanNativeSourceLawCreate(part, part.axis, [scale, 1], []));
  }
  const root: IAutoMovieConstructionJoin = humanBodyTreeJoin({
    type: "continue", name: "neck",
    host: { type: "source", name: "trunk", source: "trunk" },
    hostFace: "trunk", hostEnd: "top",
    part: { type: "source", name: "head", source: "head" },
    partFace: "head", partEnd: "bottom",
  }, {
    part: { type: "source", name: "arm", source: "arm" },
    partFace: "arm", hostFace: "trunk",
    search: { phase: 0, from: 0, to: 1 }, radius: 3, cap: 5,
  }, limits);
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [];
  const output: IAutoMovieHumanBodyTree.IOutput =
    humanBodyTreeRealize("upper", root, limits, diagnostics, sources);
  assert.deepEqual(diagnostics, []);
  const charts: Map<string, Map<number, IAutoMovieSolidSurface.IJet>> = new Map();
  for (const face of output.body.faces) {
    const surface: ReturnType<typeof AutoMovieCoreSolidChain.surface> =
      AutoMovieCoreSolidChain.surface(output.chains.find((c) => c.name === face.chain)!);
    assert.ok(surface.success);
    const jets: Map<number, IAutoMovieSolidSurface.IJet> = new Map();
    charts.set(face.chain, jets);
    for (const cycle of [...face.cycles, ...face.domainLoops ?? []])
      for (const [i, id] of cycle.points.entries()) {
        const sample: ReturnType<IAutoMovieSolidSurface["jet"]> =
          surface.value.jet(...cycle.chart[i]!);
        assert.ok(sample.success);
        jets.set(id, sample.value);
      }
  }
  function normal(j: IAutoMovieSolidSurface.IJet): AutoMovieVector3Tuple {
    const n: AutoMovieVector3Tuple | null = V.unit(V.cross(j.u, j.v));
    assert.ok(n);
    return n;
  }
  for (const [a, b] of [["head", "trunk"], ["arm", root.name], [root.name, "trunk"]] as const) {
    let shared: number = 0;
    for (const [id, j] of charts.get(a)!) {
      const other: IAutoMovieSolidSurface.IJet | undefined = charts.get(b)!.get(id);
      if (!other) continue;
      ++shared;
      assert.ok(V.distance(j.p, other.p) <= limits.tolerance);
      if (a === "head") {
        assert.ok(V.norm(V.cross(normal(j), normal(other))) <= 1e-9);
        assert.ok(Math.abs(Math.hypot(j.p[0] / scale, j.p[2]) - 50) <= limits.tolerance);
        for (const k of ["u", "v", "uu", "uv", "vv"] as const)
          assert.ok(V.distance(j[k], other[k]) <= 1e-9);
      } else {
        // The rail's phase is a cubic interpolant. Its transverse ribbon
        // carries the exact two derivatives at each column. Differentiate
        // (x/scale)^2 + z^2 = r^2 twice, using y - 130 in place of x on
        // the arm. The 1e-9 allowance covers the spline filter's rounding.
        const arm: boolean = a === "arm";
        const ribbon: IAutoMovieSolidSurface.IJet = arm ? other : j;
        const wall: IAutoMovieSolidSurface.IJet = arm ? j : other;
        // AutoMovieCoreSolidBlendChain interpolates phase with a periodic
        // cubic. Check its tangent plane against the chord sagitta of one
        // column on a unit circle, in addition to the exact cross derivative.
        const turn: number = V.norm(V.cross(normal(wall), normal(ribbon)));
        assert.ok(turn <= 1 - Math.cos(Math.PI / limits.count));
        const tangent: AutoMovieVector3Tuple | null = V.unit(ribbon.u);
        assert.ok(tangent);
        assert.ok(Math.abs(V.dot(normal(wall), tangent)) <= 1e-9);
        const k: number = arm ? 1 : 0;
        const x: number = ribbon.p[k]! - (arm ? 130 : 0);
        const curvature: number =
          (ribbon.u[k]! ** 2 + x * ribbon.uu[k]!) / (scale * scale) +
          ribbon.u[2] ** 2 + ribbon.p[2] * ribbon.uu[2];
        assert.ok(Math.abs(curvature) <= 1e-9, `${a}/${b} vertex ${id} curvature residual ${curvature}`);
      }
    }
    assert.equal(shared, a === "head" ? charts.get(a)!.size : limits.count);
    assert.ok(shared > 0);
  }
});
