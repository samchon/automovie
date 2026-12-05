import {
  AutoMovieHumanoidBone,
  IAutoMovieMesh,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  type IAutoMovieBoneBuffer,
  type IAutoMovieCompileSweepFeature,
  type IAutoMovieCompileSweepFeatureOutput,
  type IAutoMovieCompileSweepGuideOutput,
  type IAutoMovieFitSubdivisionLimit,
  type IAutoMovieHoldSurfaceGirths,
  type IAutoMovieInterpolateMonotone,
  type IAutoMovieInterpolateSpline,
  type IAutoMovieLocateSurfaceCoordinate,
  type IAutoMovieLocateSurfaceVertices,
  type IAutoMovieLocateSweepPoint,
  type IAutoMovieMapSurfaceTier,
  type IAutoMovieMeshSweep,
  type IAutoMovieMeshTarget,
  type IAutoMovieOrientSweep,
  type IAutoMovieParameterizeSweepSection,
  type IAutoMoviePlanSurfaceRigPatches,
  type IAutoMoviePlanSurfaceRigPatchesOutput,
  type IAutoMoviePoseSurfaceNetwork,
  type IAutoMoviePoseSweep,
  type IAutoMoviePrepareSurfaceConstruction,
  type IAutoMoviePreserveSweepVolume,
  type IAutoMovieProfilePoint,
  type IAutoMovieRegionRing,
  type IAutoMovieRegionTriangulation,
  type IAutoMovieResolvedBone,
  type IAutoMovieRigSurfaceBridge,
  type IAutoMovieRigSurfaceCurve,
  type IAutoMovieRigSurfaceNetwork,
  type IAutoMovieRigSweep,
  type IAutoMovieSampleParameterSweep,
  type IAutoMovieSampleSurfaceNetwork,
  type IAutoMovieSampleSweepSection,
  type IAutoMovieSolveSubdivisionLimit,
  type IAutoMovieSubdivisionParameter,
  type IAutoMovieSubdivisionStencil,
  type IAutoMovieSurfaceCage,
  type IAutoMovieSurfaceConstruction,
  type IAutoMovieSurfaceCoordinate,
  type IAutoMovieSurfaceCurveRig,
  type IAutoMovieSurfaceLayout,
  type IAutoMovieSurfaceLocation,
  type IAutoMovieSurfaceNetwork,
  type IAutoMovieSurfacePoint,
  type IAutoMovieSurfaceRegistry,
  type IAutoMovieSurfaceRig,
  type IAutoMovieSurfaceSample,
  type IAutoMovieSweep,
  type IAutoMovieSweepBinding,
  type IAutoMovieSweepFrame,
  type IAutoMovieSweepOrientation,
  type IAutoMovieSweepPath,
  type IAutoMovieSweepRig,
  type IAutoMovieSweepSection,
  type IAutoMovieSweepSectionPolygon,
  type IAutoMovieSweepSectionRadial,
  type IAutoMovieSweepSpine,
  type IAutoMovieSweepSurface,
  type IAutoMovieSweepTransport,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineGeometry } from "./AutoMovieEngineGeometry";
import { AutoMovieEngineMonotone } from "./AutoMovieEngineMonotone";
import { AutoMovieEnginePlanarArea } from "./AutoMovieEnginePlanarArea";
import { AutoMovieEngineSpline } from "./AutoMovieEngineSpline";
import { AutoMovieEngineSweepRotation } from "./AutoMovieEngineSweepRotation";
import { canonicalRegion } from "../internal/planar-region/canonicalRegion";
import { trianglesOf } from "../internal/planar-region/trianglesOf";
import { checkBindingNames } from "../internal/mesh-sweep/checkBindingNames";
import { createBoneMotion } from "../internal/mesh-sweep/createBoneMotion";
import { readSurfaceFaceCoordinates } from "../internal/mesh-sweep/readSurfaceFaceCoordinates";

/** Curve samples per segment when bracketing a polar angle. */
const DENSITY: number = 64;

/** Fewest curve samples whatever the segment count. */
const MINIMUM_SAMPLES: number = 1024;

/** Bisection steps that place a radius on the curve. */
const BISECTIONS: number = 40;

/** Dense samples per curve segment that seed the nearest-point search. */
const COMPILE_SWEEP_FEATURE_DENSITY: number = 16;

/** Newton steps that refine the nearest point on the curve. */
const NEWTON: number = 4;

/** Most rest fits the girth solve runs. */
const MAX_ITERATIONS: number = 24;

/** Largest perimeter error the solve accepts, relative to the perimeter. */
const TOLERANCE: number = 1e-9;

/** Five Gauss-Legendre nodes on 0 to 1 with weights, exact to degree nine. */
const GAUSS: ReadonlyArray<readonly [number, number]> = [
  [0.5 - 0.453089922969332, 0.118463442528095],
  [0.5 - 0.269234655052841, 0.239314335249683],
  [0.5, 0.284444444444444],
  [0.5 + 0.269234655052841, 0.239314335249683],
  [0.5 + 0.453089922969332, 0.118463442528095],
];

/**
 * Newton steps that invert one face's bilinear map.
 *
 * Each roughly squares the error of a convex quad.
 */
const LOCATE_SURFACE_COORDINATE_NEWTON: number = 30;

/** How far outside a face local coordinates may fall, for shared edges. */
const SLACK: number = 1e-9;

/**
 * Scale below which the solve uses axis-relative coordinates.
 *
 * This keeps products of two chart derivatives inside the working range.
 */
const NORMALIZE_BELOW: number = 2 ** -450;

/** Even spine samples bracketing a sign change of the plane distance. */
const SAMPLES: number = 128;

/** Bisection steps that place the plane on the point. */
const LOCATE_SWEEP_POINT_BISECTIONS: number = 48;

/** Spine samples of the midpoint rule. */
const STEPS: number = 400;

/** Directions of each section's area. */
const DIRECTIONS: number = 256;

/**
 * Shortest tangent part a curve keeps in a sweep's tangent plane.
 *
 * Less is refused as meeting the sweep along its normal.
 */
const FLAT: number = 1e-9;

/** Secant steps that settle the joint scale of volume preservation. */
const ROUNDS: number = 8;

/** Relative volume error at which volume preservation stops. */
const SETTLE_SWEEP_VOLUME_TOLERANCE: number = 1e-6;

/** Most Jacobi sweeps one solve runs. */
const SOLVE_SUBDIVISION_LIMIT_MAX_ITERATIONS: number = 2000;

/** Convergence threshold on the largest residual, relative to extent. */
const SOLVE_SUBDIVISION_LIMIT_TOLERANCE: number = 1e-10;

/**
 * Transport samples per spine segment.
 *
 * The frame between samples takes one more reflection step.
 */
const TRANSPORT_SWEEP_SPINE_DENSITY: number = 64;

/** Public operations for Auto Movie Engine Sweep. */
export namespace AutoMovieEngineSweep {
  /**
   * Admit a finite sweep displacement feature.
   *
   * Require positive width, at least two points, in-domain points and one
   * value mode. Refusal names the indexed feature.
   */
  export function checkSweepFeature(
    f: IAutoMovieSweep.IFeature,
    index: number,
  ): void {
    if (f.width <= 0)
      throw new Error(`sweep feature ${index} width must be positive`);
    if (f.points.length < 2)
      throw new Error(`sweep feature ${index} needs at least two points`);
    const relative: boolean = f.points[0]!.offset !== undefined;
    f.points.forEach((p: IAutoMovieSweep.IFeaturePoint): void => {
      if (p.at < 0 || p.at > 1)
        throw new Error(
          `sweep feature ${index} point lies off the surface's domain`,
        );
      if (
        (p.offset !== undefined) !== relative ||
        (p.radius !== undefined) === relative
      )
        throw new Error(
          `sweep feature ${index} must give every point either a radius or an offset`,
        );
      if (!relative && p.radius! <= 0)
        throw new Error(`sweep feature ${index} radius must be positive`);
    });
  }

