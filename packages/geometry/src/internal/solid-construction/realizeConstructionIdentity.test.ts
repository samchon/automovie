import { AutoMovieGeometryViewAxis } from "../../geometry/surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewSection } from "../../geometry/surface/AutoMovieGeometryViewSection";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionFill,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
} from "@automovie/interface";

import { AutoMovieGeometryConstruction } from "../../geometry/construction/AutoMovieGeometryConstruction";

import { AutoMovieGeometryViewLoft } from "../../geometry/loft/AutoMovieGeometryViewLoft";

import { ConstructionChecks } from "../test/engine/construction/ConstructionChecks";
import { ConstructionRead } from "../test/engine/construction/ConstructionRead";
import { ConstructionShapes } from "../test/engine/construction/ConstructionShapes";
import { ConstructionSplitCompose } from "../test/engine/construction/ConstructionSplitCompose";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";
import type { IAutoMovieViewLoft } from "../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";

/**
 * Characterization harness for the construction-realization hot loops: it pins
 * the realized skin, lengths, owners and diagnostics of small
 * constructions that exercise the mesh ledger across faces, periodic grid
 * meshing with trims and domain authorities, accepted and refused fairing
 * regions, datum and anchored fills, and the split/compose skin cut. Internal
 * rewrites of the ledger keys, the grid's authority keys, the fairing scans
 * and the skin emission must reproduce these skins. The arrays are pinned bit
 * for bit, except those of the split, whose cut lies at searched roots.
 */
