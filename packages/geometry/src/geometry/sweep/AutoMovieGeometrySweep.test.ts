import * as AutoMovieGeometrySubdivisionRefinementOperations from "../../operations/AutoMovieGeometrySubdivisionRefinementOperations";
import * as AutoMovieGeometrySurfacePlacementOperations from "../../operations/AutoMovieGeometrySurfacePlacementOperations";
import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import { AutoMovieGeometrySweep } from "./AutoMovieGeometrySweep";
import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSubdivisionParameter,
  IAutoMovieSubdivisionSurface,
  IAutoMovieSurfaceCage,
  IAutoMovieSurfaceConstruction,
  IAutoMovieSurfaceCoordinate,
  IAutoMovieSurfaceCurveRig,
  IAutoMovieSurfaceLocation,
  IAutoMovieSurfaceNetwork,
  IAutoMovieSurfaceRig,
  IAutoMovieSweep,
  IAutoMovieSweepSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sweepBottle } from "../../internal/test/engine/sweepBottle";
import { sweepBranchedBody } from "../../internal/test/engine/sweepBranchedBody";
import {
  sweepBranchedSkeleton,
} from "../../internal/test/engine/sweepBranchedSkeleton";
import { sweepGirthTube } from "../../internal/test/engine/sweepGirthTube";
import { sweepHoledNetwork } from "../../internal/test/engine/sweepHoledNetwork";
import { sweepManifold } from "../../internal/test/engine/sweepManifold";
import { sweepRowPerimeter } from "../../internal/test/engine/sweepRowPerimeter";
import {
  sweepTransitionDeviation,
} from "../../internal/test/engine/sweepTransitionDeviation";
import {
  sweepTransitionTube,
} from "../../internal/test/engine/sweepTransitionTube";
import type { IAutoMovieSurfaceRegistry } from "../surface/IAutoMovieSurfaceRegistry";
import type { IAutoMovieSurfaceSample } from "../surface/IAutoMovieSurfaceSample";
import type { IAutoMovieSweepTransport } from "./IAutoMovieSweepTransport";
import type { IAutoMovieSweepRig } from "./IAutoMovieSweepRig";

type Corner = { s: number; t: number };

describe("AutoMovieGeometrySweep.locateSurfaceVertices", (): void => {
  /**
   * `locateSurfaceVertices` locates every vertex of a subdivided network by
   * patch, patch coordinates and, on a sweep or transition patch, the sweep's
   * domain point, which lies on the sweep near the vertex.
   *
   * Fixtures: the bottle (sweep, heel and base Coons patches) and the tube that
   * changes column count, at the medium tier subdivided twice. Near means within
   * 1 cm: the chart departs 4.6 mm where row spacing changes, against 0.27 m read
   * the wrong way round.
   *
   * Scenarios:
   *
   * 1. Each vertex names its patch; on a sweep or transition patch its sweep, whose
   *    point at the domain point lies within 1 cm, while reading s as u and t as
   *    v puts it over 10 cm away; on a Coons patch no domain point; every patch
   *    is reached.
   * 2. A cage of another network ("not sampled from this network"), a face out of
   *    range, a non-quad corner ("not a quad") and u = 1.5 ("outside 0 to 1") are
   *    refused.
   */
  test("`locateSurfaceVertices` locates every vertex of a subdivided network by patch, patch coordinates and, on a sweep or transition patch, the sweep's domain point, which lies on the sweep near the vertex", (): void => {
    // 1.
    for (const [name, network] of [
      ["bottle", sweepBottle()],
      ["tube", sweepTransitionTube()],
    ] satisfies [string, IAutoMovieSurfaceNetwork][]) {
      const cage: IAutoMovieSurfaceCage =
        AutoMovieGeometrySweep.sampleSurfaceNetwork({ network, tier: "medium" });
      const surface: IAutoMovieSubdivisionSurface =
        AutoMovieGeometrySubdivisionRefinementOperations.subdivideSurface({
          cage: { positions: cage.cage.positions, faces: cage.cage.faces },
          levels: 2,
        });
      const located: IAutoMovieSurfaceLocation[] =
        AutoMovieGeometrySweep.locateSurfaceVertices({
          network,
          cage,
          parameters: surface.parameters,
        });
      const sweeps: Record<string, IAutoMovieSweepSurface> = Object.fromEntries(
        Object.entries(network.sweeps).map(
          ([key, sweep]: [string, IAutoMovieSweep]) => [
            key,
            AutoMovieGeometrySweep.compileSweep(sweep),
          ],
        ),
      );
      function distance(sweep: string, u: number, v: number, at: number): number {
        const p = sweeps[sweep]!.point(u, v);
        const q: ArrayLike<number> = surface.limitPositions;
        return Math.hypot(
          p.x - q[3 * at]!,
          p.y - q[3 * at + 1]!,
          p.z - q[3 * at + 2]!,
        );
      }
      let near: number = 0;
      let swapped: number = 0;
      const reached: Set<string> = new Set();
      located.forEach((l: IAutoMovieSurfaceLocation, v: number): void => {
        const patch: IAutoMovieSurfaceNetwork.IPatch =
          network.patches[l.coordinate.patch]!;
        reached.add(l.name);
        assert.ok(l.name === patch.name &&
            (patch.type === "sweep" || patch.type === "transition"
              ? l.sweep !== null && l.sweep.name === patch.sweep
              : l.sweep === null), `${name} vertex ${v} kind`);
        if (l.sweep === null) return;
        near = Math.max(near, distance(l.sweep.name, l.sweep.u, l.sweep.v, v));
        swapped = Math.max(
          swapped,
          distance(l.sweep.name, l.coordinate.s, l.coordinate.t, v),
        );
      });
      assert.deepEqual(reached.size, network.patches.length, `${name} reached`);
      assert.ok(near <= 0.01, `${name} near ${near}`);
      assert.ok(swapped > 0.1, `${name} swapped ${swapped}`);
    }

    // 2.
    const network: IAutoMovieSurfaceNetwork = sweepTransitionTube();
    const cage: IAutoMovieSurfaceCage = AutoMovieGeometrySweep.sampleSurfaceNetwork(
      { network, tier: "lowest" },
    );
    for (const [label, parameter, other, message] of [
      [
        "another network",
        { face: 0, corner: null, u: 0.5, v: 0.5 },
        sweepBottle(),
        "not sampled from this network",
      ],
      [
        "face out of range",
        { face: cage.cage.faces.length, corner: null, u: 0.5, v: 0.5 },
        network,
        "out of range",
      ],
      ["non-quad", { face: 0, corner: 1, u: 0.5, v: 0.5 }, network, "not a quad"],
      [
        "outside",
        { face: 0, corner: null, u: 1.5, v: 0.5 },
        network,
        "outside 0 to 1",
      ],
    ] satisfies [
      string,
      IAutoMovieSubdivisionParameter,
      IAutoMovieSurfaceNetwork,
      string,
    ][])
      assert.ok(throwsError(
          (): unknown =>
            AutoMovieGeometrySweep.locateSurfaceVertices({
              network: other,
              cage,
              parameters: [parameter],
            }),
          message,
        ), label);
  });
});

describe("AutoMovieGeometrySweep", (): void => {
  /**
   * Prepared offsets and cage layout inputs must publish complete in-range
   * surface addresses. A transition inverse must actually recover its chart
   * coordinate.
   */
  test("prepared offsets and cage layout inputs must publish complete in-range surface addresses", (): void => {
    const sweep = AutoMovieGeometrySweep;
    const points: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    ];
    const frame = AutoMovieGeometrySurfacePlacementOperations.prepareSurfaceFrame(points);
    assert.deepEqual(AutoMovieGeometrySurfacePlacementOperations.placeSurfaceFrame(frame, frame.frame), points, "finite prepared roundtrip");

    type Chart = IAutoMovieSurfaceCage["corners"][number];
    function chart(
      a: readonly [number, number],
      b: readonly [number, number],
      c: readonly [number, number],
      d: readonly [number, number],
    ): Chart {
      function corner([s, t]: readonly [number, number]) {
        return { patch: 0, s, t };
      }
      return [corner(a), corner(b), corner(c), corner(d)];
    }
    const unit = chart([0, 0], [1, 0], [1, 1], [0, 1]);
    const collapsed = chart([0, 0], [0, 0], [0, 0], [0, 0]);
    function cage(
      corners: Chart[],
      grid: boolean = false,
      columns: number = 1,
    ): IAutoMovieSurfaceCage {
      return {
        tier: "lowest",
        cage: {
          positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
          faces: corners.map(() => [0, 1, 2, 3]),
          uvs: [0, 0, 1, 0, 1, 1, 0, 1],
          uvFaces: corners.map(() => [0, 1, 2, 3]),
        },
        targets: [],
        pinned: [],
        limitTargetMask: [],
        corners,
        patches: [
          {
            name: "flat",
            grid,
            columns,
            rows: 1,
            faces: corners.map((_, index) => index),
          },
        ],
        rings: {},
        residual: 0,
      };
    }
    function locate(
      surface: IAutoMovieSurfaceCage,
      s: number,
      t: number,
    ): IAutoMovieSubdivisionParameter {
      return sweep.locateSurfaceCoordinate({
        cage: surface,
        coordinate: { patch: 0, s, t },
      });
    }
    const at: IAutoMovieSubdivisionParameter = {
      face: 0,
      corner: null,
      u: 0.25,
      v: 0.75,
    };
    const located = (
      actual: IAutoMovieSubdivisionParameter,
      expected: IAutoMovieSubdivisionParameter,
    ): boolean =>
      actual.face === expected.face &&
      actual.corner === expected.corner &&
      nclose(actual.u, expected.u, 1e-12) &&
      nclose(actual.v, expected.v, 1e-12);
    assert.ok(located(locate(cage([unit]), 0.25, 0.75), at), "ordinary transition");
    const warped = chart([0, 0], [0.5, 0], [1, 1], [0, 1]);
    assert.ok(located(locate(cage([warped]), 0.21875, 0.75), at), "warped chart inverse");
    assert.ok(located(locate(cage([collapsed, unit]), 0.25, 0.75), { ...at, face: 1 }), "collapsed face does not steal another face");
    for (const invalid of [
      collapsed,
      chart([0, 0], [0.5, 0.5], [1, 1], [0.5, 0.5]),
      chart([0, 0], [1, 1], [0, 1], [1, 0]),
    ])
      assert.ok(throwsError(() => locate(cage([invalid]), 0.5, 0.5), "lies on no face"), "singular or folded candidate has no regular inverse");
    const tiny = 1e-200;
    const thin = chart([0, 0], [tiny, 0], [tiny, tiny], [0, tiny]);
    const found = locate(cage([thin]), tiny / 4, (tiny * 3) / 4);
    assert.ok(found.face === 0 &&
        Math.abs(found.u - 0.25) < 1e-15 &&
        Math.abs(found.v - 0.75) < 1e-15, "representable narrow chart keeps its true coordinates");
    assert.ok(located(locate(cage([unit], true), 1, 1), { face: 0, corner: null, u: 1, v: 1 }), "upper grid boundary has last-face coordinates");
    assert.ok(throwsError(
        () => locate(cage([unit], true, 2), 0.75, 0.25),
        "incomplete regular grid",
      ), "regular grid may not publish a missing face");

    const bottle = sweepBottle();
    const cap = bottle.patches.find((patch) => patch.type === "coons")!;
    const patch = {
      ...cap,
      name: "flat",
      uv: { s: { atZero: 0, atOne: 1 }, t: { atZero: 0, atOne: 1 } },
    };
    const network: IAutoMovieSurfaceNetwork = { ...bottle, patches: [patch] };
    function locateVertices(
      surface: IAutoMovieSurfaceCage,
      parameters: readonly IAutoMovieSubdivisionParameter[],
    ) {
      return sweep.locateSurfaceVertices({ network, cage: surface, parameters });
    }
    assert.deepEqual(locateVertices(cage([unit]), []), [], "empty vertex request");
    assert.deepEqual(locateVertices(cage([unit]), [at]), [{ coordinate: { patch: 0, s: 0.25, t: 0.75 }, name: "flat", sweep: null }], "one genuine chart lookup");
    const badCorners: Chart[] = [
      [unit[0], unit[1], unit[2], { ...unit[3], t: 2 }],
      [unit[0], unit[1], unit[2], { ...unit[3], patch: 1 }],
    ];
    for (const invalid of badCorners)
      assert.ok(throwsError(
          () => locateVertices(cage([invalid]), [at]),
          "invalid chart coordinates",
        ), "out-of-range or cross-patch corners refuse");

    const quad: [number, number, number][] = [
      [0, 0, 0],
      [1, 1, 0],
      [2, 1, 1],
      [3, 0, 1],
    ];
    const writer = sweep.layoutSurfacePatches(network);
    writer.emitFaces(0, [quad], 1, 1);
    function capture() {
      return [
        writer.faces.length,
        writer.uvFaces.length,
        writer.uvs.length,
        writer.corners.length,
        writer.grids[0]!.faces.length,
      ];
    }
    const initial = capture();
    assert.deepEqual(initial, [1, 1, 8, 1, 1], "prepared explicit quad");
    assert.ok(throwsError(
        () => writer.emitFaces(0, [quad, quad.slice(0, 3)], 1, 1),
        "four chart corners",
      ), "reject a later nonquad before appending the first");
    assert.ok(throwsError(
        () =>
          writer.emit(
            0,
            [
              [0, 1],
              [2, 3],
            ],
            2,
            1,
            false,
          ),
        "grid row 0 is incomplete",
      ), "reject a missing regular vertex before UV writes");
    assert.ok(throwsError(
        () =>
          writer.emitFaces(0, [[quad[0]!, quad[1]!, [2, 2, 1], quad[3]!]], 1, 1),
        "chart coordinates in 0 to 1",
      ), "reject out-of-range chart coordinates");
    assert.deepEqual(capture(), initial, "invalid operations release every buffer");
    writer.check();

    const wrap = sweep.layoutSurfacePatches(network);
    wrap.emit(
      0,
      [
        [0, 1, 2],
        [3, 4, 5],
      ],
      3,
      1,
      true,
    );
    wrap.check();
    assert.deepEqual(wrap.faces, [
      [0, 1, 4, 3],
      [1, 2, 5, 4],
      [2, 0, 3, 5],
    ], "wrapped faces in original order");
    assert.ok(wrap.faces[0]![0] === wrap.faces[2]![1] &&
        wrap.uvFaces[0]![0] !== wrap.uvFaces[2]![1], "same geometry with separate UV seam slots");
    const empty = sweep.layoutSurfacePatches(network);
    empty.emitFaces(0, [], 0, 0);
    empty.check();
    assert.deepEqual(empty.grids[0]!.faces, [], "empty explicit patch retained");

    const wide = sweep.layoutSurfacePatches({
      ...network,
      patches: [
        { ...patch, uv: { ...patch.uv, s: { atZero: -1e308, atOne: 1e308 } } },
      ],
    });
    wide.emit(
      0,
      [
        [0, 1, 2],
        [3, 4, 5],
      ],
      2,
      1,
      false,
    );
    assert.deepEqual(wide.uvs, [-1e308, 0, 0, 0, 1e308, 0, -1e308, 1, 0, 1, 1e308, 1], "finite large UV aperture");
  });
});