  /**
   * Compile a guide's wrapped angle and positive radius profile.
   *
   * An invalid profile or radius query throws.
   */
  export function compileSweepGuide(
    guide: IAutoMovieSweep.IGuide,
    index: number,
  ): IAutoMovieCompileSweepGuideOutput {
    return {
      angle: ((guide.angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI),
      radius: compileSweepProfile(guide.radii, `sweep guide ${index}`),
    };
  }

  /**
   * Compile a positive radius or scale over the full spine.
   *
   * Require increasing knots spanning `0` to `1` . Refuse invalid data and
   * nonpositive or nonfinite spline queries.
   */
  export function compileSweepProfile(
    entries: readonly IAutoMovieSweep.IKnot[],
    what: string,
  ): (u: number) => number {
    if (
      entries.length < 2 ||
      entries[0]!.at !== 0 ||
      entries[entries.length - 1]!.at !== 1
    )
      throw new Error(`${what} must span the spine from at 0 to at 1`);
    entries.forEach((knot: IAutoMovieSweep.IKnot): void => {
      if (knot.value <= 0) throw new Error(`${what} values must be positive`);
    });
    const curve: (u: number) => number = interpolateSpline({
      knots: entries.map((knot: IAutoMovieSweep.IKnot): number => knot.at),
      values: entries.map((knot: IAutoMovieSweep.IKnot): number => knot.value),
    });
    return (u: number): number => {
      const value: number = curve(u);
      if (value <= 0) throw new Error(`${what} is not positive at u ${u}`);
      return value;
    };
  }

  /**
   * Lay out the sweep rig's sweep, transition, Coons and bridge blocks.
   *
   * Preserve vertex registration order and cell reaches. Bind bridge probes
   * after cell resolution and before sealing. Invalid or overlapping patches,
   * duplicate names and incompatible sides or loops throw.
   */
  export function planSurfaceRigPatches(
    props: IAutoMoviePlanSurfaceRigPatches.IProps,
  ): IAutoMoviePlanSurfaceRigPatchesOutput {
    const {
      network,
      registry,
      sweepRig,
      count,
      sweepKey,
      sample,
      loop,
    }: typeof props = props;
    const { writers, reserve, admit, existing }: IAutoMovieSurfaceRegistry =
      registry;
    // a bridge may run along a network curve no patch samples, but a sweep point it names must be one a patch made
    function joined(point: IAutoMovieSurfaceSample, what: string): number {
      return point.key.startsWith("s|")
        ? existing(point.key, what)
        : admit(point);
    }
    const blend: Set<number> = new Set();
    const layout: IAutoMovieSurfaceLayout = layoutSurfacePatches(network);
    const { emit }: IAutoMovieSurfaceLayout = layout;
    const names: Set<string> = new Set();

    const order: number[] = network.patches
      .map((_: IAutoMovieSurfaceNetwork.IPatch, p: number): number => p)
      .sort(
        (a: number, b: number): number =>
          Number(network.patches[a]!.type === "bridge") -
            Number(network.patches[b]!.type === "bridge") || a - b,
      );
    for (const p of order) {
      const patch: IAutoMovieSurfaceNetwork.IPatch = network.patches[p]!;
      const what: string = `patch ${patch.name}`;
      if (names.has(patch.name))
        throw new Error(`patch name ${patch.name} repeats`);
      names.add(patch.name);
      if (patch.type === "sweep") {
        const columns: number = count(patch.columns, what);
        const rows: number = count(patch.rows, what);
        const { start: u0, end: u1 } = patch.u;
        const { start: v0, end: v1 } = patch.v;
        if (u0 < 0 || u1 > 1 || u1 <= u0)
          throw new Error(`${what} u range must increase within 0 to 1`);
        if (v1 <= v0 || v1 - v0 > 1)
          throw new Error(`${what} v range must increase by at most one turn`);
        sweepRig(patch.sweep);
        const du: number = (u1 - u0) / rows;
        const dv: number = (v1 - v0) / columns;
        const grid: number[][] = Array.from(
          { length: rows + 1 },
          (_: unknown, j: number): number[] => {
            const u: number = j === rows ? u1 : u0 + ((u1 - u0) * j) / rows;
            const [ub, ua]: [number, number] = reachSurfaceCell(
              du,
              j === 0,
              j === rows,
            );
            return Array.from(
              { length: columns + 1 },
              (__: unknown, i: number): number => {
                const v: number =
                  i === columns ? v1 : v0 + ((v1 - v0) * i) / columns;
                const [vb, va]: [number, number] = reachSurfaceCell(
                  dv,
                  i === 0,
                  i === columns,
                );
                return admit({
                  key: sweepKey(patch.sweep, u, v),
                  writer: (): ((out: Float64Array, at: number) => void) =>
                    sweepRig(patch.sweep).sample(u, v, [0, 0, 0, 0]),
                  point: { sweep: patch.sweep, u, v, cell: [ub, ua, vb, va] },
                  sweep: null,
                  curve: null,
                });
              },
            );
          },
        );
        emit(p, grid, columns, rows, false);
      } else if (patch.type === "transition") {
        const { start: u0, end: u1 } = patch.u;
        const { start: v0, end: v1 } = patch.v;
        if (u0 < 0 || u1 > 1 || u1 <= u0)
          throw new Error(`${what} u range must increase within 0 to 1`);
        if (v1 <= v0 || v1 - v0 > 1)
          throw new Error(`${what} v range must increase by at most one turn`);
        const start: number = count(patch.start, what);
        const end: number = count(patch.end, what);
        const rows: number = count(patch.rows, what);
        const fine: number = Math.max(start, end);
        // every corner is a sweep point; its cell reaches the finer ring's spacing round and half a row along
        const quads: Array<Array<[number, number, number]>> =
          layoutSurfaceTransition(start, end, rows).map(
            (
              quad: Array<
                [
                  Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
                  Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
                  Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
                  Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
                ]
              >[number],
            ): Array<[number, number, number]> =>
              quad.map(
                ({
                  s,
                  t,
                }: Array<
                  [
                    Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
                    Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
                    Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
                    Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
                  ]
                >[number][number]): [number, number, number] => {
                  const u: number = t === 1 ? u1 : u0 + (u1 - u0) * t;
                  const v: number = s === 1 ? v1 : v0 + (v1 - v0) * s;
                  const across: number = (v1 - v0) / fine;
                  const along: number = (u1 - u0) / (2 * rows);
                  return [
                    admit({
                      key: sweepKey(patch.sweep, u, v),
                      writer: (): ((out: Float64Array, at: number) => void) =>
                        sweepRig(patch.sweep).sample(u, v, [0, 0, 0, 0]),
                      point: {
                        sweep: patch.sweep,
                        u,
                        v,
                        cell: [
                          t === 0 ? Infinity : along,
                          t === 1 ? Infinity : along,
                          across,
                          across,
                        ],
                      },
                      sweep: null,
                      curve: null,
                    }),
                    s,
                    t,
                  ];
                },
              ),
          );
        layout.emitFaces(p, quads, fine, rows);
      } else if (patch.type === "coons") {
        const [bottom, right, top, left]: [
          IAutoMovieSurfaceSample[],
          IAutoMovieSurfaceSample[],
          IAutoMovieSurfaceSample[],
          IAutoMovieSurfaceSample[],
        ] = patch.sides.map(
          (
            e: IAutoMovieSurfaceNetwork.IEdge,
            k: number,
          ): IAutoMovieSurfaceSample[] => sample(e, `${what} side ${k}`),
        ) as [
          IAutoMovieSurfaceSample[],
          IAutoMovieSurfaceSample[],
          IAutoMovieSurfaceSample[],
          IAutoMovieSurfaceSample[],
        ];
        const columns: number = bottom.length - 1;
        const rows: number = right.length - 1;
        if (top.length !== bottom.length || left.length !== right.length)
          throw new Error(`${what} opposite sides differ in count`);
        const ends: Array<
          [IAutoMovieSurfaceSample[], IAutoMovieSurfaceSample[]]
        > = [
          [bottom, right],
          [right, top],
          [top, left],
          [left, bottom],
        ];
        ends.forEach(
          (
            [a, b]: [IAutoMovieSurfaceSample[], IAutoMovieSurfaceSample[]],
            k: number,
          ): void => {
            if (a[a.length - 1]!.key !== b[0]!.key)
              throw new Error(
                `${what} side ${k} does not end where side ${(k + 1) % 4} starts`,
              );
          },
        );
        function edgeAt(i: number, j: number): IAutoMovieSurfaceSample | null {
          return j === 0
            ? bottom[i]!
            : j === rows
              ? top[columns - i]!
              : i === 0
                ? left[rows - j]!
                : i === columns
                  ? right[j]!
                  : null;
        }
        const grid: number[][] = Array.from(
          { length: rows + 1 },
          (_: unknown, j: number): number[] =>
            Array.from(
              { length: columns + 1 },
              (__: unknown, i: number): number => {
                const e: IAutoMovieSurfaceSample | null = edgeAt(i, j);
                return e === null ? -1 : admit(e);
              },
            ),
        );
        for (let j: number = 1; j < rows; ++j)
          for (let i: number = 1; i < columns; ++i) {
            grid[j]![i] = reserve(`p|${p}|${i}|${j}`);
            blend.add(grid[j]![i]!);
          }
        writers.push(rigSurfaceCoons(grid));
        emit(p, grid, columns, rows, false);
      } else {
        const rows: number = count(patch.rows, what);
        const a: IAutoMovieSurfaceSample[] = loop(
          patch.from.edges,
          `${what} from loop`,
        );
        const b: IAutoMovieSurfaceSample[] = loop(
          patch.to.edges,
          `${what} to loop`,
        );
        if (a.length !== b.length)
          throw new Error(
            `${what} loops differ in count, ${a.length} and ${b.length}`,
          );
        const tension: number = patch.tension ?? 1;
        if (tension <= 0) throw new Error(`${what} tension must be positive`);
        const n: number = a.length;
        const fromIndex: number[] = a.map(
          (x: IAutoMovieSurfaceSample): number => joined(x, `${what} from loop`),
        );
        const toIndex: number[] = b.map((x: IAutoMovieSurfaceSample): number =>
          joined(x, `${what} to loop`),
        );
        const probes: number[] = new Array<number>(2 * n).fill(-1);
        [...a, ...b].forEach(
          (point: IAutoMovieSurfaceSample, slot: number): void => {
            if (point.sweep === null) return;
            const sweep: NonNullable<IAutoMovieSurfaceSample["sweep"]> =
              point.sweep;
            registry.bindSweep(
              point.key,
              (resolved: IAutoMovieSurfaceRegistry.ISweep | null): void => {
                if (resolved === null)
                  throw new Error(
                    "a bridge probe needs a registered geometric sweep sample",
                  );
                probes[slot] = sweep.rig.probe(
                  resolved.u,
                  resolved.v,
                  resolved.cell,
                );
              },
            );
          },
        );
        const grid: number[][] = Array.from(
          { length: rows + 1 },
          (): number[] => new Array<number>(n),
        );
        const interior: number[] = [];
        for (let k: number = 0; k < n; ++k) {
          grid[0]![k] = fromIndex[k]!;
          grid[rows]![k] = toIndex[k]!;
          for (let j: number = 1; j < rows; ++j) {
            const target: number = reserve(`p|${p}|${k}|${j}`);
            grid[j]![k] = target;
            interior.push(target);
            blend.add(target);
          }
        }
        writers.push(
          rigSurfaceBridge({
            from: a,
            to: b,
            fromIndex,
            toIndex,
            fromRule: patch.from.tangent,
            toRule: patch.to.tangent,
            probes,
            rows,
            tension,
            interior,
          }),
        );
        emit(p, grid, n, rows, true);
      }
    }

    layout.check();
    return { layout, blend };
  }

  /**
   * Register observation writers and read them after the final rest solve.
   *
   * Observations preserve cage topology and sampling cells. Curves use the
   * patch-boundary rig, and features use the compiled domain path. The reader
   * yields owned polylines once. Invalid segment counts and refused sweeps or
   * curves throw.
   */
  export function prepareSurfaceConstruction(
    props: IAutoMoviePrepareSurfaceConstruction.IProps,
  ): () => IAutoMovieSurfaceConstruction[] {
    const samples: IAutoMovieSurfaceConstruction.ISamples | undefined =
      props.samples;
    if (samples === undefined) return (): IAutoMovieSurfaceConstruction[] => [];
    const kinds: readonly (keyof IAutoMovieSurfaceConstruction.ISamples)[] = [
      "station",
      "line",
      "feature",
      "curve",
    ];
    for (const kind of kinds) {
      const count: number = samples[kind];
      if (count < (kind === "station" ? 3 : 1))
        throw new Error(
          `construction ${kind} count must be a positive safe integer${kind === "station" ? " of at least three" : ""}`,
        );
    }
    for (const key of Object.keys(samples))
      if (
        !kinds.some(
          (kind: keyof IAutoMovieSurfaceConstruction.ISamples): boolean =>
            kind === key,
        )
      )
        throw new Error(`unknown construction sample count ${key}`);
    const entries: IEntry[] = [];
    function add(
      kind: IAutoMovieSurfaceConstruction["kind"],
      name: string,
      closed: boolean,
      count: number,
      make: (t: number) => (out: Float64Array, at: number) => void,
    ): void {
      entries.push({
        kind,
        name,
        closed,
        writers: Array.from(
          { length: count + (closed ? 0 : 1) },
          (_: unknown, i: number): IWriter => make(i / count),
        ),
      });
    }
    for (const [name, sweep] of Object.entries(props.network.sweeps)) {
      const rig: IAutoMovieSweepRig = props.sweepRig(name);
      function point(
        u: number,
        v: number,
      ): (out: Float64Array, at: number) => void {
        return rig.sample(u, v, [0, 0, 0, 0]);
      }
      add("spine", name, false, samples.line, (u: number): IWriter => {
        const frame: number = 12 * rig.frame(u);
        return (out: Float64Array, at: number): void => {
          for (let c: number = 0; c < 3; ++c)
            out[at + c] = rig.frames[frame + c]!;
        };
      });
      for (const station of sweep.stations)
        add(
          "station",
          name,
          true,
          samples.station,
          (v: number): IWriter => point(station.at, v),
        );
      for (const guide of sweep.guides ?? [])
        add(
          "guide",
          name,
          false,
          samples.line,
          (u: number): IWriter => point(u, guide.angle / (2 * Math.PI)),
        );
      for (let index: number = 0; index < (sweep.features?.length ?? 0); ++index)
        add(
          "feature",
          name,
          false,
          samples.feature *
            Math.max(1, sweep.features![index]!.points.length - 1),
          (t: number): IWriter => {
            const domain: IPrepareSurfaceConstructionDomain = rig.surface.feature(
              index,
              t,
            );
            return point(domain.u, domain.v);
          },
        );
    }
    for (const [name, curve] of Object.entries(props.network.curves ?? {})) {
      const rig: IAutoMovieSurfaceCurveRig = props.curveRig(name, curve);
      add(
        "curve",
        name,
        false,
        samples.curve,
        (t: number): IWriter =>
          (out: Float64Array, at: number): void =>
            rig.point(t, out, at),
      );
    }
    return (): IAutoMovieSurfaceConstruction[] => {
      const result: IAutoMovieSurfaceConstruction[] = entries.map(
        (entry: IEntry): IAutoMovieSurfaceConstruction => {
          const points: Float64Array = new Float64Array(
            3 * entry.writers.length,
          );
          entry.writers.forEach((write: IWriter, i: number): void =>
            write(points, 3 * i),
          );
          return {
            kind: entry.kind,
            name: entry.name,
            closed: entry.closed,
            points: Array.from(points),
          };
        },
      );
      entries.length = 0;
      return result;
    };
  }

  /**
   * Bind an in-place scale writer to a sealed sweep rig.
   *
   * Update shared orientation before writing scales. Settle to the authored
   * rest volume using prepared section moments. Apply the network's girth
   * corrections afterward.
   */
  export function preserveSweepVolume(
    props: IAutoMoviePreserveSweepVolume.IProps,
  ): () => void {
    const {
      surface,
      orientation,
      joints,
      scaleU,
      girth,
      scales,
      writeFrame,
    }: typeof props = props;
    const sweep: IAutoMovieSweep = surface.sweep;
    const moments: Float64Array = momentSweepSections(surface);
    const steps: number = moments.length / 3;
    const planes: Float64Array = new Float64Array(12 * (2 * steps + 1));
    const middles: Float64Array = new Float64Array(steps);
    // the rest volume, from the same moments with the rest planes and scale, as `measureSweepVolume` sums it
    for (let j: number = 0; j <= 2 * steps; ++j)
      writeFrame(surface.frame(j / (2 * steps)), planes, 12 * j);
    for (let i: number = 0; i < steps; ++i)
      middles[i] = surface.scale((i + 0.5) / steps);
    const changes: Float64Array = new Float64Array(moments.length);
    writeSweepVolumeChanges(planes, changes);
    const target: number = sumSweepVolume(moments, middles, changes);
    const { knots, scaleAtKnot }: IPreparedJointScale = prepareJointScale(
      sweep,
      joints,
    );
    const values: Float64Array = new Float64Array(knots.length);
    const curvature: Float64Array = new Float64Array(knots.length);
    const work: Float64Array = new Float64Array(7 * knots.length + 17);
    const settled: Float64Array = new Float64Array(scaleU.length);
    let tension: number = 0;
    function profile(factor: number): void {
      for (let k: number = 0; k < knots.length; ++k)
        values[k] = scaleAtKnot(k, factor);
      tension = AutoMovieEngineSpline.fit(
        knots,
        values,
        knots.length,
        0,
        curvature,
        work,
      );
    }
    function at(u: number): number {
      return AutoMovieEngineSpline.evaluate(
        knots,
        values,
        curvature,
        knots.length,
        0,
        tension,
        u,
      );
    }
    function volume(factor: number): number {
      profile(factor);
      readSweepVolumeScales(at, middles);
      return sumSweepVolume(moments, middles, changes);
    }
    profile(1);
    const unitScales: Float64Array = new Float64Array(steps);
    readSweepVolumeScales(at, unitScales);
    return (): void => {
      for (let j: number = 0; j <= 2 * steps; ++j)
        orientation.frame(j / (2 * steps), planes, 12 * j);
      writeSweepVolumeChanges(planes, changes);
      // The search leaves its final trial's spline in the fit buffers.
      const unitVolume: number = sumSweepVolume(moments, unitScales, changes);
      settleVolumeFromUnitTrial(target, unitVolume, volume);
      for (let k: number = 0; k < scaleU.length; ++k) {
        const value: number = at(scaleU[k]!) * girth[k]!;
        if (value <= 0 || AutoMovieEngineMath.overflowsBinary64(value))
          throw new Error("posed sweep scale is not positive or overflows");
        settled[k] = value;
      }
      scales.set(settled);
    };
  }

  /**
   * Read a sample's neighbouring cell reaches on one axis.
   *
   * An absent reach is infinite. Negative steps reverse below and above.
   */
  export function reachSurfaceCell(
    step: number,
    first: boolean,
    last: boolean,
  ): [number, number] {
    const size: number = Math.abs(step);
    if (step === 0) return [Infinity, Infinity];
    const back: number = first ? Infinity : size;
    const ahead: number = last ? Infinity : size;
    return step > 0 ? [back, ahead] : [ahead, back];
  }

  /**
   * Bind a fixed-cell writer for parameter-corresponding sweep sections.
   *
   * Average signed coordinates before world placement, applying the scale
   * inside the axial average. Coordinates are in model metres. Rejection of
   * invalid or unrepresentable reaches, weights or coordinates leaves the
   * output untouched.
   */
  export function sampleParameterSweep(
    props: IAutoMovieSampleParameterSweep.IProps,
  ): (out: Float64Array, offset: number) => void {
    const us: Array<[number, number]> = tent(props.cell[0], props.cell[1]);
    const vs: Array<[number, number]> = tent(props.cell[2], props.cell[3]);
    const slots: Int32Array = new Int32Array(us.length);
    const xs: Float64Array = new Float64Array(us.length);
    const ys: Float64Array = new Float64Array(us.length);
    const weights: Float64Array = new Float64Array(us.length);
    const vx: Float64Array = new Float64Array(vs.length);
    const vy: Float64Array = new Float64Array(vs.length);
    const parameters: number[] = vs.map(
      ([dv]: [number, number]): number => props.v + dv,
    );
    const vw: Float64Array = Float64Array.from(
      vs,
      (entry: [number, number]): number => entry[1],
    );
    const mean: Float64Array = new Float64Array(2);
    for (let k: number = 0; k < us.length; k++) {
      const at: number = Math.min(1, Math.max(0, props.u + us[k]![0]));
      slots[k] = props.scale(at);
      weights[k] = us[k]![1];
      for (let j: number = 0; j < vs.length; j++) {
        const point: ReturnType<IAutoMovieSweepSurface["shape"]> =
          props.surface.shape(at, parameters[j]!);
        vx[j] = point.x;
        vy[j] = point.y;
      }
      average(vx, vy, vw, mean);
      xs[k] = mean[0]!;
      ys[k] = mean[1]!;
    }
    const sx: Float64Array = new Float64Array(us.length);
    const sy: Float64Array = new Float64Array(us.length);
    return (out: Float64Array, offset: number): void => {
      for (let k: number = 0; k < slots.length; k++) {
        const scale: number = props.readScale(slots[k]!);
        const x: number = xs[k]! * scale,
          y: number = ys[k]! * scale;
        if (
          scale <= 0 ||
          ((xs[k] !== 0 || ys[k] !== 0) && x === 0 && y === 0) ||
          AutoMovieEngineMath.overflowsBinary64(x) ||
          AutoMovieEngineMath.overflowsBinary64(y)
        )
          throw new Error("scaled parameter sweep sample is not representable");
        sx[k] = x;
        sy[k] = y;
      }
      average(sx, sy, weights, mean);
      const frame: Float64Array = props.frames();
      const at: number = props.frame;
      const x: number =
        frame[at]! + (frame[at + 3]! * mean[0]! + frame[at + 6]! * mean[1]!);
      const y: number =
        frame[at + 1]! +
        (frame[at + 4]! * mean[0]! + frame[at + 7]! * mean[1]!);
      const z: number =
        frame[at + 2]! +
        (frame[at + 5]! * mean[0]! + frame[at + 8]! * mean[1]!);
      out[offset] = x;
      out[offset + 1] = y;
      out[offset + 2] = z;
    };
  }

  /**
   * Sample a surface network's rest control cage at one tier.
   *
   * Limit fitting defaults to enabled. Apply {@link rigSurfaceNetwork} 's
   * topology and refusals. For repeated posing, prepare the rig once.
   */
  export function sampleSurfaceNetwork(
    props: IAutoMovieSampleSurfaceNetwork.IProps,
  ): IAutoMovieSurfaceCage {
    return AutoMovieEngineSweep.rigSurfaceNetwork(props).cage;
  }

  /**
   * Sample positive radii in metres at evenly spaced polar angles.
   *
   * Start at section +X and advance counterclockwise. Require at least three
   * samples, and a section that winds counterclockwise around its origin. The
   * finite star-shape check can miss changes between probes.
   */
  export function sampleSweepSection(
    props: IAutoMovieSampleSweepSection.IProps,
  ): number[] {
    const { section, count }: typeof props = props;
    if (count < 3)
      throw new Error("section sampling needs an integer count of at least 3");
    const angles: number[] = Array.from(
      { length: count },
      (_: unknown, k: number): number => (2 * Math.PI * k) / count,
    );
    if (section.type === "radial") {
      const m: number = section.radii.length;
      if (m < 3) throw new Error("radial section needs at least three radii");
      section.radii.forEach((r: number, k: number): void => {
        if (r <= 0)
          throw new Error(`radial section radius ${k} must be positive`);
      });
      const radius: (angle: number) => number = interpolateSpline({
        knots: section.radii.map(
          (_: number, k: number): number => (2 * Math.PI * k) / m,
        ),
        values: section.radii,
        period: 2 * Math.PI,
      });
      return angles.map((angle: number): number => {
        const value: number = radius(angle);
        if (value <= 0)
          throw new Error(`radial section is not positive at angle ${angle}`);
        return value;
      });
    }
    const curve: ISampleSweepSectionCurve = parameterizeSweepSection(section);
    if (
      section.type === "superellipse" &&
      (section.centre?.x ?? 0) === 0 &&
      (section.centre?.y ?? 0) === 0
    ) {
      // a centred superellipse's quadrant is |x / a|^n + |y / b|^n = 1, so its polar radius is closed-form
      const half: number[] = [
        section.right,
        section.up,
        section.left,
        section.down,
      ];
      const exponents: number[] = [
        section.exponents.upperRight,
        section.exponents.upperLeft,
        section.exponents.lowerLeft,
        section.exponents.lowerRight,
      ];
      return angles.map((angle: number): number => {
        const q: number = Math.min(3, Math.floor(angle / (Math.PI / 2)));
        const n: number = exponents[q]!;
        const a: number = half[q % 2 === 0 ? q : (q + 1) % 4]!;
        const b: number = half[q % 2 === 0 ? q + 1 : q]!;
        return (
          (Math.abs(Math.cos(angle) / a) ** n +
            Math.abs(Math.sin(angle) / b) ** n) **
          (-1 / n)
        );
      });
    }
    const samples: number = Math.max(MINIMUM_SAMPLES, DENSITY * curve.segments);
    // unwrapped polar angle at each walk parameter, strictly increasing by one turn
    const ts: number[] = [];
    const phis: number[] = [];
    let previous: number = 0;
    let previousRaw: number = 0;
    for (let i: number = 0; i <= samples; ++i) {
      const t: number = i / samples;
      const p: IAutoMovieSweepSection.IPoint = curve.point(t);
      if (Math.hypot(p.x, p.y) === 0)
        throw new Error("section curve passes through its origin");
      const raw: number = Math.atan2(p.y, p.x);
      let phi: number = raw;
      if (i > 0) {
        let step: number = raw - previousRaw;
        step -= 2 * Math.PI * Math.round(step / (2 * Math.PI));
        if (step <= 0)
          throw new Error(
            "section curve must be star-shaped about its origin and counterclockwise",
          );
        phi = previous + step;
      }
      ts.push(t);
      phis.push(phi);
      previous = phi;
      previousRaw = raw;
    }
    if (Math.abs(phis[samples]! - phis[0]! - 2 * Math.PI) > 1e-6)
      throw new Error("section curve must turn once about its origin");
    function angleAt(t: number, near: number): number {
      const p: IAutoMovieSweepSection.IPoint = curve.point(t);
      let phi: number = Math.atan2(p.y, p.x);
      phi += 2 * Math.PI * Math.round((near - phi) / (2 * Math.PI));
      return phi;
    }
    return angles.map((target: number): number => {
      // the target on the walk's unwrapped scale
      const goal: number =
        target + 2 * Math.PI * Math.ceil((phis[0]! - target) / (2 * Math.PI));
      let low: number = 0;
      let high: number = samples;
      while (high - low > 1) {
        const middle: number = (low + high) >> 1;
        if (phis[middle]! <= goal) low = middle;
        else high = middle;
      }
      let a: number = ts[low]!;
      let b: number = ts[high]!;
      for (let step: number = 0; step < BISECTIONS; ++step) {
        const middle: number = (a + b) / 2;
        if (angleAt(middle, goal) <= goal) a = middle;
        else b = middle;
      }
      const p: IAutoMovieSweepSection.IPoint = curve.point((a + b) / 2);
      return Math.hypot(p.x, p.y);
    });
  }

  /**
   * Prepare rest-to-pose motion buffers.
   *
   * Before the first update and after reset, copy points and directions
   * without changing their bits.
   */
  export function bufferBones(
    rest: readonly IAutoMovieResolvedBone[],
  ): IAutoMovieBoneBuffer {
    const count: number = rest.length;
    const bones: AutoMovieHumanoidBone[] = rest.map(
      (b: IAutoMovieResolvedBone): AutoMovieHumanoidBone => b.bone,
    );
    const names: Map<AutoMovieHumanoidBone, number> = new Map(
      bones.map(
        (
          b: AutoMovieHumanoidBone,
          i: number,
        ): [AutoMovieHumanoidBone, number] => [b, i],
      ),
    );
    // rest rotations inverted, rest origins, posed origins, rotations from rest to pose
    const inverse: Float64Array = new Float64Array(4 * count);
    const origins: Float64Array = new Float64Array(3 * count);
    const posed: Float64Array = new Float64Array(3 * count);
    const rotations: Float64Array = new Float64Array(4 * count);
    rest.forEach((b: IAutoMovieResolvedBone, i: number): void => {
      inverse.set(
        [
          b.worldRotation.x,
          b.worldRotation.y,
          b.worldRotation.z,
          b.worldRotation.w,
        ],
        4 * i,
      );
      AutoMovieEngineSweepRotation.normalize(inverse, 4 * i);
      AutoMovieEngineSweepRotation.conjugate(inverse, 4 * i, inverse, 4 * i);
      origins.set(
        [b.worldPosition.x, b.worldPosition.y, b.worldPosition.z],
        3 * i,
      );
    });
    // at rest every motion is the identity, applied as an exact copy
    let resting: boolean = true;
    function reset(): void {
      resting = true;
      for (let i: number = 0; i < count; ++i) {
        rotations[4 * i] = 0;
        rotations[4 * i + 1] = 0;
        rotations[4 * i + 2] = 0;
        rotations[4 * i + 3] = 1;
        for (let a: number = 0; a < 3; ++a)
          posed[3 * i + a] = origins[3 * i + a]!;
      }
    }
    reset();
    function update(list: readonly IAutoMovieResolvedBone[]): void {
      if (list.length !== count)
        throw new Error(`posed bones number ${list.length}, rest bones ${count}`);
      resting = false;
      for (let i: number = 0; i < count; ++i) {
        const b: IAutoMovieResolvedBone = list[i]!;
        if (b.bone !== bones[i])
          throw new Error(`posed bone ${i} is ${b.bone}, rest bone ${bones[i]}`);
        const o: number = 4 * i;
        rotations[o] = b.worldRotation.x;
        rotations[o + 1] = b.worldRotation.y;
        rotations[o + 2] = b.worldRotation.z;
        rotations[o + 3] = b.worldRotation.w;
        AutoMovieEngineSweepRotation.multiply(
          rotations,
          o,
          inverse,
          o,
          rotations,
          o,
        );
        AutoMovieEngineSweepRotation.normalize(rotations, o);
        posed[3 * i] = b.worldPosition.x;
        posed[3 * i + 1] = b.worldPosition.y;
        posed[3 * i + 2] = b.worldPosition.z;
      }
    }
    function copy(
      v: ArrayLike<number>,
      vi: number,
      out: Float64Array,
      oi: number,
    ): void {
      out[oi] = v[vi]!;
      out[oi + 1] = v[vi + 1]!;
      out[oi + 2] = v[vi + 2]!;
    }
    function turn(
      bone: number,
      v: ArrayLike<number>,
      vi: number,
      out: Float64Array,
      oi: number,
    ): void {
      return resting
        ? copy(v, vi, out, oi)
        : AutoMovieEngineSweepRotation.rotate(
            rotations,
            4 * bone,
            v,
            vi,
            out,
            oi,
          );
    }
    function apply(
      bone: number,
      p: ArrayLike<number>,
      pi: number,
      out: Float64Array,
      oi: number,
    ): void {
      if (resting) return copy(p, pi, out, oi);
      const o: number = 3 * bone;
      out[oi] = p[pi]! - origins[o]!;
      out[oi + 1] = p[pi + 1]! - origins[o + 1]!;
      out[oi + 2] = p[pi + 2]! - origins[o + 2]!;
      AutoMovieEngineSweepRotation.rotate(
        rotations,
        4 * bone,
        out,
        oi,
        out,
        oi,
      );
      out[oi] = out[oi]! + posed[o]!;
      out[oi + 1] = out[oi + 1]! + posed[o + 1]!;
      out[oi + 2] = out[oi + 2]! + posed[o + 2]!;
    }
    return {
      bones,
      index: (bone: AutoMovieHumanoidBone): number => {
        const i: number | undefined = names.get(bone);
        if (i === undefined)
          throw new Error(`bone ${bone} is missing from the rest or posed bones`);
        return i;
      },
      update,
      reset,
      apply,
      turn,
      rotations,
    };
  }

  /**
   * Compile an evaluable sweep in metres.
   *
   * Direction correspondence is the default. Guides use Gordon's 1969
   * interpolation and override stations where they disagree. Features apply
   * before the scale profile. Parameter correspondence preserves loops and
   * rejects guides and features.
   *
   * The spine supplies the section frame, with station rotations interpolated
   * and held beyond their knots. The surface retains the authored sweep.
   * Rejected features, profiles, station data and nonpositive or nonfinite
   * queries throw.
   */
  export function compileSweep(sweep: IAutoMovieSweep): IAutoMovieSweepSurface {
    const transport: IAutoMovieSweepTransport =
      AutoMovieEngineSweep.loadSweepSpine(sweep.spine, true);
    const path: IAutoMovieSweepPath =
      AutoMovieEngineSweep.pathSweepTransport(transport);
    const stations: IAutoMovieSweep.IStation[] = sweep.stations;
    if (stations.length === 0)
      throw new Error("sweep needs at least one station");
    stations.forEach((s: IAutoMovieSweep.IStation, k: number): void => {
      if (s.at < 0 || s.at > 1)
        throw new Error(
          `sweep station ${k} must lie on the spine, at from 0 to 1`,
        );
      if (k > 0 && s.at <= stations[k - 1]!.at)
        throw new Error(`sweep station ${k} does not follow station ${k - 1}`);
    });
    const knots: number[] = stations.map(
      (s: IAutoMovieSweep.IStation): number => s.at,
    );
    const byParameter: boolean = sweep.correspondence === "parameter";
    const holes: number = stations[0]!.holes?.length ?? 0;
    stations.forEach((s: IAutoMovieSweep.IStation, k: number): void => {
      if ((s.holes?.length ?? 0) !== holes)
        throw new Error(
          `sweep station ${k} must declare the same ${holes} holes as station 0`,
        );
    });
    if (!byParameter && holes > 0)
      throw new Error("sweep holes need parameter correspondence");
    if (
      byParameter &&
      ((sweep.guides?.length ?? 0) > 0 || (sweep.features?.length ?? 0) > 0)
    )
      throw new Error(
        "sweep guides and features need direction correspondence",
      );
    const loops: ICompiledLoop[] = byParameter
      ? Array.from(
          { length: 1 + holes },
          (_: unknown, l: number): ICompiledLoop =>
            compileLoop(
              stations.map(
                (s: IAutoMovieSweep.IStation): IAutoMovieSweepSection =>
                  l === 0 ? s.section : s.holes![l - 1]!,
              ),
              knots,
              l,
            ),
        )
      : [];
    const radii: number[][] = byParameter
      ? []
      : stations.map((s: IAutoMovieSweep.IStation): number[] =>
          AutoMovieEngineSweep.sampleSweepSection({
            section: s.section,
            count: GUIDE_DIRECTIONS,
          }),
        );
    const profiles: Array<(u: number) => number> = byParameter
      ? []
      : Array.from(
          { length: GUIDE_DIRECTIONS },
          (_: unknown, d: number): ((u: number) => number) =>
            AutoMovieEngineSweep.interpolateSpline({
              knots,
              values: radii.map((r: number[]): number => r[d]!),
            }),
        );
    const guides: IAutoMovieCompileSweepGuideOutput[] = (sweep.guides ?? [])
      .map(AutoMovieEngineSweep.compileSweepGuide)
      .sort(
        (
          a: IAutoMovieCompileSweepGuideOutput,
          b: IAutoMovieCompileSweepGuideOutput,
        ): number => a.angle - b.angle,
      );
    guides.forEach((g: IAutoMovieCompileSweepGuideOutput, k: number): void => {
      if (k > 0 && g.angle === guides[k - 1]!.angle)
        throw new Error("sweep guides must have distinct directions");
    });
    const correctRow: ReturnType<typeof prepareGuideCorrection> | undefined =
      guides.length === 0 ? undefined : prepareGuideCorrection(guides);
    const scale: ((u: number) => number) | null =
      sweep.scale === undefined
        ? null
        : AutoMovieEngineSweep.compileSweepProfile(sweep.scale, "sweep scale");
    (sweep.features ?? []).forEach(AutoMovieEngineSweep.checkSweepFeature);
    const featureRadius: number =
      (sweep.features?.length ?? 0) === 0
        ? 0
        : radii.reduce(
            (sum: number, row: number[]): number =>
              row.reduce(
                (total: number, radius: number): number => total + radius,
                sum,
              ),
            0,
          ) / Math.max(1, radii.length * GUIDE_DIRECTIONS);
    const features: IAutoMovieCompileSweepFeatureOutput[] = (
      sweep.features ?? []
    ).map(
      (f: IAutoMovieSweep.IFeature): IAutoMovieCompileSweepFeatureOutput =>
        prepareSweepFeature(
          f,
          {
            length: path.length,
            // The mean station radius spaces a feature's knots in metres.
            radius: featureRadius,
          },
          guided,
        ),
    );

    function row(u: number): Float64Array {
      const base: Float64Array = new Float64Array(GUIDE_DIRECTIONS);
      for (let d: number = 0; d < GUIDE_DIRECTIONS; ++d)
        base[d] = profiles[d]!(u);
      return correctRow === undefined ? base : correctRow(base, u);
    }
    function guided(u: number, angle: number, radii?: Float64Array): number {
      const at: number = Math.min(1, Math.max(0, u));
      const x: number =
        ((((angle / (2 * Math.PI)) % 1) + 1) % 1) * GUIDE_DIRECTIONS;
      const d: number = Math.floor(x) % GUIDE_DIRECTIONS;
      const next: number = (d + 1) % GUIDE_DIRECTIONS;
      const t: number = x - Math.floor(x);
      const r: Float64Array | undefined =
        radii ?? (guides.length === 0 ? undefined : row(at));
      const value: number =
        r === undefined
          ? profiles[d]!(at) * (1 - t) + profiles[next]!(at) * t
          : r[d]! * (1 - t) + r[next]! * t;
      if (value <= 0)
        throw new Error(`sweep profile is not positive at u ${u}`);
      return value;
    }
    function directional(u: number, v: number, radii?: Float64Array): number {
      const angle: number = 2 * Math.PI * v;
      const current: Float64Array | undefined =
        radii ?? (correctRow === undefined ? undefined : row(u));
      const own: number = guided(u, angle, current);
      const readGuided = (at: number, direction: number): number =>
        guided(at, direction, at === u ? current : undefined);
      let r: number = own;
      for (const feature of features)
        r += feature.displacement(u, angle, own, path.length, readGuided);
      if (r <= 0)
        throw new Error(`featured sweep is not positive at u ${u}, v ${v}`);
      return r;
    }
    function scaleAt(input: number): number {
      return scale === null ? 1 : scale(Math.min(1, Math.max(0, input)));
    }
    // the loop point before the scale profile
    function shaped(
      input: number,
      v: number,
      loop: number = 0,
      radii?: Float64Array,
    ): IAutoMovieSweepSection.IPoint {
      const u: number = Math.min(1, Math.max(0, input));
      if (!byParameter) {
        if (loop !== 0) throw new Error("a sweep by direction has one loop");
        const r: number = directional(u, v, radii);
        const angle: number = 2 * Math.PI * v;
        return { x: r * Math.cos(angle), y: r * Math.sin(angle) };
      }
      const compiled: ICompiledLoop | undefined = loops[loop];
      if (compiled === undefined) throw new Error(`sweep has no loop ${loop}`);
      const point: IAutoMovieSweepSection.IPoint = compiled.point(u, v);
      return point;
    }
    function section(
      input: number,
      v: number,
      loop: number = 0,
    ): IAutoMovieSweepSection.IPoint {
      return scalePoint(shaped(input, v, loop), scaleAt(input));
    }
    function scalePoint(
      p: IAutoMovieSweepSection.IPoint,
      k: number,
    ): IAutoMovieSweepSection.IPoint {
      const x: number = p.x * k;
      const y: number = p.y * k;
      // A finite scale and section point can overflow their product.
      if (
        AutoMovieEngineMath.overflowsBinary64(x) ||
        AutoMovieEngineMath.overflowsBinary64(y)
      )
        throw new Error("scaled sweep section overflows");
      const length: number = Math.hypot(x, y);
      if (
        (length === 0 && (p.x !== 0 || p.y !== 0)) ||
        AutoMovieEngineMath.overflowsBinary64(length)
      )
        throw new Error("scaled sweep section radius vanishes or overflows");
      return { x, y };
    }
    function profile(input: number, v: number, radii?: Float64Array): number {
      const u: number = Math.min(1, Math.max(0, input));
      if (!byParameter) return directional(u, v, radii);
      const p: IAutoMovieSweepSection.IPoint = shaped(u, v, 0);
      const value: number = Math.hypot(p.x, p.y);
      return value;
    }
    function prepareRow(input: number, dense: boolean = true): ISweepSectionRow {
      const u: number = Math.min(1, Math.max(0, input));
      const radii: Float64Array | undefined =
        !byParameter && (dense || guides.length > 0) ? row(u) : undefined;
      return {
        profile: (v: number): number => profile(u, v, radii),
        shape: (v: number, loop: number = 0): IAutoMovieSweepSection.IPoint =>
          shaped(u, v, loop, radii),
      };
    }
    function radius(u: number, v: number): number {
      const shape: number = profile(u, v);
      const value: number = scaleAt(u) * shape;
      // A finite scale and profile can overflow their product.
      if (
        value < 0 ||
        (shape > 0 && value === 0) ||
        AutoMovieEngineMath.overflowsBinary64(value)
      )
        throw new Error("scaled sweep radius is not positive or overflows");
      return value;
    }

    // each station's plane, turned relative to the carried frame by the orientation kernel
    const orientation: IAutoMovieSweepOrientation =
      AutoMovieEngineSweep.orientSweep({
        transport,
        knots: Float64Array.from(knots),
        fixed: sweep.orientation === "fixed",
      });
    stations.forEach((s: IAutoMovieSweep.IStation, k: number): void => {
      if (s.rotation === undefined) return;
      const q: IAutoMovieQuaternion = s.rotation;
      if (Math.hypot(q.x, q.y, q.z, q.w) === 0)
        throw new Error("sweep station rotation must be a non-zero quaternion");
      orientation.given[k] = 1;
      orientation.rotations.set([q.x, q.y, q.z, q.w], 4 * k);
    });
    orientation.update();
    const scratch: Float64Array = new Float64Array(12);
    function vector(at: number): IAutoMovieVector3 {
      return {
        x: scratch[at]!,
        y: scratch[at + 1]!,
        z: scratch[at + 2]!,
      };
    }
    function frame(u: number): IAutoMovieSweepFrame {
      orientation.frame(u, scratch, 0);
      return {
        origin: vector(0),
        x: vector(3),
        y: vector(6),
        normal: vector(9),
      };
    }
    function point(u: number, v: number, loop: number = 0): IAutoMovieVector3 {
      const f: IAutoMovieSweepFrame = frame(u);
      return place(f, section(u, v, loop));
    }
    function place(
      f: IAutoMovieSweepFrame,
      p: IAutoMovieSweepSection.IPoint,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        f.origin,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(f.x, p.x),
          AutoMovieEngineVector3.scale(f.y, p.y),
        ),
      );
    }
    function along(u: number, v: number, loop: number = 0): IAutoMovieVector3 {
      const a: number = Math.max(0, u - GUIDE_STEP);
      const b: number = Math.min(1, u + GUIDE_STEP);
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(point(b, v, loop), point(a, v, loop)),
        1 / (b - a),
      );
    }
    function normal(u: number, v: number, loop: number = 0): IAutoMovieVector3 {
      const f: IAutoMovieSweepFrame = frame(u);
      if (!byParameter && loop !== 0)
        throw new Error("a sweep by direction has one loop");
      const band: ISweepSectionRow = prepareRow(u, false);
      const after: IAutoMovieSweepSection.IPoint = band.shape(
        v + GUIDE_STEP,
        loop,
      );
      const k: number = scaleAt(u);
      const around: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        place(f, scalePoint(after, k)),
        place(f, scalePoint(band.shape(v - GUIDE_STEP, loop), k)),
      );
      return AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(around, along(u, v, loop)),
      );
    }
    const surface: ICompiledSweepSurface = {
      sweep,
      path,
      step: GUIDE_STEP,
      loops: byParameter ? loops.length : 1,
      feature: (index: number, t: number): ICompileSweepFeatureResult => {
        const feature: IAutoMovieCompileSweepFeatureOutput | undefined =
          features[index];
        if (feature === undefined)
          throw new Error(`sweep has no feature ${index}`);
        return feature.point(t);
      },
      radius,
      profile,
      scale: scaleAt,
      shape: shaped,
      section,
      frame,
      point,
      normal,
      along,
      prepareRow,
      scalePoint,
    };
    return surface;
  }

  /**
   * Compile a sweep feature's smooth path and radial displacement.
   *
   * Use the centripetal Catmull-Rom curve of Yuksel, Schaefer and Keyser
   * (2011). The domain distance uses spine length and pre-feature radius in
   * metres. The local search can miss the nearest point. The band vanishes
   * with continuous curvature at its width.
   */
  export function compileSweepFeature(
    feature: IAutoMovieSweep.IFeature,
    scale: IAutoMovieCompileSweepFeature.IScale,
  ): IAutoMovieCompileSweepFeatureOutput {
    return prepareSweepFeature(feature, scale);
  }

  /**
   * Fit quad controls to Catmull-Clark limit targets.
   *
   * Use consistent manifold quads and one packed target per vertex. Pinned
   * controls keep their targets. Return the largest unpinned residual after
   * the extent-scaled tolerance or iteration limit. Invalid indices, isolated
   * vertices and invalid boundary valences throw.
   *
   * The limit stencil follows Halstead, Kass and DeRose (1993).
   */
  export function fitSubdivisionLimit(
    props: IAutoMovieFitSubdivisionLimit.IProps,
  ): IAutoMovieFitSubdivisionLimit.IResult {
    const count: number = props.targets.length / 3;
    const stencil: IAutoMovieSubdivisionStencil = stencilSubdivisionLimit(
      props.faces,
      count,
    );
    const free: Uint8Array = Uint8Array.from(
      { length: count },
      (_: unknown, i: number): number => ((props.pinned?.[i] ?? false) ? 0 : 1),
    );
    const positions: number[] = new Array<number>(3 * count).fill(0);
    const residual: number = solveSubdivisionLimit({
      stencil,
      targets: props.targets,
      free,
      positions,
      scratch: new Float64Array(3 * count),
    });
    return { positions, residual };
  }

  /**
   * Compile a spine curve, tangent and rotation-minimizing frames.
   *
   * Use centripetal Catmull-Rom interpolation from Yuksel, Schaefer and Keyser
   * (2011) and the double-reflection transport of Wang, Juttler, Zheng and Liu
   * (2008). Authored end tangents set direction. Degenerate paths, vanishing
   * tangents or an incompatible start normal throw.
   */
  export function frameSweepSpine(
    spine: IAutoMovieSweepSpine,
  ): IAutoMovieSweepPath {
    return pathSweepTransport(loadSweepSpine(spine, true));
  }

  /**
   * Solve radial factors for declared Catmull-Clark limit perimeters.
   *
   * Require each girth ring to run once around one sweep at a unique station,
   * with regular incident rows and a positive finite perimeter. Use Broyden's
   * joint solve with a `1e-9` tolerance and at most 24 fits. Invalid geometry,
   * unrepresentable updates and nonconvergence throw.
   */
  export function holdSurfaceGirths(
    props: IAutoMovieHoldSurfaceGirths.IProps,
  ): void {
    const declared: IAutoMovieSurfaceNetwork.IRing[] = (
      props.network.rings ?? []
    ).filter(
      (ring: IAutoMovieSurfaceNetwork.IRing): boolean =>
        ring.perimeter !== undefined,
    );
    if (declared.length === 0) return;

    // the sweep and u of a ring running round one sweep at one u, or null
    function level(
      ring: IAutoMovieSurfaceNetwork.IRing,
    ): IHoldSurfaceGirthsLevelResult | null {
      const first: IAutoMovieSurfaceNetwork.IEdge | undefined = ring.edges[0];
      if (first === undefined || first.type !== "sweep") return null;
      let turn: number = 0;
      for (const edge of ring.edges) {
        if (
          edge.type !== "sweep" ||
          edge.sweep !== first.sweep ||
          edge.from.u !== first.from.u ||
          edge.to.u !== first.from.u
        )
          return null;
        turn += edge.to.v - edge.from.v;
      }
      return { sweep: first.sweep, u: first.from.u, turn };
    }

    // each vertex's neighbours, faces and boundary edges
    const neighbours: Array<Set<number>> = Array.from(
      { length: props.vertices },
      (): Set<number> => new Set(),
    );
    const valence: Int32Array = new Int32Array(props.vertices);
    const directed: Set<string> = new Set();
    const together: Set<string> = new Set();
    for (const face of props.faces)
      for (let k: number = 0; k < face.length; ++k) {
        const a: number = face[k]!;
        const b: number = face[(k + 1) % face.length]!;
        neighbours[a]!.add(b);
        neighbours[b]!.add(a);
        ++valence[a]!;
        directed.add(`${a},${b}`);
        for (const c of face) if (c !== a) together.add(`${a},${c}`);
      }
    function regular(v: number): boolean {
      if (valence[v] !== 4 || neighbours[v]!.size !== 4) return false;
      for (const w of neighbours[v]!)
        if (!directed.has(`${v},${w}`) || !directed.has(`${w},${v}`))
          return false;
      return true;
    }

    interface IGirth {
      name: string;
      sweep: string;
      u: number;
      perimeter: number;
      members: number[];
      across: Int32Array;
      controls: Float64Array;
      value: number;
    }
    const girths: IGirth[] = declared.map(
      (ring: IAutoMovieSurfaceNetwork.IRing): IGirth => {
        const perimeter: number = ring.perimeter!;
        if (perimeter <= 0)
          throw new Error(`ring ${ring.name} perimeter must be positive`);
        if (ring.positions !== undefined)
          throw new Error(
            `ring ${ring.name} cannot hold both positions and a perimeter`,
          );
        const at: { sweep: string; u: number; turn: number } | null = level(ring);
        if (at === null || Math.abs(Math.abs(at.turn) - 1) > 1e-9)
          throw new Error(
            `ring ${ring.name} must run once round one sweep at one u to hold a perimeter`,
          );
        const members: number[] = props.rings[ring.name]!;
        const m: number = members.length;
        const across: Int32Array = new Int32Array(2 * m);
        members.forEach((v: number, k: number): void => {
          const before: number = members[(k + m - 1) % m]!;
          const after: number = members[(k + 1) % m]!;
          if (
            !regular(v) ||
            !neighbours[v]!.has(before) ||
            !neighbours[v]!.has(after) ||
            together.has(`${before},${after}`)
          )
            throw new Error(
              `ring ${ring.name} runs through vertex ${v}, which is not a regular interior vertex of a straight row`,
            );
          const others: number[] = [...neighbours[v]!].filter(
            (w: number): boolean => w !== before && w !== after,
          );
          for (const w of others)
            if (!regular(w))
              throw new Error(
                `ring ${ring.name} runs beside vertex ${w}, which is not a regular interior vertex`,
              );
          across[2 * k] = others[0]!;
          across[2 * k + 1] = others[1]!;
        });
        return {
          name: ring.name,
          sweep: at.sweep,
          u: at.u,
          perimeter,
          members,
          across,
          controls: new Float64Array(3 * m),
          value: 1,
        };
      },
    );

    // anchors: the other rings that run round a girth's sweep at one u
    const anchors: Map<string, number[]> = new Map();
    for (const ring of props.network.rings ?? []) {
      if (ring.perimeter !== undefined) continue;
      const at: { sweep: string; u: number; turn: number } | null = level(ring);
      if (
        at !== null &&
        girths.some((g: IGirth): boolean => g.sweep === at.sweep)
      )
        anchors.set(at.sweep, [...(anchors.get(at.sweep) ?? []), at.u]);
    }
    const sweeps: string[] = [
      ...new Set(girths.map((g: IGirth): string => g.sweep)),
    ];
    interface IGirthProfile {
      sweep: string;
      knots: number[];
      sources: (IGirth | undefined)[];
    }
    const profiles: IGirthProfile[] = sweeps.map((sweep: string): IGirthProfile => {
      const entries: [number, IGirth | undefined][] = [
        ...(anchors.get(sweep) ?? []).map(
          (u: number): [number, undefined] => [u, undefined],
        ),
        ...girths
          .filter((g: IGirth): boolean => g.sweep === sweep)
          .map((g: IGirth): [number, IGirth] => [g.u, g]),
      ];
      if (
        new Set(entries.map(([u]): number => u)).size !== entries.length
      )
        throw new Error(`two rings of sweep ${sweep} share one u`);
      entries.sort(([a], [b]): number => a - b);
      return {
        sweep,
        knots: entries.map(([u]): number => u),
        sources: entries.map(([, source]): IGirth | undefined => source),
      };
    });

    const quadrature: [number, number[]][] = GAUSS.map(
      ([t, w]): [number, number[]] => [
        w,
        [
          -((1 - t) ** 2) / 2,
          (3 * t * t - 4 * t) / 2,
          (-3 * t * t + 2 * t + 1) / 2,
          (t * t) / 2,
        ],
      ],
    );

    // the limit perimeter along a girth ring: the periodic cubic B-spline of the row-averaged controls
    function measure(g: IGirth): number {
      const m: number = g.members.length;
      const q: Float64Array = g.controls;
      g.members.forEach((v: number, k: number): void => {
        const a: number = g.across[2 * k]!;
        const b: number = g.across[2 * k + 1]!;
        for (let c: number = 0; c < 3; ++c)
          q[3 * k + c] =
            (props.positions[3 * a + c]! +
              4 * props.positions[3 * v + c]! +
              props.positions[3 * b + c]!) /
            6;
      });
      let length: number = 0;
      for (let k: number = 0; k < m; ++k)
        for (const [w, derivatives] of quadrature) {
          let dx: number = 0;
          let dy: number = 0;
          let dz: number = 0;
          derivatives.forEach((d: number, j: number): void => {
            const i: number = 3 * ((k - 1 + j + m) % m);
            dx += d * q[i]!;
            dy += d * q[i + 1]!;
            dz += d * q[i + 2]!;
          });
          length += w * Math.hypot(dx, dy, dz);
        }
      return length;
    }

    // Broyden's method on the residuals F(g) = measured - declared over the girth values g
    const n: number = girths.length;
    const jacobian: Float64Array = new Float64Array(n * n);
    const residual: Float64Array = new Float64Array(n);
    const previous: Float64Array = new Float64Array(n);
    const step: Float64Array = new Float64Array(n);
    for (let iteration: number = 0; iteration < MAX_ITERATIONS; ++iteration) {
      for (const { sweep, knots, sources } of profiles)
        props.sweepRig(sweep).girth(
          interpolateSpline({
            knots,
            values: sources.map((g: IGirth | undefined): number => g?.value ?? 1),
          }),
        );
      props.rest(props.positions);
      let worst: number = 0;
      girths.forEach((g: IGirth, i: number): void => {
        const measured: number = measure(g);
        if (measured <= 0 || AutoMovieEngineMath.overflowsBinary64(measured))
          throw new Error(
            `ring ${g.name} measured perimeter is not positive or overflows`,
          );
        worst = Math.max(worst, Math.abs(measured - g.perimeter) / g.perimeter);
        previous[i] = residual[i]!;
        residual[i] = measured - g.perimeter;
        if (iteration === 0) jacobian[i * n + i] = measured / g.value;
      });
      if (worst <= TOLERANCE) return;
      if (iteration !== 0) {
        // the rank-one update that makes the Jacobian map the last step onto the last change of the residuals
        let length: number = 0;
        for (let j: number = 0; j < n; ++j) length += step[j]! * step[j]!;
        if (length <= 0 || AutoMovieEngineMath.overflowsBinary64(length))
          throw new Error("girth rings made no progress");
        for (let i: number = 0; i < n; ++i) {
          let miss: number = residual[i]! - previous[i]!;
          for (let j: number = 0; j < n; ++j)
            miss -= jacobian[i * n + j]! * step[j]!;
          for (let j: number = 0; j < n; ++j)
            jacobian[i * n + j]! += (miss * step[j]!) / length;
        }
      }
      solve(jacobian, residual, step, n);
      // A quasi-Newton step of finite residuals can overflow binary64.
      if (step.some(AutoMovieEngineMath.overflowsBinary64))
        throw new Error("girth ring solve step overflows");
      let scale: number = 1;
      while (
        girths.some((g: IGirth, i: number): boolean => {
          const candidate: number = g.value - scale * step[i]!;
          return (
            candidate <= 0 || AutoMovieEngineMath.overflowsBinary64(candidate)
          );
        })
      ) {
        scale /= 2;
        if (scale === 0)
          throw new Error(
            "girth rings cannot take a positive representable step",
          );
      }
      if (
        girths.every(
          (g: IGirth, i: number): boolean =>
            g.value - scale * step[i]! === g.value,
        )
      )
        throw new Error("girth rings made no representable progress");
      girths.forEach((g: IGirth, i: number): void => {
        step[i] = -scale * step[i]!;
        g.value += step[i]!;
      });
    }
    throw new Error(
      `girth rings ${girths.map((g: IGirth): string => g.name).join(", ")} did not converge`,
    );
  }

  /**
   * Integrate cubic metres from section moments, scales and frames.
   *
   * Use three moments and one midpoint scale per step, and twelve frame
   * components per half step including both endpoints. Self-intersections
   * count overlapping volume more than once.
   */
  export function integrateSweepVolume(
    moments: Float64Array,
    scales: Float64Array,
    frames: Float64Array,
  ): number {
    const changes: Float64Array = new Float64Array(3 * scales.length);
    writeSweepVolumeChanges(frames, changes);
    return sumSweepVolume(moments, scales, changes);
  }

  /**
   * Build a shape-preserving cubic interpolant using Fritsch and Carlson
   * (1980).
   *
   * Open knots extend flat and periodic knots wrap across the seam. A single
   * knot gives a constant. Empty, nonfinite or unordered knots, mismatched
   * values and an invalid period throw.
   */
  export function interpolateMonotone(
    props: IAutoMovieInterpolateMonotone.IProps,
  ): (x: number) => number {
    const n: number = props.knots.length;
    if (n === 0)
      throw new Error("monotone interpolation needs at least one knot");
    if (props.values.length !== n)
      throw new Error("monotone interpolation needs one value per knot");
    const xs: number[] = [...props.knots];
    const ys: number[] = [...props.values];
    for (let k: number = 0; k < n; ++k) {
      if (k > 0 && xs[k]! <= xs[k - 1]!)
        throw new Error(`monotone interpolation knot ${k} does not increase`);
    }
    const period: number | undefined = props.period;
    if (period !== undefined) {
      if (xs[0]! < 0 || xs[n - 1]! >= period)
        throw new Error("periodic knots must lie in [0, period)");
    }
    const slopes: Float64Array = new Float64Array(n);
    const width: number = period ?? 0;
    AutoMovieEngineMonotone.slope(xs, ys, n, width, slopes);
    return (x: number): number =>
      AutoMovieEngineMonotone.evaluate(xs, ys, slopes, n, width, x);
  }

  /**
   * Build a C2 spline under tension with a sampled overshoot policy.
   *
   * The scan does not bound extrema, and positive knots can yield negative
   * values. Open knots extend flat and periodic knots wrap. Empty, nonfinite
   * or unordered knots, mismatched values and an invalid period throw.
   */
  export function interpolateSpline(
    props: IAutoMovieInterpolateSpline.IProps,
  ): (x: number) => number {
    const n: number = props.knots.length;
    if (n === 0) throw new Error("spline interpolation needs at least one knot");
    if (props.values.length !== n)
      throw new Error("spline interpolation needs one value per knot");
    const xs: Float64Array = Float64Array.from(props.knots);
    const ys: Float64Array = Float64Array.from(props.values);
    for (let k: number = 0; k < n; ++k) {
      if (k > 0 && xs[k]! <= xs[k - 1]!)
        throw new Error(`spline interpolation knot ${k} does not increase`);
    }
    const period: number = props.period ?? 0;
    if (props.period !== undefined && (xs[0]! < 0 || xs[n - 1]! >= period))
      throw new Error("periodic knots must lie in [0, period)");
    return fitSweepSpline(xs, ys, period);
  }

  /**
   * Write regular or explicit quad cage patches.
   *
   * Preserve order, weld wrapped geometry and keep separate seam UV slots.
   * Validate the entire patch and directed UV endpoints before appending
   * buffers.
   */
  export function layoutSurfacePatches(
    network: IAutoMovieSurfaceNetwork,
  ): IAutoMovieSurfaceLayout {
    const faces: number[][] = [];
    const corners: IAutoMovieSurfaceCage["corners"] = [];
    const uvs: number[] = [];
    const uvFaces: number[][] = [];
    const grids: IAutoMovieSurfaceCage.IPatch[] = [];
    const total: number = network.patches.length;
    function patchAt(index: number): IAutoMovieSurfaceNetwork.IPatch {
      const patch: IAutoMovieSurfaceNetwork.IPatch | undefined =
        network.patches[index];
      if (patch === undefined)
        throw new Error(`surface layout lacks patch ${index}`);
      return patch;
    }
    function rectFor(
      patch: IAutoMovieSurfaceNetwork.IPatch,
      index: number,
    ): IAutoMovieSurfaceNetwork.IUvRect {
      return (
        patch.uv ?? {
          s: { atZero: 0, atOne: 1 },
          t: { atZero: index / total, atOne: (index + 1) / total },
        }
      );
    }
    function emit(
      p: number,
      grid: number[][],
      columns: number,
      rows: number,
      wrap: boolean,
    ): void {
      const patch: IAutoMovieSurfaceNetwork.IPatch = patchAt(p);
      if (columns <= 0 || rows <= 0)
        throw new Error("surface layout grid counts must be positive");
      const used: number = wrap ? columns : columns + 1;
      for (let j: number = 0; j <= rows; j++) {
        const row: number[] | undefined = grid[j];
        if (row === undefined || row.length < used)
          throw new Error(`surface layout grid row ${j} is incomplete`);
        for (let i: number = 0; i < used; i++)
          if (row[i]! < 0)
            throw new Error(`surface layout grid vertex ${i},${j} is negative`);
      }
      const rect: IAutoMovieSurfaceNetwork.IUvRect = rectFor(patch, p);
      const uv: number[][] = Array.from(
        { length: rows + 1 },
        (_: unknown, j: number): number[] =>
          Array.from(
            { length: columns + 1 },
            (__: unknown, i: number): number => {
              uvs.push(blendUv(rect.s, i, columns), blendUv(rect.t, j, rows));
              return uvs.length / 2 - 1;
            },
          ),
      );
      function at(i: number, j: number): number {
        return grid[j]![wrap ? i % columns : i]!;
      }
      const faceList: number[] = [];
      for (let j: number = 0; j < rows; ++j)
        for (let i: number = 0; i < columns; ++i) {
          const quad: Array<[number, number]> = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ];
          faceList.push(faces.length);
          faces.push(quad.map(([a, b]: [number, number]): number => at(a, b)));
          uvFaces.push(
            quad.map(([a, b]: [number, number]): number => uv[b]![a]!),
          );
          corners.push(
            quad.map(
              ([a, b]: [number, number]): IAutoMovieSurfaceCoordinate => ({
                patch: p,
                s: a / columns,
                t: b / rows,
              }),
            ) as IAutoMovieSurfaceCage["corners"][number],
          );
        }
      grids[p] = { name: patch.name, columns, rows, grid: true, faces: faceList };
    }
    function emitFaces(
      p: number,
      quads: Array<Array<[number, number, number]>>,
      columns: number,
      rows: number,
    ): void {
      const patch: IAutoMovieSurfaceNetwork.IPatch = patchAt(p);
      if (columns < 0 || rows < 0)
        throw new Error("surface layout counts must be nonnegative");
      for (const quad of quads) {
        if (quad.length !== 4)
          throw new Error("surface layout requires four chart corners per quad");
        for (const corner of quad) {
          if (corner.length !== 3)
            throw new Error(
              "surface layout requires complete ordinal, s and t triples",
            );
          const [vertex, s, t] = corner;
          if (vertex < 0 || s < 0 || s > 1 || t < 0 || t > 1)
            throw new Error(
              "surface layout requires a vertex and chart coordinates in 0 to 1",
            );
        }
      }
      const rect: IAutoMovieSurfaceNetwork.IUvRect = rectFor(patch, p);
      const shared: Map<string, number> = new Map();
      function uv(s: number, t: number): number {
        const key: string = `${s},${t}`;
        let i: number | undefined = shared.get(key);
        if (i === undefined) {
          uvs.push(blendUv(rect.s, s, 1), blendUv(rect.t, t, 1));
          shared.set(key, (i = uvs.length / 2 - 1));
        }
        return i;
      }
      const faceList: number[] = [];
      for (const quad of quads) {
        faceList.push(faces.length);
        faces.push(quad.map(([v]: [number, number, number]): number => v));
        uvFaces.push(
          quad.map(([, s, t]: [number, number, number]): number => uv(s, t)),
        );
        corners.push(
          quad.map(
            ([, s, t]: [
              number,
              number,
              number,
            ]): IAutoMovieSurfaceCoordinate => ({ patch: p, s, t }),
          ) as IAutoMovieSurfaceCage["corners"][number],
        );
      }
      grids[p] = {
        name: patch.name,
        columns,
        rows,
        grid: false,
        faces: faceList,
      };
    }
    function check(): void {
      // every directed edge once: patches neither overlap nor disagree in winding
      const directed: Set<string> = new Set();
      faces.forEach((quad: number[]): void => {
        for (let k: number = 0; k < 4; ++k) {
          const key: string = `${quad[k]},${quad[(k + 1) % 4]}`;
          if (directed.has(key))
            throw new Error(
              `patches overlap or wind inconsistently at edge ${key}`,
            );
          directed.add(key);
        }
      });
    }
    return { faces, uvs, uvFaces, corners, grids, emit, emitFaces, check };
  }

  /**
   * Lay out a quad band between two sweep resolutions.
   *
   * Use positive integer dimensions and at most a two-to-one column ratio.
   * Unequal counts must differ by an even number. Quads use counterclockwise
   * patch coordinates from the `t = 0` ring to `t = 1` .
   */
  export function layoutSurfaceTransition(
    start: number,
    end: number,
    rows: number,
  ): Array<
    [
      Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
      Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
      Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
      Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
    ]
  > {
    for (const n of [start, end, rows])
      if (n < 1)
        throw new Error(`transition counts must be positive integers, not ${n}`);
    const fine: number = Math.max(start, end);
    const coarse: number = Math.min(start, end);
    if ((fine - coarse) % 2 !== 0)
      throw new Error(
        `transition counts ${start} and ${end} must differ by an even number`,
      );
    if (fine > 2 * coarse)
      throw new Error(
        `transition count ${fine} is more than twice ${coarse}; chain two bands`,
      );
    const quads: Array<[ICorner, ICorner, ICorner, ICorner]> = [];
    const middle: number = Math.floor(rows / 2);
    // the plain rows: start count before the middle row, end count after it
    for (let r: number = 0; r < rows; ++r) {
      if (r === middle) continue;
      const n: number = r < middle ? start : end;
      for (let i: number = 0; i < n; ++i)
        quads.push([
          { s: i / n, t: r / rows },
          { s: (i + 1) / n, t: r / rows },
          { s: (i + 1) / n, t: (r + 1) / rows },
          { s: i / n, t: (r + 1) / rows },
        ]);
    }
    const blocks: number = (fine - coarse) / 2;
    const items: number = coarse - blocks;
    // items that are blocks: each block's centre, rounded toward the row's middle
    const holds: Set<number> = new Set();
    for (let i: number = 0; i < blocks; ++i) {
      const centre: number = ((i + 0.5) * items) / blocks;
      holds.add(
        centre < items / 2
          ? Math.floor(centre)
          : centre > items / 2
            ? Math.ceil(centre) - 1
            : Math.floor(centre),
      );
    }
    // in canonical orientation the fine ring is at the row's bottom; a band that grows is the mirror across the row
    const flip: boolean = start < end;
    function at(s: number, tau: number): ICorner {
      return {
        s,
        t: (middle + (flip ? 1 - tau : tau)) / rows,
      };
    }
    function push(q: [ICorner, ICorner, ICorner, ICorner]): void {
      quads.push(flip ? [q[3], q[2], q[1], q[0]] : q);
    }
    let f: number = 0;
    let c: number = 0;
    for (let item: number = 0; item < items; ++item) {
      if (!holds.has(item)) {
        push([
          at(f / fine, 0),
          at((f + 1) / fine, 0),
          at((c + 1) / coarse, 1),
          at(c / coarse, 1),
        ]);
        f += 1;
        c += 1;
        continue;
      }
      const b: ICorner[] = [0, 1, 2, 3, 4].map((k: number): ICorner =>
        at((f + k) / fine, 0),
      );
      const t: ICorner[] = [0, 1, 2].map((k: number): ICorner =>
        at((c + k) / coarse, 1),
      );
      function half(k: number, top: number): ICorner {
        return at(((f + k) / fine + (c + top) / coarse) / 2, 0.5);
      }
      const i1: ICorner = half(1, 0.5);
      const m: ICorner = half(2, 1);
      const i2: ICorner = half(3, 1.5);
      push([b[0]!, b[1]!, i1, t[0]!]);
      push([b[1]!, b[2]!, m, i1]);
      push([b[2]!, b[3]!, i2, m]);
      push([b[3]!, b[4]!, t[2]!, i2]);
      push([i1, m, t[1]!, t[0]!]);
      push([m, i2, t[2]!, t[1]!]);
      f += 4;
      c += 2;
    }
    if (f !== fine || c !== coarse)
      throw new Error(
        `transition blocks cover ${f} of ${fine} fine and ${c} of ${coarse} coarse columns`,
      );
    return quads;
  }

  /**
   * Prepare a spine transport from the authored path.
   *
   * The frame table is optional. Degenerate tangents and rejected transport
   * inputs throw.
   */
  export function loadSweepSpine(
    spine: IAutoMovieSweepSpine,
    frames: boolean,
  ): IAutoMovieSweepTransport {
    const transport: IAutoMovieSweepTransport = transportSweepSpine(
      spine.points.length,
      frames,
    );
    spine.points.forEach((p: IAutoMovieVector3, k: number): void => {
      transport.points[3 * k] = p.x;
      transport.points[3 * k + 1] = p.y;
      transport.points[3 * k + 2] = p.z;
    });
    function write(
      target: Float64Array,
      v: IAutoMovieVector3 | undefined,
      what: string,
    ): void {
      if (v === undefined) return;
      if (Math.hypot(v.x, v.y, v.z) === 0)
        throw new Error(`sweep spine ${what} tangent must not be zero`);
      target[0] = v.x;
      target[1] = v.y;
      target[2] = v.z;
    }
    transport.normal[0] = spine.normal.x;
    transport.normal[1] = spine.normal.y;
    transport.normal[2] = spine.normal.z;
    write(transport.start, spine.tangents?.start, "start");
    write(transport.end, spine.tangents?.end, "end");
    transport.update();
    return transport;
  }

  /**
   * Resolve a normalized patch coordinate to its cage face.
   *
   * Regular grids select a row-major slot. A transition uses the first
   * admissible bilinear inverse in patch order. Singular or folded faces do
   * not supply an address.
   */
  export function locateSurfaceCoordinate(
    props: IAutoMovieLocateSurfaceCoordinate.IProps,
  ): IAutoMovieSubdivisionParameter {
    const { patch, s, t }: typeof props.coordinate = props.coordinate;
    const grid: IAutoMovieSurfaceCage.IPatch | undefined =
      props.cage.patches[patch];
    if (grid === undefined)
      throw new Error(
        `surface coordinate names patch ${patch}, which the cage lacks`,
      );
    if (s < 0 || s > 1 || t < 0 || t > 1)
      throw new Error("surface coordinate s and t must lie in 0 to 1");
    if (!grid.grid) return within(props.cage, patch, grid, s, t);
    if (
      grid.columns <= 0 ||
      grid.rows <= 0 ||
      grid.faces.length !== grid.columns * grid.rows
    )
      throw new Error("surface patch has an incomplete regular grid");
    const i: number = Math.min(grid.columns - 1, Math.floor(s * grid.columns));
    const j: number = Math.min(grid.rows - 1, Math.floor(t * grid.rows));
    const face: number = grid.faces[j * grid.columns + i]!;
    if (
      readSurfaceFaceCoordinates(props.cage, face, "surface coordinate")[0]
        .patch !== patch
    )
      throw new Error(`surface coordinate face ${face} belongs to another patch`);
    return {
      face,
      corner: null,
      u: s * grid.columns - i,
      v: t * grid.rows - j,
    };
  }

  /**
   * Resolve incident-face addresses to stable network coordinates.
   *
   * The network and cage must list the same patches in order. Require finite
   * corners from one patch per quad. Keep vertex order, with an empty result
   * for empty input.
   */
  export function locateSurfaceVertices(
    props: IAutoMovieLocateSurfaceVertices.IProps,
  ): IAutoMovieSurfaceLocation[] {
    const patches: IAutoMovieSurfaceNetwork.IPatch[] = props.network.patches;
    if (
      patches.length !== props.cage.patches.length ||
      patches.findIndex(
        (p: IAutoMovieSurfaceNetwork.IPatch, k: number): boolean =>
          p.name !== props.cage.patches[k]!.name,
      ) !== -1
    )
      throw new Error("the cage was not sampled from this network");
    return Array.from(
      props.parameters,
      (
        at: IAutoMovieSubdivisionParameter,
        index: number,
      ): IAutoMovieSurfaceLocation => {
        const corners: IAutoMovieSurfaceCage["corners"][number] =
          readSurfaceFaceCoordinates(props.cage, at.face, `vertex ${index}`);
        if (at.corner !== null)
          throw new Error(
            `vertex ${index} lies on face ${at.face}, which is not a quad`,
          );
        const { u, v }: typeof at = at;
        if (u < 0 || u > 1 || v < 0 || v > 1)
          throw new Error(
            `vertex ${index} has face coordinates outside 0 to 1`,
          );
        const w0: number = (1 - u) * (1 - v);
        const w1: number = u * (1 - v);
        const w2: number = u * v;
        const w3: number = (1 - u) * v;
        const coordinate: IAutoMovieSurfaceCoordinate = {
          patch: corners[0].patch,
          s: Math.min(
            1,
            w0 * corners[0].s +
              w1 * corners[1].s +
              w2 * corners[2].s +
              w3 * corners[3].s,
          ),
          t: Math.min(
            1,
            w0 * corners[0].t +
              w1 * corners[1].t +
              w2 * corners[2].t +
              w3 * corners[3].t,
          ),
        };
        const patch: IAutoMovieSurfaceNetwork.IPatch =
          patches[coordinate.patch]!;
        if (patch.type !== "sweep" && patch.type !== "transition")
          return { coordinate, name: patch.name, sweep: null };
        const rangeU: number = patch.u.end - patch.u.start,
          rangeV: number = patch.v.end - patch.v.start;
        const sweepU: number = patch.u.start + coordinate.t * rangeU,
          sweepV: number = patch.v.start + coordinate.s * rangeV;
        // Detects overflow of this code's own chart mapping, not an invalid
        // input, with each range tested before a zero coordinate meets it.
        if (
          AutoMovieEngineMath.overflowsBinary64(rangeU) ||
          AutoMovieEngineMath.overflowsBinary64(rangeV) ||
          AutoMovieEngineMath.overflowsBinary64(sweepU) ||
          AutoMovieEngineMath.overflowsBinary64(sweepV)
        )
          throw new Error(`vertex ${index} has an overflowed sweep coordinate`);
        return {
          coordinate,
          name: patch.name,
          sweep: { name: patch.sweep, u: sweepU, v: sweepV },
        };
      },
    );
  }

  /**
   * Locate a point relative to a direction-correspondence sweep.
   *
   * Return the spine parameter, polar turn and signed radial offset in metres.
   * The sampled plane search can miss roots and then uses the nearer end
   * plane. Parameter correspondence throws.
   */
  export function locateSweepPoint(
    props: IAutoMovieLocateSweepPoint.IProps,
  ): IAutoMovieLocateSweepPoint.IResult {
    const { surface, point }: typeof props = props;
    if (surface.sweep.correspondence === "parameter")
      throw new Error("sweep point location requires direction correspondence");
    function plane(u: number): number {
      const f: IAutoMovieSweepFrame = surface.frame(u);
      return (
        (point.x - f.origin.x) * f.normal.x +
        (point.y - f.origin.y) * f.normal.y +
        (point.z - f.origin.z) * f.normal.z
      );
    }
    const candidates: number[] = [];
    let previous: number = plane(0);
    for (let k: number = 1; k <= SAMPLES; ++k) {
      const u: number = k / SAMPLES;
      const value: number = plane(u);
      if (previous === 0) candidates.push((k - 1) / SAMPLES);
      else if (previous * value < 0) {
        let a: number = (k - 1) / SAMPLES;
        let b: number = u;
        let fa: number = previous;
        for (let step: number = 0; step < LOCATE_SWEEP_POINT_BISECTIONS; ++step) {
          const middle: number = (a + b) / 2;
          const fm: number = plane(middle);
          if (fa * fm <= 0) b = middle;
          else {
            a = middle;
            fa = fm;
          }
        }
        candidates.push((a + b) / 2);
      }
      previous = value;
    }
    if (previous === 0) candidates.push(1);
    if (candidates.length === 0)
      candidates.push(Math.abs(plane(0)) <= Math.abs(plane(1)) ? 0 : 1);
    let best: ILocateSweepPointBest | null = null;
    for (const u of candidates) {
      const f: IAutoMovieSweepFrame = surface.frame(u);
      const d: IAutoMovieVector3 = {
        x: point.x - f.origin.x,
        y: point.y - f.origin.y,
        z: point.z - f.origin.z,
      };
      const x: number = d.x * f.x.x + d.y * f.x.y + d.z * f.x.z;
      const y: number = d.x * f.y.x + d.y * f.y.y + d.z * f.y.z;
      const turn: number = Math.atan2(y, x) / (2 * Math.PI);
      const v: number = turn - Math.floor(turn);
      const offset: number = Math.hypot(x, y) - surface.radius(u, v);
      if (best === null || Math.abs(offset) < Math.abs(best.offset))
        best = { u, v, offset };
    }
    return best!;
  }

  /**
   * Transfer a quad-local address between tiers of one network.
   *
   * Use the shared patch list and bilinear patch coordinates. Reject
   * out-of-range faces, coordinates outside `[0, 1]` , or incompatible tiers.
   */
  export function mapSurfaceTier(
    props: IAutoMovieMapSurfaceTier.IProps,
  ): IAutoMovieMapSurfaceTier.IResult {
    function names(c: IAutoMovieSurfaceCage): string {
      return c.patches
        .map((p: IAutoMovieSurfaceCage.IPatch): string => p.name)
        .join("\u0000");
    }
    if (names(props.from) !== names(props.to))
      throw new Error("tiers must come from the same network");
    const corners: IAutoMovieSurfaceCage["corners"][number] | undefined =
      props.from.corners[props.at.face];
    if (corners === undefined)
      throw new Error(`face ${props.at.face} is out of range`);
    const { u, v }: typeof props.at = props.at;
    if (u < 0 || u > 1 || v < 0 || v > 1)
      throw new Error("face coordinates must lie in 0 to 1");
    const w: number[] = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
    const coordinate: IAutoMovieSurfaceCoordinate = {
      patch: corners[0].patch,
      s: corners.reduce(
        (sum: number, c: IAutoMovieSurfaceCoordinate, k: number): number =>
          sum + w[k]! * c.s,
        0,
      ),
      t: corners.reduce(
        (sum: number, c: IAutoMovieSurfaceCoordinate, k: number): number =>
          sum + w[k]! * c.t,
        0,
      ),
    };
    return {
      at: locateSurfaceCoordinate({ cage: props.to, coordinate }),
      coordinate,
    };
  }

  /**
   * Measure sweep volume in cubic metres between end sections.
   *
   * Extend Hyun et al. (2005), Section 3.1, with section first moments for
   * off-centre profiles. Self-intersections count overlapping volume more than
   * once.
   */
  export function measureSweepVolume(surface: IAutoMovieSweepSurface): number {
    const moments: Float64Array = momentSweepSections(surface);
    const scales: Float64Array = new Float64Array(moments.length / 3);
    readSweepVolumeScales((u: number): number => surface.scale(u), scales);
    return sumSweepVolume(moments, scales, measureSweepVolumeChanges(surface));
  }

  /**
   * Triangulate a sweep with normals and metric UVs.
   *
   * Rows default to spine-point chord shares. Parameter-corresponding polygons
   * retain their corners, and other loops default to 32 samples. Caps and flat
   * shading are enabled by default.
   *
   * Rejected sweeps, invalid samples or regions, and inconsistent ring winding
   * throw. The author controls self-intersection.
   */
  export function meshSweep(props: IAutoMovieMeshSweep.IProps): IAutoMovieMesh {
    const surface: IAutoMovieSweepSurface & Partial<ICompiledSweepSurface> =
      AutoMovieEngineSweep.compileSweep(props.sweep);
    const spine: IAutoMovieVector3[] = props.sweep.spine.points;
    const rows: number[] =
      props.rows !== undefined ? [...props.rows] : chordShares(spine);
    if (rows.length < 2 || rows[0] !== 0 || rows[rows.length - 1] !== 1)
      throw new Error(
        "sweep mesh rows must run from 0 to 1 with at least two rings",
      );
    rows.forEach((u: number, k: number): void => {
      if (k > 0 && u <= rows[k - 1]!)
        throw new Error(`sweep mesh row ${k} must follow row ${k - 1}`);
    });
    const columns: number = props.columns ?? RING_COLUMNS;
    if (columns < 3)
      throw new Error("sweep mesh columns must be an integer of at least 3");
    // parameters of each loop's ring points: a polygon's corners under parameter correspondence, even otherwise
    const parameters: number[][] = Array.from(
      { length: surface.loops },
      (_: unknown, l: number): number[] => {
        const first: IAutoMovieSweep.IStation = props.sweep.stations[0]!;
        const section: IAutoMovieSweepSection =
          l === 0 ? first.section : first.holes![l - 1]!;
        const n: number =
          props.sweep.correspondence === "parameter" &&
          section.type === "polygon"
            ? section.points.length
            : columns;
        return Array.from(
          { length: n },
          (__: unknown, k: number): number => k / n,
        );
      },
    );
    const length: number = surface.path.length;
    const scalePoint: ICompiledSweepSurface["scalePoint"] = surface.scalePoint!;
    const rings: IRing[] = rows.map((u: number, r: number): IRing => {
      const row: ISweepSectionRow = surface.prepareRow!(u, false);
      const first: IAutoMovieSweepSection.IPoint = row.shape(parameters[0]![0]!);
      const scale: number = surface.scale(u);
      const loops: IAutoMovieProfilePoint[][] = parameters.map(
        (ts: number[], l: number): IAutoMovieProfilePoint[] =>
          ts.map(
            (t: number, k: number): IAutoMovieProfilePoint =>
              scalePoint(l === 0 && k === 0 ? first : row.shape(t, l), scale),
          ),
      );
      const plan: Omit<IAutoMovieRegionTriangulation, "triangles"> =
        canonicalRegion(loops[0]!, loops.slice(1), `sweep mesh ring ${r}`);
      const frame: IAutoMovieSweepFrame = surface.frame(u);
      return {
        frame,
        along: u * length,
        winding: loops.map((loop: IAutoMovieProfilePoint[]): number =>
          Math.sign(AutoMovieEnginePlanarArea.measure(loop)),
        ),
        plan,
        points: plan.points.map(
          (p: IAutoMovieProfilePoint): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              frame.origin,
              AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.scale(frame.x, p.x),
                AutoMovieEngineVector3.scale(frame.y, p.y),
              ),
            ),
        ),
      };
    });
    rings.forEach((ring: IRing, r: number): void => {
      ring.winding.forEach((w: number, l: number): void => {
        if (w !== rings[0]!.winding[l])
          throw new Error(
            `sweep mesh ring ${r} loop ${l} winds the other way from ring 0`,
          );
      });
    });

    const walls: IAutoMovieMesh =
      (props.shading ?? "flat") === "flat"
        ? flatWalls(rings)
        : smoothWalls(rings);
    if (!(props.caps ?? true)) return walls;
    const target: IAutoMovieMeshTarget = {
      positions: walls.positions,
      normals: walls.normals!,
      uvs: walls.uvs!,
      indices: walls.indices!,
    };
    const ends: ReadonlyArray<readonly [1 | -1, IRing]> = [
      [-1, rings[0]!],
      [1, rings[rings.length - 1]!],
    ];
    for (const [outward, ring] of ends) {
      const triangles: number[] = trianglesOf(
        ring.plan.points,
        ring.plan.rings,
      );
      const base: number = target.positions.length / 3;
      ring.points.forEach((p: IAutoMovieVector3, k: number): void => {
        target.positions.push(p.x, p.y, p.z);
        target.normals.push(
          ring.frame.normal.x * outward,
          ring.frame.normal.y * outward,
          ring.frame.normal.z * outward,
        );
        target.uvs.push(
          ring.plan.points[k]!.x,
          ring.plan.points[k]!.y * outward,
        );
      });
      for (let k: number = 0; k < triangles.length; k += 3)
        target.indices.push(
          base + triangles[k]!,
          base + triangles[k + (outward === 1 ? 1 : 2)]!,
          base + triangles[k + (outward === 1 ? 2 : 1)]!,
        );
    }
    return { ...target, skin: null };
  }

  /**
   * Prepare unscaled section areas and first moments.
   *
   * Read the midpoints of 400 axial steps. Each row gives area in square
   * metres and moments in cubic metres.
   */
  export function momentSweepSections(
    surface: IAutoMovieSweepSurface,
  ): Float64Array {
    const out: Float64Array = new Float64Array(3 * STEPS);
    // A caller-supplied surface can provide its profile directly.
    const compiled: IAutoMovieSweepSurface & Partial<ICompiledSweepSurface> =
      surface;
    const cos: Float64Array = Float64Array.from(
      { length: DIRECTIONS },
      (_: unknown, d: number): number =>
        Math.cos((2 * Math.PI * (d + 0.5)) / DIRECTIONS),
    );
    const sin: Float64Array = Float64Array.from(
      { length: DIRECTIONS },
      (_: unknown, d: number): number =>
        Math.sin((2 * Math.PI * (d + 0.5)) / DIRECTIONS),
    );
    for (let i: number = 0; i < STEPS; ++i) {
      const u: number = (i + 0.5) / STEPS;
      const row: ISweepSectionRow | undefined = compiled.prepareRow?.(u);
      let area: number = 0;
      let mx: number = 0;
      let my: number = 0;
      for (let d: number = 0; d < DIRECTIONS; ++d) {
        const v: number = (d + 0.5) / DIRECTIONS;
        const r: number =
          row === undefined ? surface.profile(u, v) : row.profile(v);
        area += r * r;
        mx += r * r * r * cos[d]!;
        my += r * r * r * sin[d]!;
      }
      out[3 * i] = (area * Math.PI) / DIRECTIONS;
      out[3 * i + 1] = (mx * 2 * Math.PI) / (3 * DIRECTIONS);
      out[3 * i + 2] = (my * 2 * Math.PI) / (3 * DIRECTIONS);
    }
    return out;
  }

  /**
   * Prepare in-place station rotations for the sweep's section planes.
   *
   * Use the transported frame or the fixed start basis. Added turns
   * interpolate as in Hyun et al. (2005) and hold beyond the end stations.
   */
  export function orientSweep(
    props: IAutoMovieOrientSweep.IProps,
  ): IAutoMovieSweepOrientation {
    const { transport, knots, fixed } = props;
    const count: number = knots.length;
    const rotations: Float64Array = new Float64Array(4 * count);
    const given: Uint8Array = new Uint8Array(count);
    const offsets: Float64Array = new Float64Array(4 * count);
    // the first frame for the fixed orientation; scratch holds a carried frame and quaternions in turn
    const first: Float64Array = new Float64Array(12);
    const scratch: Float64Array = new Float64Array(28);
    let turned: boolean = false;

    function carried(u: number, out: Float64Array, at: number): void {
      transport.frame(u, out, at);
      if (fixed) for (let a: number = 3; a < 12; ++a) out[at + a] = first[a]!;
    }
    function update(): void {
      if (fixed) transport.frame(0, first, 0);
      turned = false;
      for (let k: number = 0; k < count; ++k) {
        const o: number = 4 * k;
        if (given[k] === 0) {
          offsets[o] = 0;
          offsets[o + 1] = 0;
          offsets[o + 2] = 0;
          offsets[o + 3] = 1;
          continue;
        }
        turned = true;
        carried(knots[k]!, scratch, 0);
        AutoMovieEngineSweepRotation.fromBasis(scratch, 3, 6, 9, scratch, 12);
        AutoMovieEngineSweepRotation.conjugate(scratch, 12, scratch, 12);
        for (let a: number = 0; a < 4; ++a) scratch[16 + a] = rotations[o + a]!;
        AutoMovieEngineSweepRotation.normalize(scratch, 16);
        AutoMovieEngineSweepRotation.multiply(
          scratch,
          12,
          scratch,
          16,
          offsets,
          o,
        );
        AutoMovieEngineSweepRotation.normalize(offsets, o);
      }
    }
    // the interpolated turn at u, written at scratch[16]
    function offset(u: number): void {
      const last: number = count - 1;
      if (u <= knots[0]! || u >= knots[last]!) {
        const k: number = u <= knots[0]! ? 0 : last;
        for (let a: number = 0; a < 4; ++a) scratch[16 + a] = offsets[4 * k + a]!;
        return;
      }
      let k: number = 0;
      while (knots[k + 1]! < u) ++k;
      const t: number = (u - knots[k]!) / (knots[k + 1]! - knots[k]!);
      const a: number = 4 * k;
      const b: number = 4 * (k + 1);
      const dot: number =
        offsets[a]! * offsets[b]! +
        offsets[a + 1]! * offsets[b + 1]! +
        offsets[a + 2]! * offsets[b + 2]! +
        offsets[a + 3]! * offsets[b + 3]!;
      const sign: number = dot < 0 ? -1 : 1;
      for (let c: number = 0; c < 4; ++c)
        scratch[16 + c] =
          offsets[a + c]! + (sign * offsets[b + c]! - offsets[a + c]!) * t;
      AutoMovieEngineSweepRotation.normalize(scratch, 16);
    }
    function frame(input: number, out: Float64Array, at: number): void {
      const u: number = Math.min(1, Math.max(0, input));
      carried(u, out, at);
      if (!turned) return;
      AutoMovieEngineSweepRotation.fromBasis(
        out,
        at + 3,
        at + 6,
        at + 9,
        scratch,
        12,
      );
      offset(u);
      AutoMovieEngineSweepRotation.multiply(
        scratch,
        12,
        scratch,
        16,
        scratch,
        20,
      );
      // the turned plane's axes are the rotation's columns
      for (let axis: number = 0; axis < 3; ++axis) {
        scratch[24] = axis === 0 ? 1 : 0;
        scratch[25] = axis === 1 ? 1 : 0;
        scratch[26] = axis === 2 ? 1 : 0;
        AutoMovieEngineSweepRotation.rotate(
          scratch,
          20,
          scratch,
          24,
          out,
          at + 3 + 3 * axis,
        );
      }
    }
    return { rotations, given, update, frame };
  }

  /**
   * Parameterize a retained section curve on the wrapped interval `[0, 1)` .
   *
   * Each segment occupies an equal parameter span. Use the uniform cubic basis
   * of Piegl and Tiller (1997) for B-splines. Reject radial sections, invalid
   * half-axes or exponents, and invalid point counts.
   */
  export function parameterizeSweepSection(
    section: Exclude<IAutoMovieSweepSection, IAutoMovieSweepSectionRadial>,
  ): IAutoMovieParameterizeSweepSection.IResult {
    if (section.type === "superellipse") {
      const half: number[] = [
        section.right,
        section.up,
        section.left,
        section.down,
      ];
      half.forEach((h: number): void => {
        if (h <= 0) throw new Error("superellipse half-axes must be positive");
      });
      const powers: number[] = [
        section.exponents.upperRight,
        section.exponents.upperLeft,
        section.exponents.lowerLeft,
        section.exponents.lowerRight,
      ].map((n: number): number => {
        if (n < 1 || n > 20)
          throw new Error("superellipse exponents must lie in [1, 20]");
        return 2 / n;
      });
      const cx: number = section.centre?.x ?? 0;
      const cy: number = section.centre?.y ?? 0;
      return {
        segments: 4,
        point: (t: number): IAutoMovieSweepSection.IPoint => {
          const p: number = 2 * Math.PI * (t - Math.floor(t));
          const q: number = Math.min(3, Math.floor(p / (Math.PI / 2)));
          const power: number = powers[q]!;
          const c: number = Math.cos(p);
          const s: number = Math.sin(p);
          const a: number = c >= 0 ? section.right : section.left;
          const b: number = s >= 0 ? section.up : section.down;
          return {
            x: cx + a * Math.sign(c) * Math.pow(Math.abs(c), power),
            y: cy + b * Math.sign(s) * Math.pow(Math.abs(s), power),
          };
        },
      };
    }
    const points: IAutoMovieSweepSection.IPoint[] = section.points;
    const m: number = points.length;
    function at(k: number): IAutoMovieSweepSection.IPoint {
      return points[((k % m) + m) % m]!;
    }
    if (section.type === "polygon") {
      if (m < 3) throw new Error("polygon section needs at least three points");
      return {
        segments: m,
        point: (t: number): IAutoMovieSweepSection.IPoint => {
          const x: number = (t - Math.floor(t)) * m;
          const i: number = Math.min(m - 1, Math.floor(x));
          const s: number = x - i;
          const a: IAutoMovieSweepSection.IPoint = at(i);
          const b: IAutoMovieSweepSection.IPoint = at(i + 1);
          return s === 0
            ? { x: a.x, y: a.y }
            : { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s };
        },
      };
    }
    if (section.type === "bspline") {
      if (m < 3)
        throw new Error("B-spline section needs at least three control points");
      return {
        segments: m,
        point: (t: number): IAutoMovieSweepSection.IPoint => {
          const x: number = (t - Math.floor(t)) * m;
          const i: number = Math.min(m - 1, Math.floor(x));
          const s: number = x - i;
          const w: number[] = [
            (1 - s) ** 3 / 6,
            (3 * s ** 3 - 6 * s ** 2 + 4) / 6,
            (-3 * s ** 3 + 3 * s ** 2 + 3 * s + 1) / 6,
            s ** 3 / 6,
          ];
          const p: IAutoMovieSweepSection.IPoint[] = [
            at(i - 1),
            at(i),
            at(i + 1),
            at(i + 2),
          ];
          return {
            x: w.reduce(
              (sum: number, wk: number, k: number): number => sum + wk * p[k]!.x,
              0,
            ),
            y: w.reduce(
              (sum: number, wk: number, k: number): number => sum + wk * p[k]!.y,
              0,
            ),
          };
        },
      };
    }
    if (m < 3 || m % 3 !== 0)
      throw new Error("Bezier section needs a positive multiple of three points");
    const segments: number = m / 3;
    return {
      segments,
      point: (t: number): IAutoMovieSweepSection.IPoint => {
        const x: number = (t - Math.floor(t)) * segments;
        const i: number = Math.min(segments - 1, Math.floor(x));
        const s: number = x - i;
        const r: number = 1 - s;
        const w: number[] = [r * r * r, 3 * r * r * s, 3 * r * s * s, s * s * s];
        const p: IAutoMovieSweepSection.IPoint[] = [
          at(3 * i),
          at(3 * i + 1),
          at(3 * i + 2),
          at(3 * i + 3),
        ];
        return {
          x: w.reduce(
            (sum: number, wk: number, k: number): number => sum + wk * p[k]!.x,
            0,
          ),
          y: w.reduce(
            (sum: number, wk: number, k: number): number => sum + wk * p[k]!.y,
            0,
          ),
        };
      },
    };
  }

  /**
   * Expose an updated, framed transport as a path reader.
   *
   * Queries see later updates to the retained transport. Length is captured at
   * wrapping.
   */
  export function pathSweepTransport(
    transport: IAutoMovieSweepTransport,
  ): IAutoMovieSweepPath {
    const out: Float64Array = new Float64Array(12);
    function vector(at: number): IAutoMovieVector3 {
      return {
        x: out[at]!,
        y: out[at + 1]!,
        z: out[at + 2]!,
      };
    }
    return {
      length: transport.length(),
      point: (u: number): IAutoMovieVector3 => {
        transport.point(u, out, 0);
        return vector(0);
      },
      tangent: (u: number): IAutoMovieVector3 => {
        transport.tangent(u, out, 0);
        return vector(0);
      },
      frame: (u: number): IAutoMovieSweepFrame => {
        transport.frame(u, out, 0);
        return {
          origin: vector(0),
          x: vector(3),
          y: vector(6),
          normal: vector(9),
        };
      },
    };
  }

  /**
   * Pose bound sweeps and move free geometry with its assigned bones.
   *
   * Keep topology, names and tier counts. Unbound geometry stays at rest.
   * Volume preservation defaults to false. Unknown bindings or rejected sweeps
   * throw.
   */
  export function poseSurfaceNetwork(
    props: IAutoMoviePoseSurfaceNetwork.IProps,
  ): IAutoMovieSurfaceNetwork {
    const { network, bindings } = props;
    const motion = createBoneMotion({
      rest: props.rest,
      posed: props.posed,
    });
    checkBindingNames(Object.keys(network.sweeps), bindings.sweeps, "sweep");
    checkBindingNames(Object.keys(network.nodes ?? {}), bindings.nodes, "node");
    checkBindingNames(
      Object.keys(network.curves ?? {}),
      bindings.curves,
      "curve",
    );
    checkBindingNames(
      (network.rings ?? []).map(
        (r: IAutoMovieSurfaceNetwork.IRing): string => r.name,
      ),
      bindings.rings,
      "ring",
    );
    const sweeps: Record<string, IAutoMovieSweep> = Object.fromEntries(
      Object.entries(network.sweeps).map(
        ([name, sweep]: [string, IAutoMovieSweep]): [
          string,
          IAutoMovieSweep,
        ] => {
          const binding: IAutoMovieSweepBinding | undefined =
            bindings.sweeps?.[name];
          return [
            name,
            binding === undefined
              ? sweep
              : poseBoundSweep(
                  {
                    sweep,
                    binding,
                    rest: props.rest,
                    posed: props.posed,
                    preserveVolume: props.preserveVolume,
                  },
                  motion,
                ),
          ];
        },
      ),
    );
    const nodes: Record<string, IAutoMovieSurfaceNetwork.INode> | undefined =
      network.nodes === undefined
        ? undefined
        : Object.fromEntries(
            Object.entries(network.nodes).map(
              ([name, n]: [string, IAutoMovieSurfaceNetwork.INode]): [
                string,
                IAutoMovieSurfaceNetwork.INode,
              ] => {
                const bone: AutoMovieHumanoidBone | undefined =
                  bindings.nodes?.[name];
                return [
                  name,
                  n.type === "point" && bone !== undefined
                    ? { ...n, position: motion(bone).apply(n.position) }
                    : n,
                ];
              },
            ),
          );
    const curves: Record<string, IAutoMovieSurfaceNetwork.ICurve> | undefined =
      network.curves === undefined
        ? undefined
        : Object.fromEntries(
            Object.entries(network.curves).map(
              ([name, c]: [string, IAutoMovieSurfaceNetwork.ICurve]): [
                string,
                IAutoMovieSurfaceNetwork.ICurve,
              ] => {
                const bone: AutoMovieHumanoidBone | undefined =
                  bindings.curves?.[name];
                if (bone === undefined) return [name, c];
                const m = motion(bone);
                return [
                  name,
                  {
                    ...c,
                    ...(c.through === undefined
                      ? {}
                      : {
                          through: c.through.map((p: IAutoMovieVector3) =>
                            m.apply(p),
                          ),
                        }),
                    ...(c.direction === undefined
                      ? {}
                      : {
                          direction: AutoMovieEngineQuaternion.rotateVector(
                            m.rotation,
                            c.direction,
                          ),
                        }),
                    ...(c.normal === undefined
                      ? {}
                      : {
                          normal: AutoMovieEngineQuaternion.rotateVector(
                            m.rotation,
                            c.normal,
                          ),
                        }),
                  },
                ];
              },
            ),
          );
    const rings: IAutoMovieSurfaceNetwork.IRing[] | undefined =
      network.rings?.map(
        (
          ring: IAutoMovieSurfaceNetwork.IRing,
        ): IAutoMovieSurfaceNetwork.IRing => {
          const bone: AutoMovieHumanoidBone | undefined =
            bindings.rings?.[ring.name];
          if (bone === undefined || ring.positions === undefined) return ring;
          const m = motion(bone);
          return {
            ...ring,
            positions: ring.positions.map((p: IAutoMovieVector3) => m.apply(p)),
          };
        },
      );
    return {
      ...network,
      sweeps,
      ...(nodes === undefined ? {} : { nodes }),
      ...(curves === undefined ? {} : { curves }),
      ...(rings === undefined ? {} : { rings }),
    };
  }

  /**
   * Pose a sweep's spine and section frames with their assigned bones.
   *
   * Use the sweep deformation of Hyun et al. (2005). A two-bone joint takes
   * the midpoint rotation. Optional volume preservation adjusts joint scales
   * after features. Source sections are shared.
   *
   * Missing bones, mismatched bindings and rejected rest sweeps throw.
   */
  export function poseSweep(
    props: IAutoMoviePoseSweep.IProps,
  ): IAutoMovieSweep {
    return poseBoundSweep(props);
  }

  /**
   * Register one writer slot per surface identity.
   *
   * Keep the finest reach on each sampled side and bind dependent writers at
   * finalization. Preserve registration order. Registration or binding after
   * finalization and repeat finalization throw.
   */
  export function registerSurfaceVertices(
    sweepRig: (name: string) => IAutoMovieSweepRig,
  ): IAutoMovieSurfaceRegistry {
    const index: Map<string, number> = new Map();
    const writers: Array<(targets: Float64Array) => void> = [];
    let vertices: number = 0;
    let finalized: boolean = false;
    const bindings: Array<IRegisterSurfaceVerticesBinding> = [];
    function open(): void {
      if (finalized) throw new Error("surface registry is already finalized");
    }
    function reserve(key: string): number {
      open();
      const i: number = vertices++;
      index.set(key, i);
      return i;
    }
    function vertex(
      key: string,
      make: () => (out: Float64Array, at: number) => void,
    ): number {
      open();
      let i: number | undefined = index.get(key);
      if (i === undefined) {
        const write: (out: Float64Array, at: number) => void = make();
        const at: number = 3 * (i = reserve(key));
        writers.push((targets: Float64Array): void => write(targets, at));
      }
      return i;
    }
    const pending: Map<string, IPending> = new Map();
    function admit(sample: IAutoMovieSurfaceSample): number {
      open();
      const point: IAutoMovieSurfaceSample["point"] = sample.point;
      if (point === null) return vertex(sample.key, sample.writer);
      let entry: IPending | undefined = pending.get(sample.key);
      if (entry === undefined) {
        const at: number = 3 * reserve(sample.key);
        const created: IPending = {
          sweep: point.sweep,
          u: point.u,
          v: point.v,
          cell: [Infinity, Infinity, Infinity, Infinity],
          write: (): void => undefined,
        };
        writers.push((targets: Float64Array): void =>
          created.write(targets, at),
        );
        pending.set(sample.key, (entry = created));
      }
      for (let k: number = 0; k < 4; ++k)
        entry.cell[k] = Math.min(entry.cell[k]!, point.cell[k]!);
      return index.get(sample.key)!;
    }
    function finalize(): void {
      open();
      finalized = true;
      try {
        for (const entry of pending.values()) {
          const cell: [number, number, number, number] = [0, 0, 0, 0];
          for (const axis of [0, 2]) {
            const below: number = entry.cell[axis]!;
            const above: number = entry.cell[axis + 1]!;
            // An unbounded side keeps the initial Infinity sentinel.
            cell[axis] =
              below !== Infinity ? below : above !== Infinity ? above : 0;
            cell[axis + 1] = above !== Infinity ? above : cell[axis]!;
          }
          entry.cell = cell;
          entry.write = sweepRig(entry.sweep).sample(entry.u, entry.v, cell);
        }
        for (const request of bindings)
          request.bind(pending.get(request.key) ?? null);
      } finally {
        bindings.length = 0;
        pending.clear();
      }
    }
    function bindSweep(
      key: string,
      bind: (sample: IAutoMovieSurfaceRegistry.ISweep | null) => void,
    ): void {
      open();
      bindings.push({ key, bind });
    }
    function existing(key: string, what: string): number {
      const i: number | undefined = index.get(key);
      if (i === undefined) throw new Error(`${what} names a point no patch made`);
      return i;
    }
    return {
      writers,
      count: (): number => vertices,
      reserve,
      vertex,
      admit,
      finalize,
      bindSweep,
      existing,
    };
  }

  /**
   * Bind an in-place cubic-Hermite bridge interior writer.
   *
   * Join corresponding loop points and scale tangent length by tension times
   * chord. Read loop vertices from the same buffer the writer fills.
   */
  export function rigSurfaceBridge(
    props: IAutoMovieRigSurfaceBridge.IProps,
  ): (targets: Float64Array) => void {
    const { rows, tension, interior, probes } = props;
    const n: number = props.from.length;
    const ia: Int32Array = Int32Array.from(props.fromIndex);
    const ib: Int32Array = Int32Array.from(props.toIndex);
    const arcA: Float64Array = new Float64Array(n + 1);
    const arcB: Float64Array = new Float64Array(n + 1);
    // Hermite weights h00, h10, h01, h11 of each interior row
    const basis: Float64Array = new Float64Array(4 * rows);
    for (let j: number = 1; j < rows; ++j) {
      const t: number = j / rows;
      basis.set(
        [
          2 * t ** 3 - 3 * t ** 2 + 1,
          t ** 3 - 2 * t ** 2 + t,
          -2 * t ** 3 + 3 * t ** 2,
          t ** 3 - t ** 2,
        ],
        4 * j,
      );
    }
    // directions at the two loop points, a chord's ends and a base vector in turn
    const scratch: Float64Array = new Float64Array(15);

    function arcs(
      targets: Float64Array,
      index: Int32Array,
      arc: Float64Array,
    ): void {
      arc[0] = 0;
      for (let k: number = 1; k <= n; ++k) {
        const a: number = 3 * index[k % n]!;
        const b: number = 3 * index[k - 1]!;
        arc[k] =
          arc[k - 1]! +
          Math.hypot(
            targets[a]! - targets[b]!,
            targets[a + 1]! - targets[b + 1]!,
            targets[a + 2]! - targets[b + 2]!,
          );
      }
    }
    // the loop's point at a distance along it, closed, written at scratch[at]
    function along(
      targets: Float64Array,
      index: Int32Array,
      arc: Float64Array,
      distance: number,
      at: number,
    ): void {
      const total: number = arc[n]!;
      const d: number = ((distance % total) + total) % total;
      let k: number = 0;
      while (k < n - 1 && arc[k + 1]! <= d) ++k;
      const span: number = arc[k + 1]! - arc[k]!;
      const w: number = span > 0 ? (d - arc[k]!) / span : 0;
      const a: number = 3 * index[k]!;
      const b: number = 3 * index[(k + 1) % n]!;
      for (let c: number = 0; c < 3; ++c)
        scratch[at + c] =
          targets[a + c]! + (targets[b + c]! - targets[a + c]!) * w;
    }
    // the unit direction a column leaves or reaches loop point k along, written at scratch[at]
    function direction(
      targets: Float64Array,
      loop: IAutoMovieSurfaceSample[],
      index: Int32Array,
      arc: Float64Array,
      probe: number,
      k: number,
      reach: number,
      rule: IAutoMovieSurfaceNetwork.ILoop["tangent"],
      at: number,
    ): void {
      const point: IAutoMovieSurfaceSample = loop[k]!;
      if (point.sweep !== null) {
        const p: Float64Array = point.sweep.rig.probes;
        const o: number = 6 * probe;
        if (rule === "forward" || rule === "backward") {
          const size: number =
            Math.hypot(p[o + 3]!, p[o + 4]!, p[o + 5]!) *
            (rule === "forward" ? 1 : -1);
          for (let c: number = 0; c < 3; ++c)
            scratch[at + c] = p[o + 3 + c]! / size;
        } else
          for (let c: number = 0; c < 3; ++c)
            scratch[at + c] = p[o + c]! * (rule === "inward" ? -1 : 1);
      } else if (rule === "across")
        point.curve!.rig.normal(point.curve!.t, scratch, at);
      else point.curve!.rig.direction(scratch, at);
      if (rule !== "across") return;
      const before: number =
        arc[k]! - arc[(k + n - 1) % n]! + (k === 0 ? arc[n]! : 0);
      const step: number = Math.max(reach, arc[k + 1]! - arc[k]!, before);
      along(targets, index, arc, arc[k]! + step, 6);
      along(targets, index, arc, arc[k]! - step, 9);
      const cx: number = scratch[6]! - scratch[9]!;
      const cy: number = scratch[7]! - scratch[10]!;
      const cz: number = scratch[8]! - scratch[11]!;
      const nx: number = scratch[at]!;
      const ny: number = scratch[at + 1]!;
      const nz: number = scratch[at + 2]!;
      const x: number = ny * cz - nz * cy;
      const y: number = nz * cx - nx * cz;
      const z: number = nx * cy - ny * cx;
      const size: number = Math.hypot(x, y, z);
      scratch[at] = x / size;
      scratch[at + 1] = y / size;
      scratch[at + 2] = z / size;
    }
    return (targets: Float64Array): void => {
      const { fromRule, toRule } = props;
      if (fromRule === "across") arcs(targets, ia, arcA);
      if (toRule === "across") arcs(targets, ib, arcB);
      for (let k: number = 0; k < n; ++k) {
        const a: number = 3 * ia[k]!;
        const b: number = 3 * ib[k]!;
        const m: number =
          tension *
          Math.hypot(
            targets[b]! - targets[a]!,
            targets[b + 1]! - targets[a + 1]!,
            targets[b + 2]! - targets[a + 2]!,
          );
        const reach: number = m / rows;
        direction(
          targets,
          props.from,
          ia,
          arcA,
          probes[k]!,
          k,
          reach,
          fromRule,
          0,
        );
        direction(
          targets,
          props.to,
          ib,
          arcB,
          probes[n + k]!,
          k,
          reach,
          toRule,
          3,
        );
        for (let j: number = 1; j < rows; ++j) {
          const o: number = 3 * interior[k * (rows - 1) + j - 1]!;
          const h: number = 4 * j;
          for (let c: number = 0; c < 3; ++c)
            targets[o + c] =
              targets[a + c]! * basis[h]! +
              scratch[c]! * m * basis[h + 1]! +
              (targets[b + c]! * basis[h + 2]! +
                scratch[3 + c]! * m * basis[h + 3]!);
        }
      }
    };
  }

  /**
   * Bind an in-place Coons interior writer from four patch sides.
   *
   * Use row-major grid addresses and the blend of Coons (1967). Read
   * boundaries from the same buffer the writer fills.
   */
  export function rigSurfaceCoons(
    grid: number[][],
  ): (targets: Float64Array) => void {
    const rows: number = grid.length - 1;
    const columns: number = grid[0]!.length - 1;
    const terms: number[] = [];
    for (let j: number = 1; j < rows; ++j)
      for (let i: number = 1; i < columns; ++i) {
        const s: number = i / columns;
        const t: number = j / rows;
        terms.push(
          3 * grid[j]![i]!,
          3 * grid[0]![i]!,
          1 - t,
          3 * grid[rows]![i]!,
          t,
          3 * grid[j]![0]!,
          1 - s,
          3 * grid[j]![columns]!,
          s,
        );
        terms.push(
          3 * grid[0]![0]!,
          -(1 - s) * (1 - t),
          3 * grid[0]![columns]!,
          -s * (1 - t),
          3 * grid[rows]![0]!,
          -(1 - s) * t,
          3 * grid[rows]![columns]!,
          -s * t,
        );
      }
    const coons: Float64Array = Float64Array.from(terms);
    return (targets: Float64Array): void => {
      for (let k: number = 0; k < coons.length; k += 17) {
        const o: number = coons[k]!;
        for (let c: number = 0; c < 3; ++c) {
          let sum: number = 0;
          for (let w: number = k + 1; w < k + 17; w += 2)
            sum += targets[coons[w]! + c]! * coons[w + 1]!;
          targets[o + c] = sum;
        }
      }
    };
  }

  /**
   * Compile a network curve for per-pose evaluation.
   *
   * At sweep endpoints use the local tangent plane. Bound through points and
   * direction references follow their bone. Refuse a normal approach or
   * invalid spine transport during update.
   */
  export function rigSurfaceCurve(
    props: IAutoMovieRigSurfaceCurve.IProps,
  ): IAutoMovieSurfaceCurveRig {
    const { name, curve, from, to, bone, bones } = props;
    const through: IAutoMovieVector3[] = curve.through ?? [];
    const n: number = through.length + 2;
    const transport: IAutoMovieSweepTransport = transportSweepSpine(n, false);
    const rest: Float64Array = Float64Array.from(
      through.flatMap((p: IAutoMovieVector3): number[] => [p.x, p.y, p.z]),
    );
    // the declared normal and direction at rest, then as turned for the current pose
    const declared: Float64Array = new Float64Array(6);
    if (curve.normal !== undefined)
      declared.set([curve.normal.x, curve.normal.y, curve.normal.z], 0);
    if (curve.direction !== undefined)
      declared.set([curve.direction.x, curve.direction.y, curve.direction.z], 3);
    const turned: Float64Array = declared.slice();
    const unit: Float64Array = new Float64Array(6);
    const scratch: Float64Array = new Float64Array(9);
    const moving: boolean = bone >= 0 && bones !== null;

    function normalize(at: number): void {
      const size: number = Math.hypot(
        turned[at]!,
        turned[at + 1]!,
        turned[at + 2]!,
      );
      for (let a: number = 0; a < 3; ++a) unit[at + a] = turned[at + a]! / size;
    }
    if (curve.normal !== undefined) normalize(0);
    if (curve.direction !== undefined) normalize(3);

    // an end on a sweep: the spline's own direction there less its part along the sweep's normal
    function flatten(
      end: IAutoMovieSurfacePoint,
      u: number,
      target: Float64Array,
    ): void {
      if (end.probe === null) return;
      transport.tangent(u, scratch, 0);
      const p: number = 6 * end.probe.slot;
      const normal: Float64Array = end.probe.rig.probes;
      const dot: number =
        scratch[0]! * normal[p]! +
        scratch[1]! * normal[p + 1]! +
        scratch[2]! * normal[p + 2]!;
      for (let a: number = 0; a < 3; ++a)
        target[a] = scratch[a]! - normal[p + a]! * dot;
      if (Math.hypot(target[0]!, target[1]!, target[2]!) <= FLAT)
        throw new Error(`curve ${name} meets a sweep along its normal`);
    }
    function update(): void {
      from.write(transport.points, 0);
      to.write(transport.points, 3 * (n - 1));
      for (let k: number = 0; k < through.length; ++k)
        if (moving)
          bones!.apply(bone, rest, 3 * k, transport.points, 3 * (k + 1));
        else
          for (let a: number = 0; a < 3; ++a)
            transport.points[3 * (k + 1) + a] = rest[3 * k + a]!;
      if (moving) {
        bones!.turn(bone, declared, 0, turned, 0);
        bones!.turn(bone, declared, 3, turned, 3);
        if (curve.normal !== undefined) normalize(0);
        if (curve.direction !== undefined) normalize(3);
      }
      transport.start.fill(0);
      transport.end.fill(0);
      transport.update();
      if (from.probe === null && to.probe === null) return;
      flatten(from, 0, transport.start);
      flatten(to, 1, transport.end);
      transport.update();
    }
    // the unit normal at a node: its sweep's, or the declared one off a sweep
    function endNormal(end: IAutoMovieSurfacePoint, at: number): void {
      if (end.probe === null)
        for (let a: number = 0; a < 3; ++a) scratch[at + a] = turned[a]!;
      else
        for (let a: number = 0; a < 3; ++a)
          scratch[at + a] = end.probe.rig.probes[6 * end.probe.slot + a]!;
    }
    function normal(t: number, out: Float64Array, at: number): void {
      if (curve.normal === undefined)
        throw new Error(
          `curve ${name} needs a normal to be part of this bridge loop`,
        );
      // the declared normal holds at mid-curve; toward an end on a sweep it turns to that sweep's own normal there
      for (let a: number = 0; a < 3; ++a) scratch[a] = unit[a]!;
      endNormal(t < 0.5 ? from : to, 3);
      if (from.probe === null && t < 0.5)
        for (let a: number = 0; a < 3; ++a) scratch[3 + a] = scratch[a]!;
      if (to.probe === null && t >= 0.5)
        for (let a: number = 0; a < 3; ++a) scratch[3 + a] = scratch[a]!;
      const w: number = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
      for (let a: number = 0; a < 3; ++a)
        out[at + a] =
          t < 0.5
            ? scratch[3 + a]! + (scratch[a]! - scratch[3 + a]!) * w
            : scratch[a]! + (scratch[3 + a]! - scratch[a]!) * w;
      const length: number = Math.hypot(out[at]!, out[at + 1]!, out[at + 2]!);
      for (let a: number = 0; a < 3; ++a) out[at + a] = out[at + a]! / length;
    }
    function direction(out: Float64Array, at: number): void {
      if (curve.direction === undefined)
        throw new Error(
          `curve ${name} needs a direction to be part of this bridge loop`,
        );
      for (let a: number = 0; a < 3; ++a) out[at + a] = unit[3 + a]!;
    }
    return {
      update,
      point: (t: number, out: Float64Array, at: number): void =>
        transport.point(t, out, at),
      normal,
      direction,
    };
  }

  /**
   * Compile a tier's rest cage and fixed topology for repeated posing.
   *
   * Weld by stable identity and use each corner's finest incident cell reach.
   * Fit limit targets by default while retaining pins and blend controls.
   * Bindings require rest bones. Observation-only samples leave the cage
   * unchanged.
   *
   * Reject unknown or repeated names, invalid counts, incompatible or
   * overlapping patches, unresolved bindings and failed rest fits.
   */
  export function rigSurfaceNetwork(
    props: IAutoMovieRigSurfaceNetwork.IProps,
  ): IAutoMovieSurfaceRig {
    const { network, tier }: typeof props = props;
    const bindings: NonNullable<typeof props.bindings> = props.bindings ?? {};
    checkBindingNames(Object.keys(network.sweeps), bindings.sweeps, "sweep");
    checkBindingNames(Object.keys(network.nodes ?? {}), bindings.nodes, "node");
    checkBindingNames(
      Object.keys(network.curves ?? {}),
      bindings.curves,
      "curve",
    );
    checkBindingNames(
      (network.rings ?? []).map(
        (r: IAutoMovieSurfaceNetwork.IRing): string => r.name,
      ),
      bindings.rings,
      "ring",
    );
    const bound: boolean = [
      bindings.sweeps,
      bindings.nodes,
      bindings.curves,
      bindings.rings,
    ].some((r: object | undefined): boolean => Object.keys(r ?? {}).length > 0);
    if (bound && props.rest === undefined)
      throw new Error("a rig with bindings needs the rest bones");
    const bones: IAutoMovieBoneBuffer | null =
      props.rest === undefined
        ? null
        : AutoMovieEngineSweep.bufferBones(props.rest);
    function boneOf(bone: AutoMovieHumanoidBone | undefined): number {
      return bone === undefined || bones === null ? -1 : bones.index(bone);
    }

    const sweeps: Map<string, IAutoMovieSweepRig> = new Map();
    function sweepRig(name: string): IAutoMovieSweepRig {
      let r: IAutoMovieSweepRig | undefined = sweeps.get(name);
      if (r === undefined) {
        const sweep: IAutoMovieSurfaceNetwork["sweeps"][string] | undefined =
          network.sweeps[name];
        if (sweep === undefined)
          throw new Error(`network names unknown sweep ${name}`);
        const b: IAutoMovieSweepBinding | undefined = bindings.sweeps?.[name];
        r = AutoMovieEngineSweep.rigSweep({
          sweep,
          ...(b === undefined
            ? {}
            : {
                binding: {
                  points: b.points.map((bone: AutoMovieHumanoidBone): number =>
                    boneOf(bone),
                  ),
                  stations: b.stations.map(
                    (s: AutoMovieHumanoidBone[]): number[] =>
                      s.map((bone: AutoMovieHumanoidBone): number =>
                        boneOf(bone),
                      ),
                  ),
                },
              }),
          preserveVolume: props.preserveVolume ?? false,
        });
        sweeps.set(name, r);
      }
      return r;
    }
    function count(
      counts: IAutoMovieSurfaceNetwork.ICounts,
      what: string,
    ): number {
      const n: number = counts[tier];
      if (n < 1)
        throw new Error(
          `${what} needs a positive integer count at tier ${tier}`,
        );
      return n;
    }
    const SCALE: number = 10 ** KEY_DIGITS;
    function round(x: number): number {
      return Math.round(x * SCALE);
    }
    // v is read modulo one turn after rounding, so v near 0 and near 1 name the same point
    function sweepKey(name: string, u: number, v: number): string {
      return `s|${name}|${round(Math.min(1, Math.max(0, u)))}|${((round(v) % SCALE) + SCALE) % SCALE}`;
    }
    function rest3(p: IAutoMovieVector3): Float64Array {
      return Float64Array.from([p.x, p.y, p.z]);
    }
    // a point that rides a bone, or stays where it is without one
    function riding(
      p: IAutoMovieVector3,
      bone: number,
    ): (out: Float64Array, at: number) => void {
      const rest: Float64Array = rest3(p);
      return (out: Float64Array, at: number): void => {
        if (bone >= 0) bones!.apply(bone, rest, 0, out, at);
        else for (let c: number = 0; c < 3; ++c) out[at + c] = rest[c]!;
      };
    }
    const nodes: Map<string, IAutoMovieSurfacePoint & { key: string }> =
      new Map();
    function node(name: string): IAutoMovieSurfacePoint & { key: string } {
      let found: (IAutoMovieSurfacePoint & { key: string }) | undefined =
        nodes.get(name);
      if (found !== undefined) return found;
      const n: IAutoMovieSurfaceNetwork.INode | undefined =
        network.nodes?.[name];
      if (n === undefined)
        throw new Error(`network names unknown node ${name}`);
      if (n.type === "point")
        found = {
          key: `n|${name}`,
          write: riding(n.position, boneOf(bindings.nodes?.[name])),
          probe: null,
        };
      else {
        const rig: IAutoMovieSweepRig = sweepRig(n.sweep);
        const point: IAutoMovieSurfacePoint & { key: string } = {
          key: sweepKey(n.sweep, n.u, n.v),
          write: (): void => {
            throw new Error(
              "a geometric node was read before registry finalization",
            );
          },
          probe: null,
        };
        registry.bindSweep(
          point.key,
          (resolved: IAutoMovieSurfaceRegistry.ISweep | null): void => {
            point.write = resolved?.write ?? rig.sample(n.u, n.v, [0, 0, 0, 0]);
            point.probe = {
              rig,
              slot: rig.probe(
                resolved?.u ?? n.u,
                resolved?.v ?? n.v,
                resolved?.cell,
              ),
            };
          },
        );
        found = point;
      }
      nodes.set(name, found);
      return found;
    }
    const curves: Map<string, IAutoMovieSurfaceCurveRig> = new Map();
    function curveRig(
      name: string,
      curve: IAutoMovieSurfaceNetwork.ICurve,
    ): IAutoMovieSurfaceCurveRig {
      let r: IAutoMovieSurfaceCurveRig | undefined = curves.get(name);
      if (r === undefined) {
        r = AutoMovieEngineSweep.rigSurfaceCurve({
          name,
          curve,
          from: node(curve.from),
          to: node(curve.to),
          bone: boneOf(bindings.curves?.[name]),
          bones,
        });
        curves.set(name, r);
      }
      return r;
    }

    const registry: IAutoMovieSurfaceRegistry =
      AutoMovieEngineSweep.registerSurfaceVertices(sweepRig);
    const { writers, existing }: IAutoMovieSurfaceRegistry = registry;
    function sample(
      edge: IAutoMovieSurfaceNetwork.IEdge,
      what: string,
    ): IAutoMovieSurfaceSample[] {
      if (edge.type === "sweep") {
        const n: number = count(edge.segments, what);
        const rig: IAutoMovieSweepRig = sweepRig(edge.sweep);
        const uSpan: number = edge.to.u - edge.from.u;
        const vSpan: number = edge.to.v - edge.from.v;
        const du: number = uSpan / n;
        const dv: number = vSpan / n;
        return Array.from(
          { length: n + 1 },
          (_: unknown, i: number): IAutoMovieSurfaceSample => {
            const u: number =
              i === n
                ? edge.to.u
                : edge.from.u + (uSpan * i) / n;
            const v: number =
              i === n
                ? edge.to.v
                : edge.from.v + (vSpan * i) / n;
            const [ub, ua]: [number, number] =
              AutoMovieEngineSweep.reachSurfaceCell(
                du,
                i === 0,
                i === n,
              );
            const [vb, va]: [number, number] =
              AutoMovieEngineSweep.reachSurfaceCell(
                dv,
                i === 0,
                i === n,
              );
            return {
              key: sweepKey(edge.sweep, u, v),
              writer: (): ((out: Float64Array, at: number) => void) =>
                rig.sample(u, v, [0, 0, 0, 0]),
              point: { sweep: edge.sweep, u, v, cell: [ub, ua, vb, va] },
              sweep: { rig, u, v },
              curve: null,
            };
          },
        );
      }
      const curve: IAutoMovieSurfaceNetwork.ICurve | undefined =
        network.curves?.[edge.curve];
      if (curve === undefined)
        throw new Error(`${what} names unknown curve ${edge.curve}`);
      if (curve.from === curve.to)
        throw new Error(`curve ${edge.curve} must join two different nodes`);
      const n: number = count(curve.segments, `curve ${edge.curve}`);
      const rig: IAutoMovieSurfaceCurveRig = curveRig(edge.curve, curve);
      const reverse: boolean = edge.reverse ?? false;
      return Array.from(
        { length: n + 1 },
        (_: unknown, i: number): IAutoMovieSurfaceSample => {
          const t: number = reverse ? (n - i) / n : i / n;
          const end: string | null =
            t === 0 ? curve.from : t === 1 ? curve.to : null;
          const at: IAutoMovieSurfaceNetwork.INode | null =
            end === null ? null : network.nodes![end]!;
          return {
            key: end !== null ? node(end).key : `c|${edge.curve}|${round(t)}`,
            writer: (): ((out: Float64Array, offset: number) => void) =>
              end !== null
                ? node(end).write
                : (out: Float64Array, offset: number): void =>
                    rig.point(t, out, offset),
            point:
              at !== null && at.type === "sweep"
                ? {
                    sweep: at.sweep,
                    u: at.u,
                    v: at.v,
                    cell: [Infinity, Infinity, Infinity, Infinity],
                  }
                : null,
            sweep: null,
            curve: { rig, t },
          };
        },
      );
    }
    function loop(
      edges: IAutoMovieSurfaceNetwork.IEdge[],
      what: string,
    ): IAutoMovieSurfaceSample[] {
      if (edges.length === 0)
        throw new Error(`${what} needs at least one edge`);
      const out: IAutoMovieSurfaceSample[] = [];
      edges.forEach((edge: IAutoMovieSurfaceNetwork.IEdge, k: number): void => {
        const points: IAutoMovieSurfaceSample[] = sample(edge, what);
        if (k > 0 && points[0]!.key !== out[out.length - 1]!.key)
          throw new Error(
            `${what} edge ${k} does not start where edge ${k - 1} ends`,
          );
        out.push(...(k > 0 ? points.slice(1) : points));
      });
      if (out[out.length - 1]!.key !== out[0]!.key)
        throw new Error(`${what} does not close`);
      out.pop();
      return out;
    }

    const { layout, blend }: IAutoMoviePlanSurfaceRigPatchesOutput =
      AutoMovieEngineSweep.planSurfaceRigPatches({
        network,
        registry,
        sweepRig,
        count,
        sweepKey,
        sample,
        loop,
      });
    const faces: number[][] = layout.faces;
    const vertices: number = registry.count();

    const pinned: boolean[] = new Array<boolean>(vertices).fill(false);
    const pins: Array<(targets: Float64Array) => void> = [];
    const rings: Record<string, number[]> = {};
    for (const ring of network.rings ?? []) {
      if (ring.name in rings) throw new Error(`ring name ${ring.name} repeats`);
      const members: number[] = loop(ring.edges, `ring ${ring.name}`).map(
        (s: IAutoMovieSurfaceSample): number =>
          existing(s.key, `ring ${ring.name}`),
      );
      if (ring.positions !== undefined) {
        if (ring.positions.length !== members.length)
          throw new Error(
            `ring ${ring.name} has ${members.length} vertices but ${ring.positions.length} positions`,
          );
        const bone: number = boneOf(bindings.rings?.[ring.name]);
        members.forEach((v: number, k: number): void => {
          const p: IAutoMovieVector3 = ring.positions![k]!;
          const write: (out: Float64Array, at: number) => void = riding(
            p,
            bone,
          );
          pins.push((targets: Float64Array): void => write(targets, 3 * v));
          pinned[v] = true;
        });
      }
      rings[ring.name] = members;
    }
    const inspect: () => IAutoMovieSurfaceConstruction[] =
      AutoMovieEngineSweep.prepareSurfaceConstruction({
        network,
        sweepRig,
        curveRig,
        samples: props.construction,
      });
    registry.finalize();
    for (const rig of sweeps.values()) rig.seal();

    const fit: boolean = props.fit ?? true;
    const stencil: IAutoMovieSubdivisionStencil | null = fit
      ? AutoMovieEngineSweep.stencilSubdivisionLimit(faces, vertices)
      : null;
    // blend vertices are controls of their own construction, not samples of a surface to pass through
    const free: Uint8Array = Uint8Array.from(
      { length: vertices },
      (_: unknown, i: number): number => (pinned[i] || blend.has(i) ? 0 : 1),
    );
    const targets: Float64Array = new Float64Array(3 * vertices);
    const scratch: Float64Array = new Float64Array(3 * vertices);
    function evaluate(posed: readonly IAutoMovieResolvedBone[] | null): void {
      if (bones !== null) {
        if (posed === null) bones.reset();
        else bones.update(posed);
      }
      for (const rig of sweeps.values())
        rig.pose(posed === null ? null : bones);
      for (const curve of curves.values()) curve.update();
      for (const write of writers) write(targets);
      for (const pin of pins) pin(targets);
    }
    function place(positions: Float64Array): number {
      if (stencil === null) {
        positions.set(targets);
        return 0;
      }
      return AutoMovieEngineSweep.solveSubdivisionLimit({
        stencil,
        targets,
        free,
        positions,
        scratch,
      });
    }

    const restPositions: Float64Array = new Float64Array(3 * vertices);
    AutoMovieEngineSweep.holdSurfaceGirths({
      network,
      rings,
      faces,
      vertices,
      sweepRig,
      rest: (positions: Float64Array): void => {
        evaluate(null);
        place(positions);
      },
      positions: restPositions,
    });
    evaluate(null);
    const residual: number = place(restPositions);
    if (stencil !== null) {
      let extent: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        let low: number = Infinity;
        let high: number = -Infinity;
        for (let i: number = axis; i < targets.length; i += 3) {
          low = Math.min(low, targets[i]!);
          high = Math.max(high, targets[i]!);
        }
        extent = Math.max(extent, high - low);
      }
      if (residual > FIT_LIMIT * extent)
        throw new Error(`limit fit did not converge, residual ${residual}`);
    }
    const cage: IAutoMovieSurfaceCage = {
      tier,
      cage: {
        positions: Array.from(restPositions),
        faces,
        uvs: layout.uvs,
        uvFaces: layout.uvFaces,
      },
      targets: Array.from(targets),
      pinned,
      limitTargetMask: Array.from(
        free,
        (value: number): boolean => fit && value === 1,
      ),
      corners: layout.corners,
      patches: layout.grids,
      rings,
      residual,
    };
    return {
      cage,
      construction: inspect(),
      bones: bones?.bones ?? [],
      pose: (
        posed: readonly IAutoMovieResolvedBone[],
        positions: Float64Array,
        out?: Float64Array,
      ): number => {
        if (positions.length !== 3 * vertices)
          throw new Error(
            `a posed cage needs ${3 * vertices} position numbers, not ${positions.length}`,
          );
        if (out !== undefined && out.length !== 3 * vertices)
          throw new Error(
            `a posed cage needs ${3 * vertices} target numbers, not ${out.length}`,
          );
        evaluate(bones === null ? null : posed);
        if (out !== undefined) out.set(targets);
        return place(positions);
      },
    };
  }

  /**
   * Prepare a sweep rig open for sample registration.
   *
   * Bind shapes before sealing and update posed frames in place. Cartesian
   * cells average signed coordinates. Apply girth after optional volume
   * settlement. Unrepresentable updates or samples throw without publishing
   * invalid values.
   *
   * Invalid sweeps or bindings, negative probe reaches and registration after
   * sealing throw.
   */
  export function rigSweep(
    props: IAutoMovieRigSweep.IProps,
  ): IAutoMovieSweepRig {
    const { sweep, binding }: typeof props = props;
    const surface: IAutoMovieSweepSurface & Partial<ICompiledSweepSurface> =
      AutoMovieEngineSweep.compileSweep(sweep);
    if (binding !== undefined) {
      if (binding.points.length !== sweep.spine.points.length)
        throw new Error("sweep binding needs one bone per spine point");
      if (binding.stations.length !== sweep.stations.length)
        throw new Error("sweep binding needs one bone or joint per station");
    }
    const frameAt: Map<number, number> = new Map();
    const scaleAt: Map<number, IRigSweepScaleSlot> = new Map();
    const frameU: number[] = [];
    const scaleU: number[] = [];
    // Four writers share one fixed cell per probe; their frame/scale slots are deduplicated with all other samples.
    const probeWriters: IProbe[] = [];
    let sealed: boolean = false;
    function open(): void {
      if (sealed)
        throw new Error("a sweep rig takes no slot after it is sealed");
    }
    function slot(
      at: Map<number, number>,
      list: number[],
      input: number,
    ): number {
      open();
      const u: number = Math.min(1, Math.max(0, input));
      let s: number | undefined = at.get(u);
      if (s === undefined) {
        s = list.length;
        list.push(u);
        at.set(u, s);
      }
      return s;
    }
    function frame(u: number): number {
      return slot(frameAt, frameU, u);
    }
    const hasGuides: boolean = (sweep.guides?.length ?? 0) > 0;
    function scale(u: number): number {
      return registerScale(u);
    }
    // Bind a guided section to its scale slot during registration. Commit the
    // slot only after its shape is admitted, and release the row at sealing.
    function registerScale(
      input: number,
      prepareSample?: (row: ISweepSectionRow | undefined) => void,
    ): number {
      open();
      const u: number = Math.min(1, Math.max(0, input));
      const registered: IRigSweepScaleSlot | undefined = scaleAt.get(u);
      let row: ISweepSectionRow | undefined = registered?.row;
      if (prepareSample !== undefined) {
        if (hasGuides) row ??= surface.prepareRow!(u);
        prepareSample(row);
      }
      if (registered !== undefined) {
        registered.row = row;
        return registered.index;
      }
      const next: IRigSweepScaleSlot = { index: scaleU.length, row };
      scaleU.push(u);
      scaleAt.set(u, next);
      return next.index;
    }
    function probe(
      u: number,
      v: number,
      cell: readonly [number, number, number, number] = [0, 0, 0, 0],
    ): number {
      open();
      if (!cell.every((value: number): boolean => value >= 0))
        throw new Error("a sweep probe cell must be nonnegative");
      const step: number = surface.step;
      const a: number = Math.max(0, u - step);
      const b: number = Math.min(1, u + step);
      const slot: number = probeWriters.length;
      probeWriters.push({
        points: [
          sample(u, v + step, cell),
          sample(u, v - step, cell),
          sample(a, v, cell),
          sample(b, v, cell),
        ],
        span: b - a,
      });
      return slot;
    }

    function sample(
      u: number,
      v: number,
      cell: readonly [number, number, number, number],
    ): (out: Float64Array, at: number) => void {
      const f: number = 12 * frame(u);
      if (sweep.correspondence === "parameter")
        return AutoMovieEngineSweep.sampleParameterSweep({
          surface,
          u,
          v,
          cell,
          frame: f,
          scale,
          readScale: (slot: number): number =>
            (probeScales ?? rig.scales)[probeScaleOffset + slot]!,
          frames: (): Float64Array => rig.frames,
        });
      const slots: number[] = [];
      const xs: number[] = [];
      const ys: number[] = [];
      if (cell.every((d: number): boolean => d === 0)) {
        slots.push(
          registerScale(u, (row: ISweepSectionRow | undefined): void => {
            const p: IAutoMovieSweepSection.IPoint =
              row === undefined ? surface.shape(u, v) : row.shape(v);
            xs.push(p.x);
            ys.push(p.y);
          }),
        );
      } else {
        // the trapezoid rule over the cell from half the spacing below to half the spacing above, each axis
        function tent(below: number, above: number): number[][] {
          const total: number = below + above;
          return total === 0
            ? [[0, 1]]
            : [
                [-below / 2, below / (2 * total)],
                [0, 0.5],
                [above / 2, above / (2 * total)],
              ];
        }
        const angle: number = 2 * Math.PI * v;
        const cos: number = Math.cos(angle);
        const sin: number = Math.sin(angle);
        const around: number[][] = tent(cell[2], cell[3]);
        for (const [du, wu] of tent(cell[0], cell[1])) {
          const at: number = Math.min(1, Math.max(0, u + du!));
          slots.push(
            registerScale(at, (row: ISweepSectionRow | undefined): void => {
              let r: number = 0;
              let positive: boolean = false;
              for (const [dv, wv] of around) {
                const value: number =
                  row === undefined
                    ? surface.profile(at, v + dv!)
                    : row.profile(v + dv!);
                positive ||= wu! > 0 && wv! > 0 && value > 0;
                r += wu! * wv! * value;
              }
              if (
                r < 0 ||
                (positive && r === 0) ||
                AutoMovieEngineMath.overflowsBinary64(r)
              )
                throw new Error("averaged sweep radius is not representable");
              xs.push(r * cos);
              ys.push(r * sin);
            }),
          );
        }
      }
      const terms: number = slots.length;
      const slot: Int32Array = Int32Array.from(slots);
      const x: Float64Array = Float64Array.from(xs);
      const y: Float64Array = Float64Array.from(ys);
      const positive: boolean =
        xs.some((value: number): boolean => value !== 0) ||
        ys.some((value: number): boolean => value !== 0);
      return (out: Float64Array, at: number): void => {
        let px: number = 0;
        let py: number = 0;
        for (let k: number = 0; k < terms; ++k) {
          const s: number = (probeScales ?? rig.scales)[
            probeScaleOffset + slot[k]!
          ]!;
          const tx: number = s * x[k]!;
          const ty: number = s * y[k]!;
          px += tx;
          py += ty;
          // Finite scales and section points can overflow their products.
          if ([tx, ty, px, py].some(AutoMovieEngineMath.overflowsBinary64))
            throw new Error("scaled sweep sample is not representable");
        }
        if (positive && px === 0 && py === 0)
          throw new Error("scaled sweep sample is not representable");
        for (let c: number = 0; c < 3; ++c) {
          const across: number = rig.frames[f + 3 + c]! * px;
          const normal: number = rig.frames[f + 6 + c]! * py;
          const value: number = rig.frames[f + c]! + (across + normal);
          if (
            [across, normal, across + normal, value].some(
              AutoMovieEngineMath.overflowsBinary64,
            )
          )
            throw new Error("scaled sweep sample is not representable");
          out[at + c] = value;
        }
      };
    }
    const rig: IAutoMovieSweepRig = {
      surface,
      frame,
      scale,
      probe,
      sample,
      seal: (): void => undefined,
      girth: (): void => undefined,
      frames: new Float64Array(0),
      scales: new Float64Array(0),
      probes: new Float64Array(0),
      pose: (): void => undefined,
    };
    let restFrames: Float64Array = new Float64Array(0);
    // the girth factor of each scale slot, 1 until a network sets it
    let girth: Float64Array = new Float64Array(0);
    let baseScales: Float64Array = new Float64Array(0);
    let restScales: Float64Array = new Float64Array(0);
    let girthWork: Float64Array = new Float64Array(0);
    let probeWork: Float64Array = new Float64Array(0);
    // Dynamic probe writers read this private staged view, without publishing scales.
    let probeScales: Float64Array | null = null;
    let probeScaleOffset: number = 0;
    const scratch: Float64Array = new Float64Array(12);
    function probeAll(
      scales: Float64Array = rig.scales,
      offset: number = 0,
      out: Float64Array = rig.probes,
    ): void {
      const previous: Float64Array | null = probeScales;
      const previousOffset: number = probeScaleOffset;
      probeScales = scales;
      probeScaleOffset = offset;
      try {
        for (let p: number = 0; p < probeWriters.length; ++p) {
          const definition: IProbe = probeWriters[p]!;
          const span: number = definition.span;
          for (let k: number = 0; k < 4; ++k)
            definition.points[k]!(scratch, 3 * k);
          // around: the v difference; along: the u difference over its span
          const rx: number = scratch[0]! - scratch[3]!;
          const ry: number = scratch[1]! - scratch[4]!;
          const rz: number = scratch[2]! - scratch[5]!;
          const ax: number = (scratch[9]! - scratch[6]!) / span;
          const ay: number = (scratch[10]! - scratch[7]!) / span;
          const az: number = (scratch[11]! - scratch[8]!) / span;
          const nx: number = ry * az - rz * ay;
          const ny: number = rz * ax - rx * az;
          const nz: number = rx * ay - ry * ax;
          const size: number = Math.hypot(nx, ny, nz);
          if (size <= 0 || AutoMovieEngineMath.overflowsBinary64(size))
            throw new Error("sweep probe is not representable");
          const o: number = 6 * p;
          out[o] = nx / size;
          out[o + 1] = ny / size;
          out[o + 2] = nz / size;
          out[o + 3] = ax;
          out[o + 4] = ay;
          out[o + 5] = az;
        }
      } finally {
        probeScales = previous;
        probeScaleOffset = previousOffset;
      }
    }
    function writeFrame(
      f: IAutoMovieSweepFrame,
      out: Float64Array,
      at: number,
    ): void {
      [f.origin, f.x, f.y, f.normal].forEach(
        (v: IAutoMovieVector3, k: number): void => {
          out[at + 3 * k] = v.x;
          out[at + 3 * k + 1] = v.y;
          out[at + 3 * k + 2] = v.z;
        },
      );
    }
    rig.seal = (): void => {
      open();
      sealed = true;
      scaleAt.clear();
      rig.frames = new Float64Array(12 * frameU.length);
      baseScales = Float64Array.from(scaleU, (u: number): number =>
        surface.scale(u),
      );
      rig.scales = baseScales.slice();
      rig.probes = new Float64Array(6 * probeWriters.length);
      frameU.forEach((u: number, s: number): void =>
        writeFrame(surface.frame(u), rig.frames, 12 * s),
      );
      restFrames = rig.frames.slice();
      restScales = rig.scales.slice();
      girth = new Float64Array(scaleU.length).fill(1);
      girthWork = new Float64Array(2 * scaleU.length);
      probeWork = new Float64Array(rig.probes.length);
      probeAll();
      if (binding === undefined) return;
      rig.pose = bind(binding);
    };
    rig.girth = (factor: (u: number) => number): void => {
      if (!sealed)
        throw new Error(
          "a sweep rig takes a girth factor only after it is sealed",
        );
      for (let k: number = 0; k < scaleU.length; ++k) {
        const g: number = factor(scaleU[k]!);
        if (g <= 0)
          throw new Error(`girth factor at u ${scaleU[k]} is not positive`);
        const value: number = baseScales[k]! * g;
        if (value <= 0 || AutoMovieEngineMath.overflowsBinary64(value))
          throw new Error("girth scale is not positive or overflows");
        girthWork[k] = g;
        girthWork[scaleU.length + k] = value;
      }
      probeAll(girthWork, scaleU.length, probeWork);
      for (let k: number = 0; k < scaleU.length; ++k) {
        girth[k] = girthWork[k]!;
        restScales[k] = girthWork[scaleU.length + k]!;
      }
      rig.scales.set(restScales);
      rig.probes.set(probeWork);
    };
    // the posed sweep: spine, orientation and, with joint stations, volume
    function bind(
      bones: IRigSweepBindBones,
    ): (motion: IAutoMovieBoneBuffer | null) => void {
      const n: number = sweep.spine.points.length;
      const s: number = sweep.stations.length;
      const transport: IAutoMovieSweepTransport =
        AutoMovieEngineSweep.transportSweepSpine(n, true);
      const knots: Float64Array = Float64Array.from(
        sweep.stations,
        (st: IAutoMovieSweep.IStation): number => st.at,
      );
      const orientation: IAutoMovieSweepOrientation =
        AutoMovieEngineSweep.orientSweep({
          transport,
          knots,
          fixed: sweep.orientation === "fixed",
        });
      orientation.given.fill(1);
      const rest: Float64Array = Float64Array.from(
        sweep.spine.points.flatMap((p: IAutoMovieVector3): number[] => [
          p.x,
          p.y,
          p.z,
        ]),
      );
      const ends: Float64Array = new Float64Array(9);
      ends.set(
        [sweep.spine.normal.x, sweep.spine.normal.y, sweep.spine.normal.z],
        0,
      );
      const start: IAutoMovieVector3 | undefined = sweep.spine.tangents?.start;
      const end: IAutoMovieVector3 | undefined = sweep.spine.tangents?.end;
      if (start !== undefined) ends.set([start.x, start.y, start.z], 3);
      if (end !== undefined) ends.set([end.x, end.y, end.z], 6);
      const planes: Float64Array = new Float64Array(4 * s);
      sweep.stations.forEach(
        (st: IAutoMovieSweep.IStation, k: number): void => {
          const f: IAutoMovieSweepFrame = surface.frame(st.at);
          const q: IAutoMovieQuaternion =
            AutoMovieEngineMath.quaternionFromBasis(f.x, f.y, f.normal);
          planes.set([q.x, q.y, q.z, q.w], 4 * k);
        },
      );
      const turned: Float64Array = new Float64Array(8);
      const joints: boolean[] = bones.stations.map(
        (b: number[]): boolean => b.length === 2,
      );
      const volume: (() => void) | null =
        props.preserveVolume && joints.some((j: boolean): boolean => j)
          ? AutoMovieEngineSweep.preserveSweepVolume({
              surface,
              orientation,
              joints,
              scaleU,
              girth,
              scales: rig.scales,
              writeFrame,
            })
          : null;
      return (motion: IAutoMovieBoneBuffer | null): void => {
        if (motion === null) {
          rig.frames.set(restFrames);
          rig.scales.set(restScales);
          probeAll();
          return;
        }
        for (let k: number = 0; k < n; ++k)
          motion.apply(bones.points[k]!, rest, 3 * k, transport.points, 3 * k);
        const first: number = bones.points[0]!;
        const last: number = bones.points[n - 1]!;
        motion.turn(first, ends, 0, transport.normal, 0);
        motion.turn(first, ends, 3, transport.start, 0);
        motion.turn(last, ends, 6, transport.end, 0);
        transport.update();
        for (let k: number = 0; k < s; ++k) {
          const pair: number[] = bones.stations[k]!;
          for (let j: number = 0; j < pair.length; ++j) {
            AutoMovieEngineSweepRotation.multiply(
              motion.rotations,
              4 * pair[j]!,
              planes,
              4 * k,
              turned,
              4 * j,
            );
            AutoMovieEngineSweepRotation.normalize(turned, 4 * j);
          }
          if (pair.length === 2)
            AutoMovieEngineSweepRotation.slerp(
              turned,
              0,
              turned,
              4,
              0.5,
              orientation.rotations,
              4 * k,
            );
          else
            for (let a: number = 0; a < 4; ++a)
              orientation.rotations[4 * k + a] = turned[a]!;
        }
        orientation.update();
        for (let f: number = 0; f < frameU.length; ++f)
          orientation.frame(frameU[f]!, rig.frames, 12 * f);
        if (volume !== null) volume();
        probeAll();
      };
    }
    return rig;
  }

  /**
   * Estimate the scale that brings a posed sweep to its rest volume.
   *
   * Use the secant adjustment of Hyun et al. (2005), Section 4.4, with factors
   * at least `0.1` . Return the last trial at the `1e-6` volume tolerance, a
   * stalled result, or the iteration limit.
   */
  export function settleSweepVolume(
    target: number,
    volume: (factor: number) => number,
  ): number {
    return settleVolumeFromUnitTrial(target, volume(1), volume);
  }

  /**
   * Fit Catmull-Clark controls in place while keeping pinned targets.
   *
   * Overwrite the caller's scratch and positions. Return the largest free
   * residual in target units after 2,000 sweeps or the extent-scaled
   * tolerance. Return zero when all targets are held.
   */
  export function solveSubdivisionLimit(
    props: IAutoMovieSolveSubdivisionLimit.IProps,
  ): number {
    const { stencil, targets, free } = props;
    const count: number = stencil.count;
    let extent: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let i: number = 0; i < count; ++i) {
        low = Math.min(low, targets[3 * i + axis]!);
        high = Math.max(high, targets[3 * i + axis]!);
      }
      extent = Math.max(extent, high - low);
    }
    let positions: ISolveSubdivisionLimitPositions = props.positions;
    let next: ISolveSubdivisionLimitNext = props.scratch;
    const tolerance: number =
      SOLVE_SUBDIVISION_LIMIT_TOLERANCE * Math.max(extent, Number.MIN_VALUE);
    for (let k: number = 0; k < 3 * count; ++k) {
      positions[k] = targets[k]!;
      next[k] = targets[k]!;
    }
    let residual: number = 0;
    for (let iteration: number = 0; iteration <= SOLVE_SUBDIVISION_LIMIT_MAX_ITERATIONS; ++iteration) {
      residual = 0;
      for (let i: number = 0; i < count; ++i) {
        if (free[i] === 0) continue;
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        for (
          let k: number = stencil.offsets[i]!;
          k < stencil.offsets[i + 1]!;
          ++k
        ) {
          const j: number = stencil.indices[k]!;
          const w: number = stencil.weights[k]!;
          x += w * positions[3 * j]!;
          y += w * positions[3 * j + 1]!;
          z += w * positions[3 * j + 2]!;
        }
        const dx: number = targets[3 * i]! - x;
        const dy: number = targets[3 * i + 1]! - y;
        const dz: number = targets[3 * i + 2]! - z;
        residual = Math.max(residual, Math.hypot(dx, dy, dz));
        next[3 * i] = positions[3 * i]! + dx;
        next[3 * i + 1] = positions[3 * i + 1]! + dy;
        next[3 * i + 2] = positions[3 * i + 2]! + dz;
      }
      // Measure the returned controls after the last permitted update as well.
      if (
        residual <= tolerance ||
        iteration === SOLVE_SUBDIVISION_LIMIT_MAX_ITERATIONS
      )
        break;
      const swap: ISolveSubdivisionLimitSwap = positions;
      positions = next;
      next = swap;
    }
    // the converged sweep read `positions`; the caller's buffer receives it
    if (positions !== props.positions)
      for (let k: number = 0; k < 3 * count; ++k)
        props.positions[k] = positions[k]!;
    return residual;
  }

  /**
   * Prepare Catmull-Clark limit stencils for a consistently wound quad cage.
   *
   * Use the interior rule of Halstead, Kass and DeRose (1993) and the boundary
   * cubic B-spline rule. Invalid quad indices, isolated vertices and boundary
   * valences other than zero or two throw.
   */
  export function stencilSubdivisionLimit(
    faces: ReadonlyArray<readonly number[]>,
    count: number,
  ): IAutoMovieSubdivisionStencil {
    // edge neighbours and quad diagonals of each vertex, and its boundary neighbours
    const edges: Array<Set<number>> = Array.from(
      { length: count },
      (): Set<number> => new Set(),
    );
    const diagonals: number[][] = Array.from(
      { length: count },
      (): number[] => [],
    );
    const valence: number[] = new Array<number>(count).fill(0);
    const directed: Map<string, number> = new Map();
    faces.forEach((face: readonly number[], f: number): void => {
      if (face.length !== 4) throw new Error(`fit face ${f} is not a quad`);
      for (let k: number = 0; k < 4; ++k) {
        const a: number = face[k]!;
        if (a < 0 || a >= count)
          throw new Error(`fit face ${f} names vertex ${a} out of range`);
        const b: number = face[(k + 1) % 4]!;
        const d: number = face[(k + 2) % 4]!;
        edges[a]!.add(b);
        edges[b]!.add(a);
        diagonals[a]!.push(d);
        ++valence[a]!;
        directed.set(`${a},${b}`, (directed.get(`${a},${b}`) ?? 0) + 1);
      }
    });
    const boundary: number[][] = Array.from(
      { length: count },
      (): number[] => [],
    );
    for (const key of directed.keys()) {
      const [a, b] = key.split(",").map(Number) as [number, number];
      if (!directed.has(`${b},${a}`)) {
        boundary[a]!.push(b);
        boundary[b]!.push(a);
      }
    }
    const indices: number[] = [];
    const weights: number[] = [];
    const offsets: Int32Array = new Int32Array(count + 1);
    for (let i: number = 0; i < count; ++i) {
      if (valence[i] === 0) throw new Error(`fit vertex ${i} belongs to no face`);
      const b: number[] = boundary[i]!;
      if (b.length === 2) {
        indices.push(b[0]!, i, b[1]!);
        weights.push(1 / 6, 4 / 6, 1 / 6);
      } else if (b.length === 0) {
        const n: number = valence[i]!;
        const scale: number = 1 / (n * (n + 5));
        indices.push(i);
        weights.push(n * n * scale);
        for (const e of edges[i]!) {
          indices.push(e);
          weights.push(4 * scale);
        }
        for (const d of diagonals[i]!) {
          indices.push(d);
          weights.push(scale);
        }
      } else throw new Error(`fit vertex ${i} has ${b.length} boundary edges`);
      offsets[i + 1] = indices.length;
    }
    return {
      count,
      offsets,
      indices: Int32Array.from(indices),
      weights: Float64Array.from(weights),
    };
  }

  /**
   * Allocate a spine transport for at least two points.
   *
   * Use centripetal Catmull-Rom from Yuksel, Schaefer and Keyser (2011) and
   * optional double-reflection frames from Wang, Juttler, Zheng and Liu
   * (2008). Degenerate geometry or nonfinite input throws on update.
   */
  export function transportSweepSpine(
    count: number,
    frames: boolean,
  ): IAutoMovieSweepTransport {
    if (count < 2) throw new Error("sweep spine needs at least two points");
    const n: number = count;
    const points: Float64Array = new Float64Array(3 * n);
    const normal: Float64Array = new Float64Array(3);
    const start: Float64Array = new Float64Array(3);
    const end: Float64Array = new Float64Array(3);
    const knots: Float64Array = new Float64Array(n);
    // per segment: p0, p1, m0, m1
    const segments: Float64Array = new Float64Array(12 * (n - 1));
    const samples: number = TRANSPORT_SWEEP_SPINE_DENSITY * (n - 1);
    // per entry: origin, first axis, normal
    const table: Float64Array = new Float64Array(
      frames ? 9 * (samples + 1) : 0,
    );
    const scratch: Float64Array = new Float64Array(6);
    let length: number = 0;

    // the point k, or a phantom point beyond either end
    function at(k: number, axis: number): number {
      return k < 0
        ? 2 * points[axis]! - points[3 + axis]!
        : k >= n
          ? 2 * points[3 * (n - 1) + axis]! - points[3 * (n - 2) + axis]!
          : points[3 * k + axis]!;
    }
    // centripetal spacing: the square root of a chord, phantom chords included
    function spacing(k: number): number {
      return Math.sqrt(
        Math.hypot(
          at(k + 1, 0) - at(k, 0),
          at(k + 1, 1) - at(k, 1),
          at(k + 1, 2) - at(k, 2),
        ),
      );
    }
    // the spline's derivative at point k per unit of centripetal parameter, one axis
    function slope(
      k: number,
      axis: number,
      before: number,
      after: number,
    ): number {
      return (
        (at(k, axis) - at(k - 1, axis)) / before -
        (at(k + 1, axis) - at(k - 1, axis)) / (before + after) +
        (at(k + 1, axis) - at(k, axis)) / after
      );
    }
    // a declared end direction replaces the derivative's own and keeps its speed
    function steer(base: number, direction: Float64Array): void {
      const size: number = Math.hypot(
        direction[0]!,
        direction[1]!,
        direction[2]!,
      );
      if (size === 0) return;
      const speed: number = Math.hypot(
        segments[base]!,
        segments[base + 1]!,
        segments[base + 2]!,
      );
      for (let a: number = 0; a < 3; ++a)
        segments[base + a] = (direction[a]! * speed) / size;
    }
    function locate(c: number): number {
      let k: number = 0;
      while (k < n - 2 && knots[k + 1]! <= c) ++k;
      return k;
    }
    function clamp(u: number): number {
      return Math.min(1, Math.max(0, u));
    }
    function point(u: number, out: Float64Array, offset: number): void {
      const c: number = clamp(u);
      const k: number = locate(c);
      const s: number = (c - knots[k]!) / (knots[k + 1]! - knots[k]!);
      const g: number = 12 * k;
      if (s === 0 || s === 1) {
        for (let a: number = 0; a < 3; ++a)
          out[offset + a] = segments[g + (s === 0 ? 0 : 3) + a]!;
        return;
      }
      const s2: number = s * s;
      const s3: number = s2 * s;
      const h00: number = 2 * s3 - 3 * s2 + 1;
      const h10: number = s3 - 2 * s2 + s;
      const h01: number = -2 * s3 + 3 * s2;
      const h11: number = s3 - s2;
      for (let a: number = 0; a < 3; ++a)
        out[offset + a] =
          segments[g + a]! * h00 +
          segments[g + 6 + a]! * h10 +
          (segments[g + 3 + a]! * h01 + segments[g + 9 + a]! * h11);
    }
    function tangent(u: number, out: Float64Array, offset: number): void {
      const c: number = clamp(u);
      const k: number = locate(c);
      const s: number = (c - knots[k]!) / (knots[k + 1]! - knots[k]!);
      const g: number = 12 * k;
      const s2: number = s * s;
      let size: number = 0;
      for (let a: number = 0; a < 3; ++a) {
        const d: number =
          segments[g + a]! * (6 * s2 - 6 * s) +
          segments[g + 6 + a]! * (3 * s2 - 4 * s + 1) +
          (segments[g + 3 + a]! * (-6 * s2 + 6 * s) +
            segments[g + 9 + a]! * (3 * s2 - 2 * s));
        out[offset + a] = d;
        size += d * d;
      }
      size = Math.sqrt(size);
      if (size <= 0) throw new Error(`sweep spine tangent vanishes at u = ${c}`);
      for (let a: number = 0; a < 3; ++a)
        out[offset + a] = out[offset + a]! / size;
    }
    // the first axis carried from table entry i to a point with the given origin and normal, written at out[offset]
    function reflect(
      i: number,
      origin: Float64Array,
      o: number,
      unit: Float64Array,
      t: number,
      out: Float64Array,
      offset: number,
    ): void {
      const e: number = 9 * i;
      const v1x: number = origin[o]! - table[e]!;
      const v1y: number = origin[o + 1]! - table[e + 1]!;
      const v1z: number = origin[o + 2]! - table[e + 2]!;
      const c1: number = v1x * v1x + v1y * v1y + v1z * v1z;
      if (c1 === 0) {
        for (let a: number = 0; a < 3; ++a) out[offset + a] = table[e + 3 + a]!;
        return;
      }
      const kx: number =
        (2 / c1) *
        (v1x * table[e + 3]! + v1y * table[e + 4]! + v1z * table[e + 5]!);
      const xlx: number = table[e + 3]! - v1x * kx;
      const xly: number = table[e + 4]! - v1y * kx;
      const xlz: number = table[e + 5]! - v1z * kx;
      const kt: number =
        (2 / c1) *
        (v1x * table[e + 6]! + v1y * table[e + 7]! + v1z * table[e + 8]!);
      const v2x: number = unit[t]! - (table[e + 6]! - v1x * kt);
      const v2y: number = unit[t + 1]! - (table[e + 7]! - v1y * kt);
      const v2z: number = unit[t + 2]! - (table[e + 8]! - v1z * kt);
      const c2: number = v2x * v2x + v2y * v2y + v2z * v2z;
      const k2: number =
        c2 === 0 ? 0 : (2 / c2) * (v2x * xlx + v2y * xly + v2z * xlz);
      let x: number = xlx - v2x * k2;
      let y: number = xly - v2y * k2;
      let z: number = xlz - v2z * k2;
      // remove the rounding drift off the plane before the next step
      const along: number = x * unit[t]! + y * unit[t + 1]! + z * unit[t + 2]!;
      x -= unit[t]! * along;
      y -= unit[t + 1]! * along;
      z -= unit[t + 2]! * along;
      const size: number = Math.hypot(x, y, z);
      out[offset] = x / size;
      out[offset + 1] = y / size;
      out[offset + 2] = z / size;
    }

    function update(): void {
      let total: number = 0;
      knots[0] = 0;
      for (let k: number = 1; k < n; ++k) {
        const ax: number = points[3 * k]! - points[3 * k - 3]!;
        const ay: number = points[3 * k + 1]! - points[3 * k - 2]!;
        const az: number = points[3 * k + 2]! - points[3 * k - 1]!;
        const chord: number = Math.hypot(ax, ay, az);
        if (chord === 0)
          throw new Error(`sweep spine points ${k - 1} and ${k} coincide`);
        total += chord;
        knots[k] = total;
        if (k >= 2) {
          const bx: number = points[3 * k - 3]! - points[3 * k - 6]!;
          const by: number = points[3 * k - 2]! - points[3 * k - 5]!;
          const bz: number = points[3 * k - 1]! - points[3 * k - 4]!;
          // a path reversing at a point has no direction there
          if (
            bx * ax + by * ay + bz * az <=
            -(1 - 1e-12) * Math.hypot(bx, by, bz) * chord
          )
            throw new Error(`sweep spine doubles back at point ${k - 1}`);
        }
      }
      length = total;
      for (let k: number = 0; k < n; ++k) knots[k] = knots[k]! / total;
      for (let k: number = 0; k + 1 < n; ++k) {
        const span: number = spacing(k);
        const g: number = 12 * k;
        const b0: number = spacing(k - 1);
        const b1: number = spacing(k + 1);
        for (let a: number = 0; a < 3; ++a) {
          segments[g + a] = at(k, a);
          segments[g + 3 + a] = at(k + 1, a);
          segments[g + 6 + a] = slope(k, a, b0, span) * span;
          segments[g + 9 + a] = slope(k + 1, a, span, b1) * span;
        }
      }
      steer(6, start);
      steer(12 * (n - 2) + 9, end);
      if (!frames) return;
      tangent(0, scratch, 3);
      const dot: number =
        normal[0]! * scratch[3]! +
        normal[1]! * scratch[4]! +
        normal[2]! * scratch[5]!;
      const fx: number = normal[0]! - scratch[3]! * dot;
      const fy: number = normal[1]! - scratch[4]! * dot;
      const fz: number = normal[2]! - scratch[5]! * dot;
      const size: number = Math.hypot(fx, fy, fz);
      if (
        size <=
        1e-9 * Math.max(1, Math.hypot(normal[0]!, normal[1]!, normal[2]!))
      )
        throw new Error(
          "sweep spine normal must not be parallel to its first tangent",
        );
      point(0, table, 0);
      table[3] = fx / size;
      table[4] = fy / size;
      table[5] = fz / size;
      for (let a: number = 0; a < 3; ++a) table[6 + a] = scratch[3 + a]!;
      for (let i: number = 1; i <= samples; ++i) {
        const u: number = i / samples;
        const e: number = 9 * i;
        point(u, table, e);
        tangent(u, table, e + 6);
        reflect(i - 1, table, e, table, e + 6, table, e + 3);
      }
    }
    function frame(u: number, out: Float64Array, offset: number): void {
      if (!frames) throw new Error("this spine transport carries no frames");
      const c: number = clamp(u);
      const i: number = Math.min(samples, Math.floor(c * samples));
      if (i / samples === c) {
        const at: number = 9 * i;
        for (let a: number = 0; a < 6; ++a) out[offset + a] = table[at + a]!;
        for (let a: number = 0; a < 3; ++a)
          out[offset + 9 + a] = table[at + 6 + a]!;
      } else {
        point(c, out, offset);
        tangent(c, out, offset + 9);
        reflect(i, out, offset, out, offset + 9, out, offset + 3);
      }
      // second axis: normal crossed with the first
      const nx: number = out[offset + 9]!;
      const ny: number = out[offset + 10]!;
      const nz: number = out[offset + 11]!;
      const xx: number = out[offset + 3]!;
      const xy: number = out[offset + 4]!;
      const xz: number = out[offset + 5]!;
      out[offset + 6] = ny * xz - nz * xy;
      out[offset + 7] = nz * xx - nx * xz;
      out[offset + 8] = nx * xy - ny * xx;
    }
    return {
      count: n,
      points,
      normal,
      start,
      end,
      update,
      length: (): number => length,
      point,
      tangent,
      frame,
    };
  }

  /** Prepare one displacement feature against a sweep's scale. */
  function prepareSweepFeature(
    feature: IAutoMovieSweep.IFeature,
    scale: IAutoMovieCompileSweepFeature.IScale,
    fixedGuided?: (u: number, angle: number) => number,
  ): IAutoMovieCompileSweepFeatureOutput {
    // unwrap the angles so consecutive points take the shorter way round, and drop repeats
    const relative: boolean = feature.points[0]!.offset !== undefined;
    const points: Array<ICompileSweepFeaturePoint> = [];
    for (const p of feature.points) {
      const last: ICompileSweepFeatureLast | undefined =
        points[points.length - 1];
      const a: number =
        last === undefined
          ? p.angle
          : last.angle +
            (p.angle -
              last.angle -
              2 * Math.PI * Math.round((p.angle - last.angle) / (2 * Math.PI)));
      if (last !== undefined && last.at === p.at && last.angle === a) continue;
      points.push({
        at: p.at,
        angle: a,
        value: relative ? p.offset! : p.radius!,
      });
    }
    const n: number = points.length;
    const fixedResidual: number | undefined =
      !relative && n === 1 && fixedGuided !== undefined
        ? points[0]!.value - fixedGuided(points[0]!.at, points[0]!.angle)
        : undefined;
    const xs: Float64Array = Float64Array.from(
      points,
      (p: { at: number }): number => p.at,
    );
    const ys: Float64Array = Float64Array.from(
      points,
      (p: { angle: number }): number => p.angle,
    );
    // the point k in the domain, or a phantom point continuing the curve straight beyond its ends
    function at(array: Float64Array, k: number): number {
      return n === 1
        ? array[0]!
        : k < 0
          ? 2 * array[0]! - array[1]!
          : k >= n
            ? 2 * array[n - 1]! - array[n - 2]!
            : array[k]!;
    }
    // centripetal spacing: the square root of a chord in metres, phantom chords included
    function spacing(k: number): number {
      return Math.sqrt(
        Math.hypot(
          (at(xs, k + 1) - at(xs, k)) * scale.length,
          (at(ys, k + 1) - at(ys, k)) * scale.radius,
        ),
      );
    }
    const knots: Float64Array = new Float64Array(n);
    for (let k: number = 1; k < n; ++k) knots[k] = knots[k - 1]! + spacing(k - 1);
    const end: number = knots[n - 1]!;
    // each segment's Hermite end derivatives per unit of its local parameter, both axes
    const tangents: Float64Array = new Float64Array(4 * Math.max(0, n - 1));
    function slope(
      array: Float64Array,
      k: number,
      before: number,
      after: number,
    ): number {
      return (
        (at(array, k) - at(array, k - 1)) / before -
        (at(array, k + 1) - at(array, k - 1)) / (before + after) +
        (at(array, k + 1) - at(array, k)) / after
      );
    }
    for (let k: number = 0; k + 1 < n; ++k) {
      const span: number = spacing(k);
      const b0: number = spacing(k - 1);
      const b1: number = spacing(k + 1);
      tangents[4 * k] = slope(xs, k, b0, span) * span;
      tangents[4 * k + 1] = slope(ys, k, b0, span) * span;
      tangents[4 * k + 2] = slope(xs, k + 1, span, b1) * span;
      tangents[4 * k + 3] = slope(ys, k + 1, span, b1) * span;
    }
    const value: (s: number) => number =
      n === 1
        ? (): number => points[0]!.value
        : interpolateSpline({
            knots: Array.from(knots),
            values: points.map((p: { value: number }): number => p.value),
          });
    // the curve's coordinate, or its first or second derivative in the knot parameter, along one axis
    function curve(
      array: Float64Array,
      axis: number,
      s: number,
      order: number,
    ): number {
      if (n === 1) return order === 0 ? array[0]! : 0;
      let k: number = 0;
      let upper: number = n - 2;
      while (k < upper) {
        const middle: number = Math.ceil((k + upper) / 2);
        if (knots[middle]! <= s) k = middle;
        else upper = middle - 1;
      }
      const width: number = knots[k + 1]! - knots[k]!;
      const t: number = (s - knots[k]!) / width;
      const p0: number = array[k]!;
      const p1: number = array[k + 1]!;
      const m0: number = tangents[4 * k + axis]!;
      const m1: number = tangents[4 * k + 2 + axis]!;
      if (order === 0)
        return (
          (2 * t ** 3 - 3 * t * t + 1) * p0 +
          (t ** 3 - 2 * t * t + t) * m0 +
          (-2 * t ** 3 + 3 * t * t) * p1 +
          (t ** 3 - t * t) * m1
        );
      if (order === 1)
        return (
          ((6 * t * t - 6 * t) * p0 +
            (3 * t * t - 4 * t + 1) * m0 +
            (-6 * t * t + 6 * t) * p1 +
            (3 * t * t - 2 * t) * m1) /
          width
        );
      return (
        ((12 * t - 6) * p0 +
          (6 * t - 4) * m0 +
          (-12 * t + 6) * p1 +
          (6 * t - 2) * m1) /
        (width * width)
      );
    }
    const samples: number = COMPILE_SWEEP_FEATURE_DENSITY * (n - 1);
    const seedS: Float64Array = Float64Array.from(
      { length: samples + 1 },
      (_: unknown, j: number): number => (samples === 0
        ? 0
        : (end * j) / samples),
    );
    const seedU: Float64Array = Float64Array.from(seedS, (s: number): number =>
      curve(xs, 0, s, 0),
    );
    const seedA: Float64Array = Float64Array.from(seedS, (s: number): number =>
      curve(ys, 1, s, 0),
    );
    const low: number = Math.min(...seedU);
    const high: number = Math.max(...seedU);
    function wrap(a: number): number {
      return a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
    }
    function displacement(
      u: number,
      angle: number,
      local: number,
      length: number,
      guided: (u: number, angle: number) => number,
    ): number {
      // the band reaches no further along the spine than its width
      if (
        (low - u) * length >= feature.width ||
        (u - high) * length >= feature.width
      )
        return 0;
      let best: number = Infinity;
      let seed: number = 0;
      for (let j: number = 0; j <= samples; ++j) {
        const d: number = Math.hypot(
          (u - seedU[j]!) * length,
          wrap(angle - seedA[j]!) * local,
        );
        if (d < best) {
          best = d;
          seed = j;
        }
      }
      // refine on the curve: minimize the metric distance's square over the knot parameter near the seed
      const floor: number = seedS[Math.max(0, seed - 1)]!;
      const ceiling: number = seedS[Math.min(samples, seed + 1)]!;
      let s: number = seedS[seed]!;
      for (let k: number = 0; k < NEWTON && n > 1; ++k) {
        const ex: number = (u - curve(xs, 0, s, 0)) * length;
        const ey: number = wrap(angle - curve(ys, 1, s, 0)) * local;
        const dx: number = curve(xs, 0, s, 1) * length;
        const dy: number = curve(ys, 1, s, 1) * local;
        const gradient: number = -(ex * dx + ey * dy);
        const hessian: number =
          dx * dx +
          dy * dy -
          (ex * curve(xs, 0, s, 2) * length + ey * curve(ys, 1, s, 2) * local);
        if (hessian <= 0) break;
        s = Math.min(ceiling, Math.max(floor, s - gradient / hessian));
      }
      // keep the seed should the refinement wander off a nearer point
      if (
        Math.hypot(
          (u - curve(xs, 0, s, 0)) * length,
          wrap(angle - curve(ys, 1, s, 0)) * local,
        ) > best
      )
        s = seedS[seed]!;
      const on: number = curve(xs, 0, s, 0);
      const direction: number = curve(ys, 1, s, 0);
      const distance: number = Math.hypot(
        (u - on) * length,
        wrap(angle - direction) * local,
      );
      if (distance >= feature.width) return 0;
      const x: number = distance / feature.width;
      const residual: number =
        fixedResidual ?? (relative ? value(s) : value(s) - guided(on, direction));
      return residual * (1 - x * x) ** 3;
    }
    return {
      displacement,
      point: (t: number): ICompileSweepFeaturePointResult => {
        const s: number = Math.min(1, Math.max(0, t)) * end;
        return { u: curve(xs, 0, s, 0), v: curve(ys, 1, s, 0) / (2 * Math.PI) };
      },
    };
  }

  /** Pose one binding, reusing the network's rigid bone transforms if given. */
  function poseBoundSweep(
    props: IAutoMoviePoseSweep.IProps,
    networkMotion?: (bone: AutoMovieHumanoidBone) => IPoseSweepMotionResult,
  ): IAutoMovieSweep {
    const { sweep, binding }: typeof props = props;
    if (binding.points.length !== sweep.spine.points.length)
      throw new Error("sweep binding needs one bone per spine point");
    if (binding.stations.length !== sweep.stations.length)
      throw new Error("sweep binding needs one bone or joint per station");
    const motion: (bone: AutoMovieHumanoidBone) => IPoseSweepMotionResult =
      networkMotion ?? createBoneMotion({ rest: props.rest, posed: props.posed });
    // declared end tangents turn with the bones of the first and last points
    function turnTangents(
      t: NonNullable<IAutoMovieSweepSpine["tangents"]>,
    ): NonNullable<IAutoMovieSweepSpine["tangents"]> {
      return {
        ...(t.start === undefined
          ? {}
          : {
              start: AutoMovieEngineQuaternion.rotateVector(
                motion(binding.points[0]!).rotation,
                t.start,
              ),
            }),
        ...(t.end === undefined
          ? {}
          : {
              end: AutoMovieEngineQuaternion.rotateVector(
                motion(binding.points[binding.points.length - 1]!).rotation,
                t.end,
              ),
            }),
      };
    }
    const rest: IAutoMovieSweepSurface =
      AutoMovieEngineSweep.compileSweep(sweep);
    const stations: IAutoMovieSweep.IStation[] = sweep.stations.map(
      (
        station: IAutoMovieSweep.IStation,
        k: number,
      ): IAutoMovieSweep.IStation => {
        const f: IAutoMovieSweepFrame = rest.frame(station.at);
        const plane: IAutoMovieQuaternion =
          AutoMovieEngineMath.quaternionFromBasis(f.x, f.y, f.normal);
        const turned: IAutoMovieQuaternion[] = binding.stations[k]!.map(
          (bone: AutoMovieHumanoidBone): IAutoMovieQuaternion =>
            AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(motion(bone).rotation, plane),
            ),
        );
        return {
          ...station,
          rotation:
            turned.length === 1
              ? turned[0]!
              : AutoMovieEngineQuaternion.prepareSlerp(turned[0]!, turned[1]!)(0.5),
        };
      },
    );
    const posed: IAutoMovieSweep = {
      ...sweep,
      spine: {
        points: sweep.spine.points.map(
          (p: IAutoMovieVector3, k: number): IAutoMovieVector3 =>
            motion(binding.points[k]!).apply(p),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(
          motion(binding.points[0]!).rotation,
          sweep.spine.normal,
        ),
        ...(sweep.spine.tangents === undefined
          ? {}
          : { tangents: turnTangents(sweep.spine.tangents) }),
      },
      stations,
    };
    const joints: boolean[] = binding.stations.map(
      (
        b:
          | [AutoMovieHumanoidBone, AutoMovieHumanoidBone]
          | [AutoMovieHumanoidBone],
      ): boolean => b.length === 2,
    );
    if (
      !(props.preserveVolume ?? false) ||
      !joints.some((j: boolean): boolean => j)
    )
      return posed;
    const target: number = AutoMovieEngineSweep.measureSweepVolume(rest);
    const { knots, scaleAtKnot }: IPreparedJointScale = prepareJointScale(
      sweep,
      joints,
    );
    function scaleKnots(factor: number): IAutoMovieSweep.IKnot[] {
      return Array.from(
        knots,
        (at: number, k: number): IAutoMovieSweep.IKnot => ({
          at,
          value: scaleAtKnot(k, factor),
        }),
      );
    }

    // Compile the first trial in normal admission order. Only scale changes
    // in later trials, so the posed features, moments and frames stay fixed.
    const first: IAutoMovieSweepSurface = AutoMovieEngineSweep.compileSweep({
      ...posed,
      scale: scaleKnots(1),
    });
    const moments: Float64Array = momentSweepSections(first);
    const scales: Float64Array = new Float64Array(moments.length / 3);
    readSweepVolumeScales((u: number): number => first.scale(u), scales);
    const changes: Float64Array = measureSweepVolumeChanges(first);
    const unitVolume: number = sumSweepVolume(moments, scales, changes);
    function volume(factor: number): number {
      const scale: (u: number) => number = compileSweepProfile(
        scaleKnots(factor),
        "sweep scale",
      );
      readSweepVolumeScales(scale, scales);
      return sumSweepVolume(moments, scales, changes);
    }
    return {
      ...posed,
      scale: scaleKnots(settleVolumeFromUnitTrial(target, unitVolume, volume)),
    };
  }

  /** Continue the secant search after measuring the unit-factor trial. */
  function settleVolumeFromUnitTrial(
    target: number,
    unitVolume: number,
    volume: (factor: number) => number,
  ): number {
    let a: number = 1;
    let va: number = unitVolume;
    let b: number = Math.sqrt(target / va);
    let vb: number = volume(b);
    for (let round: number = 0; round < ROUNDS; ++round) {
      if (Math.abs(vb - target) <= SETTLE_SWEEP_VOLUME_TOLERANCE * target || vb === va) break;
      const next: number = b + ((target - vb) * (b - a)) / (vb - va);
      a = b;
      va = vb;
      b = Math.max(0.1, next);
      vb = volume(b);
    }
    return b;
  }
}

