import assert from "node:assert/strict";
import {
  AutoMovieGeometrySceneGraphOperations,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometrySpatialSearchOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import { describe, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { moveHumanFaceSkin } from "../../face-motion/moveHumanFaceSkin";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_MOUTH_CLOSED } from "../../head/mouth/HUMAN_MOUTH_CLOSED";
import { HUMAN_MOUTH_LINING_OWNERS } from "../../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanMouthTargetInput } from "../../skin-rig/IHumanMouthTargetInput";
import { deriveHumanJawRig } from "../../skin-rig/deriveHumanJawRig";
import { humanSurfaceOwners } from "../../skin-rig/humanSurfaceOwners";
import { prepareHumanLipContact } from "../../skin-rig/prepareHumanLipContact";
import { prepareHumanLipOpening } from "../../skin-rig/prepareHumanLipOpening";
import { prepareHumanLipSeal } from "../../skin-rig/prepareHumanLipSeal";
import { prepareHumanMouthTargets } from "../../skin-rig/prepareHumanMouthTargets";
import { prepareHumanOralTransfer } from "../../skin-rig/prepareHumanOralTransfer";
import { readHumanMouthRimSides } from "../../skin-rig/readHumanMouthRimSides";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { settleHumanOpenings } from "../../skin-rig/settleHumanOpenings";
import { splitHumanOpeningRim } from "../../skin-rig/splitHumanOpeningRim";
import { traceHumanOpeningRim } from "../../skin-rig/traceHumanOpeningRim";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { meshHumanSurface } from "../meshHumanSurface";
import { drawHumanFace } from "./drawHumanFace";
import { HUMAN_LIP_SLIT_END } from "./HUMAN_LIP_SLIT_END";
import type { IHumanMouth } from "./IHumanMouth";
import { sealHumanLips } from "./sealHumanLips";

/** A mouth 50 mm wide on a straight line 1.5 m up and 0.14 m ahead. */
const MOUTH: Pick<IHumanMouth, "half" | "middle" | "contact" | "slit"> = {
  half: 25,
  middle: (): number => 1500,
  contact: (): readonly [number, number] => [1500, 140],
  slit: { cut: 0.9, open: { from: 0.4, to: 0.7 }, front: () => 146, behind: () => 9 },
};

/** Height over the line, in millimetres, of a point that stood `off` over it, `behind` it and `side` of the midline. */
function sealed(off: number, behind: number = 0, side: number = 0, mouth: typeof MOUTH = MOUTH): number {
  const positions: Float64Array = Float64Array.from([(140 - behind) / 1000, (1500 + off) / 1000, side / 1000]);
  sealHumanLips(mouth, positions);
  return 1000 * positions[1]! - 1500;
}

describe("sealHumanLips", () => {
  test.each([8, 16])("Prepare lip rims on demand and skip depth reads on stationary sealed points — leaves %i points on the seal in place without reading contact depth", (count) => {
    const work = { width: 0, contact: 0, behind: 0 };
    const mouth = {
      ...MOUTH,
      get half() {
        ++work.width;
        return MOUTH.half;
      },
      contact: (side: number) => {
        ++work.contact;
        return MOUTH.contact(side);
      },
      slit: {
        ...MOUTH.slit,
        behind: (side: number) => {
          ++work.behind;
          return MOUTH.slit.behind(side);
        },
      },
    };
    const line = Float64Array.from(Array.from({ length: count }, (_, i) => [0.14, 1.5, i / 1000]).flat());
    const before = line.slice();
    sealHumanLips(mouth, line);
    assert.deepEqual(line, before);
    const idle = { ...work };
    line[1] = 1.5009;
    sealHumanLips(mouth, line);
    assert.equal(1000 * line[1]! - 1500, sealed(0.9));
    assert.deepEqual({ idle, work }, {
      idle: { width: 1, contact: 0, behind: 0 },
      work: { width: 2, contact: 1, behind: 1 },
    });
  });

  test("a curved seal holds its clearance on shared intervals and crosses on staggered ones", () => {
    const middle = (side: number): number => {
      const z: number = MOUTH.half * side;
      return 1500 + 0.03 * z * z / 2;
    };
    const mouth = {
      ...MOUTH, middle,
      contact: (side: number): readonly [number, number] => [middle(side), 140],
    };
    const wall = (sign: number, stations: number[]): number[] => {
      const points = Float64Array.from(stations.flatMap((z) =>
        [0.14, (middle(Math.abs(z) / MOUTH.half) + sign * MOUTH.slit.cut) / 1000, z / 1000]));
      sealHumanLips(mouth, points);
      return stations.map((_, i) => 1000 * points[3 * i + 1]!);
    };
    const stations = [-1, -0.5, 0, 0.5, 1];
    const upper = wall(1, stations);
    const lower = wall(-1, stations);
    // Each difference is linear on a common interval. Its extrema
    // occur at the ends even when the construction curve bends.
    for (let i = 0; i < stations.length; ++i)
      assert.ok(Math.abs(upper[i]! - lower[i]! - 0.001) < 1e-9);
    // Negative control: removing alternate vertices leaves a chord
    // 0.03 / 8 mm above the curve. The sign reverses at the next knot.
    const atZero = upper[2]! - (lower[1]! + lower[3]!) / 2;
    const atHalf = (upper[2]! + upper[4]!) / 2 - lower[3]!;
    assert.ok(Math.abs(atZero - (0.001 - 0.03 / 8)) < 1e-9);
    assert.ok(Math.abs(atHalf - (0.001 + 0.03 / 8)) < 1e-9);
  });

  test.each([16, 32])("a sampled seal clears staggered chords over %i intervals in one pass", (count) => {
    const calls = { middle: 0, front: 0, behind: 0 };
    const level = (z: number) => 1500 + 0.015 * z * z;
    const mouth = {
      ...MOUTH,
      middle: (side: number) => {
        ++calls.middle;
        return level(side * MOUTH.half);
      },
      contact: (side: number) => {
        ++calls.front;
        return [level(side * MOUTH.half), 140] as const;
      },
      slit: {
        ...MOUTH.slit,
        behind: () => {
          ++calls.behind;
          return 9;
        },
      },
    };
    const wall = (upper: boolean) => {
      const vertices: number[] = [];
      for (let i = 0; i <= count; ++i) {
        const z = i - count / 2 + (upper ? 0 : 0.5);
        vertices.push(0.14, (level(z) + (upper ? 1 : -1) * MOUTH.slit.cut) / 1000, z / 1000);
      }
      const surface = Float64Array.from(vertices);
      sealHumanLips(mouth, surface, HUMAN_MOUTH_CLOSED);
      return Array.from({ length: count + 1 }, (_, i) => {
        assert.equal(surface[3 * i], vertices[3 * i]);
        assert.equal(surface[3 * i + 2], vertices[3 * i + 2]);
        const height = 1000 * surface[3 * i + 1]!;
        const delta = height - level(1000 * surface[3 * i + 2]!);
        assert.ok((upper ? delta : -delta) > 0 && Math.abs(delta) <= HUMAN_MOUTH_CLOSED);
        return height;
      });
    };
    const upper = wall(true);
    const lower = wall(false);
    // The signed separation is affine between consecutive knots of
    // either wall. Check both ends of every staggered interval.
    for (let i = 1; i < count; ++i) {
      const gap = upper[i]! - (lower[i - 1]! + lower[i]!) / 2;
      const next = (upper[i]! + upper[i + 1]!) / 2 - lower[i]!;
      assert.ok(Math.min(gap, next) > 0 && Math.max(gap, next) < 2 * HUMAN_MOUTH_CLOSED);
    }
    const points = 2 * (count + 1);
    assert.deepEqual(calls, { middle: points, front: points, behind: points });
  });

  test("a wall spanning two millimetres clears the opposite knot within the seal budget", () => {
    // A lower chord from -1 to +1 clears the centre of this parabola by
    // 0.015 mm. The opposite upper wall has a vertex at the centre.
    const level = (z: number) => 1500 + 0.015 * z * z;
    for (const half of [20, 25, 30]) {
      const mouth = {
        ...MOUTH, half,
        middle: (side: number) => level(side * half),
        contact: (side: number) => [level(side * half), 140] as const,
      };
      const wall = (z: number, off: number) => [0.14, (level(z) + off) / 1000, z / 1000];
      const points = Float64Array.from([
        ...wall(0, 0.9), ...wall(-1, -0.9), ...wall(1, -0.9),
        // Sweep from the flat wall through the rounded edge to unmoved skin.
        ...Array.from({ length: 81 }, (_, i) => wall(0, i / 20)).flat(),
      ]);
      const analytic = points.slice();
      sealHumanLips(mouth, analytic);
      sealHumanLips(mouth, points, HUMAN_MOUTH_CLOSED);
      const gap = 1000 * (points[1]! - (points[4]! + points[7]!) / 2);
      assert.ok(gap > 0 && gap <= 2 * HUMAN_MOUTH_CLOSED, `${half} mm half width, ${gap} mm gap`);
      for (let i = 1; i < points.length; i += 3)
        assert.ok(1000 * Math.abs(points[i]! - analytic[i]!) <= HUMAN_MOUTH_CLOSED);
    }
  });

  test("brings both walls of the slit onto one line, each on its own side of it", () => {
    for (const side of [-15, 0, 15]) for (const behind of [-5, 0, 1.8, 3.6]) {
      const [upper, lower]: [number, number] = [sealed(0.9, behind, side), sealed(-0.9, behind, side)];
      assert.ok(upper > 0 && upper < 0.01, `upper ${upper}`);
      assert.ok(Math.abs(upper + lower) < 1e-9);
    }
  });

  test("the round edges of the slit close with its walls, up to its ends", () => {
    // The mesh rounds the edge at which a wall goes over into the front of the lip. A row of its points that stays
    // behind stands along the line as teeth, and an end that stays open turns the corner of the mouth down in a hook.
    for (const side of [0, 12, 20, 23]) for (const off of [0.9, 1.1, 1.25]) {
      const left: number = sealed(off, 0, side);
      assert.ok(left > 0 && left < 0.01, JSON.stringify({ side, off, left }));
    }
    // Past the slit the skin of the corner stays as it is.
    assert.ok(sealed(0.9, 0, 24.9) > 0.85);
  });

  test("each sealed wall releases smoothly across the skin from the slit end to the corner", () => {
    // The seal keeps the two walls 0.001 mm apart. Each side must
    // stay within its own half of this clearance.
    const clearance = 0.001 / 2;
    for (const count of [16, 32]) for (const side of [-1, 1]) for (const off of [0.9, 1.25]) {
      const start = MOUTH.half * HUMAN_LIP_SLIT_END;
      const width = MOUTH.half - start;
      const first = sealed(off, 0, side * start);
      assert.ok(first > 0 && first < 0.01);
      let previous = first;
      for (let i = 1; i <= count; ++i) {
        const z = side * (start + width * i / count);
        const now = sealed(off, 0, z);
        // The steepest slope of a cubic with level ends is 3/2
        // of the mean. A second pinch makes a local hook.
        assert.ok(now >= previous && now - previous <= 1.5 * (off - first) / count,
          JSON.stringify({ z, off, previous, now }));
        assert.ok(Math.abs(now + sealed(-off, 0, z)) < clearance);
        previous = now;
      }
      assert.ok(Math.abs(previous - off) < clearance);
    }
  });

  test("keeps points that stood within the slit on their own sides", () => {
    for (const off of [0.1, 0.3, 0.6]) {
      assert.ok(sealed(off) > 0, `${off}`);
      assert.ok(Math.abs(sealed(off) + sealed(-off)) < 1e-9);
    }
  });

  test("keeps the order of the skin over the line and all skin far from it", () => {
    let last: number = -Infinity;
    for (let off: number = 0.9; off < 5; off += 0.1) {
      const now: number = sealed(off);
      assert.ok(now > last, `${off}`);
      last = now;
    }
    for (const off of [-3, 3, 8]) assert.ok(Math.abs(sealed(off) - off) < 1e-9);
  });

  test("leaves the lips parted before the teeth and the cheek beside the mouth", () => {
    assert.ok(Math.abs(sealed(1.4, 7) - 1.4) < 1e-9);
    assert.ok(Math.abs(sealed(0.9, 0, 25.1) - 0.9) < 1e-9);
  });

  test("asks for the depth of the lips only close to their line", () => {
    let asked: number = 0;
    const counted: typeof MOUTH = { ...MOUTH, contact: (side) => (++asked, MOUTH.contact(side)) };
    sealed(0.5, 0, 0, counted);
    assert.ok(asked > 0);
    asked = 0;
    for (const [off, side] of [[100, 0], [-100, 10], [-300, -5], [0.5, 40]] as const) sealed(off, 0, side, counted);
    assert.equal(asked, 0);
  });
});

/** Inspect the indices directly. Welding equal points would conceal a split seam. */
function edgeFaults(indices: Uint32Array, size: number) {
  const edges = new Map<number, number>();
  for (let i = 0; i < indices.length; i += 3) {
    for (let k = 0; k < 3; ++k) {
      const a = indices[i + k]!;
      const b = indices[i + (k + 1) % 3]!;
      const key = Math.min(a, b) * size + Math.max(a, b);
      const use = edges.get(key);
      const sign = a < b ? 1 : -1;
      // Zero means paired. A third use, a repeated direction or a
      // collapsed edge is a permanent fault, even after a fourth use.
      edges.set(key, a === b ? 2 : use === undefined ? sign : use === -sign ? 0 : 2);
    }
  }
  let unpaired = 0;
  for (const value of edges.values()) if (value !== 0) ++unpaired;
  return { edges: edges.size, unpaired };
}

test("a split, missing or reversed lip triangle is visible before welding or shading", () => {
  const whole = Uint32Array.of(0, 1, 2, 1, 0, 3, 2, 1, 3, 0, 2, 3);
  assert.deepEqual(edgeFaults(whole, 4), { edges: 6, unpaired: 0 });
  assert.equal(edgeFaults(whole.subarray(3), 4).unpaired, 3);
  assert.equal(edgeFaults(Uint32Array.from([...whole, ...whole]), 4).unpaired, 6);
  const reversed = whole.slice();
  reversed.set([0, 2, 1]);
  assert.equal(edgeFaults(reversed, 4).unpaired, 3);
  const split = whole.slice();
  split[0] = 4;
  assert.equal(edgeFaults(split, 5).unpaired, 4);
});

test.each(["averageWoman", "averageMan"] as const)("the measured slit of %s keeps its winding and seals through articulation", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const face = drawHumanFace(joints, measures, identity, layHumanTestNeck(joints, measures, identity), []);
  // Isolate the skin and its cutter from the head, lining, jaw and
  // motion filters. Keep the same cut radius and symmetry plane.
  const cut = keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["lips", "lipSlit"]))!;
  const { positions, indices, normals, parts, owners, notes, charts } = meshHumanSurface(cut, face.sketches);
  const { mouth } = face;
  const analytic = positions.slice();
  sealHumanLips(mouth, analytic);
  const exact = positions.slice();
  sealHumanLips(mouth, exact, 0);
  assert.deepEqual(exact, analytic);
  const sealed = positions.slice();
  sealHumanLips(mouth, sealed, HUMAN_MOUTH_CLOSED);
  let maximum = 0;
  for (let i = 0; i < positions.length; ++i) {
    if (i % 3 !== 1 || positions[i] === analytic[i]) assert.equal(sealed[i], positions[i]);
    else {
      const residual = sealed[i]! - analytic[i]!;
      const original = positions[i]! - analytic[i]!;
      assert.ok(residual * original >= 0 && Math.abs(residual) <= Math.abs(original));
      maximum = Math.max(maximum, Math.abs(residual) * 1000);
    }
  }
  assert.ok(maximum > 0 && maximum <= HUMAN_MOUTH_CLOSED, `maximum seal shift ${maximum} mm`);
  const point = (array: Float64Array, v: number): AutoMovieVector3Tuple => [
    array[3 * v]!, array[3 * v + 1]!, array[3 * v + 2]!,
  ];
  const normal = ([a, b, c]: AutoMovieVector3Tuple[]) => AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b!, a!), AutoMovieGeometrySolidVector.sub(c!, a!));
  // Opening and sealing leave the index buffer fixed. Distinguish
  // an unpaired edge from an intersection between unrelated faces.
  const edges = edgeFaults(indices, positions.length / 3);
  assert.equal(edges.edges * 2, indices.length);
  assert.equal(edges.unpaired, 0);
  const tree = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(positions, indices);
  const crossings: unknown[] = [];
  const witness = new Float64Array(12);
  const inspect = (stage: string, skin: Float64Array) => {
    if (skin !== positions) AutoMovieGeometrySurfaceTreeOperations.poseRayHierarchy(tree, skin, indices);
    let count = 0;
    let first: unknown;
    const groups = new Map<string, { count: number; undo: number }>();
    let collapsed = 0;
    for (let t = 0; t < indices.length; t += 3) {
      const tri = normal([point(skin, indices[t]!), point(skin, indices[t + 1]!), point(skin, indices[t + 2]!)]);
      if (!(AutoMovieGeometrySolidVector.dot(tri, tri) > 0)) ++collapsed;
    }
    AutoMovieGeometrySurfaceTreeOperations.visitRayHierarchyPairs(tree, tree, 0, (i, j) => {
      if (i >= j) return true;
      const a = 3 * tree.order[i]!;
      const b = 3 * tree.order[j]!;
      for (let k = 0; k < 3; ++k)
        for (let h = 0; h < 3; ++h)
          if (indices[a + k] === indices[b + h]) return true;
      if (!AutoMovieGeometrySurfaceTreeOperations.crossTriangles(tree.corner, 9 * i, tree.corner, 9 * j, witness)) return true;
      ++count;
      // Remove just the height of the common curve at each vertex.
      // A crossing left in this chart also involves the closing law,
      // even if the measured seam itself happens to be straight.
      const pair = [a, b].map((t) => Array.from(indices.subarray(t, t + 3), (id) => {
        const [x, y, z] = AutoMovieGeometrySolidVector.scale(point(skin, id), 1000);
        const side = Math.min(1, Math.abs(z) / mouth.half);
        const line = mouth.middle(side);
        const raw = 1000 * positions[3 * id + 1]! - line;
        const behind = (mouth.contact(side)[1] - x) / mouth.slit.behind(side);
        return { id, owner: parts[owners[id]!], x, y, z, side, raw, behind, off: y - line };
      }));
      const sides = pair.map((row) => row.every((p) => p.raw > 0) ? 1 : row.every((p) => p.raw < 0) ? -1 : 0);
      const direction = sides[0]! * sides[1]!;
      const flat = pair.flat();
      const chart = flat.flatMap(({ x, off, z }) => [x, off, z]);
      const key = [
        direction < 0 ? "opposite" : direction > 0 ? "same" : "end",
        flat.some((p) => p.side > HUMAN_LIP_SLIT_END) ? "corner" : "inside",
        flat.some((p) => p.behind > mouth.slit.open.from) ? "rear" : "front",
        AutoMovieGeometrySurfaceTreeOperations.crossTriangles(chart, 0, chart, 9, witness) ? "flat" : "curved",
      ].join(" ");
      const group = groups.get(key) ?? { count: 0, undo: 0 };
      ++group.count;
      // Horizontal projections stay fixed. At each common place the
      // height difference is linear in the motion. Bound how much of
      // the raw slit this particular intersection needs to reopen.
      if (skin !== positions) {
        let crossed = 0;
        let free = 1;
        const triangles = flat.flatMap(({ id }) => point(skin, id));
        for (let step = 0; step < 20; ++step) {
          const share = (crossed + free) / 2;
          for (const [k, { id }] of flat.entries()) {
            const at = 3 * id + 1;
            triangles[3 * k + 1] = skin[at]! + share * (positions[at]! - skin[at]!);
          }
          if (AutoMovieGeometrySurfaceTreeOperations.crossTriangles(triangles, 0, triangles, 9, witness)) crossed = share;
          else free = share;
        }
        group.undo = Math.max(group.undo, free);
      }
      groups.set(key, group);
      first ??= pair;
      return true;
    });
    if (count || collapsed) crossings.push({ stage, count, collapsed, groups: Object.fromEntries(groups), first });
  };
  inspect("cut", positions);
  inspect("sealed", sealed);
  let moved = 0;
  let raw = 0;
  const folds = [];
  for (let i = 0; i < indices.length; i += 3) {
    const ids = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (!ids.some((v) => positions[3 * v + 1] !== sealed[3 * v + 1])) continue;
    const original = ids.map((v) => point(positions, v));
    const centre = AutoMovieGeometrySolidVector.combine(original.map((p) => [1 / 3, p]));
    const side = Math.abs(1000 * centre[2]) / mouth.half;
    if (side > 1 || mouth.contact(side)[1] - centre[0] * 1000 > mouth.slit.behind(side) * mouth.slit.open.from) continue;
    ++moved;
    const rest = normal(original);
    if (AutoMovieGeometrySolidVector.dot(rest, AutoMovieGeometrySolidVector.combine(ids.map((v) => [1, point(normals, v)]))) <= 0) ++raw;
    const chord = normal(ids.map((v) => point(sealed, v)));
    // Transport a shrinking triangle about the centroid through the
    // same seal. Unlike the normal at rest it turns with the tangent.
    const compare = (scale: number) => {
      const tiny = Float64Array.from(original.flatMap((p) => AutoMovieGeometrySolidVector.add(centre, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(p, centre), scale))));
      sealHumanLips(mouth, tiny, HUMAN_MOUTH_CLOSED);
      const tangent = normal([0, 1, 2].map((v) => point(tiny, v)));
      return AutoMovieGeometrySolidVector.dot(tangent, chord) / (AutoMovieGeometrySolidVector.norm(tangent) * AutoMovieGeometrySolidVector.norm(chord));
    };
    const dot = compare(1 / 64);
    if (!(dot > 0)) folds.push({
      dot, finer: compare(1 / 128), ids, parts: ids.map((v) => parts[owners[v]!]),
      centre: AutoMovieGeometrySolidVector.scale(centre, 1000), side, twiceArea: AutoMovieGeometrySolidVector.norm(chord) * 1e6,
      before: original.map((p) => AutoMovieGeometrySolidVector.scale(p, 1000)),
      after: ids.map((v) => AutoMovieGeometrySolidVector.scale(point(sealed, v), 1000)),
    });
  }
  const issues = notes.filter(({ node, contract }) =>
    contract !== "every part in the skin" || node === "lips" || node === "lipSlit");
  assert.ok(moved > 0 && !raw && !folds.length && !issues.length, JSON.stringify({
    moved, raw, issues, folded: folds.length, onOuter: folds.filter((f) => f.parts.every((p) => p === "lips")).length,
    atCorner: folds.filter((f) => f.side > HUMAN_LIP_SLIT_END).length, first: folds.slice(0, 3),
  }));

  // Hold the skeleton fixed to isolate the curve of the free edges.
  // A correct lining and a well-wound cut must still meet as polylines
  // after the opening and the closing correctives have both been applied.
  const { mouth: anatomy, faceLandmarks } = registerHumanSkinFace(face, joints, measures.sex, HUMAN_SKIN_ACCURACY, identity.face.mouth.dentition);
  const labels = humanSurfaceOwners(parts);
  const coordinates = settleHumanOpenings({
    positions: sealed, indices, owners: labels,
    coordinates: Float64Array.from({ length: sealed.length }, (_, i) =>
      i % 3 === 0 ? owners[i / 3]! : charts[2 * Math.floor(i / 3) + i % 3 - 1]!),
  }, [[...HUMAN_MOUTH_LINING_OWNERS]]);
  const faults: IAutoMovieConstructionDiagnostic[] = [];
  const sides = readHumanMouthRimSides(indices, coordinates, labels, sealed, faults);
  assert.equal(faults.length, 0, JSON.stringify(faults));
  const seal = prepareHumanLipSeal({
    positions: sealed, indices, rimSides: sides, lining: new Uint8Array(sides.length),
    upper: { red: anatomy.upper / 1000, reach: (anatomy.subnasale - anatomy.stomion) / 1000 },
    lower: { red: anatomy.lower / 1000, reach: (anatomy.stomion - anatomy.menton[1]) / 1000 },
  });
  assert.ok(seal);
  const rig = deriveHumanJawRig(anatomy, identity);
  const open = rig.channels.find((ch) => ch.channel === "jawOpen")!;
  const contact = prepareHumanLipContact(sealed, sides, anatomy);
  const apply = prepareHumanLipOpening(anatomy, sides, contact, sealed, new Uint8Array(sides.length), () => {}, rig.pivot)(
    open, rig.flexionLimit,
  );
  const opening = new Float64Array(sealed.length);
  for (let v = 0; v < sides.length; ++v) {
    const p = point(sealed, v);
    apply(v, p, p, opening);
  }
  const shape: IHumanMouthTargetInput["shape"] = (shift, ids) => ({
    indices: [...ids], normals: new Array<number>(3 * ids.length).fill(0),
    positions: ids.flatMap((v) => [shift[3 * v]!, shift[3 * v + 1]!, shift[3 * v + 2]!]),
  });
  const pose = (active: readonly (readonly [IAutoMovieMeshMorphTarget, number])[]) => {
    const skin = sealed.slice();
    for (const [target, w] of active)
      target.indices!.forEach((v, i) => {
        for (let j = 0; j < 3; ++j) skin[3 * v + j]! += w * target.positions[3 * i + j]!;
      });
    return skin;
  };
  const through = opening.slice();
  const transfer = prepareHumanOralTransfer({
    positions: sealed, indices, mouth: anatomy, lining: new Uint8Array(sides.length),
    attached: new Uint8Array(sides.length), pivot: rig.pivot, jawWeights: new Float64Array(sides.length),
    opening,
  });
  assert.ok(transfer);
  transfer.apply(through);
  const vertices = Int32Array.from([...seal.edges].sort((a, b) => a - b));
  const rolls = moveHumanFaceSkin({
    region: {
      vertices, lips: Int8Array.from(vertices, (v) => sides[v]!), lipSides: sides,
      lining: [], head: new Float64Array(vertices.length).fill(1),
    },
    positions: sealed, stations: faceLandmarks, mobility: new Float64Array(vertices.length).fill(1),
    accuracy: HUMAN_SKIN_ACCURACY,
  }, faults).filter((target) => target.name.startsWith("mouthRoll")).map((target) => ({
    ...target, normals: new Array<number>(target.positions.length).fill(0),
  }));
  assert.equal(rolls.length, 2);
  assert.deepEqual(faults.filter(({ node }) => node.startsWith("mouthRoll")), []);
  // The actual boundary may turn back between consecutive vertices.
  // Walk the mesh as well as the two laterally ordered material curves.
  const links = traceHumanOpeningRim(indices, (v) => !HUMAN_MOUTH_LINING_OWNERS.has(labels[coordinates[3 * v]!]!));
  const paths = splitHumanOpeningRim(sealed, links, [...links.keys()]);
  assert.ok(paths);
  assert.deepEqual(new Set(paths.flat()), new Set(seal.edges));
  const upper = seal.edges.filter((v) => sides[v] === 1);
  const lower = seal.edges.filter((v) => sides[v] === -1);
  // Both paths include the shared corners, which belong to the upper rim.
  lower.unshift(upper[0]!);
  lower.push(upper.at(-1)!);
  assert.ok(upper.length > 2 && lower.length > 2);
  const limit = 2 * HUMAN_MOUTH_CLOSED / 1000;
  // Independently check every point against the opposite polyline in 3D,
  // including points on segments that double back in the lateral direction.
  function misses(posed: Float64Array, from: number[], to: number[]) {
    const points = to.map((v) => point(posed, v));
    const segments = points.slice(1).map((b, i) => {
      const a = points[i]!;
      const ab = AutoMovieGeometrySolidVector.sub(b, a);
      return { a, ab, squared: AutoMovieGeometrySolidVector.dot(ab, ab), low: Math.min(a[2], b[2]), high: Math.max(a[2], b[2]) };
    });
    return from.filter((v) => {
      const p = point(posed, v);
      return !segments.some(({ a, ab, squared, low, high }) => {
        if (p[2] + limit < low || p[2] - limit > high) return false;
        const ap = AutoMovieGeometrySolidVector.sub(p, a);
        const t = squared ? Math.min(1, Math.max(0, AutoMovieGeometrySolidVector.dot(ap, ab) / squared)) : 0;
        return AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(ap, AutoMovieGeometrySolidVector.scale(ab, t))) <= limit;
      });
    });
  }

  // Separate lateral travel from the same jaw motion with height
  // and depth alone. Include both raw and transferred tissue paths.
  const fixed = through.map((d, i) => i % 3 === 2 ? 0 : d);
  // The comparison is meaningful only if the transferred rim travels
  // laterally and the applied expressions actually move this mouth.
  assert.ok(seal.edges.some((v) => through[3 * v + 2] !== 0));
  for (const roll of rolls) assert.ok(roll.positions.some((shift) => shift !== 0), roll.name);
  const failures = [];
  for (const [mode, displacement] of Object.entries({ opening, through, fixed })) {
    const corrective = { name: "jaw_open_corrective", ...shape(displacement, seal.edges) };
    const targets = prepareHumanMouthTargets({
      seal, accuracy: HUMAN_SKIN_ACCURACY, positions: sealed, shape, face: rolls,
      jaw: {
        full: open.flexion, limit: rig.flexionLimit, corrective,
        pose: (_, active) => ({
          skin: pose(active),
          turnBack: (_, delta, result) => {
            for (let k = 0; k < 3; ++k) result[k] = delta[k]!;
          },
        }),
      },
    });
    const prepared = targets.map((target) => ({
      target,
      factors: target.weight?.factors.map(({ coordinate, curve }) => ({
        name: coordinate.of,
        evaluate: AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(curve),
      })),
    }));
    for (const pp of [false, true]) for (const drive of [0, 0.13, 0.5, 1, rig.flexionLimit / open.flexion]) {
      const weights: Record<string, number> = {
        mouthRollUpper: pp ? 0.6 : 0, mouthRollLower: pp ? 0.22 : 0,
        mouthClose: 1, jaw: drive * open.flexion,
      };
      const active = prepared.map(({ target, factors }) => [
        target,
        factors?.reduce((w, f) => w * f.evaluate(weights[f.name]!), 1) ?? weights[target.name]!,
      ] as const);
      assert.ok(active.every(([, weight]) => Number.isFinite(weight)));
      const posed = pose([[corrective, drive], ...active]);
      const unsealed = [...misses(posed, upper, lower), ...misses(posed, lower, upper)];
      const rim = [...misses(posed, paths[0], paths[1]), ...misses(posed, paths[1], paths[0])];
      if (unsealed.length || rim.length) failures.push({ mode, pp, drive, unsealed, rim });
    }
  }
  assert.deepEqual(failures, []);
  assert.deepEqual(crossings, []);
});
