import assert from "node:assert/strict";
import { throwsError } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieTessellateParametricAtlas64 } from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryCurve } from "../../../geometry/curve/AutoMovieGeometryCurve";
import { AREA_QUADS } from "../../test/engine/AREA_QUADS";
import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { phase } from "../engineCanonicalBoundary64/phase";
import { tessellateParametricAtlas64 } from "./tessellateParametricAtlas64";

describe("tessellateParametricAtlas64", () => {
  function make(
    id: string,
    startX: number,
    stepsU: number,
    stepsV: number,
    slope: number = 0,
    sharedSide?: number,
  ): IAutoMovieTessellateParametricAtlas64.IPatch {
    const evaluate: IAutoMovieTessellateParametricAtlas64.IPatch["evaluate"] = (u, v) => ({
      point: [startX + u * 1000, v * 1000, u * slope],
      du: [1000, 0, slope],
      dv: [0, 1000, 0],
    });
    const coordinates: ((t: number) => [number, number])[] = [
      (t) => [t, 0],
      (t) => [1, t],
      (t) => [t, 1],
      (t) => [0, t],
    ];
    return {
      id,
      stepsU,
      stepsV,
      evaluate,
      edges: coordinates.map((apply, side) => ({
        authority: side === sharedSide ? "shared" : id + "-side-" + side,
        start: 0,
        end: 1,
        sample: (phase) => {
          const { point } = evaluate(...apply(phase.value));
          return { key: point.join(":"), point };
        },
      })),
    };
  }
  function changeEdge(
    patch: IAutoMovieTessellateParametricAtlas64.IPatch,
    side: number,
    change: Partial<IAutoMovieTessellateParametricAtlas64.IEdge>,
  ): IAutoMovieTessellateParametricAtlas64.IPatch {
    return {
      ...patch,
      edges: patch.edges.map((edge, index) =>
        index === side ? { ...edge, ...change } : edge,
      ),
    };
  }
  function atlas(
    patches: IAutoMovieTessellateParametricAtlas64.IPatch[],
    maxVertices: number = 128,
  ): IAutoMovieTessellateParametricAtlas64.IResult {
    return AutoMovieGeometryCurve.tessellateParametricAtlas64({
      domain: "owned-patch-atlas",
      maxVertices,
      patches,
    });
  }

  test("bounds a hidden chart bump over published faces and keeps missing bounds open", () => {
    let reads: number = 0;
    // At the centre the height is 1 mm. Every boundary point has height zero.
    const bump: IAutoMovieTessellateParametricAtlas64.IPatch = {
      ...make("bump", 0, 1, 1),
      stepsU: { deviationMm: 0.25 },
      stepsV: { deviationMm: 0.25 },
      evaluate: (u, v) => {
        ++reads;
        return {
          point: [1000 * u, 1000 * v, 16 * u * (1 - u) * v * (1 - v)],
          du: [1000, 0, 16 * (1 - 2 * u) * v * (1 - v)],
          dv: [0, 1000, 16 * (1 - 2 * v) * u * (1 - u)],
        };
      },
    };
    // 32t(1-t) <= 8, and |16(1-2u)(1-2v)| <= 16.
    const bounded: IAutoMovieTessellateParametricAtlas64.IPatch = {
      ...bump, bounds: { uu: 8, uv: 16, vv: 8, pointErrorMm: 1e-11 },
    };
    const result = atlas([bounded]);
    const proof = result.accuracy[0]!;
    assert.equal(proof.type, "proven");
    assert.ok(proof.errorBoundMm !== null && proof.errorBoundMm <= 0.25);
    assert.equal(reads, result.counts.vertices);
    assert.ok(reads > 4 && reads <= 128);
    const { positions, indices, uvs } = result.mesh;
    let largest: number = 0;
    for (let i: number = 0; i < indices!.length; i += 3) {
      let u: number = 0, v: number = 0, z: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const j: number = indices![i + k]!;
        u += uvs![2 * j]! / 3;
        v += uvs![2 * j + 1]! / 3;
        z += positions[3 * j + 2]! * 1000 / 3;
      }
      largest = Math.max(largest, Math.abs(z - 16 * u * (1 - u) * v * (1 - v)));
    }
    assert.ok(largest > 0 && largest <= proof.errorBoundMm);
    const limited = atlas([bounded], 4);
    assert.equal(limited.accuracy[0]!.type, "undecided");
    assert.ok(limited.accuracy[0]!.errorBoundMm! >= 1);
    const sampled = atlas([bump]);
    assert.equal(sampled.counts.vertices, 4);
    assert.deepEqual(sampled.accuracy, [{ id: "bump", type: "sampled", errorBoundMm: null }]);
    assert.deepEqual(atlas([bounded]), result);
  });

  test("charges canonical displacement and fan vertices to the final chart bound", () => {
    const bounds = { uu: 0, uv: 0, vv: 0, pointErrorMm: 0 };
    const left: IAutoMovieTessellateParametricAtlas64.IPatch = { ...make("left", 0, 1, 1, 0, 1), bounds };
    const right: IAutoMovieTessellateParametricAtlas64.IPatch = { ...make("right", 1000, 1, 2, 0, 3), bounds };
    const joined = atlas([left, right]);
    assert.equal(joined.counts.triangles, 9);
    assert.deepEqual(joined.accuracy.map((a) => a.type), ["bounded", "bounded"]);
    for (const a of joined.accuracy) assert.ok(a.errorBoundMm !== null && a.errorBoundMm < 1e-11);
    const moved: IAutoMovieTessellateParametricAtlas64.IPatch = {
      ...left,
      stepsU: { deviationMm: 0.5 },
      edges: left.edges.map((edge) => ({
        ...edge, sample: (phase) => {
          const { point, key } = edge.sample(phase);
          return { point: [point[0], point[1], 1], key };
        },
      })),
    };
    const proof = atlas([moved]).accuracy[0]!;
    assert.equal(proof.type, "undecided");
    assert.ok(proof.errorBoundMm !== null && proof.errorBoundMm >= 1);
    assert.throws(() => atlas([{ ...left, bounds: { ...bounds, uv: -1 } }]), /bound/i);
  });

  test("checks the published chart at the tolerance and withholds proof for a missing face", () => {
    const plane: IAutoMovieTessellateParametricAtlas64.IPatch = make("plane", 0, 1, 1);
    const bounds: IAutoMovieTessellateParametricAtlas64.IBounds = { uu: 0, uv: 0, vv: 0, pointErrorMm: 1 };
    for (const deviationMm of [1 - Number.EPSILON / 2, 1, 1 + Number.EPSILON]) {
      const result = atlas([{ ...plane, bounds, stepsV: { deviationMm } }]);
      assert.equal(result.counts.vertices, 4);
      assert.equal(result.accuracy[0]!.errorBoundMm, 1);
      assert.equal(result.accuracy[0]!.type, deviationMm < 1 ? "undecided" : "proven");
    }
    const rounded = atlas([{
      ...make("translated", 1, 1, 1),
      bounds: { ...bounds, pointErrorMm: 0 },
      stepsV: { deviationMm: Number.MIN_VALUE },
    }]);
    // A metre coordinate of 1/1000 is not dyadic.
    assert.equal(rounded.accuracy[0]!.type, "undecided");
    assert.ok(rounded.accuracy[0]!.errorBoundMm! > 0);
    const hole = atlas([{
      ...plane, bounds,
      edges: plane.edges.map((edge) => ({
        ...edge, sample: (phase) => {
          const sample = edge.sample(phase);
          return sample.point[0] === 1000 && sample.point[1] === 0
            ? { key: "fold", point: [0, 0, 0] } : sample;
        },
      })),
    }]);
    assert.deepEqual([hole.counts.triangles, hole.counts.zeroAreaTriangles], [1, 1]);
    assert.deepEqual(hole.accuracy, [{ id: "plane", type: "undecided", errorBoundMm: null }]);
    assert.match(hole.diagnostics.join(" "), /incomplete face coverage/);
  });

  test("rejects fractional and unsafe lattice counts before reading any chart", () => {
    let reads: number = 0;
    const chart = make("first", 0, 1, 1);
    const watched: IAutoMovieTessellateParametricAtlas64.IPatch = {
      ...chart,
      evaluate: (u, v) => {
        ++reads;
        return chart.evaluate(u, v);
      },
    };
    for (const axis of ["stepsU", "stepsV"])
      for (const count of [1.5, Number.MAX_SAFE_INTEGER + 1]) {
        const invalid = { ...make("invalid", 1000, 1, 1), [axis]: count };
        assert.throws(() => atlas([watched, invalid]), /lattice counts of at least 1/);
        assert.equal(reads, 0);
      }
  });

  test("keeps a four-vertex neighbour when the other chart needs at least six vertices", () => {
    const left = make("left", 0, 1, 1, 0, 1);
    const right = make("right", 1000, 1, 2, 0, 3);
    const alone = atlas([left], 4);
    assert.equal(alone.counts.vertices, 4);
    for (const stepsU of [1, { deviationMm: 1 }]) {
      let charts: number = 0;
      let boundaries: number = 0;
      const watched: IAutoMovieTessellateParametricAtlas64.IPatch = {
        ...right, stepsU,
        evaluate: (u, v) => {
          ++charts;
          return right.evaluate(u, v);
        },
        edges: right.edges.map((edge) => ({
          ...edge,
          sample: (phase) => {
            ++boundaries;
            return edge.sample(phase);
          },
        })),
      };
      for (const pair of [[left, watched], [watched, left]]) {
        const result = atlas(pair, 4);
        assert.deepEqual(result.retainedPatches, ["left"]);
        assert.deepEqual(result.mesh, alone.mesh);
        assert.deepEqual(result.counts, { ...alone.counts, omittedPatches: 1 });
        assert.deepEqual(result.diagnostics, [...alone.diagnostics, "right: Render vertex budget would be exceeded"]);
        assert.deepEqual([charts, boundaries], [0, 0]);
      }
      const exact = atlas([watched], 6);
      assert.deepEqual(exact.retainedPatches, ["right"]);
      assert.deepEqual([exact.counts.vertices, exact.counts.triangles], [6, 4]);
      assert.ok(charts >= 6 && boundaries > 0);
    }
  });

  test("plans canonical charts and keeps independent valid work after failed requests, callbacks and samples", (): void => {
  const left = make("left", 0, 1, 1, 0, 1);
  const right = make("right", 1000, 1, 2, 500, 3);
  for (const cap of [0, -1])
    assert.ok(
      throwsError(
        () => atlas([left], cap),
        "A bounded parametric atlas and topology domain are required",
      ),
      `a real patch refuses out-of-domain vertex cap ${cap}`,
    );
  assert.equal(
    throwsError(
      () => {
        throw new TypeError("unrelated");
      },
      "A bounded parametric atlas and topology domain are required",
    ),
    false,
    "unrelated TypeError must not satisfy atlas budget refusal",
  );
  assert.deepEqual(
    atlas([left], 4).mesh,
    atlas([left]).mesh,
    "an exactly sufficient strict vertex cap admits the same patch",
  );
  const joined = atlas([left, right]);
  assert.deepEqual(
    [joined.retainedPatches, joined.counts.vertices, joined.counts.triangles],
    [["left", "right"], 12, 9],
    "adjacent chart sizes",
  );
  const seam = new Map<number, { id: number; normalX: number }[]>();
  for (let vertex = 0; vertex < joined.counts.vertices; vertex++) {
    const at = 3 * vertex;
    if (joined.mesh.positions[at] !== 1) continue;
    const y = joined.mesh.positions[at + 1]!;
    const samples = seam.get(y) ?? [];
    samples.push({
      id: joined.mesh.physicalVertices!.vertices[vertex]!,
      normalX: joined.mesh.normals![at]!,
    });
    seam.set(y, samples);
  }
  assert.deepEqual(
    [...seam.keys()].sort((a: number, b: number): number => a - b),
    [0, 0.5, 1],
    "three common positions on the shared seam",
  );
  for (const pair of seam.values())
    assert.ok(
      pair.length === 2 &&
        pair[0]!.id === pair[1]!.id &&
        pair[0]!.normalX === 0 &&
        Math.abs(pair[1]!.normalX + 1 / Math.sqrt(5)) < 1e-15,
      "shared identities preserve separate normal fans",
    );

  const leftOwner = left.edges[1]!;
  const rightOwner = right.edges[3]!;
  const phaseOf = phase;
  function ease(t: number): number {
    return (t + t * t) / 2;
  }
  const warped = changeEdge(
    {
      ...right,
      evaluate: (u, v) => ({
        ...right.evaluate(u, ease(v)),
        dv: [0, 500 * (1 + 2 * v), 0],
      }),
      edges: right.edges.map((edge, side) =>
        side === 1
          ? {
              ...edge,
              sample: (phase) => edge.sample(phaseOf(0, 1, ease(phase.value))),
            }
          : edge,
      ),
    },
    3,
    {
      parameterize: (t) => phaseOf(0, 1, ease(t)),
      localize: (phase) => (Math.sqrt(1 + 8 * phase.value) - 1) / 2,
    },
  );
  const warpedMesh = atlas([left, warped]);
  assert.deepEqual(
    [
      warpedMesh.retainedPatches,
      warpedMesh.counts.vertices,
      warpedMesh.counts.triangles,
    ],
    [["left", "right"], 12, 9],
    "finite nonlinear map keeps both chart grids",
  );
  assert.ok(
    [0, 0.375, 1].every((y) => {
      const ids: number[] = [];
      for (let vertex = 0; vertex < warpedMesh.counts.vertices; vertex++)
        if (
          warpedMesh.mesh.positions[3 * vertex] === 1 &&
          warpedMesh.mesh.positions[3 * vertex + 1] === y
        )
          ids.push(warpedMesh.mesh.physicalVertices!.vertices[vertex]!);
      return ids.length === 2 && ids[0] === ids[1];
    }),
    "nonlinear finest prescribed seam is shared",
  );
  const reversed: IAutoMovieTessellateParametricAtlas64.IPatch = {
    ...right,
    evaluate: (u, v) => ({ ...right.evaluate(u, 1 - v), dv: [0, -1000, 0] }),
    edges: [
      right.edges[2]!,
      {
        ...right.edges[1]!,
        sample: (phase) =>
          right.edges[1]!.sample(phaseOf(0, 1, 1 - phase.value)),
      },
      right.edges[0]!,
      { ...rightOwner, start: 1, end: 0 },
    ],
  };
  const reversedMesh = atlas([left, reversed]);
  assert.deepEqual(
    [
      reversedMesh.retainedPatches,
      reversedMesh.counts.vertices,
      reversedMesh.counts.triangles,
    ],
    [["left", "right"], 12, 9],
    "reversed restrictions retain both occurrences",
  );
  // The chart rises 500 over 1000 along u and now runs back along v: (1000, 0, 500) x (0, -1000, 0).
  const reversedNormal: number[] = [1 / Math.sqrt(5), 0, -2 / Math.sqrt(5)];
  const { positions, normals } = reversedMesh.mesh;
  for (let vertex = 0; vertex < reversedMesh.counts.vertices; vertex++)
    if (positions[3 * vertex]! > 1)
      reversedNormal.forEach((value, axis) =>
        assert.ok(
          Math.abs(normals![3 * vertex + axis]! - value) < 1e-15,
          "reversed chart reverses its normal fan",
        ),
      );

  const finiteConflict = changeEdge(left, 1, {
    sample: (phase) => {
      const sample = leftOwner.sample(phase);
      return phase.value === 0.5
        ? { ...sample, point: [1000, 501, 0] }
        : sample;
    },
  });
  const refused = atlas([finiteConflict, right]);
  assert.deepEqual(
    [
      refused.retainedPatches.length,
      refused.counts.omittedPatches,
      refused.counts.vertices,
    ],
    [0, 2, 0],
    "finite identity conflict omits both incident charts",
  );
  assert.ok(
    refused.diagnostics.some((message) =>
      message.includes("Inconsistent canonical point"),
    ),
    "finite conflict diagnostic",
  );

  const badInverse = changeEdge(left, 1, {
    parameterize: (t) => phaseOf(0, 1, t),
    localize: (phase) => (phase.value === 0.5 ? 2 : phase.value),
  });
  for (const [invalid, reason] of [
    [badInverse, "Boundary inverse leaves its local restriction"],
  ] as const) {
    const result = atlas([invalid, right]);
    assert.deepEqual(
      [
        result.retainedPatches,
        result.counts.vertices,
        result.counts.triangles,
        result.counts.omittedPatches,
      ],
      [["right"], 6, 4, 1],
      "only the invalid boundary callback loses its chart",
    );
    assert.ok(
      result.diagnostics.some(
        (message) => message.startsWith("left:") && message.includes(reason),
      ),
      "located callback refusal",
    );
  }
  const coarse = { ...right, stepsV: 1 };
  // The finer chart's own seam phase 0.5 keeps its authored local, so its
  // refusal comes from that phase's invalid key; the coarse chart then keeps
  // none of the refused chart's seam requests.
  const fineOwner = changeEdge({ ...left, stepsV: 2 }, 1, {
    parameterize: (t) =>
      t === 0.5 ? { key: "broken", value: t } : phaseOf(0, 1, t),
    localize: (phase) => phase.value,
  });
  const fineFailure = atlas([fineOwner, coarse], 12);
  assert.deepEqual(
    [
      fineFailure.retainedPatches,
      fineFailure.counts.vertices,
      fineFailure.counts.triangles,
    ],
    [["right"], 4, 2],
    "rejected phase owner consumes no neighbor budget",
  );
  assert.deepEqual(
    fineFailure.mesh,
    atlas([coarse], 12).mesh,
    "coarse mesh matches its exact independent budget",
  );

  const brokenPhase = changeEdge(right, 3, {
    ...rightOwner,
    parameterize: (t) =>
      t === 0.5 ? { key: "broken", value: t } : phaseOf(0, 1, t),
    localize: (phase) => phase.value,
  });
  const plan = atlas([left, brokenPhase]);
  assert.deepEqual(
    [
      plan.retainedPatches,
      plan.counts.vertices,
      plan.counts.triangles,
      plan.counts.omittedPatches,
    ],
    [["left"], 4, 2, 1],
    "bad phase controls leave no shared sample requests",
  );
  assert.ok(
    plan.diagnostics.some(
      (message) =>
        message.startsWith("right:") &&
        message.includes("Invalid canonical dyadic phase key"),
    ),
    "located phase request refusal",
  );

  let evaluated = false;
  const failing = make("fails", 0, 2, 2);
  const healthy = make("healthy", 2000, 2, 2);
  assert.ok(
    throwsError(
      () =>
        atlas([
          {
            ...failing,
            stepsU: 0,
            evaluate: (u, v) => {
              evaluated = true;
              return failing.evaluate(u, v);
            },
          },
        ]),
      "lattice counts of at least 1",
    ) && !evaluated,
    "zero lattice count refuses before evaluation",
  );
  const healthyOnly = atlas([healthy], 21);
  assert.deepEqual(
    [
      healthyOnly.retainedPatches,
      healthyOnly.counts.vertices,
      healthyOnly.counts.triangles,
    ],
    [["healthy"], 9, 8],
    "tight budget admits an independent plane",
  );
  const failedEvaluations: IAutoMovieTessellateParametricAtlas64.IPatch["evaluate"][] = [
    (u, v) => {
      if (u === 0.5 && v === 0.5) throw new Error("late authored callback");
      return failing.evaluate(u, v);
    },
  ];
  for (const evaluate of failedEvaluations) {
    const result = atlas([{ ...failing, evaluate }, healthy], 21);
    assert.deepEqual(
      result.mesh,
      healthyOnly.mesh,
      "rollback retains the identical independent mesh",
    );
    assert.deepEqual(
      [
        result.retainedPatches,
        result.counts.vertices,
        result.counts.triangles,
        result.counts.omittedPatches,
        result.counts.singularNormals,
      ],
      [["healthy"], 9, 8, 1, 0],
      "releases budget and all candidate work counters",
    );
  }
  const bent: IAutoMovieTessellateParametricAtlas64.IPatch = {
    ...make("bent", 0, 1, 1),
    stepsU: { deviationMm: 2 },
    evaluate: (u, v) => ({
      point: [u * 1000, v * 1000, 80 * u * (1 - u)],
      du: [1000, 0, 80 * (1 - 2 * u)],
      dv: [0, 1000, 0],
    }),
  };
  const curved = atlas([
    {
      ...bent,
      edges: bent.edges.map((edge, side) => ({
        ...edge,
        sample: (phase) => {
          const t: number = phase.value;
          const at: [number, number][] = [
            [t, 0],
            [1, t],
            [t, 1],
            [0, t],
          ];
          const { point } = bent.evaluate(...at[side]!);
          return { key: point.join(":"), point };
        },
      })),
    },
  ]);
  // The chords of a parabola of height 20 miss it by 20 / n^2, at most 1.
  assert.deepEqual(
    [curved.counts.vertices, curved.counts.triangles],
    [12, 10],
    "a permitted deviation settles the count along its own way",
  );
  assert.ok(
    curved.diagnostics.some((message) =>
      message.startsWith("bent: 5 by 1 intervals"),
    ),
    "the settled counts are told",
  );
  const coincident = atlas([
    {
      ...failing,
      evaluate: () => ({ point: [0, 0, 0], du: [0, 0, 0], dv: [0, 0, 0] }),
      edges: failing.edges.map((edge) => ({
        ...edge,
        sample: () => ({ key: "coincident", point: [0, 0, 0] }),
      })),
    },
  ]);
  assert.deepEqual(
    [
      coincident.counts.vertices,
      coincident.counts.triangles,
      coincident.counts.zeroAreaTriangles,
      coincident.counts.singularNormals,
      coincident.counts.omittedPatches,
    ],
    [9, 0, 8, 9, 1],
    "finite zero-area work retains telemetry",
  );
  });

  test("omits exactly the faces whose published corners are collinear", (): void => {
    const publish = (corners: readonly Readonly<AutoMovieVector3Tuple>[]): IAutoMovieTessellateParametricAtlas64.IResult => {
      const place = (u: number, v: number): AutoMovieVector3Tuple => [...corners[v === 0 ? (u === 0 ? 0 : 1) : u === 0 ? 3 : 2]!];
      const along: ((t: number) => [number, number])[] = [(t) => [t, 0], (t) => [1, t], (t) => [t, 1], (t) => [0, t]];
      return tessellateParametricAtlas64({
        domain: "quad",
        maxVertices: 4,
        patches: [{
          id: "quad",
          stepsU: 1,
          stepsV: 1,
          evaluate: (u, v) => ({ point: place(u, v), du: [1, 0, 0], dv: [0, 1, 0] }),
          edges: along.map((at, side) => ({
            authority: `side-${side}`,
            start: 0,
            end: 1,
            sample: ({ value }) => ({ key: at(value).join(), point: place(...at(value)) }),
          })),
        }],
      });
    };
    const minute = publish(AREA_QUADS.minute);
    assert.deepEqual([minute.counts.triangles, minute.counts.zeroAreaTriangles], [2, 0]);
    const collinear = publish(AREA_QUADS.collinear);
    assert.deepEqual([collinear.counts.triangles, collinear.counts.zeroAreaTriangles, collinear.counts.omittedPatches], [0, 2, 1]);
    // A rounded area would decide both the other way.
    const area = ({ mesh: { positions } }: IAutoMovieTessellateParametricAtlas64.IResult): number => {
      const corner = (k: number): AutoMovieVector3Tuple => [positions[3 * k]!, positions[3 * k + 1]!, positions[3 * k + 2]!];
      return Math.hypot(...contourStripOracle.normal([corner(0), corner(1), corner(2)]));
    };
    assert.equal(area(minute), 0);
    assert.ok(area(collinear) > 0);
  });

  test("avoids redundant tangent component scans and scales cleanly on fine grids (NM4)", (): void => {
    let duReads: number = 0;
    const steps: number = 12;
    const patch: IAutoMovieTessellateParametricAtlas64.IPatch = {
      id: "fine",
      stepsU: steps,
      stepsV: steps,
      evaluate: (u, v) => {
        const duRaw: [number, number, number] = [1000, 0, 200 * (1 - 2 * u)];
        const du = new Proxy(duRaw, {
          get(target, prop, receiver) {
            if (prop === "0" || prop === "1" || prop === "2") duReads += 1;
            return Reflect.get(target, prop, receiver);
          },
        });
        return {
          point: [u * 1000, v * 1000, 100 * u * (1 - u)],
          du,
          dv: [0, 1000, 0],
        };
      },
      edges: [0, 1, 2, 3].map((side) => ({
        authority: `edge-${side}`,
        start: 0,
        end: 1,
        sample: (phase) => {
          const t: number = phase.value;
          const u: number = side === 1 ? 1 : side === 3 ? 0 : t;
          const v: number = side === 0 ? 0 : side === 2 ? 1 : t;
          const pt: [number, number, number] = [u * 1000, v * 1000, 100 * u * (1 - u)];
          return { key: `${u}:${v}`, point: pt };
        },
      })),
    };
    const res = tessellateParametricAtlas64({
      domain: "fine-domain",
      maxVertices: 1024,
      patches: [patch],
    });
    assert.equal(res.counts.vertices, (steps + 1) * (steps + 1));
    assert.equal(res.counts.triangles, 2 * steps * steps);
    // Single pass reads du[0..2] once per vertex (3 * V) instead of twice via .map(Math.abs) + .map(/scale) (6 * V).
    assert.ok(
      duReads <= 3 * res.counts.vertices,
      `expected <= ${3 * res.counts.vertices} du reads, got ${duReads}`,
    );
  });
});