/** One pre-registered point writer. */
type IWriter = (out: Float64Array, at: number) => void;

/** One observation's metadata and generating writers. */
interface IEntry {
  kind: IAutoMovieSurfaceConstruction["kind"];
  name: string;
  closed: boolean;
  writers: IWriter[];
}

/** A surface construction's domain point. */
interface IPrepareSurfaceConstructionDomain {
  u: number;
  v: number;
}

/**
 * Build trapezoid tent weights from reaches below and above.
 *
 * Nonzero reaches carry positive representable weights.
 */
function tent(below: number, above: number): Array<[number, number]> {
  if (below < 0 || above < 0)
    throw new Error("parameter sweep cell must be nonnegative");
  const total: number = below + above;
  if (total === 0) return [[0, 1]];
  const left: number = below / total / 2,
    right: number = above / total / 2;
  if (
    (below > 0 && (left === 0 || below / 2 === 0)) ||
    (above > 0 && (right === 0 || above / 2 === 0))
  )
    throw new Error("parameter sweep cell weight is not representable");
  return [
    [-below / 2, left],
    [0, 0.5],
    [above / 2, right],
  ].filter((entry: number[]): entry is [number, number] => entry[1]! > 0);
}

/**
 * Take a stable signed mean.
 *
 * An exact cancelling zero is valid in Cartesian space.
 */