describe("AutoMovieGeometrySweep.registerSurfaceVertices", (): void => {
  /**
   * `registerSurfaceVertices` binds each sweep dependent once, at finalization,
   * to the final geometric cell of its key, and writes the same point the emitted
   * vertex writes.
   *
   * Fixture: a straight unit tube of one superellipse station (half widths 1 and
   * 2); samples at (u, v) = (0.25, 0.071) whose cells report reaches (right, up,
   * left, down), Infinity meaning unreached.
   *
   * Scenarios:
   *
   * 1. Reaches (Inf, 0.25, 0.25, Inf) and (0.125, Inf, Inf, 0.0625) admitted in
   *    either order: the binding waits for finalization, runs once, sees the per
   *    side minimum (0.125, 0.25, 0.25, 0.0625), and writes exactly the emitted
   *    vertex once the rig is sealed; a later binding, reservation or second
   *    finalization is refused.
   * 2. One reach 0.25 mirrors to its missing partner, (0.25, 0.25, 0, 0); none
   *    reached is all zero; a key never admitted binds null and adds no vertex.
   * 3. A failing binding escapes finalization, runs once and is not retried.
   */
  test("`registerSurfaceVertices` binds each sweep dependent once, at finalization, to the final geometric cell of its key, and writes the same point the emitted vertex writes", (): void => {
    const sweep: IAutoMovieSweep = {
      spine: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
        ],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [
        {
          at: 0,
          section: {
            type: "superellipse",
            right: 1,
            left: 1,
            up: 2,
            down: 2,
            exponents: {
              upperRight: 2,
              upperLeft: 2,
              lowerLeft: 2,
              lowerRight: 2,
            },
          },
        },
      ],
    };
    function start() {
      const rig: IAutoMovieSweepRig = AutoMovieGeometrySweep.rigSweep({
        sweep,
      });
      return {
        rig,
        registry: AutoMovieGeometrySweep.registerSurfaceVertices(
          (): IAutoMovieSweepRig => rig,
        ),
      };
    }
    function admit(
      registry: IAutoMovieSurfaceRegistry,
      key: string,
      cell: [number, number, number, number],
    ): void {
      registry.admit({
        key,
        point: { sweep: "tube", u: 0.25, v: 0.071, cell },
        writer: (): never => {
          throw new Error("a geometric sample must use its resolved writer");
        },
        sweep: null,
        curve: null,
      });
    }
    const reports: [number, number, number, number][] = [
      [Infinity, 0.25, 0.25, Infinity],
      [0.125, Infinity, Infinity, 0.0625],
    ];

    // 1.
    for (const order of [
      [0, 1],
      [1, 0],
    ]) {
      const { rig, registry } = start();
      const seen: (IAutoMovieSurfaceRegistry.ISweep | null)[] = [];
      registry.bindSweep(
        "shared",
        (sample: IAutoMovieSurfaceRegistry.ISweep | null): void =>
          void seen.push(sample),
      );
      for (const side of order) admit(registry, "shared", reports[side]!);
      assert.equal(seen.length, 0, `${order} waits`);
      registry.finalize();
      assert.equal(seen.length, 1, `${order} once`);
      const sample: IAutoMovieSurfaceRegistry.ISweep = seen[0]!;
      assert.deepEqual([...sample.cell], [0.125, 0.25, 0.25, 0.0625], `${order} minimum`);
      rig.seal();
      const emitted: Float64Array = new Float64Array(3);
      const node: Float64Array = new Float64Array(3);
      registry.writers[0]!(emitted);
      sample.write(node, 0);
      assert.deepEqual([...node], [...emitted], `${order} same point`);
      assert.ok(throwsError((): void =>
          registry.bindSweep("late", (): void => undefined),
        ), `${order} late binding`);
      assert.ok(throwsError((): unknown => registry.reserve("late")), `${order} late reservation`);
      assert.ok(throwsError((): void => registry.finalize()), `${order} second finalization`);
    }

    // 2.
    for (const reached of [false, true]) {
      const { registry } = start();
      admit(registry, "one", [
        Infinity,
        reached ? 0.25 : Infinity,
        Infinity,
        Infinity,
      ]);
      const cells: number[][] = [];
      const observed: (IAutoMovieSurfaceRegistry.ISweep | null)[] = [];
      registry.bindSweep(
        "one",
        (sample: IAutoMovieSurfaceRegistry.ISweep | null): void =>
          void cells.push([...sample!.cell]),
      );
      registry.bindSweep(
        "observation",
        (sample: IAutoMovieSurfaceRegistry.ISweep | null): void =>
          void observed.push(sample),
      );
      registry.finalize();
      assert.deepEqual(cells, [
        [reached ? 0.25 : 0, reached ? 0.25 : 0, 0, 0],
      ], `${reached} mirror and zero`);
      assert.deepEqual(observed, [null], `${reached} observation`);
      assert.equal(registry.count(), 1, `${reached} count`);
    }

    // 3.
    const empty: IAutoMovieSurfaceRegistry =
      AutoMovieGeometrySweep.registerSurfaceVertices((): never => {
        throw new Error("no sweep should be requested");
      });
    let calls: number = 0;
    empty.bindSweep("absent", (): never => {
      ++calls;
      throw new Error("requested binding failure");
    });
    assert.ok(throwsError((): void => empty.finalize()), "failure escapes");
    assert.ok(throwsError((): void => empty.finalize()), "no retry");
    assert.equal(calls, 1, "ran once");
  });
});