describe("realizeConstruction identity", (): void => {
  /** The stable byte digest of one flat number array as 64-bit lanes. */
  function digest(flat: readonly number[]): string {
    const hash = createHash("sha256");
    const typed: Float64Array = new Float64Array(flat.length);
    for (let i: number = 0; i < flat.length; ++i) typed[i] = flat[i]!;
    hash.update(Buffer.from(typed.buffer));
    return hash.digest("hex");
  }

  /** The pinned shape of one realization. */
  function identity(
    real: IAutoMovieGeometryRealization.IRealization,
  ): {
    positions: [number, string];
    indices: [number, string];
    coordinates: [number, string];
    owners: string[];
    diagnostics: string;
  } {
    return {
      positions: [real.mesh.positions.length, digest(real.mesh.positions)],
      indices: [real.mesh.indices.length, digest(real.mesh.indices)],
      coordinates: [
        real.mesh.coordinates.length,
        digest(real.mesh.coordinates),
      ],
      owners: real.mesh.owners,
      diagnostics: createHash("sha256")
        .update(JSON.stringify(real.diagnostics))
        .digest("hex"),
    };
  }

  /**
   * A beam of radius 0.03 m with a post of radius 0.015 m merged onto it, the
   * join declared fair at 4 mm. The coarse host grid refuses the fairing
   * region, so the construction pins both the accepted fills and the refusal
   * diagnostics.
   */
  function mergeRoot(): IAutoMovieConstructionJoin {
    const beam: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "beam",
      {
        origin: { x: -0.1, y: 0, z: 0 },
        u: { x: 0, y: 0, z: 1 },
        v: { x: 0, y: 1, z: 0 },
      },
      0.03,
      0.2,
    );
    const post: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "post",
      {
        origin: { x: 0, y: 0, z: 0 },
        u: { x: 0, y: 1, z: 0 },
        v: { x: 1, y: 0, z: 0 },
      },
      0.015,
      0.08,
    );
    const root: IAutoMovieConstructionJoin = ConstructionShapes.join(
      "merge",
      "blend.post",
      beam,
      post,
      {
        partFace: "post",
        hostFace: "beam",
        part: { station: 0.031, phase: Math.PI / 2 },
        host: { station: 0.115, phase: 0.01 },
      },
      {
        part: { type: "chord", value: 0.005 },
        host: { type: "chord", value: 0.005 },
      },
    ) as IAutoMovieConstructionJoin;
    root.fair = 0.004;
    return root;
  }

  /** The middle vertex of a skin, as the datum point of a fill. */
  function middle(
    real: IAutoMovieGeometryRealization.IRealization,
  ): AutoMovieVector3Tuple {
    const at: number = Math.floor(real.mesh.positions.length / 6) * 3;
    return [
      real.mesh.positions[at]!,
      real.mesh.positions[at + 1]!,
      real.mesh.positions[at + 2]!,
    ];
  }

  /** A fill may move vertices but must keep every chart and directed edge. */
  function checkFill(
    probe: IAutoMovieGeometryRealization.IRealization,
    real: IAutoMovieGeometryRealization.IRealization,
  ): void {
    const { coordinates, indices, positions } = real.mesh;
    assert.deepEqual(indices, probe.mesh.indices);
    assert.deepEqual(coordinates, probe.mesh.coordinates);
    const directed: Set<number> = new Set();
    const vertices: number = positions.length / 3;
    for (let i: number = 0; i < indices.length; i += 3)
      for (let k: number = 0; k < 3; ++k) {
        const a: number = indices[i + k]!;
        const b: number = indices[i + (k + 1) % 3]!;
        assert.ok(a >= 0 && a < vertices && a !== b);
        directed.add(a * vertices + b);
      }
    assert.equal(directed.size, indices.length);
  }

  test("merge with fair and fills", (): void => {
    const probe: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "made", root: mergeRoot() },
        { chord: 1e-3 },
      );
    const fills: IAutoMovieConstructionFill[] = [
      {
        anchor: { face: "beam", stationShare: 0.35, phase: 2.2 },
        radius: 0.008,
      },
      { point: middle(probe), radius: 0.008 },
    ];
    const real: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "made", root: mergeRoot(), fills },
        { chord: 1e-3 },
      );
    checkFill(probe, real);
    assert.deepEqual(identity(real), {
      positions: [
        3363,
        "295029dd110555920ed266ff9f182adea7efb0ce37fa0821e300708e113f897d",
      ],
      indices: [
        6156,
        "9f122b3c7fc4167bc96a261b4e00c12fab9f1e7d0348249909abfb154cbd84d1",
      ],
      coordinates: [
        3363,
        "05204d8f8c837b5dbbde29378e7130da3e35af4750dd63db78ae0b5a0c923db4",
      ],
      owners: ["beam", "post", "blend.post"],
      diagnostics:
        "441e6a58d2efaa152e67d996f6a9633d93c8316b62370ef46375a5b9e946c830",
    });
  });

  test("four-part assembly", (): void => {
    const real: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "made", root: ConstructionShapes.assembly(1, "left") },
        { chord: 1e-3 },
      );
    // Each chart recovers its vertex within a billionth of the beam radius.
    assert.deepEqual(
      ConstructionChecks.same(real.mesh, ConstructionRead.surfaces(real), 1e-9 * 0.03, 1e-3),
      [],
    );
    assert.deepEqual(identity(real), {
      positions: [
        6843,
        "caf6eec2fe326d35c8468eff92831a6b748e10253067e1a6ca428bc77d242889",
      ],
      indices: [
        12744,
        "ae0269c86c8fd5426550e56bd879db48f013ad462fdc5b24ef0517a8093a513e",
      ],
      coordinates: [
        6843,
        "9916c28850099fa4bb0a28bc917f60bf3ba9a272335d3430ddca1bc02ce553c6",
      ],
      owners: [
        "beam",
        "post",
        "finger",
        "nail",
        "blend.post",
        "blend.finger",
        "blend.nail",
      ],
      diagnostics:
        "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
    });
  });

  test("continuation of cylinders", (): void => {
    const host: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "trunk",
      ConstructionShapes.DOWN,
      0.02,
      0.1,
    );
    const part: IAutoMovieConstructionNode = ConstructionShapes.cylinder(
      "neck",
      { ...ConstructionShapes.DOWN, origin: { x: 0, y: 0, z: -0.1 } },
      0.015,
      0.06,
    );
    const tree: IAutoMovieConstructionNode = {
      type: "continue",
      name: "join.neck",
      host,
      hostFace: "trunk",
      hostEnd: "top",
      part,
      partFace: "neck",
      partEnd: "bottom",
    };
    const real: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "made", root: tree },
        { chord: 1e-3 },
      );
    assert.deepEqual(identity(real), {
      positions: [
        3264,
        "1766aca068d54d33748b8f53e7284311241749556e0a99d5ccffe5e3b44af284",
      ],
      indices: [
        6144,
        "0775276376bf4edaaf782a938295f6f8e9eae68510b0181ef60369c13914eb4d",
      ],
      coordinates: [
        3264,
        "670fcf9555ef0290db118ce919ebfcaba9e3e8a8f4c34f90e6072c008a1e1a8f",
      ],
      owners: ["trunk", "neck"],
      diagnostics:
        "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
    });
  });

  test("split fan with composed rounding and a fill", (): void => {
    const probe: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        {
          name: "made",
          root: ConstructionSplitCompose.split({
            lean: ConstructionSplitCompose.LEAN,
          }),
        },
        { chord: 1e-3 },
      );
    const real: IAutoMovieGeometryRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        {
          name: "made",
          root: ConstructionSplitCompose.split({
            lean: ConstructionSplitCompose.LEAN,
          }),
          fills: [{ point: middle(probe), radius: 0.004 }],
        },
        { chord: 1e-3 },
      );
    checkFill(probe, real);
    // The cut lies where a residual changes its sign, and that sign holds to the residual's rounding,
    // about 1e-14 mm. Which of the numbers within it a search ends on is not a property of the cut, so
    // each vertex is held to its own surface instead. It is the point of that surface at its chart, so
    // the search moves it along the surface and never off it. Only the change from millimetres to
    // metres is made twice, by a quotient in the mesh and by a product here: one rounding of the
    // quotient, one of 1e-3 and one of the product, each half an epsilon of the coordinate.
    let farthest: number = 0;
    for (let i: number = 0; i < probe.mesh.positions.length; i += 3) {
      const [x, y, z] = probe.mesh.positions.slice(i, i + 3) as AutoMovieVector3Tuple;
      farthest = Math.max(farthest, Math.sqrt(x * x + y * y + z * z));
    }
    assert.deepEqual(
      ConstructionChecks.same(probe.mesh, ConstructionRead.surfaces(probe), 1.5 * Number.EPSILON * farthest, 1e-3),
      [],
    );
    const { indices, owners, diagnostics } = identity(real);
    assert.equal(real.mesh.positions.length, 6444);
    assert.deepEqual({ indices, owners, diagnostics }, {
      indices: [
        12036,
        "236a4eb8595fa7d862c8a301acb3c9dc1bc02dfabeb23f2fd8bdb2efb6f3e52d",
      ],
      owners: ["trunk", "band.f.0", "band.f.1", "f.0", "f.1", "f.2"],
      diagnostics:
        "939870f1c55c5ff6ef0141178be5d64e9a2f4fdcdc76ae95e3253de2d0199704",
    });
    // The fill smooths the skin round its point and nothing else.
    const centre: AutoMovieVector3Tuple = middle(probe);
    let moved: number = 0;
    for (let i: number = 0; i < 6444; i += 3) {
      const [before, after] = [probe, real].map(({ mesh }) => mesh.positions.slice(i, i + 3));
      if (before!.every((value, k) => value === after![k])) continue;
      ++moved;
      assert.ok(Math.sqrt(before!.reduce((sum, value, k) => sum + (value - centre[k]!) * (value - centre[k]!), 0)) <= 0.004);
    }
    assert.ok(moved > 0);
  });

  /** Synthetic periodic barrel part with optional non-uniform declared phases. */
  function syntheticPart(
    name: string,
    zOffsetMm: number,
    radiusMm: number,
    samples: number,
    phases?: number[],
  ): IAutoMovieViewPart {
    const stations: number[] = [0, 25, 50, 75, 100];
    const outline = (tag: string, sign: 1 | -1): IAutoMovieViewPart.IOutline => ({
      knots: stations.map((station: number, i: number) => ({
        site: `${tag}.${i}`,
        station,
        value: sign * (radiusMm + 2 * Math.sin((Math.PI * station) / 100)),
      })),
    });
    const shoulder: IAutoMovieViewPart.IOutline = {
      knots: stations.map((station: number, i: number) => ({
        site: `s.${i}`,
        station,
        value: AutoMovieGeometryViewSection.ELLIPSE,
      })),
    };
    return {
      name,
      axis: AutoMovieGeometryViewAxis.straight([0, 0, zOffsetMm], [1, 0, 0], [0, 1, 0]),
      stations,
      front: { positive: outline("fp", 1), negative: outline("fn", -1) },
      side: { positive: outline("sp", 1), negative: outline("sn", -1) },
      fullness: { kind: "shoulder", shoulder },
      order: 16,
      samples,
      ...(phases === undefined ? {} : { phases }),
    };
  }

  test("grid phase override is bit-identical across declared part phases and banded continuations, but band-less continuations depend on host samples", (): void => {
    const skewed: number[] = Array.from({ length: 48 }, (_: unknown, k: number): number => {
      const t: number = k / 48;
      return 2 * Math.PI * (t + 0.04 * Math.sin(2 * Math.PI * t));
    });
    const hostSkewed: IAutoMovieViewPart = syntheticPart("host", 0, 24, skewed.length, skewed);
    const hostUniform: IAutoMovieViewPart = syntheticPart("host", 0, 24, 32);
    const partUniform: IAutoMovieViewPart = syntheticPart("part", 100, 18, 32);
    const bandedTree: IAutoMovieConstructionNode = {
      type: "continue",
      name: "bridge.part",
      host: { type: "source", name: "host", source: "host" },
      hostFace: "host",
      hostEnd: "top",
      part: { type: "source", name: "part", source: "part" },
      partFace: "part",
      partEnd: "bottom",
      band: { rail: 0.015, count: 24, rows: 4, correspondence: "length" },
    };
    const grid: Map<string, IAutoMovieGeometryRealization.IFaceGrid> = new Map([
      [
        "host",
        {
          phases: 24,
          phaseWindows: [
            { start: 0, end: Math.PI / 3, weight: 2 },
            { start: 2 * Math.PI - Math.PI / 3, end: 2 * Math.PI, weight: 2 },
          ],
        },
      ],
      ["part", { phases: 20 }],
    ]);
    const fromSkewed = AutoMovieGeometryConstruction.realize(
      { name: "banded-skewed", root: bandedTree },
      {
        chord: 1e-3,
        grid,
        sources: new Map([
          ["host", hostSkewed],
          ["part", partUniform],
        ]),
      },
    );
    const fromUniform = AutoMovieGeometryConstruction.realize(
      { name: "banded-uniform", root: bandedTree },
      {
        chord: 1e-3,
        grid,
        sources: new Map([
          ["host", hostUniform],
          ["part", partUniform],
        ]),
      },
    );
    assert.deepEqual(fromSkewed.diagnostics, []);
    assert.deepEqual(identity(fromSkewed), identity(fromUniform));

    // Negative guard: a band-less continuation reads hostChain.samples directly
    // for its shared ring count, so changing host samples alters realized topology.
    const directTree: IAutoMovieConstructionNode = {
      type: "continue",
      name: "direct.part",
      host: { type: "source", name: "host", source: "host" },
      hostFace: "host",
      hostEnd: "top",
      part: { type: "source", name: "part", source: "part" },
      partFace: "part",
      partEnd: "bottom",
    };
    const directA = AutoMovieGeometryConstruction.realize(
      { name: "direct-48", root: directTree },
      {
        chord: 1e-3,
        grid,
        sources: new Map([
          ["host", syntheticPart("host", 0, 24, 48)],
          ["part", partUniform],
        ]),
      },
    );
    const directB = AutoMovieGeometryConstruction.realize(
      { name: "direct-32", root: directTree },
      {
        chord: 1e-3,
        grid,
        sources: new Map([
          ["host", syntheticPart("host", 0, 24, 32)],
          ["part", partUniform],
        ]),
      },
    );
    assert.notDeepEqual(identity(directA), identity(directB));
  });

  test("reuses reference-keyed pre-lofted parts bit-identically with zero re-lofting and misses on replacement", (): void => {
    const base: IAutoMovieViewPart = syntheticPart("tube", 0, 24, 32);
    let frontReads: number = 0;
    const rawFront: IAutoMovieViewPart["front"] = base.front;
    const counted: IAutoMovieViewPart = { ...base };
    Object.defineProperty(counted, "front", {
      enumerable: true,
      get: (): IAutoMovieViewPart["front"] => {
        ++frontReads;
        return rawFront;
      },
    });
    const root: IAutoMovieConstructionNode = {
      type: "source",
      name: "tube",
      source: "tube",
    };
    const preLoft: IAutoMovieViewLoft.IResult =
      AutoMovieGeometryViewLoft.create(counted);
    const readsAfterPreLoft: number = frontReads;
    assert.ok(readsAfterPreLoft > 0);

    const reused = AutoMovieGeometryConstruction.realize(
      { name: "reused", root },
      {
        chord: 1e-3,
        sources: new Map([["tube", counted]]),
        lofts: new Map([[counted, preLoft]]),
      },
    );
    assert.equal(
      frontReads,
      readsAfterPreLoft,
      "pre-lofted part must not invoke AutoMovieGeometryViewLoft.create again",
    );

    const fresh = AutoMovieGeometryConstruction.realize(
      { name: "fresh", root },
      {
        chord: 1e-3,
        sources: new Map([["tube", base]]),
      },
    );
    assert.deepEqual(identity(reused), identity(fresh));

    // Replacing the source part with a distinct object misses the identity-keyed map.
    const replaced: IAutoMovieViewPart = syntheticPart("tube", 0, 30, 32);
    const realizedReplaced = AutoMovieGeometryConstruction.realize(
      { name: "replaced", root },
      {
        chord: 1e-3,
        sources: new Map([["tube", replaced]]),
        lofts: new Map([[counted, preLoft]]),
      },
    );
    assert.notDeepEqual(identity(realizedReplaced), identity(fresh));
  });
});