function average(
  xs: Float64Array,
  ys: Float64Array,
  weights: Float64Array,
  out: Float64Array,
): void {
  let maximumX: number = 0,
    maximumY: number = 0,
    total: number = 0;
  for (let k: number = 0; k < xs.length; k++) {
    if (weights[k]! <= 0)
      throw new Error("parameter sweep average input overflows");
    maximumX = Math.max(maximumX, Math.abs(xs[k]!));
    maximumY = Math.max(maximumY, Math.abs(ys[k]!));
    total += weights[k]!;
  }
  // Divide by the coordinate magnitude before applying fractional weights: an
  // ordinary positive subnormal constant then averages to itself, not zero.
  let normalizedX: number = 0,
    normalizedY: number = 0;
  for (let k: number = 0; k < xs.length; k++) {
    normalizedX += weights[k]! * (maximumX === 0 ? 0 : xs[k]! / maximumX);
    normalizedY += weights[k]! * (maximumY === 0 ? 0 : ys[k]! / maximumY);
  }
  normalizedX /= total;
  normalizedY /= total;
  const x: number = maximumX * normalizedX,
    y: number = maximumY * normalizedY;
  if ((normalizedX !== 0 || normalizedY !== 0) && x === 0 && y === 0)
    throw new Error("parameter sweep average is not representable");
  out[0] = x;
  out[1] = y;
}