describe("AutoMovieGeometrySweep.rigSurfaceNetwork", (): void => {
  /**
   * A surface rig's construction snapshot (`construction` sampling of
   * `rigSurfaceNetwork`) observes without changing the posed cage.
   *
   * Fixture: the branched body at the medium tier without volume preservation,
   * posed with the upper arm turned 30 degrees, the forearm 90 and the shin 60;
   * the observed rig samples 16 stations and lines and 8 features and curves.
   *
   * Scenarios:
   *
   * 1. The observed and plain rigs write identical controls and targets.
   * 2. The pose moves some target by more than 0.05 m.
   * 3. The observed construction keeps its rest coordinates after the pose.
   * 4. The left arm sweep alone (4 rows, 8 medium columns), posed with the arm bent,
   *    preserving volume: the observed and plain rigs write identical cages; the
   *    volume correction is active (targets differ from the unpreserved rig's by
   *    more than 1e-5); the arm moves by more than 0.05 m; the construction stays
   *    at rest.
   */
  test("a surface rig's construction snapshot (`construction` sampling of `rigSurfaceNetwork`) observes without changing the posed cage", (): void => {
    const network: IAutoMovieSurfaceNetwork = sweepBranchedBody();
    const skeleton: ReturnType<typeof sweepBranchedSkeleton> =
      sweepBranchedSkeleton();
    const posed: IAutoMovieResolvedBone[] = skeleton.pose({
      sideLeftInner: {
        x: 0,
        y: 0,
        z: Math.sin(Math.PI / 12),
        w: Math.cos(Math.PI / 12),
      },
      sideLeftOuter: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      forkLeftOuter: { x: 0.5, y: 0, z: 0, w: Math.sqrt(3) / 2 },
    });
    function rig(observe: boolean): IAutoMovieSurfaceRig {
      return AutoMovieGeometrySweep.rigSurfaceNetwork({
        network,
        tier: "medium",
        bindings: skeleton.bindings,
        rest: skeleton.rest,
        ...(observe
          ? { construction: { station: 16, line: 16, feature: 8, curve: 8 } }
          : {}),
      });
    }
    const plain: IAutoMovieSurfaceRig = rig(false);
    const watched: IAutoMovieSurfaceRig = rig(true);
    function points(): number[] {
      return watched.construction.flatMap(
        (entry: IAutoMovieSurfaceConstruction): number[] => entry.points,
      );
    }
    const rest: number[] = points();
    function pose(r: IAutoMovieSurfaceRig): [Float64Array, Float64Array] {
      const positions: Float64Array = new Float64Array(
        plain.cage.cage.positions.length,
      );
      const targets: Float64Array = new Float64Array(positions.length);
      r.pose(posed, positions, targets);
      return [positions, targets];
    }
    const [p0, t0] = pose(plain);
    const [p1, t1] = pose(watched);

    // 1.
    assert.deepEqual([...p1], [...p0], "controls");
    assert.deepEqual([...t1], [...t0], "targets");

    // 2.
    assert.ok(t0.some(
        (v: number, i: number): boolean =>
          Math.abs(v - plain.cage.targets[i]!) > 0.05,
      ), "moved");

    // 3.
    assert.deepEqual(points(), rest, "rest snapshot");

    // 4.
    const count: IAutoMovieSurfaceNetwork.ICounts = {
      lowest: 4,
      low: 4,
      medium: 4,
      high: 4,
    };
    const arm: Parameters<typeof AutoMovieGeometrySweep.rigSurfaceNetwork>[0] = {
      network: {
        sweeps: { arm: network.sweeps.sideLeft! },
        patches: [
          {
            type: "sweep",
            name: "arm",
            sweep: "arm",
            u: { start: 0, end: 1 },
            v: { start: 0, end: 1 },
            rows: count,
            columns: { ...count, medium: 8 },
          },
        ],
      },
      tier: "medium",
      rest: skeleton.rest,
      bindings: { sweeps: { arm: skeleton.bindings.sweeps.sideLeft! } },
    };
    const bent: IAutoMovieResolvedBone[] = skeleton.pose({
      sideLeftInner: {
        x: 0,
        y: 0,
        z: Math.sin(Math.PI / 12),
        w: Math.cos(Math.PI / 12),
      },
      sideLeftOuter: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    });
    const settled: IAutoMovieSurfaceRig = AutoMovieGeometrySweep.rigSurfaceNetwork({
      ...arm,
      volumeDeviation: 1e-6,
    });
    const observed: IAutoMovieSurfaceRig = AutoMovieGeometrySweep.rigSurfaceNetwork(
      {
        ...arm,
        volumeDeviation: 1e-6,
        construction: { station: 16, line: 16, feature: 8, curve: 8 },
      },
    );
    const free: IAutoMovieSurfaceRig = AutoMovieGeometrySweep.rigSurfaceNetwork(arm);
    const armRest: number[] = observed.construction.flatMap(
      (e: IAutoMovieSurfaceConstruction): number[] => e.points,
    );
    function write(r: IAutoMovieSurfaceRig): [Float64Array, Float64Array] {
      const p: Float64Array = new Float64Array(
        settled.cage.cage.positions.length,
      );
      const t: Float64Array = new Float64Array(p.length);
      r.pose(bent, p, t);
      return [p, t];
    }
    const [sp, st] = write(settled);
    const [op, ot] = write(observed);
    const [, ft] = write(free);
    assert.deepEqual([[...op], [...ot]], [[...sp], [...st]], "arm cage");
    assert.ok(st.some((v: number, i: number): boolean => Math.abs(v - ft[i]!) > 1e-5), "volume active");
    assert.ok(st.some(
        (v: number, i: number): boolean =>
          Math.abs(v - settled.cage.targets[i]!) > 0.05,
      ), "arm moved");
    assert.deepEqual(observed.construction.flatMap(
        (e: IAutoMovieSurfaceConstruction): number[] => e.points,
      ), armRest, "arm construction at rest");
  });

  /**
   * A surface rig's per-pose update (`rigSurfaceNetwork`) writes the cage that
   * sampling the posed network (`poseSurfaceNetwork`, then
   * `sampleSurfaceNetwork`) gives.
   *
   * Fixture: the branched body on its skeleton, posed with the mast leaning 15
   * degrees, the inner bone of a side raised 30 and the outer bent 90, those of a
   * fork -40 and 60, and the jib turned 20.
   *
   * Scenarios:
   *
   * 1. At the lowest and high tiers the rig's targets and controls equal the posed
   *    network's sample within 1e-9 m, and the pose moves the targets by more
   *    than 0.2 m.
   */
  test("a surface rig's per-pose update (`rigSurfaceNetwork`) writes the cage that sampling the posed network (`poseSurfaceNetwork`, then `sampleSurfaceNetwork`) gives", (): void => {
    function turn(
      x: number,
      y: number,
      z: number,
      degrees: number,
    ): IAutoMovieQuaternion {
      const half: number = (degrees * Math.PI) / 360;
      return {
        x: x * Math.sin(half),
        y: y * Math.sin(half),
        z: z * Math.sin(half),
        w: Math.cos(half),
      };
    }
    function largest(a: ArrayLike<number>, b: ArrayLike<number>): number {
      let worst: number = 0;
      for (let i: number = 0; i < a.length; ++i)
        worst = Math.max(worst, Math.abs(a[i]! - b[i]!));
      return worst;
    }
    const network: IAutoMovieSurfaceNetwork = sweepBranchedBody();
    const skeleton: ReturnType<typeof sweepBranchedSkeleton> =
      sweepBranchedSkeleton();
    const posed: IAutoMovieResolvedBone[] = skeleton.pose({
      mast: turn(1, 0, 0, 15),
      sideLeftInner: turn(0, 0, 1, 30),
      sideLeftOuter: turn(0, 0, 1, 90),
      forkLeftInner: turn(1, 0, 0, -40),
      forkLeftOuter: turn(1, 0, 0, 60),
      jib: turn(0, 1, 0, 20),
    });
    for (const tier of ["lowest", "high"]) {
      const rig: IAutoMovieSurfaceRig = AutoMovieGeometrySweep.rigSurfaceNetwork({
        network,
        tier,
        bindings: skeleton.bindings,
        rest: skeleton.rest,
      });
      const positions: Float64Array = new Float64Array(
        rig.cage.cage.positions.length,
      );
      const targets: Float64Array = new Float64Array(positions.length);
      rig.pose(posed, positions, targets);
      const bent = AutoMovieGeometrySweep.poseSurfaceNetwork({
        network,
        bindings: skeleton.bindings,
        rest: skeleton.rest,
        posed,
      });
      assert.ok(bent.success);
      assert.deepEqual(rig.findings, []);
      const sampled: IAutoMovieSurfaceCage =
        AutoMovieGeometrySweep.sampleSurfaceNetwork({ network: bent.value, tier });
      assert.ok(largest(targets, sampled.targets) <= 1e-9, `${tier} targets`);
      assert.ok(largest(positions, sampled.cage.positions) <= 1e-9, `${tier} controls`);
      assert.ok(largest(targets, rig.cage.targets) > 0.2, `${tier} moved`);
    }
  });
});

describe("AutoMovieGeometrySweep.mapSurfaceTier", (): void => {
  /**
   * `mapSurfaceTier` carries a point bound to one tier's cage to another tier
   * through its surface coordinate (patch, s, t), and `locateSurfaceCoordinate`
   * admits such a coordinate.
   *
   * Fixture: the branched body's four tiers; 60 points spread over faces strictly
   * inside them (local coordinates in [0.02, 0.98]).
   *
   * Scenarios:
   *
   * 1. For every ordered pair of tiers, each point maps there and back to its own
   *    face within 1e-12, both maps reporting the same coordinate within 1e-15.
   * 2. A same-tier map is the identity, and a face's corner (1, 1) maps to its
   *    published corner coordinate.
   * 3. Tiers of different networks, a face out of range, u = 1.5, t = -0.1 and a
   *    patch the cage lacks are refused by their own diagnostics.
   */
  test("`mapSurfaceTier` carries a point bound to one tier's cage to another tier through its surface coordinate (patch, s, t), and `locateSurfaceCoordinate` admits such a coordinate", (): void => {
    const tiers: string[] = ["lowest", "low", "medium", "high"];
    const cages: IAutoMovieSurfaceCage[] = tiers.map(
      (tier: string) =>
        AutoMovieGeometrySweep.sampleSurfaceNetwork({
          network: sweepBranchedBody(),
          tier,
        }),
    );
    function points(
      cage: IAutoMovieSurfaceCage,
    ): IAutoMovieSubdivisionParameter[] {
      return Array.from({ length: 60 }, (_: unknown, k: number) => ({
        face: Math.floor(((k * 0.6180339887) % 1) * cage.cage.faces.length),
        corner: null,
        u: 0.02 + 0.96 * ((k * 0.7548776662) % 1),
        v: 0.02 + 0.96 * ((k * 0.569840291) % 1),
      }));
    }
    function same(
      a: IAutoMovieSurfaceCoordinate,
      b: IAutoMovieSurfaceCoordinate,
    ): boolean {
      return (
        a.patch === b.patch &&
        Math.abs(a.s - b.s) <= 1e-15 &&
        Math.abs(a.t - b.t) <= 1e-15
      );
    }
    function home(
      a: IAutoMovieSubdivisionParameter,
      b: IAutoMovieSubdivisionParameter,
    ): boolean {
      return (
        a.face === b.face &&
        Math.abs(a.u - b.u) <= 1e-12 &&
        Math.abs(a.v - b.v) <= 1e-12
      );
    }

    // 1.
    cages.forEach((from: IAutoMovieSurfaceCage, a: number): void =>
      cages.forEach((to: IAutoMovieSurfaceCage, b: number): void =>
        assert.ok(points(from).every((at: IAutoMovieSubdivisionParameter): boolean => {
            const there = AutoMovieGeometrySweep.mapSurfaceTier({ from, to, at });
            const back = AutoMovieGeometrySweep.mapSurfaceTier({
              from: to,
              to: from,
              at: there.at,
            });
            return home(back.at, at) && same(there.coordinate, back.coordinate);
          }), `${tiers[a]} to ${tiers[b]}`),
      ),
    );

    // 2.
    const medium: IAutoMovieSurfaceCage = cages[2]!;
    assert.ok(points(medium).every((at: IAutoMovieSubdivisionParameter): boolean => {
        const corner = AutoMovieGeometrySweep.mapSurfaceTier({
          from: medium,
          to: medium,
          at: { face: at.face, corner: null, u: 1, v: 1 },
        });
        return (
          home(
            AutoMovieGeometrySweep.mapSurfaceTier({ from: medium, to: medium, at })
              .at,
            at,
          ) && same(corner.coordinate, medium.corners[at.face]![2]!)
        );
      }), "identity and corners");

    // 3.
    const bottle: IAutoMovieSurfaceCage =
      AutoMovieGeometrySweep.sampleSurfaceNetwork({
        network: sweepBottle(),
        tier: "medium",
      });
    for (const [label, run, message] of [
      [
        "different networks",
        (): unknown =>
          AutoMovieGeometrySweep.mapSurfaceTier({
            from: medium,
            to: bottle,
            at: { face: 0, corner: null, u: 0.5, v: 0.5 },
          }),
        "tiers must come from the same network",
      ],
      [
        "face out of range",
        (): unknown =>
          AutoMovieGeometrySweep.mapSurfaceTier({
            from: medium,
            to: cages[0]!,
            at: { face: medium.cage.faces.length, corner: null, u: 0.5, v: 0.5 },
          }),
        "is out of range",
      ],
      [
        "outside the face",
        (): unknown =>
          AutoMovieGeometrySweep.mapSurfaceTier({
            from: medium,
            to: cages[0]!,
            at: { face: 0, corner: null, u: 1.5, v: 0.5 },
          }),
        "face coordinates must lie in 0 to 1",
      ],
      [
        "outside the patch",
        (): unknown =>
          AutoMovieGeometrySweep.locateSurfaceCoordinate({
            cage: medium,
            coordinate: { patch: 0, s: 0.5, t: -0.1 },
          }),
        "surface coordinate s and t must lie in 0 to 1",
      ],
      [
        "missing patch",
        (): unknown =>
          AutoMovieGeometrySweep.locateSurfaceCoordinate({
            cage: medium,
            coordinate: { patch: medium.patches.length, s: 0.5, t: 0.5 },
          }),
        "which the cage lacks",
      ],
    ] satisfies [string, () => unknown, string][])
      assert.ok(throwsError(run, message), label);
  });
});

