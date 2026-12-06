import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieCreateEllipticLoftAtlas,
  IAutoMovieMesh,
  IAutoMovieMeshRayCaster,
  IAutoMovieMeshRayHit,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineGeometry } from "../index";

describe("AutoMovieEngineGeometry", (): void => {
  test("elliptic generation publishes representable metre coefficients at the exact stations", (): void => {
    const engine = AutoMovieEngineGeometry;
    const span: IAutoMovieCreateEllipticLoftAtlas.IInput["loft"]["spans"][number] =
      {
        interval: { lowerY: 0, upperY: 1 },
        radiusX: [1, 1, 1, 1],
        radiusZ: [0.5, 0.5, 0.5, 0.5],
        centreX: [0, 0, 0, 0],
        centreZ: [0, 0, 0, 0],
      };
    const loft: IAutoMovieCreateEllipticLoftAtlas.IInput = {
      loft: { spans: [span] },
      topologyDomain: "independent-admission",
      tolerance: 0.01,
      maxCells: 1,
      maxVertices: 1,
    };
    const generated = engine.createEllipticLoftAtlas(loft);
    function rows(result: IAutoMovieCreateEllipticLoftAtlas.IResult): number[] {
      return [0, 12, 24, 36].map((index) => result.geometry.controls[index]!.y);
    }
    assert.deepEqual(rows(generated), [0, 1 / 3, 2 / 3, 1], "basic stations");
    assert.deepEqual(
      [generated.geometry.maxVertices, generated.arcDeviationBound],
      [1, 0.000273],
      "producer-only budget and unit radius",
    );
    function generateBetween(lowerY: number, upperY: number) {
      return engine.createEllipticLoftAtlas({
        ...loft,
        loft: { spans: [{ ...span, interval: { lowerY, upperY } }] },
      });
    }
    const large: number = 1e308;
    const [first, left, right, last] = rows(generateBetween(-large, large));
    assert.deepEqual([first, last], [-large, large], "large authored endpoints");
    assert.equal(
      Math.abs(left! / large + 1 / 3) < 1e-15 &&
        Math.abs(right! / large - 1 / 3) < 1e-15,
      true,
      "bounded convex intermediate rows",
    );
    assert.deepEqual(
      rows(generateBetween(-1e16, 1))[3],
      1,
      "exact endpoint survives cancellation",
    );
    const tiny: number = Number.MIN_VALUE;
    assert.deepEqual(
      engine.createEllipticLoftAtlas({
        ...loft,
        loft: {
          spans: [
            {
              ...span,
              radiusX: [tiny, tiny, tiny, tiny],
              radiusZ: [tiny, tiny, tiny, tiny],
            },
          ],
        },
      }).arcDeviationBound,
      tiny,
      "positive deviation bound survives underflow",
    );
    for (const override of [
      { tolerance: 0 },
      { maxCells: 0 },
      { maxVertices: 0 },
    ])
      assert.equal(
        throwsError(
          () => engine.createEllipticLoftAtlas({ ...loft, ...override }),
          "positive atlas budgets",
        ),
        true,
        "producer policy refusal",
      );
    const invalidSpans: [typeof span, string][] = [
      [{ ...span, interval: { lowerY: 1, upperY: 0 } }, "must be increasing"],
      [{ ...span, radiusX: [1, 0, 1, 1] }, "need positive controls"],
      [
        {
          ...span,
          centreX: [large, large, large, large],
          radiusX: [large, large, large, large],
        },
        "not representable in model metres",
      ],
    ];
    for (const [bad, message] of invalidSpans)
      assert.equal(
        throwsError(
          () =>
            engine.createEllipticLoftAtlas({ ...loft, loft: { spans: [bad] } }),
          message,
        ),
        true,
        "producer coefficient refusal",
      );

    const ids = Array.from({ length: 16 }, (_, index) => index);
    const plane = ids.map((id) => ({ x: id % 4, y: 0, z: Math.floor(id / 4) }));
    const atlas: IAutoMovieBicubicAtlasGeometry = {
      type: "bicubic-atlas",
      topologyDomain: loft.topologyDomain,
      controls: [...plane, ...plane],
      patches: [
        { id: "first", controlIds: ids },
        { id: "independent", controlIds: ids.map((id) => id + 16) },
      ],
      tolerance: 0.01,
      maxCells: 64,
      maxVertices: 1000,
    };
    assert.deepEqual(
      engine.admitBicubicAtlas(atlas).patches,
      [0, 1],
      "ordinary model ordinals",
    );
    assert.equal(
      engine.realizeBicubicAtlas64({ ...atlas, tolerance: tiny }).complete,
      true,
      "subnormal positive model tolerance",
    );
    const starved = engine.realizeBicubicAtlas64({
      ...atlas,
      maxCells: 1,
      maxVertices: 3,
    });
    assert.deepEqual(
      [starved.complete, starved.mesh.indices!.length],
      [false, 3],
      "small model budget is an incomplete result",
    );
    for (const override of [
      { tolerance: 0 },
      { tolerance: 1e307 },
      { maxCells: 0 },
      { maxVertices: 2 },
    ])
      assert.equal(
        throwsError(
          () => engine.admitBicubicAtlas({ ...atlas, ...override }),
          "cell and vertex budgets",
        ),
        true,
        "model global policy refusal",
      );

    const bound: IAutoMovieBicubicAtlasGeometry = {
      ...atlas,
      boundaryAuthorities: [{ id: "edge", controlIds: [0, 1, 2, 3] }],
      boundaryBindings: [
        {
          patch: "first",
          side: 0,
          authority: "edge",
          start: 0,
          end: 1,
          normalFan: "face",
        },
      ],
    };
    const refusals: readonly [IAutoMovieBicubicAtlasGeometry, string][] = [
      [
        {
          ...atlas,
          controls: [{ x: 1e307, y: 0, z: 0 }, ...atlas.controls.slice(1)],
        },
        "controls[0]",
      ],
      [
        {
          ...atlas,
          patches: [
            { id: "first", controlIds: [32, ...ids.slice(1)] },
            atlas.patches[1]!,
          ],
        },
        "patches[0]",
      ],
      [
        {
          ...bound,
          boundaryAuthorities: [{ id: "edge", controlIds: [32, 1, 2, 3] }],
        },
        "invalid canonical boundary authority",
      ],
      [
        {
          ...bound,
          boundaryBindings: [{ ...bound.boundaryBindings![0]!, start: 2 }],
        },
        "invalid canonical boundary binding first:0",
      ],
    ];
    for (const [recipe, diagnostic] of refusals) {
      const admitted = engine.admitBicubicAtlas(recipe);
      assert.deepEqual(
        [admitted.patches, admitted.controls],
        [[1], ids.map((id) => id + 16)],
        "independent original chart and coefficient ordinals",
      );
      assert.equal(
        admitted.diagnostics.some((message) => message.includes(diagnostic)),
        true,
        "localized diagnostic",
      );
      const realized = engine.realizeBicubicAtlas64(recipe);
      assert.deepEqual(
        [
          realized.complete,
          realized.primitiveRanges.map((range) => range.patch),
          realized.mesh.indices!.length,
        ],
        [false, ["independent"], 6],
        "independent patch stays displayable",
      );
    }
    const untrustedFit = engine.admitBicubicAtlas({
      ...atlas,
      sourceFit: {
        maximumResidual: -1,
        qualified: true,
        diagnostics: [],
        unqualifiedPatches: [],
      },
    });
    assert.deepEqual(
      untrustedFit.patches,
      [0, 1],
      "source-fit metadata leaves structural charts",
    );
    assert.equal(
      untrustedFit.diagnostics.some((message) =>
        message.includes("Malformed source-fit"),
      ),
      true,
      "negative fit residual diagnostic",
    );
  });

  test("carries vertex colour by vertex slot through placement, merging and deformation", (): void => {
    const rgb: number[] = [1, 0, 0.5, 0.25, 1, 0, 0, 0.5, 1];
    const coloured: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      indices: [0, 1, 2],
      skin: null,
      colors: rgb.slice(),
    };
    const bare: IAutoMovieMesh = { ...coloured, colors: undefined };

    // A mirror reverses the winding but leaves every vertex slot in place.
    const placed: IAutoMovieMesh = AutoMovieEngineGeometry.transformMesh(coloured, { scale: { x: -2, y: 3, z: 1 } });
    assert.deepEqual(placed.colors, rgb);
    assert.notEqual(placed.colors, coloured.colors);
    assert.deepEqual(placed.indices, [0, 2, 1]);
    assert.equal(AutoMovieEngineGeometry.transformMesh(bare, {}).colors, undefined);

    // Bare members beside a coloured one are white; with no coloured member there are no colours.
    const white: number[] = new Array<number>(9).fill(1);
    assert.deepEqual(
      AutoMovieEngineGeometry.mergeMeshes([bare, coloured, { ...bare, indices: null }]).colors,
      [...white, ...rgb, ...white],
    );
    assert.deepEqual(AutoMovieEngineGeometry.mergeMeshes([coloured, coloured]).colors, [...rgb, ...rgb]);
    assert.equal(AutoMovieEngineGeometry.mergeMeshes([]).colors, undefined);
    assert.equal(AutoMovieEngineGeometry.mergeMeshes([bare]).colors, undefined);

    // Displacement moves geometry only.
    const deformed: IAutoMovieMesh = AutoMovieEngineGeometry.createMeshDeformer([
      {
        center: { x: 0, y: 0, z: 0 },
        radius: { x: 2, y: 2, z: 2 },
        displacement: { x: 0, y: 0, z: 0.1 },
        stretch: { x: 0, y: 0, z: 0 },
      },
    ])(coloured);
    assert.ok(deformed.positions[2]! > 0);
    assert.deepEqual(deformed.colors, rgb);
  });

  test("extrudes a convex profile into its closed centred prism and refuses other profiles", (): void => {
    const square = [
      { x: -1, y: -1 },
      { x: 1, y: -1 },
      { x: 1, y: 1 },
      { x: -1, y: 1 },
    ];
    const prism: IAutoMovieMesh = AutoMovieEngineGeometry.extrudeProfile({ profile: square, depth: 0.5 });
    const z: number[] = prism.positions.filter((_: number, i: number): boolean => i % 3 === 2);
    // Two end quads and four side quads on eight corners.
    assert.deepEqual([prism.positions.length, prism.indices!.length], [8 * 3, 12 * 3]);
    assert.deepEqual([Math.min(...z), Math.max(...z)], [-0.25, 0.25]);
    const topology = AutoMovieEngineGeometry.inspectMeshTopology(prism);
    // 2 m by 2 m by 0.5 m.
    assert.ok(topology.watertight && Math.abs(topology.volume - 2) <= 1e-12);
    assert.deepEqual(AutoMovieEngineGeometry.extrudeProfile({ profile: square, depth: 0.5 }), prism);
    // The same corners in bow-tie order have the same hull.
    const bowTie = [square[0]!, square[2]!, square[1]!, square[3]!];
    assert.deepEqual(AutoMovieEngineGeometry.extrudeProfile({ profile: bowTie, depth: 0.5 }), prism);
    const box = AutoMovieEngineGeometry.tessellate({ type: "box", width: 2, height: 2, depth: 0.2 });
    assert.deepEqual([box.positions.length, box.indices.length], [24 * 3, 12 * 3]);

    for (const depth of [-Infinity, -1, 0])
      assert.throws(() => AutoMovieEngineGeometry.extrudeProfile({ profile: square, depth }), /extrusion depth must be > 0/);
    const line = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }];
    assert.throws(() => AutoMovieEngineGeometry.extrudeProfile({ profile: line, depth: 1 }), /three non-collinear points/);
    const concave = [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 3 },
      { x: 0, y: 3 },
    ];
    for (const profile of [[...square, { x: 0, y: 0 }], concave])
      assert.throws(() => AutoMovieEngineGeometry.extrudeProfile({ profile, depth: 1 }), /convex and contain no interior points/);
  });

  test("emits metric UVs from a polyhedron face and a revolution and none from extrusions, walls and boxes", (): void => {
    const face: IAutoMovieMesh = AutoMovieEngineGeometry.buildPolyhedron([
      [
        { x: 0, y: 0, z: 0 },
        { x: 3, y: 0, z: 0 },
        { x: 3, y: 2, z: 0 },
        { x: 0, y: 2, z: 0 },
      ],
    ]);
    const turned: IAutoMovieMesh = AutoMovieEngineGeometry.revolveProfile({
      profile: [
        { x: 3, y: 0 },
        { x: 3, y: 1 },
      ],
      segments: 8,
    });
    // The face is 3 m long and the ring of radius 3 m runs 6 pi m around.
    for (const [mesh, span] of [
      [face, 3],
      [turned, 6 * Math.PI],
    ] as const) {
      assert.equal(mesh.uvs!.length, (mesh.positions.length / 3) * 2);
      const u: number[] = mesh.uvs!.filter((_: number, i: number): boolean => i % 2 === 0);
      assert.ok(Math.abs(Math.max(...u) - span) <= 1e-9);
    }
    const square = [
      { x: -0.5, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ];
    assert.deepEqual(
      [
        AutoMovieEngineGeometry.extrudeProfile({ profile: square, depth: 1 }).uvs,
        AutoMovieEngineGeometry.buildWall({ width: 1, height: 1, depth: 0.1, openings: [] }).uvs,
        AutoMovieEngineGeometry.tessellateToMesh({ type: "box", width: 1, height: 1, depth: 1 }).uvs,
      ],
      [null, null, null],
    );
  });

  test("measures the one reflex crease of an L prism and the distance to the nearest crease of each kind", (): void => {
    const profile: [number, number][] = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2], [0, 1]];
    const positions: number[] = [];
    const indices: number[] = [];
    const quad = (...corners: number[][]): void => {
      const base: number = positions.length / 3;
      positions.push(...corners.flat());
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    // Side quad i is triangles 2 i (below its diagonal) and 2 i + 1 (above it).
    profile.forEach(([x0, y0]: [number, number], i: number): void => {
      const [x1, y1]: [number, number] = profile[(i + 1) % profile.length]!;
      quad([x0, y0, 0], [x1, y1, 0], [x1, y1, 1], [x0, y0, 1]);
    });
    for (const [x, y] of [[0, 0], [1, 0], [0, 1]] satisfies [number, number][]) {
      quad([x, y, 1], [x + 1, y, 1], [x + 1, y + 1, 1], [x, y + 1, 1]);
      quad([x, y, 0], [x, y + 1, 0], [x + 1, y + 1, 0], [x + 1, y, 0]);
    }
    const measured = AutoMovieEngineGeometry.measureFeatureEdges({ positions, indices, reach: 0.05 });
    const concave = measured.edges.filter((edge): boolean => !edge.convex);
    // Eight rims at each end, five outer vertical corners and the reflex one at (1, 1).
    assert.deepEqual([measured.edges.length, concave.length], [22, 1]);
    assert.ok([concave[0]!.a, concave[0]!.b].every((p): boolean => p.x === 1 && p.y === 1));

    // (1, 1.01, 0.5) lies above the diagonal of side 4 and (2, 0.5, 0.98) above that of side 2.
    const inner = AutoMovieEngineGeometry.featureEdgeDistance({ edges: measured, triangle: 9, point: { x: 1, y: 1.01, z: 0.5 } });
    assert.ok(Math.abs(inner.concave - 0.01) <= 1e-9);
    const outer = AutoMovieEngineGeometry.featureEdgeDistance({ edges: measured, triangle: 5, point: { x: 2, y: 0.5, z: 0.98 } });
    assert.ok(Math.abs(outer.convex - 0.02) <= 1e-9);
    // No reflex crease lies within reach of the outer face.
    assert.equal(outer.concave, 0.05);
    assert.throws(() =>
      AutoMovieEngineGeometry.featureEdgeDistance({ edges: measured, triangle: indices.length, point: { x: 0, y: 0, z: 0 } }),
    );
  });

  test("compiled rays preserve admission and hit order across median splits", (): void => {
    const create = AutoMovieEngineGeometry.createMeshRayCaster;
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    };
    const ray: IAutoMovieMeshRayCaster = create(mesh);
    const origin = [0.2, 0.2, 1] as const;
    const down = [0, 0, -1] as const;
    const travel: number | null = ray.nearest(origin, down, 1, 1);
    const open: IAutoMovieMeshRayHit | null = ray.nearestHit(
      origin,
      down,
      Infinity,
    );
    assert.equal(
      travel !== null &&
        nclose(travel, 1, 1e-15) &&
        open?.triangle === 0 &&
        nclose(open.distance, 1, 1e-15) &&
        ray.blocked(origin, down, 1),
      true,
      "admitted finite and open travel bounds",
    );
    assert.deepEqual(
      ray.nearestHit(origin, down, 2, 0, { excludedTriangles: new Set([0]) }),
      null,
      "origin-face exclusion",
    );
    for (const scale of [Number.MIN_VALUE, Number.MAX_VALUE]) {
      const hit: IAutoMovieMeshRayHit | null = ray.nearestHit(
        [0, 0.25, 0.25],
        [scale, 0, -scale],
        Infinity,
      );
      assert.equal(
        hit?.triangle === 0 && nclose(hit.distance, Math.SQRT2 / 4, 1e-15),
        true,
        "unit travel under extreme finite direction scales",
      );
    }
    mesh.positions.fill(45);
    const copied: number | null = ray.nearest(origin, down, 2);
    assert.equal(
      copied !== null && nclose(copied, 1, 1e-15),
      true,
      "copied geometry",
    );
    const far: number = 1.2e308;
    const invalid: [string, () => unknown, string][] = [
      [
        "zero direction",
        () => ray.nearest(origin, [0, 0, 0], 2),
        "nonzero direction",
      ],
      [
        "out-of-range exclusion",
        () =>
          ray.nearestHit(origin, down, 2, 0, {
            excludedTriangles: new Set([1]),
          }),
        "original triangles",
      ],
      [
        "unrepresentable travel",
        () =>
          create({
            ...mesh,
            positions: [0, 0, far, 1, 0, far, 0, 1, far],
          }).nearestHit([0.2, 0.2, -far], [0, 0, 1], Infinity),
        "overflows for triangle 0",
      ],
    ];
    assert.deepEqual(
      invalid
        .filter(([, attempt, message]) => !throwsError(attempt, message))
        .map(([name]) => name),
      [],
      "invalid ray, mesh and arithmetic cases",
    );

    // The root splits on X. Its right child splits on Y between the two faces
    // spanning the ray origin. Their equal Y centroids retain X order, so the
    // right-first walk tests reverse winding first and forward winding last.
    const stacked: IAutoMovieMesh = { ...mesh, indices: null, positions: [] };
    const placements: readonly (readonly [number, number])[] = [
      [2, 0],
      [1, 0],
      [0, -20],
      [0, -10],
      [3, 10],
      [3, 20],
      [-60, 0],
      [-70, 0],
      [-80, 0],
      [-90, 0],
      [-100, 0],
      [-110, 0],
    ];
    for (const [i, [x, y]] of placements.entries()) {
      const a: readonly number[] = [x - 5, y, 0];
      const b: readonly number[] = [x + 5, y, 0];
      const c: readonly number[] = [x - 5, y + 2, 0];
      stacked.positions.push(...a, ...(i === 0 ? c : b), ...(i === 0 ? b : c));
    }
    const split: IAutoMovieMeshRayCaster = create(stacked);
    const peer: IAutoMovieMeshRayCaster = create(stacked);
    const edge = [0, 0, 0] as const;
    const above = [0, 0, 1] as const;
    const excludeForward = { excludedTriangles: new Set([1]) };
    for (let repeat: number = 0; repeat < 2; ++repeat) {
      const hit: IAutoMovieMeshRayHit | null = split.nearestHit(edge, down, 0);
      assert.equal(
        hit?.triangle === 0 && Object.is(hit.distance, 0),
        true,
        "lowest original ordinal wins and last visit supplies the raw zero",
      );
      assert.equal(
        Object.is(peer.nearest(edge, down, 0, 0, excludeForward), -0),
        true,
        "peer retains the reverse-winding zero after exclusion",
      );
      assert.equal(
        !split.blocked(above, down, 0),
        true,
        "a shorter upper bound misses",
      );
      const inclusive: IAutoMovieMeshRayHit | null = split.nearestHit(
        above,
        down,
        1,
        1,
      );
      assert.equal(
        inclusive?.triangle === 0 && nclose(inclusive.distance, 1, 1e-15),
        true,
        "the tied edge is one metre down at both travel endpoints",
      );
      assert.equal(
        Object.is(split.nearest(edge, down, 0, 0, excludeForward), -0),
        true,
        "the prepared caster also preserves the excluded zero",
      );
    }

    // Looking up an exclusion is a live input. The nested left-branch read must
    // leave the outer read's pending right-subtree visit intact.
    class NestedReadExclusions extends Set<number> {
      override has(ordinal: number): boolean {
        const nested: IAutoMovieMeshRayHit | null = split.nearestHit(
          [-90, 0, 1],
          down,
          1,
          1,
        );
        assert.equal(
          nested?.triangle === 9 && nclose(nested.distance, 1, 1e-15),
          true,
          "nested read reaches the left subtree",
        );
        return super.has(ordinal);
      }
    }
    const nested: IAutoMovieMeshRayHit | null = split.nearestHit(
      edge,
      down,
      0,
      0,
      {
        excludedTriangles: new NestedReadExclusions(),
      },
    );
    assert.equal(
      nested?.triangle === 0 && Object.is(nested.distance, 0),
      true,
      "nested traversal leaves the outer triangle order intact",
    );

    // The median X split puts the unit face before the huge face in the right
    // leaf. The point triangles set the split and cannot intersect this ray.
    const huge: number = 1e155;
    const overflow: IAutoMovieMeshRayCaster = create({
      ...stacked,
      positions: [
        ...[0, 0, 0, huge, 0, 0, 0, huge, 0],
        ...[0, 0, 0, 1, 0, 0, 0, 1, 0],
        ...[-110, -100, -90, 1e156].flatMap((x: number): number[] => [
          x, 0, 0, x, 0, 0, x, 0, 0,
        ]),
      ],
    });
    assert.equal(
      overflow.blocked(origin, down, 1),
      true,
      "blocked exits at the unit face",
    );
    assert.equal(
      throwsError(
        (): boolean =>
          overflow.blocked(origin, down, 1, 0, {
            excludedTriangles: new Set([1]),
          }),
        "overflows for triangle 0",
      ),
      true,
      "excluding the unit face exposes the determinant overflow",
    );
    assert.equal(
      overflow.blocked(origin, down, 1),
      true,
      "blocked repeats after refusal",
    );
  });
});