/** A section curve's point reader and segment count. */
interface ISampleSweepSectionCurve {
  point: (t: number) => IAutoMovieSweepSection.IPoint;
  segments: number;
}

/** A feature point's station, angle and value. */
interface ICompileSweepFeaturePoint {
  at: number;
  angle: number;
  value: number;
}

/** The previous feature point's station, angle and value. */
interface ICompileSweepFeatureLast {
  at: number;
  angle: number;
  value: number;
}

/** A feature point's domain coordinates. */
interface ICompileSweepFeaturePointResult {
  u: number;
  v: number;
}

/**
 * Solve the dense order-`n` system `a x = b` into `x`.
 *
 * Gaussian elimination with partial pivoting; `a` and `b` stay intact.
 */
function solve(
  a: Float64Array,
  b: Float64Array,
  x: Float64Array,
  n: number,
): void {
  const m: Float64Array = a.slice();
  const r: Float64Array = b.slice();
  for (let c: number = 0; c < n; ++c) {
    let pivot: number = c;
    for (let i: number = c + 1; i < n; ++i)
      if (Math.abs(m[i * n + c]!) > Math.abs(m[pivot * n + c]!)) pivot = i;
    if (Math.abs(m[pivot * n + c]!) <= 0)
      throw new Error("girth rings are not independent");
    if (pivot !== c) {
      for (let j: number = 0; j < n; ++j) {
        const t: number = m[c * n + j]!;
        m[c * n + j] = m[pivot * n + j]!;
        m[pivot * n + j] = t;
      }
      const t: number = r[c]!;
      r[c] = r[pivot]!;
      r[pivot] = t;
    }
    for (let i: number = c + 1; i < n; ++i) {
      const f: number = m[i * n + c]! / m[c * n + c]!;
      for (let j: number = c; j < n; ++j) m[i * n + j]! -= f * m[c * n + j]!;
      r[i]! -= f * r[c]!;
    }
  }
  for (let i: number = n - 1; i >= 0; --i) {
    let s: number = r[i]!;
    for (let j: number = i + 1; j < n; ++j) s -= m[i * n + j]! * x[j]!;
    x[i] = s / m[i * n + i]!;
  }
}