describe("AutoMovieGeometrySweep.compileSweep", (): void => {
  /**
   * A ring that declares a perimeter holds the subdivided limit surface's
   * perimeter along it, to 0.5 mm, at 8, 12 and 16 columns (lowest, low and
   * medium tiers).
   *
   * Tube: swelling to its middle; the perimeter of a section is measured by the
   * 4096-segment polyline of the compiled sweep.
   *
   * Scenarios:
   *
   * 1. An elliptic section (exponent 2) with its middle ring declaring the sweep's
   *    own perimeter holds it at all three tiers.
   * 2. A rounded-rectangle section (exponent 4) does the same.
   * 3. Rings at u 0.375, 0.5 and 0.625 declaring 3 percent more, the same and 2
   *    percent less than the sweep's own perimeters, a row apart at the medium
   *    tier, all hold together.
   */
  test("a ring that declares a perimeter holds the subdivided limit surface's perimeter along it, to 0.5 mm, at 8, 12 and 16 columns (lowest, low and medium tiers)", (): void => {
    const held: number = 0.0005;
    function section(sweep: IAutoMovieSweepSurface, u: number): number {
      let length: number = 0;
      for (let k: number = 0; k < 4096; ++k) {
        const a: IAutoMovieVector3 = sweep.point(u, k / 4096);
        const b: IAutoMovieVector3 = sweep.point(u, (k + 1) / 4096);
        length += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      }
      return length;
    }
    const tiers: string[] = ["lowest", "low", "medium"];
    for (const exponent of [2, 4]) {
      const sweep: IAutoMovieSweepSurface = AutoMovieGeometrySweep.compileSweep(
        sweepGirthTube({ exponent }).sweeps.tube!,
      );
      const perimeter: number = section(sweep, 0.5);
      for (const tier of tiers)
        assert.ok(Math.abs(
            sweepRowPerimeter(
              sweepGirthTube({ exponent, perimeter }),
              tier,
              [0.5],
            )[0]! - perimeter,
          ) <= held, `exponent ${exponent} ${tier}`);
    }
    const sweep: IAutoMovieSweepSurface = AutoMovieGeometrySweep.compileSweep(
      sweepGirthTube({ exponent: 2 }).sweeps.tube!,
    );
    const declared: [number, number][] = [
      [0.375, 1.03 * section(sweep, 0.375)],
      [0.5, section(sweep, 0.5)],
      [0.625, 0.98 * section(sweep, 0.625)],
    ];
    const network: IAutoMovieSurfaceNetwork = sweepGirthTube({
      exponent: 2,
      perimeter: declared[1]![1],
      beside: [declared[0]![1], declared[2]![1]],
    });
    const measured: number[] = sweepRowPerimeter(
      network,
      "medium",
      declared.map(([u]: [number, number]): number => u),
    );
    declared.forEach(([, perimeter]: [number, number], k: number): void => {
      assert.ok(Math.abs(measured[k]! - perimeter) <= held, `coupled ${k}`);
    });
  });

  /**
   * Without a declared perimeter the subdivided limit falls short of a ring's
   * girth, and `sampleSurfaceNetwork` draws and names a ring that cannot hold its
   * perimeter.
   *
   * Fixture: the elliptic girth tube (exponent 2); its middle ring's section
   * perimeter is the 4096-segment polyline of the compiled sweep at u = 0.5.
   *
   * Scenarios:
   *
   * 1. Without a perimeter, the medium-tier limit's perimeter at u = 0.5 falls more
   *    than 2 mm short of the section's.
   * 2. A perimeter of -1 ("positive and finite"), one on a ring of three edges
   *    that does not run once round ("once round one sweep at one u"), on the open end's ring and
   *    beside a count-changing band's corners ("not a regular interior vertex"),
   *    and a second perimeter at one u ("share one u") each leave a cage at the
   *    medium tier, with one finding at the ring that lacks its perimeter.
   * 3. A ring without a perimeter beside a held one at the same u changes nothing.
   */
  test("without a declared perimeter the subdivided limit falls short of a ring's girth, and `sampleSurfaceNetwork` draws and names a ring that cannot hold its perimeter", (): void => {
    const sweep: IAutoMovieSweepSurface = AutoMovieGeometrySweep.compileSweep(
      sweepGirthTube({ exponent: 2 }).sweeps.tube!,
    );
    let perimeter: number = 0;
    for (let k: number = 0; k < 4096; ++k) {
      const a: IAutoMovieVector3 = sweep.point(0.5, k / 4096);
      const b: IAutoMovieVector3 = sweep.point(0.5, (k + 1) / 4096);
      perimeter += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    }

    // 1.
    assert.ok(perimeter -
        sweepRowPerimeter(sweepGirthTube({ exponent: 2 }), "medium", [0.5])[0]! >
        0.002, "free girth falls short");

    // 2.
    const tube: IAutoMovieSurfaceNetwork = sweepGirthTube({
      exponent: 2,
      perimeter,
    });
    function girth(
      change: (
        ring: IAutoMovieSurfaceNetwork.IRing,
      ) => IAutoMovieSurfaceNetwork.IRing,
    ): IAutoMovieSurfaceNetwork {
      return {
        ...tube,
        rings: tube.rings!.map((ring: IAutoMovieSurfaceNetwork.IRing) =>
          ring.name === "girth" ? change(ring) : ring,
        ),
      };
    }
    function bare(
      ring: IAutoMovieSurfaceNetwork.IRing,
    ): IAutoMovieSurfaceNetwork.IRing {
      return { name: ring.name, edges: ring.edges };
    }
    function edge(
      from: number,
      to: number,
      n: number,
    ): IAutoMovieSurfaceNetwork.IRing["edges"][number] {
      return {
        type: "sweep",
        sweep: "tube",
        from: { u: 0.5, v: from },
        to: { u: 0.5, v: to },
        segments: { lowest: n, low: (3 * n) / 2, medium: 2 * n, high: 2 * n },
      };
    }
    const banded: IAutoMovieSurfaceNetwork = sweepTransitionTube();
    for (const [label, network, message, name] of [
      [
        "not positive",
        girth((ring) => ({ ...ring, hold: { type: "perimeter", perimeter: -1 } })),
        "perimeter must be positive",
        "girth",
      ],
      [
        "not once round",
        {
          ...tube,
          rings: [
            ...tube.rings!.filter(
              (ring: IAutoMovieSurfaceNetwork.IRing): boolean =>
                ring.name !== "girth",
            ),
            {
              name: "girth",
              hold: { type: "perimeter", perimeter },
              edges: [edge(0, 0.5, 4), edge(0.5, 1, 4), edge(1, 0, 8)],
            },
          ],
        },
        "once round one sweep at one u",
        "girth",
      ],
      [
        "open end",
        {
          ...tube,
          rings: tube.rings!.map((ring: IAutoMovieSurfaceNetwork.IRing) =>
            ring.name === "start"
              ? { ...ring, hold: { type: "perimeter" as const, perimeter } }
              : ring.name === "girth"
                ? bare(ring)
                : ring,
          ),
        },
        "not a regular interior vertex",
        "start",
      ],
      [
        "band corners",
        {
          ...banded,
          rings: [
            ...banded.rings!,
            {
              name: "band",
              hold: { type: "perimeter", perimeter },
              edges: [
                {
                  type: "sweep",
                  sweep: "tube",
                  from: { u: 0.36, v: 0 },
                  to: { u: 0.36, v: 1 },
                  segments: { lowest: 8, low: 16, medium: 16, high: 32 },
                },
              ],
            },
          ],
        },
        "not a regular interior vertex",
        "band",
      ],
      [
        "two at one u",
        {
          ...tube,
          rings: [
            ...tube.rings!,
            {
              ...tube.rings!.find((ring: IAutoMovieSurfaceNetwork.IRing): boolean => ring.name === "girth")!,
              name: "again",
              hold: { type: "perimeter", perimeter: 1.1 * perimeter },
            },
          ],
        },
        "share one u",
        "again",
      ],
    ] satisfies [string, IAutoMovieSurfaceNetwork, string, string][]) {
      const { cage, findings }: IAutoMovieSurfaceCage =
        AutoMovieGeometrySweep.sampleSurfaceNetwork({ network, tier: "medium" });
      assert.ok(cage.positions.length > 0, label);
      assert.deepEqual(findings?.map((f) => f.path), [`network.rings.${name}.hold.perimeter`], label);
      assert.ok(findings![0]!.reason.includes(message), `${label}: ${findings![0]!.reason}`);
    }

    // 3.
    const held: IAutoMovieSurfaceCage = AutoMovieGeometrySweep.sampleSurfaceNetwork({ network: tube, tier: "medium" });
    const doubled: IAutoMovieSurfaceCage = AutoMovieGeometrySweep.sampleSurfaceNetwork({
      network: { ...tube, rings: [...tube.rings!, { ...bare(tube.rings!.find((ring) => ring.name === "girth")!), name: "again" }] },
      tier: "medium",
    });
    assert.equal(held.findings, undefined);
    assert.equal(doubled.findings, undefined);
    assert.deepEqual(doubled.cage, held.cage);
  });
});

describe("AutoMovieGeometrySweep.locateSweepPoint", (): void => {
  /**
   * `locateSweepPoint` inverts a swept surface point to its parameters and
   * offset, and admits only direction-corresponded sweeps.
   *
   * Sweep: a spine from (0,0,0) to (0,2,0) with the normal +Z and two stations of
   * the ellipse of half-widths 2 and 1 (exponents 2).
   *
   * Scenarios:
   *
   * 1. With `correspondence: "parameter"`, a surface point is refused: it cannot be
   *    inverted as a polar direction.
   * 2. With the default direction correspondence, and with it stated, the points at
   *    u in 0, 0.37, 1 and v in 0.13, 0.61 locate back to those u and v within
   *    1e-8 and offset 0.
   * 3. A 0.1 by 0.06 m ellipse up a 0.5 m vertical spine, and an S-bent rising spine
   *    with level stations under the fixed orientation (0.09 / 0.08 by 0.07,
   *    exponents 2.5): points on the surface and 10 mm outside or inside, at five
   *    (u, v), recover u, v and the offset within 1e-6, the planes level though
   *    the spine bends.
   * 4. A point above the straight spine's end takes u = 1; one at the end, u = 1.
   */
  test("`locateSweepPoint` inverts a swept surface point to its parameters and offset, and admits only direction-corresponded sweeps", (): void => {
    const sweep: IAutoMovieSweep.IBase & {
      stations: IAutoMovieSweep.IStation[];
    } = {
      spine: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 2, z: 0 },
        ],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [0, 1].map(
        (at: number): IAutoMovieSweep.IStation => ({
          at,
          section: {
            type: "superellipse",
            right: 2,
            up: 1,
            left: 2,
            down: 1,
            exponents: {
              upperRight: 2,
              upperLeft: 2,
              lowerLeft: 2,
              lowerRight: 2,
            },
          },
        }),
      ),
    };
    const parameter: IAutoMovieSweepSurface = AutoMovieGeometrySweep.compileSweep({
      ...sweep,
      correspondence: "parameter",
    });
    assert.ok(throwsError(
        () =>
          AutoMovieGeometrySweep.locateSweepPoint({
            separation: 0.001,
            surface: parameter,
            point: parameter.point(0.37, 0.13),
          }),
        ["direction correspondence"],
      ), "parameter correspondence");
    const direction: IAutoMovieSweep = { ...sweep, correspondence: "direction" };
    for (const input of [sweep, direction]) {
      const surface: IAutoMovieSweepSurface =
        AutoMovieGeometrySweep.compileSweep(input);
      for (const u of [0, 0.37, 1])
        for (const v of [0.13, 0.61]) {
          const found = AutoMovieGeometrySweep.locateSweepPoint({
            separation: 0.001,
            surface,
            point: surface.point(u, v),
          });
          assert.ok(nclose(found.u, u, 1e-8), `u ${u}/${v}`);
          assert.ok(nclose(found.v, v, 1e-8), `v ${u}/${v}`);
          assert.ok(nclose(found.offset, 0, 1e-8), `offset ${u}/${v}`);
        }
    }

    // 3.
    function ellipse(
      right: number,
      up: number,
      left: number,
      exponent: number,
    ): IAutoMovieSweep.IStation["section"] {
      return {
        type: "superellipse",
        right,
        up,
        left,
        down: up,
        exponents: {
          upperRight: exponent,
          upperLeft: exponent,
          lowerLeft: exponent,
          lowerRight: exponent,
        },
      };
    }
    const straight: IAutoMovieSweepSurface = AutoMovieGeometrySweep.compileSweep({
      spine: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0.5, z: 0 },
        ],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [0, 1].map(
        (at: number): IAutoMovieSweep.IStation => ({
          at,
          section: ellipse(0.1, 0.06, 0.1, 2),
        }),
      ),
    });
    const snake: IAutoMovieSweepSurface = AutoMovieGeometrySweep.compileSweep({
      spine: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0.15, z: 0.04 },
          { x: 0, y: 0.3, z: -0.03 },
          { x: 0, y: 0.45, z: 0 },
        ],
        normal: { x: 0, y: 0, z: 1 },
      },
      orientation: "fixed",
      stations: [0, 1 / 3, 2 / 3, 1].map(
        (at: number): IAutoMovieSweep.IStation => ({
          at,
          rotation: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 },
          section: ellipse(0.09, 0.07, 0.08, 2.5),
        }),
      ),
    });
    for (const [label, surface] of [
      ["straight", straight],
      ["snake", snake],
    ] satisfies [string, IAutoMovieSweepSurface][])
      for (const [u, v] of [
        [0.1, 0],
        [0.37, 0.15],
        [0.5, 0.4],
        [0.71, 0.66],
        [0.9, 0.93],
      ] satisfies [number, number][])
        for (const along of [0, 0.01, -0.01]) {
          const p = surface.point(u, v);
          const f = surface.frame(u);
          const angle: number = 2 * Math.PI * v;
          const c: number = Math.cos(angle);
          const s: number = Math.sin(angle);
          const found = AutoMovieGeometrySweep.locateSweepPoint({
            separation: 0.001,
            surface,
            point: {
              x: p.x + along * (c * f.x.x + s * f.y.x),
              y: p.y + along * (c * f.x.y + s * f.y.y),
              z: p.z + along * (c * f.x.z + s * f.y.z),
            },
          });
          const dv: number = Math.abs(found.v - v);
          assert.ok(nclose(found.u, u, 1e-6) &&
              Math.min(dv, 1 - dv) < 1e-6 &&
              nclose(found.offset, along, 1e-6), `${label} ${u}/${v}/${along}`);
        }

    // 4.
    assert.equal(AutoMovieGeometrySweep.locateSweepPoint({
        separation: 0.001,
        surface: straight,
        point: { x: 0.02, y: 0.6, z: 0.03 },
      }).u, 1, "beyond the end");
    assert.ok(nclose(
        AutoMovieGeometrySweep.locateSweepPoint({
          separation: 0.001,
          surface: straight,
          point: { x: 0.02, y: 0.5, z: 0.03 },
        }).u,
        1,
        1e-9,
      ), "at the end");
  });
});

