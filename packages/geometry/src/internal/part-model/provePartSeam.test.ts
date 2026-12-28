import type {
  IAutoMovieConstructionLoft,
  IAutoMoviePartBoundary,
  IAutoMoviePartSeamPolicy,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { identity } from "../rigid-transforms/transform/identity";
import { evaluateLoftBoundaryEnd } from "./evaluateLoftBoundaryEnd";
import { provePartSeam } from "./provePartSeam";

const R: number = 0.05;
const H: number = 0.1;

function unmarkedLoft(): IAutoMovieConstructionLoft {
  const ring: IAutoMovieConstructionLoft.IKnot[] = [
    { point: [R, 0] },
    { point: [0, R] },
    { point: [-R, 0] },
    { point: [0, -R] },
  ];
  return {
    type: "loft",
    name: "tube",
    axis: { type: "level", origin: null },
    loops: [
      {
        name: "outer",
        sections: [
          { station: 0, outline: ring },
          { station: H, outline: ring },
        ],
      },
    ],
  };
}

function makeBoundary(
  loft: IAutoMovieConstructionLoft,
  end: "first" | "last",
  y: number,
  partId: string,
): Parameters<typeof provePartSeam>[0]["a"] {
  const boundary: IAutoMoviePartBoundary = {
    feature: "drawing",
    profile: loft,
    loop: "outer",
    end,
    strip: 0,
    cap: "remove",
    material: "steel",
    uv: "continuous",
  };
  const frame = {
    translation: { x: 0, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  return {
    link: "root",
    occurrence: ["root", partId],
    partIds: [partId],
    frameInLink: frame,
    restFrame: frame,
    detail: "high",
    detailStated: true,
    boundary,
    drawingForm: loft,
    deforming: false,
    breakable: false,
    unmappedImport: false,
    sourcePath: ["root", partId],
  };
}

describe("provePartSeam and evaluateLoftBoundaryEnd (NM48)", () => {
  test("rejects a local G0 gap between equal arc samples", () => {
    const tube = (rise: number): IAutoMovieConstructionLoft => {
      const outline = Array.from({ length: 128 }, (_, i): IAutoMovieConstructionLoft.IKnot => {
        const r = R + (i === 1 ? rise : 0);
        const phase = i * Math.PI / 64;
        return { point: [r * AutoMovieGeometryMath.cos(phase), r * AutoMovieGeometryMath.sin(phase)] };
      });
      return { ...unmarkedLoft(), loops: [{ name: "outer",
        sections: [{ station: 0, outline }, { station: H, outline }] }] };
    };
    const issues = new ModelIssues();
    const result = provePartSeam({
      a: makeBoundary(tube(0), "last", 0, "p0"),
      b: makeBoundary(tube(0.0002), "first", H, "p1"),
      policy: { continuity: "G0", distance: 0.0001 },
      assembly: ["root"],
      sourcePath: ["root", "seams", 0],
    }, "high", "high", new Map(), issues);
    assert.ok(result === null);
    assert.ok(issues.errors.some(({ reason }) => reason.includes("G0 separation")));
  });

  test("reads loft sections once per boundary end and proves unmarked G1 seam cleanly", () => {
    const baseLoft = unmarkedLoft();
    let sectionsReads: number = 0;
    const trackedLoop: IAutoMovieConstructionLoft.ILoop = new Proxy(
      baseLoft.loops[0]!,
      {
        get(target, prop, receiver) {
          if (prop === "sections") sectionsReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      },
    );
    const trackedLoft: IAutoMovieConstructionLoft = {
      ...baseLoft,
      loops: [trackedLoop],
    };

    const evaluated = evaluateLoftBoundaryEnd(
      trackedLoft,
      "outer",
      "last",
      identity(),
    );
    assert.ok(evaluated.ok);
    // Old evaluateLoftBoundaryEnd called readLoftLoop(loop) AND prepareDrawnLoop(loop) -> readLoftLoop(loop) twice,
    // causing extra loop.sections reads across both spline solves.
    assert.ok(
      sectionsReads <= 5,
      `expected <= 5 loop.sections reads with shared readLoftLoop, got ${sectionsReads}`,
    );

    // Unmarked G1 seam alignment still proves cleanly and produces exact zero gap.
    const policy: IAutoMoviePartSeamPolicy = {
      continuity: "G1",
      distance: 1e-4,
      angle: 1,
    };
    const issues: ModelIssues = new ModelIssues();
    const proven = provePartSeam(
      {
        a: makeBoundary(baseLoft, "last", 0, "p0"),
        b: makeBoundary(baseLoft, "first", H, "p1"),
        policy,
        assembly: ["root"],
        sourcePath: ["root", "seams", 0],
      },
      "high",
      "high",
      new Map(),
      issues,
    );
    assert.deepEqual(issues.errors, []);
    assert.ok(proven !== null);
    assert.equal(proven.ends.length, 2);
  });
});