/** A girth level: its sweep, spine parameter and turn. */
interface IHoldSurfaceGirthsLevelResult {
  sweep: string;
  u: number;
  turn: number;
}

/** Scale knots and base values shared by a joint multiplier's trials. */
interface IPreparedJointScale {
  knots: Float64Array;
  scaleAtKnot: (index: number, factor: number) => number;
}

/** Read the authored scale once at each knot of the settlement profile. */
function prepareJointScale(
  sweep: IAutoMovieSweep,
  joints: readonly boolean[],
): IPreparedJointScale {
  const previous: ((u: number) => number) | null =
    sweep.scale === undefined
      ? null
      : AutoMovieEngineSweep.interpolateSpline({
          knots: sweep.scale.map((k: IAutoMovieSweep.IKnot): number => k.at),
          values: sweep.scale.map((k: IAutoMovieSweep.IKnot): number => k.value),
        });
  const knots: Float64Array = Float64Array.from(
    [
      ...new Set([
        0,
        1,
        ...sweep.stations.map((s: IAutoMovieSweep.IStation): number => s.at),
        ...(sweep.scale ?? []).map((k: IAutoMovieSweep.IKnot): number => k.at),
      ]),
    ].sort((a: number, b: number): number => a - b),
  );
  const jointAt: Set<number> = new Set(
    sweep.stations
      .filter((_: IAutoMovieSweep.IStation, k: number): boolean => joints[k]!)
      .map((s: IAutoMovieSweep.IStation): number => s.at),
  );
  const base: Float64Array = Float64Array.from(
    knots,
    (at: number): number => previous?.(at) ?? 1,
  );
  const joint: Uint8Array = Uint8Array.from(
    knots,
    (at: number): number => (jointAt.has(at) ? 1 : 0),
  );
  return {
    knots,
    scaleAtKnot: (index: number, factor: number): number =>
      base[index]! * (joint[index] === 1 ? factor : 1),
  };
}