describe("AutoMovieGeometrySweep.sampleSurfaceNetwork", (): void => {
  /**
   * `sampleSurfaceNetwork` samples a surface network into a cage that is a closed
   * 2-manifold except at its declared rings, at every tier.
   *
   * Scenarios:
   *
   * 1. The bottle (Coons heel band, curve sides), the holed network and the branched
   *    body, at the lowest, low, medium and high tiers: every directed edge
   *    appears once, every edge borders one or two faces, the one-face edges are
   *    exactly the declared rings, and every vertex's faces form one fan.
   * 2. Dropping the bottle's rings leaves its mouth an undeclared opening, and the
   *    ring check reports it.
   * 3. Reshaping the branched body (breadth 1.15, branch 0.9) keeps every face, UV
   *    face, corner and ring of the cage at the lowest and high tiers while its
   *    target points move by more than 1e-3.
   * 4. The branched body, built mirror-symmetric across x = 0, samples at every tier
   *    to targets and controls whose mirror images are again targets and controls
   *    within 1e-9, through one involution that carries every face to a face of
   *    opposite winding: points shared by strips of different spacing are where
   *    an order-dependent rule would break it.
   */
  test("`sampleSurfaceNetwork` samples a surface network into a cage that is a closed 2-manifold except at its declared rings, at every tier", (): void => {
    const tiers: string[] = ["lowest", "low", "medium", "high"];
    const bodies: [string, IAutoMovieSurfaceNetwork][] = [
      ["bottle", sweepBottle()],
      ["holed", sweepHoledNetwork()],
      ["branched", sweepBranchedBody()],
    ];
    for (const [name, network] of bodies)
      for (const tier of tiers)
        assert.deepEqual(sweepManifold(
            AutoMovieGeometrySweep.sampleSurfaceNetwork({ network, tier }),
          ), {
            wound: true,
            twoFaced: true,
            boundaryIsRings: true,
            fans: true,
          }, `${name} ${tier}`);
    const open: IAutoMovieSurfaceNetwork = { ...sweepBottle(), rings: [] };
    assert.equal(sweepManifold(
        AutoMovieGeometrySweep.sampleSurfaceNetwork({ network: open, tier: "low" }),
      ).boundaryIsRings, false, "undeclared opening");
    const edges: string[] = ["lowest", "high"];
    const body: IAutoMovieSurfaceNetwork = sweepBranchedBody();
    const reshaped: IAutoMovieSurfaceNetwork = sweepBranchedBody({
      breadth: 1.15,
      branch: 0.9,
    });
    function topology(cage: IAutoMovieSurfaceCage): string {
      return JSON.stringify([
        cage.cage.faces,
        cage.cage.uvFaces,
        cage.corners,
        cage.rings,
      ]);
    }
    for (const tier of edges) {
      const a: IAutoMovieSurfaceCage = AutoMovieGeometrySweep.sampleSurfaceNetwork({
        network: body,
        tier,
      });
      const b: IAutoMovieSurfaceCage = AutoMovieGeometrySweep.sampleSurfaceNetwork({
        network: reshaped,
        tier,
      });
      assert.deepEqual(topology(a), topology(b), `topology ${tier}`);
      assert.ok(a.targets.some(
          (x: number, k: number): boolean => Math.abs(x - b.targets[k]!) > 1e-3,
        ), `points move ${tier}`);
    }

    // 4.
    function canonical(q: number[]): string {
      const k: number = q.indexOf(Math.min(...q));
      return [0, 1, 2, 3].map((i: number): number => q[(k + i) % 4]!).join(",");
    }
    function mirror(points: ArrayLike<number>): number[] | null {
      function grid(x: number, y: number, z: number): string {
        return `${Math.round(x * 1e7)},${Math.round(y * 1e7)},${Math.round(z * 1e7)}`;
      }
      const at: Map<string, number> = new Map();
      for (let i: number = 0; i < points.length / 3; ++i)
        at.set(grid(points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!), i);
      const map: number[] = [];
      for (let i: number = 0; i < points.length / 3; ++i) {
        const j: number | undefined = at.get(
          grid(-points[3 * i]!, points[3 * i + 1]!, points[3 * i + 2]!),
        );
        if (j === undefined) return null;
        map.push(j);
      }
      return map;
    }
    function mirrored(points: ArrayLike<number>, map: number[]): boolean {
      return map.every(
        (j: number, i: number): boolean =>
          Math.abs(points[3 * j]! + points[3 * i]!) <= 1e-9 &&
          Math.abs(points[3 * j + 1]! - points[3 * i + 1]!) <= 1e-9 &&
          Math.abs(points[3 * j + 2]! - points[3 * i + 2]!) <= 1e-9,
      );
    }
    for (const tier of [
      "lowest",
      "low",
      "medium",
      "high",
    ]) {
      const cage: IAutoMovieSurfaceCage =
        AutoMovieGeometrySweep.sampleSurfaceNetwork({
          network: sweepBranchedBody(),
          tier,
        });
      const map: number[] | null = mirror(cage.targets);
      if (map === null) throw new Error(`${tier}: a target has no mirror`);
      const faces: Set<string> = new Set(cage.cage.faces.map(canonical));
      assert.ok(mirrored(cage.targets, map), `${tier} mirrored targets`);
      assert.ok(mirrored(cage.cage.positions, map), `${tier} mirrored controls`);
      assert.ok(map.every((j: number, i: number): boolean => map[j] === i) &&
          cage.cage.faces.every((q: number[]): boolean =>
            faces.has(
              canonical(
                [q[3]!, q[2]!, q[1]!, q[0]!].map((v: number): number => map[v]!),
              ),
            ),
          ), `${tier} mirrored faces`);
    }
  });
});

describe("AutoMovieGeometrySweep.rigSweep", (): void => {
  /**
   * A volume-preserving sweep rig (`rigSweep`) refuses a posed scale that
   * overflows instead of publishing it, and keeps its prior scales.
   *
   * Fixture: the branched body's left side sweep on its skeleton, scaled by 0.5
   * and sealed, posed with the upper arm turned 30 degrees and the forearm 90
   * degrees about z.
   *
   * Scenarios:
   *
   * 1. The bent joint expands its first scale above 1.
   * 2. A girth factor of MAX_VALUE fits the rest scale but overflows times that
   *    expansion: the pose refuses ("posed sweep scale is not positive or
   *    overflows") and the scale buffer stays as it was.
   */
  test("a volume-preserving sweep rig (`rigSweep`) refuses a posed scale that overflows instead of publishing it, and keeps its prior scales", (): void => {
    const skeleton: ReturnType<typeof sweepBranchedSkeleton> =
      sweepBranchedSkeleton();
    const motion: ReturnType<typeof AutoMovieGeometrySweep.bufferBones> =
      AutoMovieGeometrySweep.bufferBones(skeleton.rest);
    const binding: (typeof skeleton.bindings.sweeps)[string] =
      skeleton.bindings.sweeps.sideLeft!;
    function index(bone: string): number {
      return motion.index(bone);
    }
    const rig: ReturnType<typeof AutoMovieGeometrySweep.rigSweep> =
      AutoMovieGeometrySweep.rigSweep({
        sweep: sweepBranchedBody().sweeps.sideLeft!,
        binding: {
          points: binding.points.map(index),
          stations: binding.stations.map((shares) =>
            shares.map(({ joint, weight }) => ({ bone: index(joint), weight })),
          ),
        },
        volumeDeviation: 1e-6,
      });
    rig.scale(0.5);
    rig.seal();
    motion.update(
      skeleton.pose({
        sideLeftInner: {
          x: 0,
          y: 0,
          z: Math.sin(Math.PI / 12),
          w: Math.cos(Math.PI / 12),
        },
        sideLeftOuter: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      }),
    );

    // 1.
    rig.pose(motion);
    assert.ok(rig.scales[0]! > 1, "expansion");

    // 2.
    rig.girth((): number => Number.MAX_VALUE);
    const before: number[] = [...rig.scales];
    assert.ok(throwsError(
        (): unknown => rig.pose(motion),
        "posed sweep scale is not positive or overflows",
      ), "overflow refused");
    assert.deepEqual([...rig.scales], before, "scales kept");
  });
});

describe("AutoMovieGeometrySweep.transportSweepSpine", (): void => {
  /**
   * `transportSweepSpine(count, frames)` compiles a spine into the centripetal
   * Catmull-Rom curve through its points (Yuksel, Schaefer and Keyser 2011),
   * parameterized by chord-length share, and transports its first axis by double
   * reflection (Wang, Juttler, Zheng and Liu 2008); `frameSweepSpine` does the
   * same for an authored spine.
   *
   * Frames are written [origin, first axis, second axis, tangent], the second
   * axis tangent x first.
   *
   * Scenarios:
   *
   * 1. The straight spine (0,0,0), (0,1,0), (0,2,0) with normal (1, 1, 0): length 2,
   *    point at 0.5 (0, 1, 0), tangent (0, 1, 0), first axis (1, 0, 0), second
   *    (0, 0, -1).
   * 2. The bend (0,0,0), (1,1,0), (2,0,0) meets its middle point at u = 0.5 with
   *    tangent (1, 0, 0) there.
   * 3. A planar arc in z = 0 with normal +z keeps its first axis (0, 0, 1) within
   *    1e-9 at 50 points, the frame orthonormal; on a helix the first axis turns
   *    without spin about the tangent (its rate has no second-axis part, within
   *    1e-6).
   * 4. Points that all coincide, one point and a frame read without frames are
   *    refused.
   * 5. The authored spine reads the same frames as the transport.
   */
  test("`transportSweepSpine(count, frames)` compiles a spine into the centripetal Catmull-Rom curve through its points (Yuksel, Schaefer and Keyser 2011), parameterized by chord-length share, and transports its first axis by double reflection (Wang, Juttler, Zheng and Liu 2008)", (): void => {
    function build(
      points: number[][],
      normal: number[],
      frames: boolean = true,
    ): IAutoMovieSweepTransport {
      const t: IAutoMovieSweepTransport =
        AutoMovieGeometrySweep.transportSweepSpine(points.length, frames);
      t.points.set(points.flat());
      t.normal.set(normal);
      t.update();
      return t;
    }
    function read(t: IAutoMovieSweepTransport, u: number): number[] {
      const out: Float64Array = new Float64Array(12);
      t.frame(u, out, 0);
      return [...out];
    }
    function near(
      a: readonly number[],
      b: readonly number[],
      e: number = 1e-12,
    ): boolean {
      return (
        a.length === b.length &&
        a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) <= e)
      );
    }

    // 1.
    const line: IAutoMovieSweepTransport = build(
      [
        [0, 0, 0],
        [0, 1, 0],
        [0, 2, 0],
      ],
      [1, 1, 0],
    );
    assert.equal(line.length(), 2, "length");
    assert.ok(near(read(line, 0.5), [0, 1, 0, 1, 0, 0, 0, 0, -1, 0, 1, 0]), "frame");

    // 2.
    const bend: IAutoMovieSweepTransport = build(
      [
        [0, 0, 0],
        [1, 1, 0],
        [2, 0, 0],
      ],
      [0, 0, 1],
    );
    const middle: number[] = read(bend, 0.5);
    assert.ok(near(middle.slice(0, 3), [1, 1, 0]) && near(middle.slice(9, 12), [1, 0, 0]), "knot");

    // 3.
    const arc: number[][] = Array.from(
      { length: 7 },
      (_: unknown, k: number): number[] => [
        Math.cos((k * Math.PI) / 8),
        Math.sin((k * Math.PI) / 8),
        0,
      ],
    );
    const planar: IAutoMovieSweepTransport = build(arc, [0, 0, 1]);
    assert.ok(Array.from({ length: 50 }, (_: unknown, k: number): number => k / 49).every(
        (u: number): boolean => {
          const f: number[] = read(planar, u);
          const x: number[] = f.slice(3, 6);
          const y: number[] = f.slice(6, 9);
          const n: number[] = f.slice(9, 12);
          function dot(a: number[], b: number[]): number {
            return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
          }
          return (
            near(x, [0, 0, 1], 1e-9) &&
            Math.abs(dot(x, n)) <= 1e-9 &&
            Math.abs(dot(y, n)) <= 1e-9 &&
            Math.abs(dot(y, y) - 1) <= 1e-9
          );
        },
      ), "planar");

    const helix: IAutoMovieSweepTransport = build(
      Array.from({ length: 9 }, (_: unknown, k: number): number[] => [
        Math.cos(0.5 * k),
        Math.sin(0.5 * k),
        0.3 * k,
      ]),
      [0, 0, 1],
    );
    const h: number = 1e-4;
    assert.ok([0.15, 0.4, 0.65, 0.85].every((u: number): boolean => {
        const before: number[] = read(helix, u - h).slice(3, 6);
        const after: number[] = read(helix, u + h).slice(3, 6);
        const y: number[] = read(helix, u).slice(6, 9);
        const spin: number = [0, 1, 2].reduce(
          (s: number, k: number): number =>
            s + ((after[k]! - before[k]!) / (2 * h)) * y[k]!,
          0,
        );
        return Math.abs(spin) <= 1e-6;
      }), "rotation minimizing");

    // 4.
    for (const [label, run, message] of [
      [
        "coincide",
        () =>
          build(
            [
              [0, 0, 0],
              [0, 0, 0],
            ],
            [1, 0, 0],
          ),
        "sweep spine points all coincide",
      ],
      [
        "one point",
        () => AutoMovieGeometrySweep.transportSweepSpine(1, true),
        "sweep spine needs at least two points",
      ],
      [
        "no frames",
        () =>
          read(
            build(
              [
                [0, 0, 0],
                [0, 1, 0],
              ],
              [1, 0, 0],
              false,
            ),
            0.5,
          ),
        "carries no frames",
      ],
    ] satisfies [string, () => unknown, string][])
      assert.ok(throwsError(run, message), label);

    // 5.
    const spine = {
      points: arc.map(
        (p: number[]): IAutoMovieVector3 => ({ x: p[0]!, y: p[1]!, z: p[2]! }),
      ),
      normal: { x: 0, y: 0, z: 1 },
    };
    const prepared = AutoMovieGeometrySweep.frameSweepSpine(spine);
    assert.ok(prepared.success);
    const path = prepared.value;
    assert.deepEqual(path.length, planar.length(), "authored length");
    assert.ok([0.2, 0.7].every((u: number): boolean => {
        const p: IAutoMovieVector3 = path.point(u);
        return near([p.x, p.y, p.z], read(planar, u).slice(0, 3));
      }), "authored frame");
  });
});

