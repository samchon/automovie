import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionSplit } from "@automovie/interface";

import { readGeometryRefusal } from "../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { cutConstructionSplitCompose } from "./cutConstructionSplitCompose";
import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";

/*
 * A cylinder of radius 9 mm straight down the z axis, its stations -12 to 60
 * mm running into it from z = -18 mm; its facing end frame stands at its first
 * station with the third axis into the child. Millimetres; declared planes are
 * in metres, as authored.
 */
const TURN: number = 2 * Math.PI;
const STATIONS: number[] = Array.from({ length: 10 }, (_: unknown, k: number): number => -12 + 8 * k);
const CHILD: IAutoMovieConstructionSplitCompose.IChild = {
  name: "f.1",
  into: 1,
  stations: STATIONS,
  rail: 6,
  basis: { origin: [0, 0, -18], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, -1] },
  surface: {
    name: "f.1",
    orientation: 1,
    period: TURN,
    domain: [STATIONS[0]!, STATIONS[STATIONS.length - 1]!],
    jet: (station: number, phase: number) => ({
      success: true,
      value: {
        p: [9 * Math.cos(phase), 9 * Math.sin(phase), -30 - station],
        u: [0, 0, -1],
        v: [-9 * Math.sin(phase), 9 * Math.cos(phase), 0],
        uu: [0, 0, 0],
        uv: [0, 0, 0],
        vv: [-9 * Math.cos(phase), -9 * Math.sin(phase), 0],
      },
    }),
  },
};
/* A host frame turned a quarter about z and lowered to z = -40. */
const HOST: IAutoMovieConstructionSplitCompose.IBasis = { origin: [0, 0, -40], x: [0, 1, 0], y: [-1, 0, 0], z: [0, 0, 1] };
const DECLARED: IAutoMovieConstructionSplit.IPlane = { point: [0, 0, 0.018], normal: [0.3, 0, 1] };

/* The largest distance of the cut's edge from a world plane, sampled at and between 16 clocks. */
function away(cut: ReturnType<typeof cutConstructionSplitCompose>, point: AutoMovieVector3Tuple, normal: AutoMovieVector3Tuple): number {
  const made = requireGeometryValue(cut);
  const length: number = Math.hypot(...normal);
  let most: number = 0;
  for (let k: number = 0; k < 32; ++k) {
    const phase: number = (TURN * k) / 32;
    const p: readonly number[] = requireGeometryValue(CHILD.surface.jet(requireGeometryValue(made.at(phase)).station, phase)).p;
    most = Math.max(most, Math.abs(normal.reduce((sum: number, n: number, i: number): number => sum + n * (p[i]! - point[i]!), 0)) / length);
  }
  return most;
}

describe("cutConstructionSplitCompose", (): void => {
  test("carries the declared plane through the frame it names before cutting the child's skin", (): void => {
    const cut = (frame: IAutoMovieConstructionSplit.ICut["frame"], plane: IAutoMovieConstructionSplit.IPlane = DECLARED) =>
      cutConstructionSplitCompose({ frame, planes: [plane] }, HOST, CHILD, 8);
    // In the child's own frame: 18 mm into the child from z = -18, tilted toward +x.
    assert.ok(away(cut("part"), [0, 0, -36], [0.3, 0, -1]) <= 1e-7);
    // In the host's frame, whose z points up out of the child: 18 mm up from
    // z = -40, the tilt turned onto +y.
    assert.ok(away(cut("host", { point: [0, 0, 0.018], normal: [0.3, 0, -1] }), [0, 0, -22], [0, 0.3, -1]) <= 1e-7);
    // In the tree's frame the metres read as written: the child's plane again.
    assert.ok(away(cut("tree", { point: [0, 0, -0.036], normal: [0.3, 0, -1] }), [0, 0, -36], [0.3, 0, -1]) <= 1e-7);
  });

  test("refuses a declared plane without a normal by the child's name", (): void => {
    assert.equal(
      readGeometryRefusal(cutConstructionSplitCompose({ frame: "part", planes: [{ point: [0, 0, 0.018], normal: [0, 0, 0] }] }, HOST, CHILD, 8)),
      "the child face f.1's cut has a plane without a normal",
    );
  });
});