/** Read the scale at the centre of each volume integration step. */
function readSweepVolumeScales(
  read: (u: number) => number,
  out: Float64Array,
): void {
  for (let i: number = 0; i < out.length; ++i)
    out[i] = read((i + 0.5) / out.length);
}

/** Read the frame changes on the standard volume integration grid. */
function measureSweepVolumeChanges(
  surface: IAutoMovieSweepSurface,
): Float64Array {
  const frames: Float64Array = new Float64Array(12 * (2 * STEPS + 1));
  for (let j: number = 0; j <= 2 * STEPS; ++j) {
    const f: IAutoMovieSweepFrame = surface.frame(j / (2 * STEPS));
    frames.set(
      [f.origin, f.x, f.y, f.normal].flatMap(
        (v: IAutoMovieVector3): number[] => [v.x, v.y, v.z],
      ),
      12 * j,
    );
  }
  const changes: Float64Array = new Float64Array(3 * STEPS);
  writeSweepVolumeChanges(frames, changes);
  return changes;
}

/** Project one pose's frame changes onto the integration planes. */
function writeSweepVolumeChanges(frames: Float64Array, out: Float64Array): void {
  for (let i: number = 0; i < out.length / 3; ++i) {
    const a: number = 24 * i;
    const m: number = a + 12;
    const b: number = a + 24;
    out[3 * i] = change(frames, a, b, m, 0);
    out[3 * i + 1] = change(frames, a, b, m, 3);
    out[3 * i + 2] = change(frames, a, b, m, 6);
  }
}