describe("AutoMovieGeometrySweep.layoutSurfaceTransition", (): void => {
  /**
   * `layoutSurfaceTransition` changes a sweep's column count with quads only, and
   * the sampled cage (`sampleSurfaceNetwork`) and tier map (`mapSurfaceTier`)
   * keep it a closed manifold that holds its cylinder.
   *
   * Fixture: the straight tube going from 8 to 16 columns and from 16 to 12
   * (`sweepTransitionTube`); bounds by tier, radial deviation over the radius and
   * normal angle from the radial direction in degrees: lowest 0.07 and 20, low
   * and medium 0.012 and 5, high 0.003 and 2.5.
   *
   * Scenarios:
   *
   * 1. At the medium tier the only extraordinary vertices are two valence-three
   *    poles per block (2 (4 + 2)), four valence-six corners beside the 8-to-16
   *    band and four valence-five corners beside the 16-to-12 band; the only
   *    boundary is the two end rings, 8 + 12 edges, every other edge two-faced.
   * 2. A band's layout mirrored in s is itself, for 8 to 16 and 16 to 12.
   * 3. Points on band faces map medium to low and back to their own face within
   *    1e-12.
   * 4. Subdivided twice, the tube stays within each tier's bounds.
   * 5. An odd difference, more than a doubling and zero rows are refused.
   */
  test("`layoutSurfaceTransition` changes a sweep's column count with quads only, and the sampled cage (`sampleSurfaceNetwork`) and tier map (`mapSurfaceTier`) keep it a closed manifold that holds its cylinder", (): void => {
    const cage: IAutoMovieSurfaceCage = AutoMovieGeometrySweep.sampleSurfaceNetwork(
      {
        network: sweepTransitionTube(),
        tier: "medium",
      },
    );

    // 1.
    const valence: number[] = new Array<number>(cage.targets.length / 3).fill(0);
    const edges: Map<string, number> = new Map();
    for (const quad of cage.cage.faces)
      quad.forEach((v: number, k: number): void => {
        ++valence[v]!;
        const w: number = quad[(k + 1) % 4]!;
        const key: string = v < w ? `${v},${w}` : `${w},${v}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      });
    const ringed: Set<number> = new Set(Object.values(cage.rings).flat());
    const irregular: Record<number, number> = {};
    valence.forEach((n: number, v: number): void => {
      // A ring vertex borders two faces fewer than its degree.
      const degree: number = ringed.has(v) ? n + 2 : n;
      if (degree !== 4) irregular[degree] = (irregular[degree] ?? 0) + 1;
    });
    assert.deepEqual(irregular, {
      3: 12,
      5: 4,
      6: 4,
    }, "extraordinary vertices");
    const counts: number[] = [...edges.values()];
    assert.equal(counts.filter((n: number) => n === 1).length, 20, "boundary edges");
    assert.ok(counts.every((n: number): boolean => n === 1 || n === 2), "manifold");

    // 2.
    function key(q: Corner[]): string {
      return q
        .map(
          (c: Corner): string =>
            `${Math.round(c.s * 1e9)},${Math.round(c.t * 1e9)}`,
        )
        .sort(AutoMovieGeometryText.compareCodeUnits)
        .join(";");
    }
    for (const [start, end] of [
      [8, 16],
      [16, 12],
    ]) {
      const quads: Corner[][] = AutoMovieGeometrySweep.layoutSurfaceTransition(
        start!,
        end!,
        1,
      );
      const set: Set<string> = new Set(quads.map(key));
      assert.ok(quads.every((q: Corner[]): boolean =>
          set.has(key(q.map((c: Corner): Corner => ({ s: 1 - c.s, t: c.t })))),
        ), `${start} to ${end} mirrored`);
    }

    // 3.
    const low: IAutoMovieSurfaceCage = AutoMovieGeometrySweep.sampleSurfaceNetwork({
      network: sweepTransitionTube(),
      tier: "low",
    });
    const bands: number[] = cage.patches.flatMap(
      (p: IAutoMovieSurfaceCage.IPatch): number[] => (p.grid ? [] : p.faces),
    );
    assert.ok(bands.every((face: number, k: number): boolean => {
        const at: IAutoMovieSubdivisionParameter = {
          face,
          corner: null,
          u: 0.1 + 0.8 * ((k * 0.618) % 1),
          v: 0.1 + 0.8 * ((k * 0.382) % 1),
        };
        const back: IAutoMovieSubdivisionParameter =
          AutoMovieGeometrySweep.mapSurfaceTier({
            from: low,
            to: cage,
            at: AutoMovieGeometrySweep.mapSurfaceTier({ from: cage, to: low, at })
              .at,
          }).at;
        return (
          back.face === face &&
          Math.abs(back.u - at.u) <= 1e-12 &&
          Math.abs(back.v - at.v) <= 1e-12
        );
      }), "band faces round-trip");

    // 4.
    for (const [tier, radial, normal] of [
      ["lowest", 0.07, 20],
      ["low", 0.012, 5],
      ["medium", 0.012, 5],
      ["high", 0.003, 2.5],
    ] satisfies [string, number, number][]) {
      const [r, n]: [number, number] = sweepTransitionDeviation(tier);
      assert.ok(r <= radial && n <= normal, `${tier}: ${r} radial, ${n} degrees`);
    }

    // 5.
    for (const [label, start, end, rows, message] of [
      ["odd difference", 8, 11, 1, "must differ by an even number"],
      ["more than a doubling", 4, 10, 1, "more than twice"],
      ["no rows", 8, 12, 0, "positive integers"],
    ] satisfies [string, number, number, number, string][])
      assert.ok(throwsError(
          (): unknown =>
            AutoMovieGeometrySweep.layoutSurfaceTransition(start, end, rows),
          message,
        ), label);
  });

  test("verifies mesh-sweep, sweep-volume and subdivision-limit public operations across scales and refusals", (): void => {
    const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const circleSection = (r: number): IAutoMovieSweep.IStation["section"] => ({
      type: "superellipse",
      right: r,
      left: r,
      up: r,
      down: r,
      exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
    });

    for (const scale of [0.1, 1, 10]) {
      const r: number = 0.25 * scale;
      const len: number = 2 * scale;
      const sweepSpec: IAutoMovieSweep = {
        spine: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: len, z: 0 },
          ],
          normal: { x: 0, y: 0, z: 1 },
        },
        stations: [
          { at: 0, section: circleSection(r) },
          { at: 1, section: circleSection(r) },
        ],
      };

      // interpolateMonotone, compileSweepProfile, compileSweepGuide, checkSweepFeature, compileSweepFeature
      const mono = AutoMovieGeometrySweep.interpolateMonotone({
        knots: [0, 0.5, 1],
        values: [scale, 2 * scale, 3 * scale],
      });
      assert.ok(Math.abs(mono(0.5) - 2 * scale) <= 1e-12 * scale);
      const prof = AutoMovieGeometrySweep.compileSweepProfile(
        [{ at: 0, value: scale }, { at: 1, value: 2 * scale }],
        "test-profile",
      );
      assert.ok(Math.abs(prof(0.5) - 1.5 * scale) <= 1e-12 * scale);
      const guide = AutoMovieGeometrySweep.compileSweepGuide(
        { angle: -Math.PI / 2, radii: [{ at: 0, value: r }, { at: 1, value: r }] },
        0,
      );
      assert.ok(Math.abs(guide.angle - 1.5 * Math.PI) <= 1e-12);
      assert.ok(Math.abs(guide.radius(0.5) - r) <= 1e-12 * scale);

      const feat: IAutoMovieSweep.IFeature = {
        type: "offset",
        width: 0.1 * scale,
        points: [
          { at: 0.2, angle: 0, offset: 0.05 * scale },
          { at: 0.8, angle: 0, offset: 0.05 * scale },
        ],
      };
      AutoMovieGeometrySweep.checkSweepFeature(feat, 0);
      const compFeat = AutoMovieGeometrySweep.compileSweepFeature(feat, {
        length: len,
        radius: r,
      });
      assert.ok(Number.isFinite(compFeat.displacement(0.5, 0, r, len, (): number => r)));

      // parameterizeSweepSection, sampleSketchSection, sampleSweepSection
      const sketchSec = {
        type: "sketch" as const,
        segments: [
          { kind: "conic" as const, p0: { x: r, y: 0 }, p1: { x: r, y: r }, p2: { x: 0, y: r }, weight: Math.SQRT1_2 },
          { kind: "conic" as const, p0: { x: 0, y: r }, p1: { x: -r, y: r }, p2: { x: -r, y: 0 }, weight: Math.SQRT1_2 },
          { kind: "conic" as const, p0: { x: -r, y: 0 }, p1: { x: -r, y: -r }, p2: { x: 0, y: -r }, weight: Math.SQRT1_2 },
          { kind: "conic" as const, p0: { x: 0, y: -r }, p1: { x: r, y: -r }, p2: { x: r, y: 0 }, weight: Math.SQRT1_2 },
        ],
      };
      const paramSec = AutoMovieGeometrySweep.parameterizeSweepSection(sketchSec);
      assert.equal(paramSec.segments, 4);
      const skSample = AutoMovieGeometrySweep.sampleSketchSection(sketchSec, 0.25);
      assert.ok(Math.abs(skSample.y - r) <= 1e-11 * scale);
      const radii = AutoMovieGeometrySweep.sampleSweepSection({
        section: circleSection(r),
        count: 8,
      });
      assert.equal(radii.length, 8);
      assert.ok(radii.every((v: number): boolean => Math.abs(v - r) <= 1e-11 * scale));

      // transportSweepSpine, loadSweepSpine, pathSweepTransport, frameSweepSpine, orientSweep
      const tr = AutoMovieGeometrySweep.transportSweepSpine(2, true);
      tr.points.set([0, 0, 0, 0, len, 0]);
      tr.normal.set([0, 0, 1]);
      tr.update();
      const loaded = AutoMovieGeometrySweep.loadSweepSpine(sweepSpec.spine, true);
      assert.equal(loaded.success, true);
      if (loaded.success) {
        const path = AutoMovieGeometrySweep.pathSweepTransport(loaded.value);
        assert.ok(Math.abs(path.length - len) <= 1e-11 * scale);
        const ori = AutoMovieGeometrySweep.orientSweep({
          transport: loaded.value,
          knots: new Float64Array([0, 1]),
          fixed: false,
        });
        ori.update();
        const frameBuf: Float64Array = new Float64Array(12);
        ori.frame(0.5, frameBuf, 0);
        assert.ok(Math.abs(frameBuf[1]! - 0.5 * len) <= 1e-11 * scale);
      }
      const framed = AutoMovieGeometrySweep.frameSweepSpine(sweepSpec.spine);
      assert.equal(framed.success, true);

      // compileSweep, locateSweepPoint, meshSweep, sampleParameterSweep
      const compiled: IAutoMovieSweepSurface = AutoMovieGeometrySweep.compileSweep(sweepSpec);
      const loc = AutoMovieGeometrySweep.locateSweepPoint({
        surface: compiled,
        point: { x: 2 * r, y: 0.5 * len, z: 0 },
        separation: 0.2 * scale,
      });
      assert.ok(Math.abs(loc.u - 0.5) <= 1e-6 && Math.abs(loc.offset - r) <= 1e-6 * scale);
      const meshed = AutoMovieGeometrySweep.meshSweep({
        sweep: sweepSpec,
        rows: [0, 0.5, 1],
        columns: 8,
      });
      assert.equal(meshed.success, true);

      const paramSweep: IAutoMovieSweep = {
        spine: sweepSpec.spine,
        stations: sweepSpec.stations,
        correspondence: "parameter",
      };
      const compiledParam = AutoMovieGeometrySweep.compileSweep(paramSweep);
      const paramFrame: Float64Array = new Float64Array([0, 0.5 * len, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0]);
      const writeParam = AutoMovieGeometrySweep.sampleParameterSweep({
        surface: compiledParam,
        u: 0.5,
        v: 0,
        cell: [0, 0, 0, 0],
        frame: 0,
        scale: (): number => 0,
        readScale: (): number => 1,
        frames: (): Float64Array => paramFrame,
      });
      const outPt: Float64Array = new Float64Array(3);
      writeParam(outPt, 0);
      assert.ok(Math.abs(outPt[0]! - r) <= 1e-11 * scale);

      // bufferBones, rigSweep, poseSweep
      const restBones: IAutoMovieResolvedBone[] = [
        { bone: "b0", localRotation: still, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: still },
        { bone: "b1", localRotation: still, worldPosition: { x: 0, y: len, z: 0 }, worldRotation: still },
      ];
      const posedBones: IAutoMovieResolvedBone[] = [
        restBones[0]!,
        { bone: "b1", localRotation: still, worldPosition: { x: 0, y: 1.2 * len, z: 0 }, worldRotation: still },
      ];
      const boneBuf = AutoMovieGeometrySweep.bufferBones(restBones);
      const ptIn: Float64Array = new Float64Array([0, len, 0]);
      const ptOut: Float64Array = new Float64Array(3);
      boneBuf.apply(1, ptIn, 0, ptOut, 0);
      assert.deepEqual(Array.from(ptOut), [0, len, 0]);
      boneBuf.update(posedBones);
      boneBuf.apply(1, ptIn, 0, ptOut, 0);
      assert.ok(Math.abs(ptOut[1]! - 1.2 * len) <= 1e-12 * scale);
      boneBuf.reset();

      const riggedSweep = AutoMovieGeometrySweep.rigSweep({ sweep: sweepSpec });
      const riggedWriter = riggedSweep.sample(0.5, 0, [0, 0, 0, 0]);
      riggedSweep.seal();
      const rigPt: Float64Array = new Float64Array(3);
      riggedWriter(rigPt, 0);
      assert.ok(
        Math.abs(rigPt[1]! - 0.5 * len) <= 1e-11 * scale &&
          Math.abs(Math.sqrt(rigPt[0]! ** 2 + rigPt[2]! ** 2) - r) <= 1e-11 * scale,
      );

      const posedSweep = AutoMovieGeometrySweep.poseSweep({
        sweep: sweepSpec,
        binding: {
          points: ["b0", "b1"],
          stations: [[{ joint: "b0", weight: 1 }], [{ joint: "b1", weight: 1 }]],
        },
        rest: restBones,
        posed: posedBones,
        volumeDeviation: 1e-3,
      });
      assert.equal(posedSweep.success, true);

      // momentSweepSections, integrateSweepVolume, measureSweepVolume, settleSweepVolume, preserveSweepVolume
      const expectedVol: number = Math.PI * r * r * len;
      const volRes = AutoMovieGeometrySweep.measureSweepVolume(compiled, 1e-3);
      assert.ok(Math.abs(volRes.volume - expectedVol) <= 1e-2 * expectedVol);
      const moments = AutoMovieGeometrySweep.momentSweepSections(compiled, 4, 16);
      assert.equal(moments.length, 12);
      const framesArr: Float64Array = new Float64Array(12 * 9);
      for (let j: number = 0; j <= 8; ++j) {
        const yVal: number = (len * j) / 8;
        framesArr.set([0, yVal, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0], 12 * j);
      }
      const intVol: number = AutoMovieGeometrySweep.integrateSweepVolume(
        moments,
        new Float64Array([1, 1, 1, 1]),
        framesArr,
      );
      assert.ok(Math.abs(intVol - expectedVol) <= 1e-2 * expectedVol);
      const settled = AutoMovieGeometrySweep.settleSweepVolume(
        expectedVol,
        (f: number): number => expectedVol * 0.5 * f * f,
        1e-6,
      );
      assert.equal(settled.success, true);
      assert.ok(Math.abs(settled.value - Math.SQRT2) <= 1e-4);

      if (loaded.success) {
        const ori = AutoMovieGeometrySweep.orientSweep({
          transport: loaded.value,
          knots: new Float64Array([0, 1]),
          fixed: false,
        });
        ori.update();
        const scalesOut: Float64Array = new Float64Array(2);
        const preserve = AutoMovieGeometrySweep.preserveSweepVolume({
          surface: compiled,
          orientation: ori,
          joints: [true, true],
          scaleU: [0, 1],
          girth: new Float64Array([1, 1]),
          scales: scalesOut,
          deviation: 1e-3,
        });
        assert.equal(preserve(), 1);
        assert.ok(Math.abs(scalesOut[0]! - 1) <= 1e-4);
      }

      // stencilSubdivisionLimit, solveSubdivisionLimit, fitSubdivisionLimit on a scaled cube
      const cubeFaces: readonly (readonly number[])[] = [
        [0, 3, 2, 1],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [1, 2, 6, 5],
        [2, 3, 7, 6],
        [3, 0, 4, 7],
      ];
      const cubeTargets: number[] = [
        0, 0, 0, scale, 0, 0, scale, scale, 0, 0, scale, 0,
        0, 0, scale, scale, 0, scale, scale, scale, scale, 0, scale, scale,
      ];
      const stencil = AutoMovieGeometrySweep.stencilSubdivisionLimit(cubeFaces, 8);
      assert.equal(stencil.count, 8);
      const solvedPos: Float64Array = new Float64Array(24);
      const resSolved: number = AutoMovieGeometrySweep.solveSubdivisionLimit({
        stencil,
        targets: cubeTargets,
        free: new Uint8Array(8).fill(1),
        positions: solvedPos,
        scratch: new Float64Array(24),
      });
      assert.ok(resSolved <= 1e-8 * scale);
      const fitted = AutoMovieGeometrySweep.fitSubdivisionLimit({
        faces: cubeFaces,
        targets: cubeTargets,
      });
      assert.ok(fitted.residual <= 1e-8 * scale);
    }

    // Refusals & NaN guards across Wave 19 functions
    assert.throws(() =>
      AutoMovieGeometrySweep.checkSweepFeature(
        { type: "offset", width: Number.NaN, points: [{ at: 0, angle: 0, offset: 0 }, { at: 1, angle: 0, offset: 0 }] },
        0,
      ),
    );
    assert.throws(() =>
      AutoMovieGeometrySweep.compileSweepProfile([{ at: 0, value: Number.NaN }, { at: 1, value: 1 }], "p"),
    );
    assert.throws(() =>
      AutoMovieGeometrySweep.interpolateMonotone({ knots: [0, Number.NaN], values: [1, 2] }),
    );
    assert.throws(() =>
      AutoMovieGeometrySweep.parameterizeSweepSection({
        type: "superellipse",
        right: Number.NaN,
        left: 1,
        up: 1,
        down: 1,
        exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
      }),
    );
    assert.throws(() =>
      AutoMovieGeometrySweep.sampleSweepSection({ section: circleSection(1), count: Number.NaN }),
    );
    assert.throws(() => AutoMovieGeometrySweep.transportSweepSpine(Number.NaN, true));
    const unitCompiled = AutoMovieGeometrySweep.compileSweep({
      spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }], normal: { x: 0, y: 0, z: 1 } },
      stations: [{ at: 0, section: circleSection(0.5) }],
    });
    assert.throws(() =>
      AutoMovieGeometrySweep.locateSweepPoint({
        surface: unitCompiled,
        point: { x: 1, y: 0.5, z: 0 },
        separation: Number.NaN,
      }),
    );
    assert.throws(() =>
      AutoMovieGeometrySweep.measureSweepVolume(unitCompiled, Number.POSITIVE_INFINITY),
      RangeError,
    );
    assert.throws(() => AutoMovieGeometrySweep.stencilSubdivisionLimit([[0, 1, 2]], 3));
    assert.throws(() =>
      AutoMovieGeometrySweep.fitSubdivisionLimit({ faces: [[0, 1, 2, 3]], targets: [0, 0] }),
    );
  });

  test("verifies all surface-rig public operations across scales, axes and refusals", (): void => {
    const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    function circleSection(radius: number): IAutoMovieSweep.IStation["section"] {
      return {
        type: "radial",
        radii: [radius, radius, radius, radius, radius, radius, radius, radius],
      };
    }

    // reachSurfaceCell across positive, negative, zero and boundary steps
    assert.deepEqual(AutoMovieGeometrySweep.reachSurfaceCell(0.25, false, false), [0.25, 0.25]);
    assert.deepEqual(AutoMovieGeometrySweep.reachSurfaceCell(0.25, true, false), [Infinity, 0.25]);
    assert.deepEqual(AutoMovieGeometrySweep.reachSurfaceCell(-0.25, true, false), [0.25, Infinity]);
    assert.deepEqual(AutoMovieGeometrySweep.reachSurfaceCell(0, false, false), [Infinity, Infinity]);

    // layoutSurfaceTransition across growing/shrinking bands and invalid counts
    const growQuads = AutoMovieGeometrySweep.layoutSurfaceTransition(4, 8, 3);
    const shrinkQuads = AutoMovieGeometrySweep.layoutSurfaceTransition(8, 4, 3);
    assert.ok(growQuads.length > 0 && shrinkQuads.length === growQuads.length);
    assert.throws(() => AutoMovieGeometrySweep.layoutSurfaceTransition(1.5, 4, 2));
    assert.throws(() => AutoMovieGeometrySweep.layoutSurfaceTransition(Number.NaN, 4, 2));

    for (const scale of [0.1, 1, 10]) {
      const r: number = 0.25 * scale;
      const len: number = 2 * scale;
      const baseSweep: IAutoMovieSweep = {
        spine: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: len, z: 0 },
          ],
          normal: { x: 0, y: 0, z: 1 },
        },
        stations: [
          { at: 0, section: circleSection(r) },
          { at: 1, section: circleSection(r) },
        ],
      };

      // rigSurfaceCoons on a 3x3 scaled planar grid
      const coonsGrid: number[][] = [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
      ];
      const coonsPos: Float64Array = new Float64Array([
        0, 0, 0, scale, 0, 0, 2 * scale, 0, 0,
        0, scale, 0, -99, -99, -99, 2 * scale, scale, 0,
        0, 2 * scale, 0, scale, 2 * scale, 0, 2 * scale, 2 * scale, 0,
      ]);
      AutoMovieGeometrySweep.rigSurfaceCoons(coonsGrid)(coonsPos);
      assert.ok(Math.abs(coonsPos[12]! - scale) <= 1e-12 * scale);
      assert.ok(Math.abs(coonsPos[13]! - scale) <= 1e-12 * scale);

      // rigSurfaceCurve (plain, across, along)
      const ptA = {
        write: (out: Float64Array, at: number): void => {
          out[at] = 0;
          out[at + 1] = 0;
          out[at + 2] = 0;
        },
        probe: null,
      };
      const ptB = {
        write: (out: Float64Array, at: number): void => {
          out[at] = scale;
          out[at + 1] = 0;
          out[at + 2] = 0;
        },
        probe: null,
      };
      const acrossCurve: IAutoMovieSurfaceCurveRig = AutoMovieGeometrySweep.rigSurfaceCurve({
        name: "ac",
        curve: {
          type: "across",
          from: "a",
          to: "b",
          through: [{ x: 0.5 * scale, y: 0.25 * scale, z: 0 }],
          segments: { lowest: 2, low: 2, medium: 2, high: 2 },
          normal: { x: 0, y: 0, z: 1 },
        },
        from: ptA,
        to: ptB,
        bone: -1,
        bones: null,
      });
      acrossCurve.update();
      const curveOut: Float64Array = new Float64Array(3);
      acrossCurve.point(0.5, curveOut, 0);
      assert.ok(Math.abs(curveOut[0]! - 0.5 * scale) <= 1e-10 * scale);
      acrossCurve.normal(0.5, curveOut, 0);
      assert.ok(Math.abs(curveOut[2]! - 1) <= 1e-12);
      assert.throws(() => acrossCurve.direction(curveOut, 0));

      const alongCurve: IAutoMovieSurfaceCurveRig = AutoMovieGeometrySweep.rigSurfaceCurve({
        name: "al",
        curve: {
          type: "along",
          from: "a",
          to: "b",
          through: [],
          segments: { lowest: 2, low: 2, medium: 2, high: 2 },
          direction: { x: 0, y: 1, z: 0 },
        },
        from: ptA,
        to: ptB,
        bone: -1,
        bones: null,
      });
      alongCurve.update();
      alongCurve.direction(curveOut, 0);
      assert.ok(Math.abs(curveOut[1]! - 1) <= 1e-12);
      assert.throws(() => alongCurve.normal(0.5, curveOut, 0));

      // rigSurfaceBridge with along-curve loop tangent
      const bridgeTargets: Float64Array = new Float64Array(3 * 6);
      bridgeTargets.set([
        0, 0, 0, scale, 0, 0,
        0, scale, 0, scale, scale, 0,
        0, 0, 0, 0, 0, 0,
      ]);
      const mkBridgeSample = (key: string, t: number): IAutoMovieSurfaceSample => ({
        key,
        writer: (): ((out: Float64Array, at: number) => void) => (): void => undefined,
        point: null,
        sweep: null,
        curve: { rig: alongCurve, t },
      });
      AutoMovieGeometrySweep.rigSurfaceBridge({
        from: [mkBridgeSample("a0", 0), mkBridgeSample("a1", 1)],
        to: [mkBridgeSample("b0", 0), mkBridgeSample("b1", 1)],
        fromIndex: [0, 1],
        toIndex: [2, 3],
        fromRule: "forward",
        toRule: "forward",
        probes: [-1, -1, -1, -1],
        rows: 2,
        tension: 1,
        interior: [4, 5],
      })(bridgeTargets);
      assert.ok(Math.abs(bridgeTargets[13]! - 0.5 * scale) <= 1e-11 * scale);

      // registerSurfaceVertices, layoutSurfacePatches, planSurfaceRigPatches, prepareSurfaceConstruction
      const tubeSweepRig: IAutoMovieSweepRig = AutoMovieGeometrySweep.rigSweep({ sweep: baseSweep });
      const registry: IAutoMovieSurfaceRegistry = AutoMovieGeometrySweep.registerSurfaceVertices(
        (): IAutoMovieSweepRig => tubeSweepRig,
      );
      const counts: IAutoMovieSurfaceNetwork.ICounts = { lowest: 4, low: 8, medium: 8, high: 8 };
      const tubeNet: IAutoMovieSurfaceNetwork = {
        sweeps: { main: baseSweep },
        patches: [
          {
            type: "sweep",
            name: "s0",
            sweep: "main",
            u: { start: 0, end: 1 },
            v: { start: 0, end: 0.5 },
            columns: counts,
            rows: { lowest: 4, low: 4, medium: 4, high: 4 },
          },
          {
            type: "sweep",
            name: "s1",
            sweep: "main",
            u: { start: 0, end: 1 },
            v: { start: 0.5, end: 1 },
            columns: counts,
            rows: { lowest: 4, low: 4, medium: 4, high: 4 },
          },
        ],
        rings: [
          {
            name: "mid",
            edges: [
              { type: "sweep", sweep: "main", from: { u: 0.5, v: 0 }, to: { u: 0.5, v: 0.5 }, segments: counts },
              { type: "sweep", sweep: "main", from: { u: 0.5, v: 0.5 }, to: { u: 0.5, v: 1 }, segments: counts },
            ],
            hold: { type: "perimeter", perimeter: 2 * Math.PI * r * 1.1 },
          },
        ],
      };
      const planned = AutoMovieGeometrySweep.planSurfaceRigPatches({
        network: tubeNet,
        registry,
        sweepRig: (): IAutoMovieSweepRig => tubeSweepRig,
        count: (c: IAutoMovieSurfaceNetwork.ICounts): number => c.lowest,
        sweepKey: (name: string, u: number, v: number): string =>
          `${name}|${Math.round(u * 1e6)}|${Math.round((((v % 1) + 1) % 1) * 1e6)}`,
        sample: (): IAutoMovieSurfaceSample[] => [],
        loop: (): IAutoMovieSurfaceSample[] => [],
      });
      assert.equal(planned.layout.grids.length, 2);
      const readCons = AutoMovieGeometrySweep.prepareSurfaceConstruction({
        network: tubeNet,
        sweepRig: (): IAutoMovieSweepRig => tubeSweepRig,
        curveRig: (): IAutoMovieSurfaceCurveRig => alongCurve,
        samples: { station: 4, line: 2, feature: 2, curve: 2 },
      });
      registry.finalize();
      tubeSweepRig.seal();
      const consEntries = readCons();
      assert.ok(consEntries.length >= 3);
      assert.throws(() => registry.reserve("after-finalize"));

      // Direct layoutSurfacePatches emit + emitFaces + check + NaN refusals
      const manualLayout = AutoMovieGeometrySweep.layoutSurfacePatches(tubeNet);
      manualLayout.emit(0, [[0, 1], [3, 2]], 1, 1, false);
      manualLayout.emitFaces(1, [[[0, 0, 0], [1, 1, 0], [2, 1, 1], [3, 0, 1]]], 1, 1);
      assert.throws(() => manualLayout.emit(0, [[0, 1], [3, 2]], Number.NaN, 1, false));
      assert.throws(() =>
        manualLayout.emitFaces(1, [[[0, Number.NaN, 0], [1, 1, 0], [2, 1, 1], [3, 0, 1]]], 1, 1),
      );

      // rigSurfaceNetwork, sampleSurfaceNetwork, holdSurfaceGirths, poseSurfaceNetwork,
      // locateSurfaceCoordinate, locateSurfaceVertices, mapSurfaceTier
      const restBones: IAutoMovieResolvedBone[] = [
        { bone: "b0", localRotation: still, worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: still },
        { bone: "b1", localRotation: still, worldPosition: { x: 0, y: len, z: 0 }, worldRotation: still },
      ];
      const posedBones: IAutoMovieResolvedBone[] = [
        restBones[0]!,
        { bone: "b1", localRotation: still, worldPosition: { x: 0, y: 1.15 * len, z: 0 }, worldRotation: still },
      ];
      const posedNet = AutoMovieGeometrySweep.poseSurfaceNetwork({
        network: tubeNet,
        bindings: {
          sweeps: {
            main: {
              points: ["b0", "b1"],
              stations: [[{ joint: "b0", weight: 1 }], [{ joint: "b1", weight: 1 }]],
            },
          },
        },
        rest: restBones,
        posed: posedBones,
        volumeDeviation: 1e-3,
      });
      assert.equal(posedNet.success, true);

      const riggedNet: IAutoMovieSurfaceRig = AutoMovieGeometrySweep.rigSurfaceNetwork({
        network: tubeNet,
        tier: "lowest",
        fit: false,
      });
      assert.equal(riggedNet.cage.findings, undefined);
      const sampledLow: IAutoMovieSurfaceCage = AutoMovieGeometrySweep.sampleSurfaceNetwork({
        network: tubeNet,
        tier: "low",
        fit: false,
      });

      // holdSurfaceGirths directly with Infinity perimeter finding
      const badGirthNet: IAutoMovieSurfaceNetwork = {
        ...tubeNet,
        rings: [
          {
            ...tubeNet.rings![0]!,
            hold: { type: "perimeter", perimeter: Number.POSITIVE_INFINITY },
          },
        ],
      };
      const girthFindings = AutoMovieGeometrySweep.holdSurfaceGirths({
        network: badGirthNet,
        rings: riggedNet.cage.rings,
        faces: riggedNet.cage.cage.faces,
        vertices: riggedNet.cage.cage.positions.length / 3,
        sweepRig: (): IAutoMovieSweepRig => tubeSweepRig,
        rest: (): void => undefined,
        positions: new Float64Array(riggedNet.cage.cage.positions),
      });
      assert.equal(girthFindings.length, 1);

      const coordParam = AutoMovieGeometrySweep.locateSurfaceCoordinate({
        cage: riggedNet.cage,
        coordinate: { patch: 0, s: 0.5, t: 0.5 },
      });
      const locatedVerts = AutoMovieGeometrySweep.locateSurfaceVertices({
        network: tubeNet,
        cage: riggedNet.cage,
        parameters: [coordParam],
      });
      assert.equal(locatedVerts.length, 1);
      assert.ok(Math.abs(locatedVerts[0]!.coordinate.s - 0.5) <= 1e-9);
      const mapped = AutoMovieGeometrySweep.mapSurfaceTier({
        from: riggedNet.cage,
        to: sampledLow,
        at: coordParam,
      });
      assert.ok(Math.abs(mapped.coordinate.s - 0.5) <= 1e-9);

      // Refusals for NaN/Infinity/fractional inputs on Wave 20 guards
      assert.throws(() =>
        AutoMovieGeometrySweep.locateSurfaceCoordinate({
          cage: riggedNet.cage,
          coordinate: { patch: 0, s: Number.NaN, t: 0.5 },
        }),
      );
      assert.throws(() =>
        AutoMovieGeometrySweep.locateSurfaceVertices({
          network: tubeNet,
          cage: riggedNet.cage,
          parameters: [{ face: 0, corner: null, u: Number.NaN, v: 0.5 }],
        }),
      );
      assert.throws(() =>
        AutoMovieGeometrySweep.mapSurfaceTier({
          from: riggedNet.cage,
          to: sampledLow,
          at: { face: 0, corner: null, u: Number.NaN, v: 0.5 },
        }),
      );
      assert.throws(() =>
        AutoMovieGeometrySweep.prepareSurfaceConstruction({
          network: tubeNet,
          sweepRig: (): IAutoMovieSweepRig => tubeSweepRig,
          curveRig: (): IAutoMovieSurfaceCurveRig => alongCurve,
          samples: { station: 3.5, line: 2, feature: 2, curve: 2 },
        }),
      );
      assert.throws(() =>
        AutoMovieGeometrySweep.rigSurfaceNetwork({
          network: tubeNet,
          tier: "lowest",
          deviation: Number.POSITIVE_INFINITY,
        }),
      );
    }
  });
});
