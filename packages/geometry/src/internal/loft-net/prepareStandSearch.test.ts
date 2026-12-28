import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftFrame } from "../loft-solid/ILoftFrame";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { contourLoftComposition } from "../loft-solid/contourLoftComposition";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { listLoftStands } from "./listLoftStands";
import { prepareLoftSkinNet } from "./prepareLoftSkinNet";
import { prepareStandSearch } from "./prepareStandSearch";

const { cos, sin } = AutoMovieGeometryMath;

const ball = (radius: number): ILoftSolid => prepareLoftSolid({
  detail: 1,
  start: [0, -radius, 0],
  end: [0, radius, 0],
  rows: [1, 2, 3, 4, 5].map((i) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
    const wide: number = radius * sin(Math.PI * i / 6);
    return [wide * cos(Math.PI * j / 6), -radius * cos(Math.PI * i / 6), wide * sin(Math.PI * j / 6)];
  })),
});

test("prepareStandSearch reuses one face-to-cell table per shared solid chart", () => {
  const solid = ball(4);
  const tree: ILoftComposition = {
    type: "union",
    radius: 0,
    children: [0, 1, 2, 3].map((k): ILoftComposition.IPart => ({
      type: "part",
      name: `b${k}`,
      solid,
      frame: { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [20 * k, 0, 0] },
      root: 0,
    })),
  };
  const stands = listLoftStands(tree);
  let faceReads: number = 0;
  const wrappedChart = {
    ...stands[0]!.chart,
    get faces(): Int32Array {
      ++faceReads;
      return stands[0]!.chart.faces;
    },
  };
  const wrappedStands = stands.map((stand) => ({ ...stand, chart: wrappedChart }));
  const searches = wrappedStands.map(prepareStandSearch);
  // Old prepareStandSearch rebuilt cells from chart.faces once per stand (4 reads).
  // Reusing faceCells prepared on the shared chart reads chart.faces 0 times in prepareStandSearch.
  assert.equal(faceReads, 0, `expected 0 chart.faces scans in prepareStandSearch, got ${faceReads}`);
  assert.ok(searches[0]!(0, 4, 0, 5) !== null);
});

test("prepareLoftSkinNet skips far disjoint stands via expanded world boxes while finding near transformed stands", () => {
  const solid = ball(4);
  let farBoundsReads: number = 0;
  const farSolid: ILoftSolid = {
    ...solid,
    get bounds(): Float64Array {
      ++farBoundsReads;
      return solid.bounds;
    },
  };
  const nearFrame: ILoftFrame = { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [6, 0, 0] };
  const farFrame: ILoftFrame = { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [200, 0, 0] };
  const farPart: ILoftComposition.IPart = {
    type: "part",
    name: "far",
    solid: farSolid,
    root: 0,
    frame: farFrame,
  };
  const tree: ILoftComposition = {
    type: "union",
    radius: 0.5,
    children: [
      { type: "part", name: "base", solid, frame: null, root: 0 },
      { type: "part", name: "near", solid, frame: nearFrame, root: 0 },
      farPart,
    ],
  };
  const mesh = contourLoftComposition(tree);
  farBoundsReads = 0;
  const net = prepareLoftSkinNet(mesh, tree);
  // Positive control: vertices of base (0) near the overlap with near (1) still include near (1) in net.near.
  let baseKnowsNear: boolean = false;
  for (let id = 0; id < net.count; ++id) {
    if (net.owners[id] !== 0) continue;
    for (let k = net.starts[id]!; k < net.starts[id + 1]!; ++k) {
      if (net.near[k] === 1) baseKnowsNear = true;
    }
  }
  assert.ok(baseKnowsNear, "expected near transformed stand to remain in base vertices' neighbourhood");
  // Work-count guard: base and near are >190 units away from far, so far.solid.bounds is read only during setup
  // (diagonal + world AABB, <= 3 reads), never once per vertex of base/near in nearestLoftTriangle.
  assert.ok(
    farBoundsReads <= 3,
    `expected <= 3 bounds reads on far disjoint stand, got ${farBoundsReads}`,
  );
});