/** Sum the volume at a trial scale, section moments and pose fixed. */
function sumSweepVolume(
  moments: Float64Array,
  scales: Float64Array,
  changes: Float64Array,
): number {
  let volume: number = 0;
  for (let i: number = 0; i < scales.length; ++i) {
    const s: number = scales[i]!;
    volume +=
      s * s * moments[3 * i]! * changes[3 * i]! +
      s *
        s *
        s *
        (moments[3 * i + 1]! * changes[3 * i + 1]! +
          moments[3 * i + 2]! * changes[3 * i + 2]!);
  }
  return volume;
}

/**
 * Read the change from frame `a` to `b` of the vector at offset `k`.
 *
 * The vector is the origin or an axis, measured against frame `m`'s normal.
 */
function change(
  frames: Float64Array,
  a: number,
  b: number,
  m: number,
  k: number,
): number {
  return (
    frames[m + 9]! * (frames[b + k]! - frames[a + k]!) +
    frames[m + 10]! * (frames[b + k + 1]! - frames[a + k + 1]!) +
    frames[m + 11]! * (frames[b + k + 2]! - frames[a + k + 2]!)
  );
}

/** Interpolate UV along a direction, recovering finite convex values. */
function blendUv(
  axis: IAutoMovieSurfaceNetwork.IUvAxisMapping,
  numerator: number,
  denominator: number,
): number {
  if (numerator === 0) return axis.atZero;
  if (numerator === denominator) return axis.atOne;
  const difference: number = axis.atOne - axis.atZero;
  const ordinary: number = axis.atZero + (difference * numerator) / denominator;
  // These infinity tests detect overflow of this code's own interpolation, not
  // an invalid input, and select the reordered forms.
  if (!AutoMovieEngineMath.overflowsBinary64(ordinary)) return ordinary;
  const fraction: number = numerator / denominator;
  const reordered: number = axis.atZero + difference * fraction;
  return !AutoMovieEngineMath.overflowsBinary64(reordered)
    ? reordered
    : axis.atZero * (1 - fraction) + axis.atOne * fraction;
}

/** A corner of a band quad in the band's own coordinates. */
type ICorner = Pick<IAutoMovieSurfaceCoordinate, "s" | "t">;

/** A point in a face's `s`, `t` coordinates. */
type IPoint = Pick<IAutoMovieSurfaceCoordinate, "s" | "t">;

/** Map a patch-local point to its subdivision parameter in the cage. */
function within(
  cage: IAutoMovieSurfaceCage,
  patch: number,
  grid: IAutoMovieSurfaceCage.IPatch,
  s: number,
  t: number,
): IAutoMovieSubdivisionParameter {
  for (const face of grid.faces) {
    const corners = readSurfaceFaceCoordinates(
      cage,
      face,
      "surface coordinate",
    );
    if (corners[0].patch !== patch)
      throw new Error(
        `surface coordinate face ${face} belongs to another patch`,
      );
    const minS: number = Math.min(
      corners[0].s,
      corners[1].s,
      corners[2].s,
      corners[3].s,
    ),
      maxS: number = Math.max(
        corners[0].s,
        corners[1].s,
        corners[2].s,
        corners[3].s,
      ),
      minT: number = Math.min(
        corners[0].t,
        corners[1].t,
        corners[2].t,
        corners[3].t,
      ),
      maxT: number = Math.max(
        corners[0].t,
        corners[1].t,
        corners[2].t,
        corners[3].t,
      );
    const width: number = maxS - minS,
      height: number = maxT - minT;
    if (width === 0 || height === 0) continue;
    const relativeS: number = (s - minS) / width,
      relativeT: number = (t - minT) / height;
    if (!inFace(relativeS) || !inFace(relativeT)) continue;
    const scaled: boolean = width < NORMALIZE_BELOW || height < NORMALIZE_BELOW;
    const c: readonly IPoint[] = scaled
      ? corners.map(
          (p): IPoint => ({
            s: (p.s - minS) / width,
            t: (p.t - minT) / height,
          }),
        )
      : corners;
    const found = invert(
      c,
      scaled ? relativeS : s,
      scaled ? relativeT : t,
      scaled ? 1 : width,
      scaled ? 1 : height,
    );
    if (found !== null) return { face, corner: null, ...found };
  }
  throw new Error(
    `surface coordinate (${s}, ${t}) lies on no face of patch ${grid.name}`,
  );
}

/**
 * Invert one face's bilinear chart at a point.
 *
 * The Jacobian determinant of a bilinear chart is affine on the square.
 */
function invert(
  c: readonly IPoint[],
  s: number,
  t: number,
  width: number,
  height: number,
): IInvertResult | null {
  const bottomS: number = c[1]!.s - c[0]!.s,
    bottomT: number = c[1]!.t - c[0]!.t,
    topS: number = c[2]!.s - c[3]!.s,
    topT: number = c[2]!.t - c[3]!.t,
    leftS: number = c[3]!.s - c[0]!.s,
    leftT: number = c[3]!.t - c[0]!.t,
    rightS: number = c[2]!.s - c[1]!.s,
    rightT: number = c[2]!.t - c[1]!.t;
  const determinants: number[] = [
    bottomS * leftT - leftS * bottomT,
    bottomS * rightT - rightS * bottomT,
    topS * rightT - rightS * topT,
    topS * leftT - leftS * topT,
  ];
  const lo: number = Math.min(...determinants),
    hi: number = Math.max(...determinants);
  if ((lo === 0 && hi === 0) || (lo < 0 && hi > 0)) return null;

  let a: number = 0.5,
    b: number = 0.5;
  for (let k: number = 0; k < LOCATE_SURFACE_COORDINATE_NEWTON; ++k) {
    const fs: number = sample(c, "s", a, b) - s,
      ft: number = sample(c, "t", a, b) - t;
    const sa: number = (1 - b) * bottomS + b * topS,
      ta: number = (1 - b) * bottomT + b * topT,
      sb: number = (1 - a) * leftS + a * rightS,
      tb: number = (1 - a) * leftT + a * rightT;
    const det: number = sa * tb - sb * ta;
    // Chart coordinates lie in the unit square, so only the division by a
    // tiny determinant can overflow this code's own Newton step.
    if (det === 0) return null;
    const nextA: number = a - (fs * tb - sb * ft) / det,
      nextB: number = b - (sa * ft - fs * ta) / det;
    if (
      AutoMovieEngineMath.overflowsBinary64(nextA) ||
      AutoMovieEngineMath.overflowsBinary64(nextB)
    )
      return null;
    if (nextA === a && nextB === b) break;
    a = nextA;
    b = nextB;
  }
  if (!inFace(a) || !inFace(b)) return null;
  const u: number = Math.min(1, Math.max(0, a)),
    v: number = Math.min(1, Math.max(0, b));
  const finalDet: number =
    ((1 - v) * bottomS + v * topS) * ((1 - u) * leftT + u * rightT) -
    ((1 - u) * leftS + u * rightS) * ((1 - v) * bottomT + v * topT);
  if (
    finalDet === 0 ||
    Math.abs(sample(c, "s", u, v) - s) / width > SLACK ||
    Math.abs(sample(c, "t", u, v) - t) / height > SLACK
  )
    return null;
  return { u, v };
}

/** Whether a local coordinate lies in [0, 1] within `SLACK`. */
function inFace(value: number): boolean {
  return value >= -SLACK && value <= 1 + SLACK;
}

/** Read one axis of a bilinear quad at local `u`, `v`. */
function sample(
  c: readonly IPoint[],
  axis: keyof IPoint,
  u: number,
  v: number,
): number {
  return (
    (1 - u) * (1 - v) * c[0]![axis] +
    u * (1 - v) * c[1]![axis] +
    u * v * c[2]![axis] +
    (1 - u) * v * c[3]![axis]
  );
}

/** A bilinear inversion's local coordinates. */
interface IInvertResult {
  u: number;
  v: number;
}

/** The best sweep point so far, by its radial offset from the surface. */
interface ILocateSweepPointBest {
  u: number;
  v: number;
  offset: number;
}

/**
 * A sweep point awaiting its writer.
 *
 * Holds the sweep, domain point, finest spacing on each side, and the writer
 * once made.
 */
interface IPending {
  sweep: string;
  u: number;
  v: number;
  cell: [number, number, number, number];
  write: (out: Float64Array, at: number) => void;
}

/** A registered vertex key and the callback that binds its sample. */
interface IRegisterSurfaceVerticesBinding {
  key: string;
  bind: (sample: IAutoMovieSurfaceRegistry.ISweep | null) => void;
}

/** Indexed position storage for the subdivision limit solve. */
interface ISolveSubdivisionLimitPositions {
  [index: number]: number;
  length: number;
}

/** Indexed next-iterate storage for the subdivision limit solve. */
interface ISolveSubdivisionLimitNext {
  [index: number]: number;
  length: number;
}

/** Indexed swap storage for the subdivision limit solve. */
interface ISolveSubdivisionLimitSwap {
  [index: number]: number;
  length: number;
}

/**
 * Directions each section is sampled in.
 *
 * The radius between two is linear in angle.
 */
const GUIDE_DIRECTIONS: number = 512;

/** A section row prepared at one spine parameter. */
interface ISweepSectionRow {
  profile: (v: number) => number;
  shape: (v: number, loop?: number) => IAutoMovieSweepSection.IPoint;
}

/** A sweep surface with its row and point-scaling readers. */
interface ICompiledSweepSurface extends IAutoMovieSweepSurface {
  prepareRow: (u: number, dense?: boolean) => ISweepSectionRow;
  scalePoint: (
    point: IAutoMovieSweepSection.IPoint,
    scale: number,
  ) => IAutoMovieSweepSection.IPoint;
}

/** A registered scale slot and its prepared row. */
interface IRigSweepScaleSlot {
  index: number;
  row: ISweepSectionRow | undefined;
}

/** Fit a periodic spline through knot values. */
function fitSweepSpline(
  knots: Float64Array,
  values: Float64Array,
  period: number,
): (x: number) => number {
  const count: number = knots.length;
  const derivatives: Float64Array = new Float64Array(count);
  const tension: number = AutoMovieEngineSpline.fit(
    knots,
    values,
    count,
    period,
    derivatives,
    new Float64Array(7 * count + 17),
  );
  return (x: number): number =>
    AutoMovieEngineSpline.evaluate(
      knots,
      values,
      derivatives,
      count,
      period,
      tension,
      x,
    );
}

/** Parameter step of the central differences for normals and derivatives. */
const GUIDE_STEP: number = 1e-4;

/**
 * Samples of a smooth section under parameter correspondence.
 *
 * A polygon is sampled at its corners.
 */
const PARAMETER_SAMPLES: number = 512;

/**
 * Compile one loop of a sweep by parameter.
 *
 * Each station's curve is sampled at the same parameters; each sample is
 * splined along the spine, linear between samples.
 */
function compileLoop(
  sections: IAutoMovieSweepSection[],
  knots: number[],
  loop: number,
): ICompiledLoop {
  const polygon: boolean = sections[0]!.type === "polygon";
  const count: number = polygon
    ? (sections[0] as IAutoMovieSweepSectionPolygon).points.length
    : PARAMETER_SAMPLES;
  const samples: IAutoMovieSweepSection.IPoint[][] = sections.map(
    (
      section: IAutoMovieSweepSection,
      k: number,
    ): IAutoMovieSweepSection.IPoint[] => {
      if (section.type === "radial")
        throw new Error("radial sections need direction correspondence");
      if (
        (section.type === "polygon") !== polygon ||
        (polygon &&
          (section as IAutoMovieSweepSectionPolygon).points.length !== count)
      )
        throw new Error(
          `sweep station ${k} loop ${loop} must be a polygon of ${count} corners like station 0, or a curve like it`,
        );
      const curve: IAutoMovieParameterizeSweepSection.IResult =
        AutoMovieEngineSweep.parameterizeSweepSection(section);
      return Array.from(
        { length: count },
        (_: unknown, j: number): IAutoMovieSweepSection.IPoint =>
          curve.point(j / count),
      );
    },
  );
  function axis(key: "x" | "y"): Array<(u: number) => number> {
    return Array.from(
      { length: count },
      (_: unknown, j: number): ((u: number) => number) =>
        AutoMovieEngineSweep.interpolateSpline({
          knots,
          values: samples.map(
            (s: IAutoMovieSweepSection.IPoint[]): number => s[j]![key],
          ),
        }),
    );
  }
  const xs: Array<(u: number) => number> = axis("x");
  const ys: Array<(u: number) => number> = axis("y");
  return {
    point: (u: number, v: number): IAutoMovieSweepSection.IPoint => {
      const x: number = (v - Math.floor(v)) * count;
      const j: number = Math.min(count - 1, Math.floor(x));
      const t: number = x - j;
      const a: IAutoMovieSweepSection.IPoint = { x: xs[j]!(u), y: ys[j]!(u) };
      if (t === 0) return a;
      const l: number = (j + 1) % count;
      return { x: a.x + (xs[l]!(u) - a.x) * t, y: a.y + (ys[l]!(u) - a.y) * t };
    },
  };
}

/**
 * Correct a row of section radii by the guides.
 *
 * The correction is the Gordon surface's guide term less its tensor term: at
 * each guide direction, the guide's radius less the row's own radius at `u`,
 * interpolated round the turn by the periodic spline over guide directions.
 */
function prepareGuideCorrection(
  guides: IAutoMovieCompileSweepGuideOutput[],
): (base: Float64Array, u: number) => Float64Array {
  const n: number = GUIDE_DIRECTIONS;
  const angles: Float64Array = Float64Array.from(
    guides,
    (g: IAutoMovieCompileSweepGuideOutput): number => g.angle,
  );
  const samples: [number, number, number][] = guides.map(
    ({ angle }: IAutoMovieCompileSweepGuideOutput): [number, number, number] => {
      const x: number = (angle / (2 * Math.PI)) * n;
      const d: number = Math.floor(x) % n;
      return [d, (d + 1) % n, x - Math.floor(x)];
    },
  );
  return (base: Float64Array, u: number): Float64Array => {
    const values: Float64Array = Float64Array.from(
      guides,
      (g: IAutoMovieCompileSweepGuideOutput, index: number): number => {
        const [left, right, t]: [number, number, number] = samples[index]!;
        const radius: number = g.radius(u);
        const own: number = base[left]! * (1 - t) + base[right]! * t;
        return radius - own;
      },
    );
    const correction: (angle: number) => number = fitSweepSpline(
      angles,
      values,
      2 * Math.PI,
    );
    const out: Float64Array = new Float64Array(n);
    for (let d: number = 0; d < n; ++d) {
      out[d] = base[d]! + correction((2 * Math.PI * d) / n);
      if (out[d]! <= 0)
        throw new Error(
          `sweep guides make the section's radius vanish at u = ${u}`,
        );
    }
    return out;
  };
}

/** One loop of a sweep by parameter: its point at any spine and loop place. */
interface ICompiledLoop {
  point: (u: number, v: number) => IAutoMovieSweepSection.IPoint;
}

/** A feature's nearest domain point. */
interface ICompileSweepFeatureResult {
  u: number;
  v: number;
}

/** Points per loop of a curved section when the caller gives no count. */
const RING_COLUMNS: number = 32;

/** Read chord-length shares of the spine points, in authored order. */
function chordShares(points: IAutoMovieVector3[]): number[] {
  if (points.length <= 2)
    return points.map((_: IAutoMovieVector3, k: number): number => k);
  const shares: number[] = [0];
  let total: number = 0;
  for (let i: number = 1; i < points.length; ++i) {
    const d: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(points[i]!, points[i - 1]!),
    );
    total += d;
    shares.push(total);
  }
  for (let k: number = 1; k < shares.length - 1; ++k)
    shares[k] = shares[k]! / total;
  shares[shares.length - 1] = 1;
  return shares;
}

/** Build walls whose triangles own their corners and plane normals. */
function flatWalls(rings: IRing[]): IAutoMovieMesh {
  const target: IAutoMovieMeshTarget =
    AutoMovieEngineGeometry.emptyMeshTarget();
  for (const span of rings[0]!.plan.rings)
    for (let leg: number = 0; leg + 1 < rings.length; ++leg) {
      const near: IRing = rings[leg]!;
      const far: IRing = rings[leg + 1]!;
      let nearAround: number = 0;
      let farAround: number = 0;
      for (let step: number = 0; step < span.count; ++step) {
        const head: number = span.start + step;
        const tail: number = span.start + ((step + 1) % span.count);
        const nearLength: number = ringGap(near, head, tail);
        const farLength: number = ringGap(far, head, tail);
        const corners: ReadonlyArray<
          readonly [IAutoMovieVector3, number, number]
        > = [
          [far.points[head]!, farAround, far.along],
          [near.points[head]!, nearAround, near.along],
          [near.points[tail]!, nearAround + nearLength, near.along],
          [far.points[tail]!, farAround + farLength, far.along],
        ];
        AutoMovieEngineGeometry.pushFlatTriangle(target, [
          corners[0]!,
          corners[1]!,
          corners[2]!,
        ]);
        AutoMovieEngineGeometry.pushFlatTriangle(target, [
          corners[0]!,
          corners[2]!,
          corners[3]!,
        ]);
        nearAround += nearLength;
        farAround += farLength;
      }
    }
  return { ...target, skin: null };
}

/** Build walls sharing each ring point, repeating a seam point per loop. */
function smoothWalls(rings: IRing[]): IAutoMovieMesh {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const groups: number[][] = [];
  for (const span of rings[0]!.plan.rings as IAutoMovieRegionRing[]) {
    const first: number = positions.length / 3;
    const width: number = span.count + 1;
    rings.forEach((ring: IRing): void => {
      let around: number = 0;
      for (let step: number = 0; step <= span.count; ++step) {
        const index: number = span.start + (step % span.count);
        const p: IAutoMovieVector3 = ring.points[index]!;
        positions.push(p.x, p.y, p.z);
        uvs.push(around, ring.along);
        if (step < span.count)
          around += ringGap(
            ring,
            index,
            span.start + ((step + 1) % span.count),
          );
      }
      const row: number = positions.length / 3 - width;
      groups.push([row, row + span.count]);
    });
    for (let leg: number = 0; leg + 1 < rings.length; ++leg)
      for (let step: number = 0; step < span.count; ++step) {
        const nearHead: number = first + leg * width + step;
        const farHead: number = nearHead + width;
        indices.push(
          farHead,
          nearHead,
          nearHead + 1,
          farHead,
          nearHead + 1,
          farHead + 1,
        );
      }
  }
  return AutoMovieEngineGeometry.meshOf(positions, indices, uvs, groups);
}

/** Measure the distance between two ring points in its section plane. */
function ringGap(ring: IRing, a: number, b: number): number {
  return Math.hypot(
    ring.plan.points[b]!.x - ring.plan.points[a]!.x,
    ring.plan.points[b]!.y - ring.plan.points[a]!.y,
  );
}

/** One mesh ring: its plane, spine distance and canonical layout. */
interface IRing {
  frame: IAutoMovieSweepFrame;
  along: number;
  winding: number[];
  plan: Omit<IAutoMovieRegionTriangulation, "triangles">;
  points: IAutoMovieVector3[];
}

/** A posed bone's rotation and its point transform. */
interface IPoseSweepMotionResult {
  rotation: IAutoMovieQuaternion;
  apply: (point: IAutoMovieVector3) => IAutoMovieVector3;
}

/** Decimal places domain parameters round to when naming a shared vertex. */
const KEY_DIGITS: number = 9;

/** Relative fit residual above which the rest cage is refused. */
const FIT_LIMIT: number = 1e-6;

/**
 * One fixed-footprint differential probe.
 *
 * Writers own only precompiled sampling terms.
 */
interface IProbe {
  points: Array<(out: Float64Array, at: number) => void>;
  span: number;
}

/** Bound point indices and their per-bone stations. */
interface IRigSweepBindBones {
  points: number[];
  stations: number[][];
}
