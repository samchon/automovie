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

/*
 * Curve samples per segment when bracketing a polar angle.
 */
const DENSITY: number = 64;

/*
 * Fewest curve samples whatever the segment count.
 */
const MINIMUM_SAMPLES: number = 1024;

/*
 * Bisection steps that place a radius on the curve, each halving the parameter
 * interval.
 */
const BISECTIONS: number = 40;

/*
 * Dense samples per curve segment that seed the nearest-point search.
 */
const COMPILE_SWEEP_FEATURE_DENSITY: number = 16;

/*
 * Newton steps that refine the nearest point on the curve.
 */
const NEWTON: number = 4;

/*
 * Most rest fits the girth solve runs.
 */
const MAX_ITERATIONS: number = 24;

/*
 * Largest perimeter error the solve accepts, relative to the perimeter.
 */
const TOLERANCE: number = 1e-9;

/*
 * Gauss-Legendre nodes on 0 to 1 and their weights, five points: exact for
 * polynomials of degree nine.
 */
const GAUSS: ReadonlyArray<readonly [number, number]> = [
  [0.5 - 0.453089922969332, 0.118463442528095],
  [0.5 - 0.269234655052841, 0.239314335249683],
  [0.5, 0.284444444444444],
  [0.5 + 0.269234655052841, 0.239314335249683],
  [0.5 + 0.453089922969332, 0.118463442528095],
];

/*
 * Newton steps that invert one face's bilinear map; each roughly squares the
 * error of a convex quad.
 */
const LOCATE_SURFACE_COORDINATE_NEWTON: number = 30;

/*
 * How far outside a face its local coordinates may fall and still count as
 * inside, for points on a shared edge.
 */
const SLACK: number = 1e-9;

/*
 * At smaller scales, solve in axis-relative coordinates to keep products
 * of two chart derivatives inside the working range.
 */
const NORMALIZE_BELOW: number = 2 ** -450;

/*
 * Even samples of the spine parameter a sign change of the plane distance is
 * bracketed between.
 */
const SAMPLES: number = 128;

/*
 * Bisection steps that place the plane on the point; each halves the bracket.
 */
const LOCATE_SWEEP_POINT_BISECTIONS: number = 48;

/*
 * Spine samples of the midpoint rule.
 */
const STEPS: number = 400;

/*
 * Directions of each section's area.
 */
const DIRECTIONS: number = 256;

/*
 * Shortest tangent part a curve keeps in a sweep's tangent plane before it is
 * refused as meeting the sweep along its normal.
 */
const FLAT: number = 1e-9;

/*
 * Secant steps that settle the joint scale of volume preservation.
 */
const ROUNDS: number = 8;

/*
 * Relative volume error at which volume preservation stops.
 */
const SETTLE_SWEEP_VOLUME_TOLERANCE: number = 1e-6;

/*
 * Most Jacobi sweeps one solve runs.
 */
const SOLVE_SUBDIVISION_LIMIT_MAX_ITERATIONS: number = 2000;

/*
 * Convergence threshold on the largest residual, relative to the targets'
 * extent.
 */
const SOLVE_SUBDIVISION_LIMIT_TOLERANCE: number = 1e-10;

/*
 * Transport samples per spine segment; the frame between samples takes one more
 * reflection step.
 */
const TRANSPORT_SWEEP_SPINE_DENSITY: number = 64;

/** Public operations for Auto Movie Engine Sweep. */
export namespace AutoMovieEngineSweep {
  /**
   * Refuse a feature whose band or points cannot define a finite sweep
   * displacement.
   *
   * @param f The feature, only read
   * @param index Its index for diagnostics
   * @throws Error for a non-positive width, fewer than two points,
   *   out-of-domain points or mixed value modes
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
   * Compile one silhouette guide's angle and positive radius profile.
   *
   * @param guide Authored guide, read without mutation
   * @param index Its index for refusal diagnostics
   * @returns A wrapped angle and compiled positive radius query
   * @throws Error for an invalid profile or profile query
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
   * Compile a positive radius or scale profile spanning the sweep's whole
   * spine.
   *
   * The C2 scalar spline permits signed overshoot, even when all knots are
   * positive. Radius and scale consumers require positive values, so a queried
   * undershoot or arithmetic overflow is refused without clamping the curve or
   * changing its interpolation.
   *
   * @param entries Positive values on increasing knots from u 0 to 1
   * @param what The owning guide or scale's diagnostic name
   * @returns The compiled profile, refusing a non-positive query result
   * @throws Error for a profile that does not span the spine, invalid
   *   knot/value data or an invalid queried result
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
   * Lay out the sweep, transition, Coons and bridge blocks of a surface rig,
   * preserving vertex registration order and cell reaches. Bridge sweep probes
   * bind once after registry cell resolution and before sealing, so their
   * normals and axial derivatives use the same geometric field as their loop
   * positions, before control pins.
   *
   * @param props Network, registry and the rig's shared edge/sweep evaluators
   * @returns The checked patch layout and the blend-control vertex indices
   * @throws Error for duplicate names, invalid patch ranges or counts,
   *   incompatible sides or loops, or overlapping patches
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
   * Register observation writers while a network rig is still open, then read
   * them after its girth solve and final rest evaluation.
   *
   * Sweep observations use the same zero-cell writer as unsampled sweep nodes;
   * spine observations read the same registered section frame; network curves
   * use the actual tangent-constrained curve rig as patch boundaries, including
   * its resolved geometric endpoint cells. Those curves are not raw zero-cell
   * sweep observations. Feature observations read the compiled field's own
   * smooth domain path. No observation enters the cage registry, changes a
   * sampling cell or adds a vertex.
   *
   * @param props Network, shared rig lookups and optional segment counts
   * @returns A one-use reader producing caller-owned rest polylines; subsequent
   *   reads and requests without counts return an empty array
   * @throws Error for missing, invalid or unknown counts or any sweep/curve
   *   refusal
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
   * Compile the volume-settled joint-scale update of a sealed sweep rig.
   *
   * Section moments and the authored sweep's rest-volume target are computed
   * once. Each pose updates the shared orientation first, then this writer
   * settles the joint factor and writes every registered scale slot. The
   * network's separate girth multipliers apply after that settlement, matching
   * the rig's existing ordering; the target is the authored sweep's volume
   * before girth correction.
   *
   * @param props.surface The immutable compiled authored sweep, metre units
   * @param props.orientation Current shared pose frames, updated before this
   *   writer
   * @param props.joints Which authored station indices are joints
   * @param props.scaleU Sealed registered scale parameters along u
   * @param props.girth Shared radial correction factors, refreshed in place by
   *   the owning rig
   * @param props.scales Receives the final scale per registered slot
   * @param props.writeFrame The rig's packed-frame serializer used during
   *   compilation
   * @returns A pose writer that updates the supplied scale buffer in place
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
   * The spacing a sample gives its cell below and above one axis, infinite
   * where that side is not reached.
   *
   * @param step Signed spacing between adjacent samples
   * @param first Whether this is the first sample
   * @param last Whether this is the last sample
   * @returns Below and above spacing; negative steps reverse the end roles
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
   * Register a fixed-cell Cartesian section average for parameter
   * correspondence.
   *
   * Parameter correspondence pairs the curve parameter, so an off-axis, concave
   * section or an authored origin cannot be reconstructed from a polar radius.
   * The tensor trapezoid first averages the unscaled two-dimensional shape over
   * v, then its scaled points over u, in the centre frame just as the radial
   * writer does. The u-dependent scale belongs inside that second average.
   * Direction-correspondence radius averaging remains with rigSweep.
   *
   * Each signed coordinate is normalized by its largest magnitude before the
   * weighted sum. This avoids overflow in the sum and preserves an ordinary
   * positive subnormal constant. A genuine cancelling mean may be the origin;
   * only a nonzero normalized result lost in multiplication is refused. Scale
   * products, positive weights and world coordinates are admitted before output
   * publication. A rejected write leaves the caller's output buffer unchanged.
   *
   * @param props The compiled unscaled surface, fixed footprint and live rig
   *   views
   * @returns The allocation-free writer in model metres
   * @throws Error for invalid or unrepresentable cell reaches/weights, scale
   *   products, signed means or world coordinates; write failures preserve the
   *   output buffer.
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
   * Sample a surface network into a quad control cage at one tier.
   *
   * This is the rest cage of `rigSurfaceNetwork` without bindings, which states
   * every fill rule, the welding identity, the topology guarantee, the limit
   * fit and which vertices it holds, the UV default and every refusal. A caller
   * that poses the network every frame compiles the rig once and calls its
   * `pose` instead of sampling a posed network again.
   *
   * @param props.network The network, only read.
   * @param props.tier The tier to sample.
   * @param props.fit Whether to fit controls to the limit surface; omitted,
   *   true.
   * @returns The cage, its targets, coordinates, patch grids and rings.
   * @throws Error as `rigSurfaceNetwork` documents.
   */
  export function sampleSurfaceNetwork(
    props: IAutoMovieSampleSurfaceNetwork.IProps,
  ): IAutoMovieSurfaceCage {
    return AutoMovieEngineSweep.rigSurfaceNetwork(props).cage;
  }

  /**
   * Sample a section's radius from its origin at evenly spaced polar angles.
   *
   * Radius `k` lies along angle `2 pi k / count`, measured counterclockwise
   * from the section plane's `+x` axis. A radial section is read through its
   * periodic spline, `interpolateSpline`. A superellipse centred on its origin
   * is read in closed form: in the quadrant holding the angle, with that
   * quadrant's half-axes `a` along `x` and `b` along `y` and exponent `n`, the
   * curve is `|x / a|^n + |y / b|^n = 1`, so the radius is `(|cos a / a|^n +
   * |sin a / b|^n)^(-1/n)`, and it is star-shaped and counterclockwise by
   * construction. Any other curve is first walked at 64 points per segment (at
   * least 1,024) to bracket each angle between two curve parameters, then the
   * parameter is bisected forty times against the curve's own polar angle, so
   * the radius lies on the exact curve rather than on a chord.
   *
   * The walk checks the sampled curve for star-shapedness about its origin and
   * winding counterclockwise: the polar angle must strictly increase between
   * successive points and turn once in total, or the curve is refused, because
   * the sampled walk would not pair its points by direction. This finite walk
   * does not certify monotone polar angle between probes.
   *
   * @param props.section The section, only read.
   * @param props.count Number of angles, an integer of at least 3.
   * @returns Radii in metres, one per angle, all positive.
   * @throws Error when the count is not an integer of at least 3, the section's
   *   numbers are out of range, or the curve passes through its origin, winds
   *   clockwise or is not star-shaped about it.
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
   * Create the motion buffers of a rest skeleton.
   *
   * `update` computes each bone's rotation `Q_b R_b^-1`, normalized, and keeps
   * its rest and posed origins, so `apply` moves a point by `P_b + Q_b R_b^-1
   * (p
   *
   * - O_b)`as the sweep pose transform. Until the first`update`and after`reset`
   *   it copies points and directions unchanged, so a rig at rest reproduces
   *   its unposed cage bit for bit.
   *
   * @param rest Bones at rest, from `resolvePose` of an empty pose; only read.
   * @returns The buffer, every motion the identity until updated.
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
   * Compile a sweep into an evaluable surface.
   *
   * Under direction correspondence, the default, each station's section is
   * sampled at 512 directions by `sampleSweepSection`. For each direction the
   * radii of the stations form a profile along `u`, interpolated by
   * `interpolateSpline`, a C2 spline under tension, so curvature is continuous
   * at interior stations, with its sampled overshoot policy; queried
   * non-positive radii are refused. Before the first or after the last station
   * it holds that station's radius.
   *
   * Under parameter correspondence each loop of each station, the section and
   * then its holes, is sampled at the same parameters of
   * `parameterizeSweepSection`: a polygon at its corners, any other curve at
   * 512 even parameters. Each sample's two coordinates are interpolated along
   * `u` by the same spline and joined linearly round the loop, so corner `k` of
   * every station meets corner `k` of the next, as a loft between corresponding
   * polygons blends them. Guides and features read radii by direction and are
   * refused here; the scale profile applies to every loop.
   *
   * Guides make the radius field a Gordon surface (Gordon 1969, "Spline-blended
   * surface interpolation through curve networks", J. Math. Mech. 18(10)): the
   * Boolean sum `P + G - T` of the profile interpolant `P` (the stations, along
   * `u`), the guide interpolant `G` (the guides, round the turn) and their
   * tensor interpolant `T` (the profile interpolant read at the guide
   * directions, round the turn). Both directions use the spline, round the turn
   * its periodic form over the guide directions. At a guide's direction `G - T`
   * is the guide's radius less the profile's, so the surface passes through
   * every guide at every `u` on the sampled angular grid; non-grid guide
   * directions are reconstructed linearly from that grid. Where a guide
   * disagrees with a station at the station's `u`, the network is incompatible
   * and the guide wins, so the station's section is moved by the guides'
   * disagreement interpolated round the turn; a single guide moves the whole
   * section by its one difference. Consumers that sample a ring bind its
   * correction at the ring's `u` before reading its directions.
   *
   * Features next: each feature curve is the smooth curve through its points
   * that `compileSweepFeature` builds, and at a query point the radius moves by
   * the feature's residual at the path point found by its dense-seeded local
   * search in the cylindrical metric approximation, the declared radius less
   * the guided radius there or the declared offset, times `(1 - (d /
   * width)^2)^3` within `width`. The surface therefore follows each feature
   * curve to the search's accuracy where no other feature's band overlaps it,
   * and the band has no crease along it.
   *
   * A scale profile, where the sweep gives one, multiplies the result last,
   * features included, so it resizes the section as shaped; `profile` reads the
   * radius before it and `scale` the profile's factor. Posing relies on this
   * order: it changes only the scale, so the shape before it is
   * pose-invariant.
   *
   * The section plane at `u` is the spine's rotation-minimizing frame, or under
   * the `fixed` orientation the start frame's axes at the spine point (a
   * translational sweep), turned by the stations' rotations: each station's
   * rotation relative to that frame at its `at` is interpolated by normalized
   * linear quaternion interpolation between stations, as sweep-based
   * deformation interpolates key-ellipse orientations (Hyun et al. 2005, The
   * Visual Computer 21(8-10):542-550), and held beyond the end stations;
   * `loadSweepSpine` and `orientSweep` compute both.
   *
   * @param sweep The sweep, only read and retained by the returned surface.
   * @returns The compiled surface.
   * @throws Error when the spine is refused by `frameSweepSpine`, a section by
   *   `sampleSweepSection`, a station, guide or feature is out of range or
   *   unordered, or two guides share a direction; and, when a row is first
   *   evaluated, when a profile, guide, feature or scale query is non-positive
   *   or not finite.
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
   * Compile one feature curve of a sweep into the radius change it makes at a
   * point of the sweep's domain.
   *
   * The curve is the centripetal Catmull-Rom spline through its points in the
   * `(u, angle)` domain, each angle unwrapped so consecutive points take the
   * shorter way round and a point repeating its predecessor dropped, continued
   * straight beyond its ends through reflected phantom points. Its knots are
   * spaced by the square root of each chord measured in metres, `u` by the
   * spine's length and angle by the sweep's mean radius, so each segment has no
   * cusp or self-intersection however unevenly its points are spaced (Yuksel,
   * Schaefer and Keyser 2011, Computer-Aided Design 43(7):747-755), and it is
   * C1 in that knot parameter. Its radius or offset follows the same parameter
   * by `interpolateSpline`, so it too runs smoothly along the curve. At a query
   * point a nearest candidate on the curve is searched in a local cylindrical
   * metric: `u` scaled by the spine's length and angle by the query's radius
   * before features. This approximates surface distance; it is not the arc
   * metric of a noncircular section. The search seeds sixteen times the number
   * of segments uniformly over the knot span and refines the nearest seed by
   * four Newton steps. It keeps the seed if refinement moves further away; this
   * local search does not guarantee the global nearest point. Its smooth path
   * removes polyline corners, though a nearest-branch change inside a bend
   * tighter than the band can still crease the field. The radius moves by the
   * residual there, the declared radius less the surface's radius at the curve
   * or the declared offset, times `(1 - (d / width)^2)^3` within `width`, a
   * falloff with continuous curvature at the band's edge.
   *
   * @param feature The feature, validated, only read.
   * @param scale The spine's length and the sweep's mean radius, metres, which
   *   set the knot spacing.
   * @returns The shared path in domain coordinates and the displacement at
   *   `u` and `angle`, given the local radius, spine length and pre-feature
   *   radius.
   */
  export function compileSweepFeature(
    feature: IAutoMovieSweep.IFeature,
    scale: IAutoMovieCompileSweepFeature.IScale,
  ): IAutoMovieCompileSweepFeatureOutput {
    return prepareSweepFeature(feature, scale);
  }

  /**
   * Solve control positions of a quad cage whose Catmull-Clark limit surface
   * passes through given targets, one per vertex.
   *
   * The limit point of a cage vertex is a fixed linear combination of the
   * vertex and its one-ring. An interior vertex of valence `n` goes to `(n^2 P
   * + 4 sum E
   *
   * - Sum D) / (n (n + 5))`, its edge neighbours `E`and the opposite corners`D`of
   *   its quads (Halstead, Kass and DeRose 1993, SIGGRAPH, "Efficient, fair
   *   interpolation using Catmull-Clark surfaces"); a boundary vertex, whose
   *   boundary is an infinitely sharp crease, goes to`(A + 4 P + B) / 6`along
   *   its two boundary neighbours, the cubic B-spline
   *   limit`subdivideSurface`gives boundaries. Interpolation is the linear
   *   system`L P = T`. It is solved by Jacobi iteration `P <- P + (T - L
   *   P)`from`P = T`, which converges when every eigenvalue of `L` lies between
   *   0 and 2; on a regular grid they lie between 1/9 and 1, and each stencil
   *   is a convex combination dominated by its own vertex. It stops when the
   *   largest residual falls below 1e-10 of the targets' extent or after 2,000
   *   sweeps, and returns the residual it reached, so a caller can refuse a fit
   *   that did not converge.
   *
   * Pinned vertices keep their target as their control position and are not
   * solved, which is how a cage meets a fixed junction ring exactly: their
   * limit points then depend on the cage around them.
   *
   * @param props.faces Quads as four vertex indices, a manifold with consistent
   *   winding; only read.
   * @param props.targets Packed target points `[x, y, z, ...]`, one per vertex;
   *   only read.
   * @param props.pinned Whether each vertex keeps its target as its control
   *   position; omitted, none.
   * @returns The packed control positions and the largest remaining residual of
   *   an unpinned vertex, in the targets' unit.
   * @throws Error when a face is not a quad, an index is out of range, a vertex
   *   belongs to no face, or a vertex has other than zero or two boundary
   *   edges.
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
   * Compile a spine into its curve, tangent and rotation-minimizing frames.
   *
   * The curve is the centripetal Catmull-Rom spline through the points (Yuksel,
   * Schaefer and Keyser 2011, Computer-Aided Design 43(7):747-755), which has
   * no cusp or self-intersection within a segment and follows a bent chain
   * closely; the ends continue straight through phantom points reflected from
   * the second and second-last points. Each segment is evaluated in its
   * equivalent cubic Hermite form, its end derivatives the spline's knot
   * tangents `(P_k - P_k-1) / d_k-1 - (P_k+1 - P_k-1) / (d_k-1 + d_k) + (P_k+1
   * - P_k) / d_k` over the centripetal spacings `d`, so positions and tangents
   * are closed forms with no difference step and scale with the points exactly.
   * A per-coordinate monotone interpolant would stop each coordinate flat at a
   * bent joint and leave a corner there. A declared end tangent replaces the
   * first or last derivative's direction and keeps its length, so the end
   * segment stays a cubic of the same speed that leaves or reaches its point
   * along the declared direction. Within each segment the parameter runs
   * linearly from its start point's chord-length share to its end point's, so
   * stations at those shares sit on the points. Frames are transported by the
   * double reflection method of Wang, Juttler, Zheng and Liu (2008, ACM Trans.
   * Graph. 27(1):2): the first axis starts as `spine.normal` made perpendicular
   * to the first tangent, and each step reflects it across the bisector plane
   * of the step's chord and then across the plane that maps the reflected
   * tangent onto the next tangent, which approximates the rotation-minimizing
   * frame to fourth order in the step. The table holds 64 steps per spine
   * segment; a query between two entries reflects once more from the entry
   * below it.
   *
   * @param spine The spine, only read.
   * @returns The compiled path.
   * @throws Error when the spine has fewer than two points, an end tangent is
   *   zero, two consecutive points coincide, the path reverses at a point, the
   *   normal is parallel to the first tangent, or the tangent vanishes
   *   somewhere on the path.
   */
  export function frameSweepSpine(
    spine: IAutoMovieSweepSpine,
  ): IAutoMovieSweepPath {
    return pathSweepTransport(loadSweepSpine(spine, true));
  }

  /**
   * Hold the limit perimeter of a surface network's girth rings, the rings that
   * declare `perimeter`, by solving a radial factor along each sweep.
   *
   * A girth ring runs once round one sweep at one `u`. Along a row of
   * valence-four vertices whose loop neighbours lie opposite, beside rows of
   * such vertices, the Catmull-Clark limit is the tensor-product cubic
   * B-spline, so the limit along the row is the periodic uniform cubic B-spline
   * whose control points are `(A + 4 P + B) / 6` for each vertex `P` and its
   * two neighbours `A` and `B` across the row; its perimeter is integrated by
   * five-point Gauss-Legendre quadrature on every span. Each sweep's factor is
   * the sampled-overshoot-policy spline of `interpolateSpline` through 1 at the
   * sweep's other rings at one `u`, which meet neighbouring parts and stay, and
   * through a value at each girth ring, holding its end values beyond the
   * outermost knots; `IAutoMovieSweepRig.girth` folds it into the scale. The
   * girth values solve the system "every measured perimeter equals its
   * declaration" jointly by Broyden's method (Broyden 1965, Mathematics of
   * Computation 19(92):577-593), one rest fit per step: the Jacobian starts
   * diagonal, each perimeter in proportion to its own factor, which is exact
   * where the fit interpolates the row and no neighbouring sample reads another
   * factor, and each step's rank-one update learns how neighbouring rings
   * couple through the spline, cell averages or a least-squares fit, so rings
   * close together converge together where updating each alone would oscillate
   * or crawl; a step that would make a factor non-positive is halved. It stops
   * when every perimeter is within 1e-9 of its declaration and refuses after 24
   * fits. Overflowing measurements/steps and zero representable progress are
   * refused before a factor update can enter nonterminating positivity
   * backtracking. The initial diagonal uses each measured perimeter directly,
   * without reconstructing it from a potentially cancellation-dominated
   * residual.
   *
   * @param props.network The network, only read.
   * @param props.rings Each ring's vertices in loop order, from the sampler.
   * @param props.faces The cage's quads, only read.
   * @param props.vertices Number of cage vertices.
   * @param props.sweepRig The rig of a sweep by name, sealed.
   * @param props.rest Evaluates the network at rest and writes the fitted
   *   control positions into `positions`.
   * @param props.positions Receives the rest control positions, `3 * vertices`
   *   numbers.
   * @throws Error when a girth ring's perimeter is not positive and finite, it
   *   also has positions, it does not run once round one sweep at one `u`, a
   *   vertex on or beside it is not a regular interior vertex, two rings of one
   *   sweep share a `u`, a measured perimeter is non-positive or non-finite, a
   *   computed step is non-finite, no representable progress is possible, or
   *   the solve does not converge.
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
   * Sum the volume a sweep encloses from its section moments, its scale at the
   * step midpoints and its frames at every half step.
   *
   * Step `i` of `n` contributes `s^2 A <N, dC> + s^3 (M_x <N, dX> + M_y <N,
   * dY>)`: the area and moments from `momentSweepSections`, the scale `s` and
   * normal `N` at its midpoint, and the changes `dC`, `dX`, `dY` of the origin
   * and plane axes from its start to its end. This is the flux of every section
   * point's velocity through its plane, the swept-volume formula of sweep-based
   * deformation with the first-moment terms of an off-centre section. It counts
   * a region twice where neighbouring sections cross, so it measures the
   * sweep's own volume only while the surface has no self-intersection.
   *
   * @param moments Area, `M_x`, `M_y` per step, `3 n` numbers; only read.
   * @param scales Scale at each step's midpoint, `n` numbers; only read.
   * @param frames Frames at `u = j / (2 n)` for `j` from 0 to `2 n`, twelve
   *   numbers each as `IAutoMovieSweepTransport.frame` writes them; only read.
   * @returns Cubic metres.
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
   * Build a shape-preserving piecewise cubic interpolant through knots, the
   * Fritsch-Carlson scheme.
   *
   * Between two knots the curve is a cubic Hermite segment whose end slopes are
   * set so that it stays monotone: it never leaves the range of the two knot
   * values it joins, so a profile that rises and falls has its maximum at a
   * knot and invents no bulge or dip between distant knots, which a plain cubic
   * spline or Catmull-Rom curve does. Slopes follow Fritsch and Carlson (1980,
   * SIAM J. Numer. Anal. 17(2):238-246): each interior slope starts as the mean
   * of the secants on its two sides, or zero where they differ in sign or
   * either is zero (a local extremum or a flat run); each segment whose slope
   * ratios `alpha = m_k / d_k` and `beta = m_{k+1} / d_k` leave the circle of
   * radius 3 has both slopes scaled back onto it. The result is C1.
   *
   * Open knots extrapolate flat: below the first knot the curve holds the first
   * value and above the last it holds the last. An open curve's end slopes are
   * the adjacent secants, limited by the same rule. Periodic knots wrap:
   * `period` is the length after which the curve repeats, every knot lies in
   * `[0, period)`, and the segment from the last knot to the first plus one
   * period closes the loop with slopes taken across the wrap.
   *
   * A single knot gives a constant curve. Knots must be finite and strictly
   * increasing, with one value per knot.
   *
   * @param props.knots Abscissae, finite and strictly increasing.
   * @param props.values Ordinates, one per knot, finite.
   * @param props.period Repeat length of a periodic curve; omitted, the curve
   *   is open.
   * @returns The interpolant, which evaluates in constant time after a binary
   *   search over the knots.
   * @throws Error when the knots are empty, unsorted or not finite, the values
   *   do not match them, or a period does not exceed the knot span.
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
   * Build a C2 interpolant through knots with a sampled overshoot policy: the
   * spline under tension of `AutoMovieEngineSpline`, at tension 0 a cubic
   * spline and with a searched tension whose sixteen-part segment scan stays
   * within a tenth of the largest value step within two segments. This is a
   * sampled policy, not a strict bound on extrema; the fixed maximum tension
   * can be returned without scan acceptance. Positive data can produce negative
   * interpolation.
   *
   * It passes through its knots with continuous curvature at interior knots.
   * Constant extension outside open knots need not preserve the endpoint
   * derivative. Radius and scale consumers must refuse invalid query results.
   * Open knots extend flat: below the first knot the curve holds the first
   * value and above the last it holds the last, with second derivative 0 at
   * both ends. Periodic knots wrap: `period` is the length after which the
   * curve repeats and every knot lies in `[0, period)`. One knot gives a
   * constant, two open knots a straight segment.
   *
   * @param props.knots Abscissae, finite and strictly increasing.
   * @param props.values Ordinates, one per knot, finite.
   * @param props.period Repeat length of a periodic curve; omitted, the curve
   *   is open.
   * @returns The interpolant, which evaluates after a binary search over the
   *   knots.
   * @throws Error when the knots are empty, unsorted or not finite, the values
   *   do not match them, or a period does not exceed the knot span.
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
   * Create a cage layout writer for regular grids and explicit chart quads.
   *
   * Each emitted patch preserves face order and publishes aligned vertex, UV
   * and chart rows. Wrapped grids share geometry at the seam while retaining
   * distinct UV slots. Explicit rows carry four complete ordinal, s and t
   * triples. Validate the entire supplied emission and directed UV endpoints
   * before appending any buffers. An empty explicit patch keeps its empty face
   * list. The final check identifies repeated directed edges.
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
   * Lay out the quads of a band that changes a sweep's column count, in the
   * band's own coordinates: `s` round the band from 0 to 1, `t` from the start
   * ring at 0 to the end ring at 1.
   *
   * The band has `rows` even rows. Its middle row, row `floor(rows / 2)` from
   * the start, reduces the finer count `F` to the coarser `K` by the standard
   * 2-to-1 quad reduction of subdivision modelling: a block takes four fine
   * columns into two coarse columns through six quads, with three interior
   * vertices half-way across the row, the outer two of valence three and the
   * middle one regular; every other column passes straight through as one quad.
   * With `b = (F - K) / 2` blocks and `K - 2b` straight columns, the fine ring
   * stays regular and the band's extraordinary vertices are its `2b` interior
   * poles of valence three and the coarse ring vertices at the blocks' corners,
   * which gain the poles' diagonals: valence five beside a straight column, six
   * between two blocks. A band with both rings regular would need interior
   * valence-five poles to balance the valence-three ones, since the band's
   * interior `4 - valence` and its rings' `3 - band degree` sum to zero; this
   * strip trades that for one row. The rows before the middle row have the
   * start count and the rows after it the end count, so the band can be as tall
   * as its neighbours' rows require.
   *
   * Blocks and straight columns alternate as evenly as rounding allows: of the
   * `b
   *
   * - K - 2b`items round the row, block`i`takes the item holding`(i + 1/2) n /
   *   b`, rounded toward the row's middle, so a band reversed in `s`places its
   *   blocks at mirrored items, except where an odd number of blocks meets an
   *   even number of items. Each ring's points are evenly spaced,`k / F`and`j /
   *   K`, so both weld onto evenly divided neighbours; a block's interior
   *   vertices lie half-way between its second, third and fourth fine points
   *   and the midpoint of its first coarse column, its middle coarse point and
   *   the midpoint of its second coarse column. A 2-to-1 band has no straight
   *   columns and so no shear; any other ratio shears its straight columns, the
   *   price of even rings. Equal counts give a plain grid.
   *
   * @param start Columns at `t` 0, a positive integer.
   * @param end Columns at `t` 1, a positive integer.
   * @param rows Rows across the band, a positive integer.
   * @returns Quads as four corners in patch coordinates, counterclockwise with
   *   `s` right and `t` up.
   * @throws Error when a count is not a positive integer, the column counts
   *   differ by an odd number, or the finer is more than twice the coarser.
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
   * Compile a spine record into a transport: size it, write its points,
   * starting direction and end tangents, and update it.
   *
   * @param spine The spine, only read.
   * @param frames Whether the transport builds its frame table.
   * @returns The updated transport.
   * @throws Error when an end tangent is zero, and whatever
   *   `transportSweepSpine` and its `update` refuse.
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
   * Find the sampled cage face and its local coordinates for a normalized patch
   * address.
   *
   * A regular grid selects a row-major slot, with one reaching the final row or
   * column. A transition checks faces in patch order and accepts the first
   * regular bilinear inverse whose forward sample reaches the requested
   * coordinate. Singular or folded candidates supply no address. The returned
   * face is a quad and its corner marker is null.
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
   * Resolve dense incident-face addresses into stable network coordinates.
   *
   * The network and cage must have matching patch names in order. Each quad
   * supplies four finite corners from one patch, and each input vertex keeps
   * its incident face and normalized local values. The bilinear sample supplies
   * its patch coordinate and, on a sweep or transition, a finite sweep
   * coordinate. The result preserves vertex order and an empty input yields an
   * empty result.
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
   * Locate a point against a direction-correspondence sweep's sampled section
   * planes.
   *
   * Signed plane distance is sampled over 128 equal intervals; sign changes are
   * bisected 48 times and exact sample roots retained. The candidate with
   * smallest absolute radial offset wins. If no root is detected, the nearer
   * end plane is used. Tangential roots or multiple roots between probes can be
   * missed, so that fallback does not prove a point is beyond an end. Polar
   * turns match the surface parameter only for direction correspondence;
   * parameter correspondence is rejected. Offset is signed in-plane radial
   * distance, not Euclidean distance to the surface or a global closest-point
   * certificate.
   *
   * @param props.surface The compiled sweep, only read.
   * @param props.point The point, metres.
   * @returns `u`, the spine parameter of the section plane holding the point, 0
   *   to 1; `v`, the point's polar direction in that plane, a turn from 0 to 1;
   *   and `offset`, its distance outside the surface along that direction in
   *   metres, negative inside.
   * @throws Error when correspondence is parameter.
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
   * Carry a point bound to one tier's cage onto another tier of the same
   * network.
   *
   * The point's face and local coordinates on the source tier give its surface
   * coordinate, the bilinear blend of the face's corner coordinates, which is
   * exact on a grid patch because every face spans an axis-aligned rectangle of
   * it, and on a transition band is the same bilinear map the locator inverts;
   * the target tier then locates that coordinate with
   * `locateSurfaceCoordinate`. Both tiers must come from the same network,
   * whose patch list is the shared chart.
   *
   * @param props.from The tier the point is bound to, only read.
   * @param props.to The tier to carry it to, only read.
   * @param props.at The point on `from`: a face index and quad-local
   *   coordinates in 0 to 1.
   * @returns The point on `to`, and its surface coordinate.
   * @throws Error when the face is out of range, the local coordinates leave 0
   *   to 1, or the two cages have different patch lists.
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
   * Measure the volume a sweep encloses between its end sections.
   *
   * A planar section of area `A(u)` moving with spine point `C(u)` and plane
   * normal `N(u)` sweeps `dV = A(u) <N(u), C'(u)> du` when the section is
   * centred on the spine (Hyun et al. 2005, The Visual Computer
   * 21(8-10):542-550, Section 3.1). A section of this engine may lie
   * off-centre, so the flux of every section point's velocity through the plane
   * is integrated instead: with plane axes `X`, `Y`, a point `C + x X + y Y`
   * moves along `N` at `<C', N> + x <X', N> + y <Y', N>`, which integrates over
   * the section to `A <C', N> + M_x <X', N> + M_y <Y', N>` with the first
   * moments `M_x = (1/3) integral r^3 cos a da` and `M_y = (1/3) integral r^3
   * sin a da`, and reduces to the published formula when both moments vanish.
   * The area is `(1/2) integral r^2 da`. The integrals use the midpoint rule,
   * 400 steps along the spine and 256 directions round it, with every
   * derivative a difference over its step: `momentSweepSections` integrates the
   * sections before the scale profile and `integrateSweepVolume` sums the flux
   * with the scale and frames, the same two steps a posed sweep's volume
   * preservation runs.
   *
   * The formula counts a region twice where neighbouring sections cross, as on
   * the inside of a tight bend, so it measures the sweep's own volume only
   * while the surface has no self-intersection.
   *
   * @param surface A compiled sweep, only read.
   * @returns Cubic metres.
   */
  export function measureSweepVolume(surface: IAutoMovieSweepSurface): number {
    const moments: Float64Array = momentSweepSections(surface);
    const scales: Float64Array = new Float64Array(moments.length / 3);
    readSweepVolumeScales((u: number): number => surface.scale(u), scales);
    return sumSweepVolume(moments, scales, measureSweepVolumeChanges(surface));
  }

  /**
   * Triangulate a sweep directly into a closed mesh, for hard-edged members
   * such as profiles, rails, pipes and tapering piers that need no subdivision
   * cage.
   *
   * Rings sit at the given spine parameters, by default the chord-length shares
   * of the spine's own points, so a sweep along a polyline gets one ring per
   * corner and straight walls between them. Each ring is every loop of the
   * sweep at that parameter: a polygon section under parameter correspondence
   * gives exactly its corners, so corners stay corners; any other loop gives
   * `columns` points at even parameters. Rings are laid out by
   * `canonicalRegion`, outer loop counterclockwise and holes clockwise, so the
   * walls between consecutive rings face out of the solid and the hole walls
   * into the holes. Both ends are capped by triangulating the end rings as
   * planar regions (`trianglesOf`) unless `caps` is false.
   *
   * `flat` shading gives every wall triangle its own corners and plane normal,
   * so section corners and ring edges stay creases; `smooth` shares each ring
   * point between its walls and takes area-weighted vertex normals (`meshOf`),
   * so a polygon approximating a round section reads round. The atlas is
   * metric: on the walls `u` is the distance round the ring and `v` the spine
   * parameter times the spine's polygon length, the distance along a path of
   * straight legs; caps take their section-plane coordinates. A smooth wall
   * repeats each ring's first point at the end of the ring so the seam can
   * carry both `u` 0 and the ring's length, and pools the two normals there.
   *
   * Whether the solid intersects itself is the author's: a spine turning
   * tighter than the section is wide folds the walls through each other.
   *
   * @param props.sweep The sweep, only read.
   * @param props.rows Spine parameters of the rings, at least two, strictly
   *   increasing from 0 to 1; omitted, the spine points' chord-length shares.
   * @param props.columns Points per loop for a section that is not a polygon
   *   under parameter correspondence, at least 3; omitted, 32.
   * @param props.caps Whether to close both ends; omitted, true.
   * @param props.shading `flat` or `smooth`; omitted, `flat`.
   * @returns A new mesh with normals and metric UVs and no skin.
   * @throws Error when `compileSweep` refuses the sweep, the rows or columns
   *   are invalid, a ring is not a valid planar region, or a ring winds the
   *   other way from the first.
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
   * Measure the area and first moments of a sweep's sections before its scale
   * profile, at the midpoints of 400 equal steps along the spine.
   *
   * At `u = (i + 0.5) / 400` the area is `(1/2) integral r^2 da` and the first
   * moments `M_x = (1/3) integral r^3 cos a da` and `M_y = (1/3) integral r^3
   * sin a da` of the radius `r = profile(u, v)`, each by the midpoint rule over
   * 256 directions. A scale `s` multiplies the area by `s^2` and the moments by
   * `s^3`, so a sweep whose scale or frames change keeps these numbers;
   * `integrateSweepVolume` combines them with its frames and scale.
   *
   * @param surface A compiled sweep, only read.
   * @returns Area, `M_x` and `M_y` per step, `3 * 400` numbers in square and
   *   cubic metres.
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
   * Create the station-rotation buffers of a sweep and the in-place computation
   * of its section planes.
   *
   * The carried frame at `u` is the transport's rotation-minimizing frame, or
   * under the fixed orientation its first frame's axes moved to the spine
   * point. `update` stores each giving station's turn relative to the carried
   * frame at its `at`, the station's rotation premultiplied by the inverse of
   * the carried basis; a station without a rotation has no turn. The plane at
   * `u` is the carried frame turned by the normalized linear interpolation of
   * the two bracketing stations' turns, the second negated when their dot
   * product is negative, held beyond the end stations, as sweep-based
   * deformation interpolates key-ellipse orientations (Hyun et al. 2005, The
   * Visual Computer 21(8-10):542-550). Without any giving station the plane is
   * the carried frame.
   *
   * @param props.transport The spine's transport, with frames; only read.
   * @param props.knots The stations' `at`, strictly increasing; only read.
   * @param props.fixed Whether the carried frame keeps the first frame's axes.
   * @returns The orientation, every station without a rotation until written.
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
   * Parameterize a section curve over one closed parameter interval.
   *
   * The parameter `t` runs over `[0, 1)` and wraps; the curve is split into
   * equal parameter spans, one per segment. A superellipse has four, one per
   * quadrant, its angle parameter `p = 2 pi t` as `IAutoMovieSweepSection`
   * defines. A B-spline has one per control point, evaluated with the uniform
   * cubic basis on the four control points around it (Piegl and Tiller, The
   * NURBS Book, 2nd ed., 1997, Section 2.2, for the uniform knot vector), so `t
   * = k / n` lies opposite control point `k`. A Bezier curve has one per
   * anchor, evaluated with the cubic Bernstein basis. A polygon has one per
   * side, linear between corners, so `t = k / n` is corner `k` exactly. Radial
   * sections are read by direction instead and are not accepted here.
   *
   * @param section The section, only read and retained by the returned closure.
   * @returns The point at a parameter, and the number of segments.
   * @throws Error when a superellipse half-axis is not positive or an exponent
   *   lies outside 1 to 20, or a B-spline or polygon has fewer than three
   *   points, or a Bezier curve's point count is not a positive multiple of
   *   three.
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
   * Wrap a transport in the object-returning path record.
   *
   * The record reads the transport as it stands at each query, so it follows a
   * later `update`, except `length`, which is copied when wrapped.
   *
   * @param transport An updated transport with frames, retained.
   * @returns The path.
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
   * Pose a whole surface network: re-sweep its bound sweeps and carry its free
   * points with their bones, keeping every patch, count and name.
   *
   * Each bound sweep is posed by `poseSweep`. A free node, a curve's through
   * points, direction and normal, and a ring's pinned positions move rigidly
   * with the bone named for them; nodes on a sweep follow that sweep by
   * construction. Anything without a binding keeps its rest position. Because
   * the patch layout is unchanged, sampling the posed network at a tier gives
   * the rest cage's topology, UVs and coordinates with posed positions, which
   * is what a renderer swaps in for the skinned positions.
   *
   * @param props.network The rest network, only read.
   * @param props.bindings Bones by name for its sweeps, free nodes, curves and
   *   rings; omitted entries stay at rest.
   * @param props.rest Bones at rest.
   * @param props.posed The same bones posed.
   * @param props.preserveVolume Passed to every sweep's posing; omitted, false.
   * @returns The posed network, a new record.
   * @throws Error when a binding names an unknown sweep, node, curve or ring,
   *   or a sweep's posing refuses.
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
   * Re-sweep a sweep in a pose: move its spine and section planes with the
   * bones they ride and rebuild the surface from them, sweep-based deformation
   * after Hyun, Yoon, Chang, Seong, Kim and Juttler (2005, "Sweep-based human
   * deformation", The Visual Computer 21(8-10):542-550).
   *
   * Each spine point moves rigidly with its bone, and the spine's starting
   * direction and any declared end tangents turn with the first or last point's
   * bone. Each station's rest plane, its own rotation or the rest sweep's frame
   * at its `at`, turns with its bone; a station on two bones takes the
   * spherical midpoint of the two turned planes. The posed sweep carries those
   * planes as station rotations, so between stations the turn relative to the
   * posed spine's rotation-minimizing frame is interpolated by normalized
   * linear quaternion interpolation: a twist at one station spreads evenly to
   * the next instead of wringing the surface beside one joint, and sections at
   * a bent joint stay across the tube rather than collapsing into it. Sections,
   * guides, scale and features are kept as they are, so the surface keeps its
   * shape in each section plane.
   *
   * With `preserveVolume`, the sections of stations on two bones are scaled
   * together by one factor until the posed volume, by `measureSweepVolume`,
   * equals the rest volume: the scale profile gains a knot at every station,
   * the factor at joint stations and 1 at the others, multiplied into any
   * existing profile, and the factor is found by secant steps, as the paper
   * first rescales the key section at the bent joint (Section 4.4), by
   * `settleSweepVolume`. Without joint stations the sweep is returned unscaled.
   * The scale applies after features, so the section's shape is unchanged and
   * only its size at the joints moves.
   *
   * @param props.sweep The rest sweep, only read.
   * @param props.binding Bones of its spine points and stations.
   * @param props.rest Bones at rest.
   * @param props.posed The same bones posed.
   * @param props.preserveVolume Whether to rescale joint sections to the rest
   *   volume; omitted, false.
   * @returns The posed sweep, a new record sharing the rest sweep's sections.
   * @throws Error when the binding does not align with the sweep, a bone is
   *   missing, or the rest sweep is refused by `compileSweep`.
   */
  export function poseSweep(
    props: IAutoMoviePoseSweep.IProps,
  ): IAutoMovieSweep {
    return poseBoundSweep(props);
  }

  /**
   * Create the vertex registry of a surface rig.
   *
   * A point is one vertex per identity. Points other than sweep points get
   * their writer when first registered. A sweep point records, on each side
   * along `u` and `v`, the finest spacing to a neighbouring sample that any
   * sampling of it reports, and `finalize` makes its writer from that cell with
   * `IAutoMovieSweepRig.sample`, a side none reached mirroring the other and an
   * axis none spans having no extent, so the point does not depend on which
   * patch sampled it first. Its writer slot is held in registration order, so
   * writers still run after everything they read. After resolving every sweep
   * writer, finalization binds dependent geometric node writers and probes
   * once, before sweep sealing. This field is independent of later control
   * pins. Registering or binding after finalization, or finalizing twice, is
   * refused.
   *
   * @param sweepRig The rig of a sweep by name.
   * @returns The empty registry.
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
   * Compile a bridge patch's interior for per-pose evaluation, returning the
   * writer that fills its rows into a target buffer.
   *
   * Column `k` joins loop point `k` of the first loop to loop point `k` of the
   * second by the cubic Hermite curve `h00 A + h10 m T_A + h01 B + h11 m T_B`,
   * `m` the tension times the chord, row `j` at `t = j / rows`. A loop point's
   * direction follows its loop's rule: at a sweep point the sweep's outward
   * normal for `normal`, its opposite for `inward`, and its unit derivative
   * along the spine, forward or backward, for `forward` and `backward`; at a
   * curve point the curve's declared direction. Under `across` the direction is
   * the normal, the sweep's or the curve's blended one, crossed with the loop's
   * chord between the points one first-row length, `m / rows`, before and after
   * it along the loop, at least reaching both neighbours. That chord is the
   * loop's tangent at the scale of the first row, so near a corner of the loop
   * the columns turn over the points within one row of it rather than at the
   * corner alone, and no column overtakes its neighbour.
   *
   * @param props.from The first loop's points, in order; their `sweep` and
   *   `curve` decide directions.
   * @param props.to The second loop's points, the same count.
   * @param props.fromIndex Vertex index of each first-loop point.
   * @param props.toIndex Vertex index of each second-loop point.
   * @param props.fromRule The first loop's tangent rule.
   * @param props.toRule The second loop's tangent rule.
   * @param props.probes Probe slot of each sweep point of both loops, first
   *   loop then second, -1 for a curve point.
   * @param props.rows Faces along each column.
   * @param props.tension Tangent length over chord length.
   * @param props.interior Vertex index of row `j` of column `k` at `k * (rows -
   *
   *   1. - J - 1`.
   *
   * @returns The writer, which reads the loops' vertices and writes the
   *   interior into the same buffer.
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
   * Compile a Coons patch's interior for per-pose evaluation, returning the
   * writer that fills it from its boundary.
   *
   * The interior point at `(s, t) = (i / columns, j / rows)` is the bilinearly
   * blended Coons patch of its four sides (Coons 1967, MIT Project MAC TR-41):
   * the two ruled blends `(1 - t) B(s) + t T(s)` and `(1 - s) L(t) + s R(t)`
   * less the bilinear blend of the four corners, eight boundary points with
   * weights fixed by `(s, t)`.
   *
   * @param grid Vertex indices by row `j` from 0 to `rows` and column `i` from
   *   0 to `columns`, boundary and interior; only read.
   * @returns The writer, which reads the boundary vertices and writes the
   *   interior into the same buffer.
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
   * The curve is the centripetal Catmull-Rom spline through its start node, its
   * through points and its end node, by chord-length share. At a node on a
   * sweep its end direction is the spline's own less its part along the sweep's
   * normal there, so it leaves or reaches the sweep in the sweep's tangent
   * plane. A bridge leaving the curve under the `across` rule takes the
   * declared normal at mid-curve, turning linearly toward each end to the
   * sweep's normal at a sweep node; under the other rules it takes the declared
   * direction. Through points, the normal and the direction ride the curve's
   * bone when it has one, and the nodes are written by their own rig.
   *
   * @param props.name The curve's name, for diagnostics.
   * @param props.curve The curve, only read.
   * @param props.from The start node.
   * @param props.to The end node.
   * @param props.bone Bone index of the through points, normal and direction,
   *   or -1 for none.
   * @param props.bones The rig's bone motions, or null for a rig without bones.
   * @returns The curve's rig.
   * @throws Error from `update` when the curve meets a sweep along its normal
   *   or the spline is refused by `transportSweepSpine`.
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
   * Compile a surface network at one tier into its rest cage and a per-pose
   * update of the cage's control positions.
   *
   * Each patch becomes a grid of its tier's rows and columns, sampled evenly in
   * its own coordinates. A sweep patch evaluates its sweep, its radius under
   * direction correspondence or its Cartesian section point under parameter
   * correspondence averaged over each vertex's cell, which reaches half the
   * spacing to the neighbouring sample on each side along `u` and `v`, as
   * `IAutoMovieSweepRig.sample` states, so detail finer than the tier's grid
   * fades instead of aliasing into ripples. A point sampled by several patches
   * or sides takes, on each side, the finest spacing any of them gives there,
   * and a side none of them reaches mirrors the other, so a point's position
   * does not depend on patch order and a mirrored layout samples to a mirrored
   * cage; a node on a sweep that no grid samples is the section point itself. A
   * Coons patch takes its four sides' points and fills the interior as
   * `rigSurfaceCoons` states; a bridge fills its rows with cubic Hermite curves
   * between its two loops, as `rigSurfaceBridge` states; a transition band lays
   * its quads out by `layoutSurfaceTransition` and samples every corner on its
   * sweep. A network curve is compiled by `rigSurfaceCurve`, which regenerates
   * its whole spline from sweep nodes and tangent planes evaluated with the
   * same registry-resolved cell as their geometric targets. Observation-only
   * sweep nodes keep a zero cell. This is a fixed local footprint derivative,
   * not a differential of footprint size across the network. Vertices are
   * shared by identity, never by distance: a point of a sweep is named by the
   * sweep and its domain coordinates rounded to nine decimals, a curve point by
   * the curve and its share, a node by its name.
   *
   * The patch grids alone decide the topology, so one network gives every input
   * and every pose the same cage at a tier. A ring may only name points that
   * patches made, and a bridge loop only sweep points that patches made, which
   * catches sides that do not meet; an edge used twice in the same direction is
   * refused as overlapping or misoriented patches.
   *
   * With `fit` (the default) the samples of sweeps and curves are targets the
   * cage's Catmull-Clark limit passes through, solved by
   * `solveSubdivisionLimit`; the interior vertices of Coons patches and bridges
   * are blend controls of their own construction and keep their samples as
   * control positions, because interpolating a blend's samples makes the limit
   * surface ring between them where a loop turns sharply; pinned ring vertices
   * keep their given positions. Without, controls are the samples themselves
   * and the residual is 0. A ring that declares a perimeter is held to it at
   * rest by `holdSurfaceGirths`, a radial factor along its sweep that every
   * pose keeps. Every face corner carries `(patch, s, t)` and a UV value: the
   * patch's rectangle in texture space, or the band `t in [k / P, (k + 1) / P]`
   * of the unit square for patch `k` of `P`.
   *
   * Bindings make the rig posable exactly as `poseSurfaceNetwork` poses the
   * network: bound sweeps by `rigSweep`, free nodes, curve through points,
   * normals and directions and ring positions rigidly with their bones.
   * Everything else is computed here once; `pose` refreshes only the bones, the
   * bound sweeps, the curves, the samples, the blends, the pins and the fit,
   * into buffers sized here.
   *
   * @param props.network The network, only read; its sweeps are retained
   *   through their rigs.
   * @param props.tier The tier to sample.
   * @param props.fit Whether to fit controls to the limit surface; omitted,
   *   true.
   * @param props.bindings Bones by name for sweeps, free nodes, curves and
   *   rings; omitted, none.
   * @param props.rest Bones at rest, required with bindings.
   * @param props.construction Optional rest construction sample counts;
   *   inspection uses raw sweep observation writers and the actual regenerated
   *   network curves after the girth solve; these are separate evaluation
   *   stages.
   * @param props.preserveVolume Whether bound sweeps keep their rest volume at
   *   joint stations; omitted, false.
   * @returns The rig.
   * @throws Error when a name is unknown or repeated, a binding names nothing
   *   in the network or comes without rest bones, a count is not a positive
   *   integer, a curve meets a sweep along its normal, a patch's opposite sides
   *   differ in count or its sides do not close, a bridge's loops differ in
   *   count or name points no patch made, a ring's positions do not match its
   *   loop, patches overlap, or the rest fit does not converge.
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
   * Compile one sweep of a surface rig: its rest surface, and, when it rides
   * bones, the buffers that re-sweep it per pose as `poseSweep` does.
   *
   * At rest every slot reads the compiled rest surface. Posed, each spine point
   * moves with its bone, the starting direction and any end tangents turn with
   * the first or last point's bone, and the spine is re-transported in place;
   * each station's rest plane turns with its bone, or takes the spherical
   * midpoint of its two bones' turns, and the orientation is recomputed; every
   * registered plane is then read from it. With volume preservation and joint
   * stations, the scale profile gains a knot at every station and rest scale
   * knot, the rest scale times a joint factor at joint stations and times 1
   * elsewhere, and `settleSweepVolume` finds the factor whose volume, from the
   * rest section moments and this pose's frames by `integrateSweepVolume`,
   * equals the rest volume. Without either the scale stays the rest profile. A
   * girth factor set by `girth` then multiplies every scale slot, at rest and
   * after settling, so the settled volume is the rest volume before that
   * correction. Shapes before scale come directly from the shared shape
   * evaluator and are read once at registration; no scaled result is divided
   * back into a shape. Parameter-correspondence cells average actual signed
   * section coordinates; radial cells retain radius averaging about their
   * authored direction. Valid Cartesian cancellation at the origin is allowed.
   * Unrepresentable nonzero cell averages, scaled samples and girth products
   * are refused. Girth admission stages every factor, product and probe before
   * committing.
   *
   * @param props.sweep The sweep, only read and retained through its compiled
   *   surface.
   * @param props.binding Bone indices of its spine points and stations, as
   *   `IAutoMovieSweepBinding` names them; omitted, the sweep stays at rest.
   * @param props.preserveVolume Whether posing restores the rest volume at
   *   joint stations.
   * @returns The rig, open for registration.
   * @throws Error when `compileSweep` refuses the sweep, the binding does not
   *   align with it, a slot is registered after `seal`, or a probe cell is
   *   negative; and from `pose` whatever the spine transport refuses.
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
   * Find the factor on a posed sweep's joint sections that restores its rest
   * volume, by secant steps.
   *
   * The first two trials are 1 and `sqrt(target / V(1))`, the factor that would
   * restore the volume if it scaled as an area; then up to eight secant steps,
   * each factor held at 0.1 or more, stop when the volume is within 1e-6 of the
   * target or two trials give the same volume. Volume preservation in
   * sweep-based deformation rescales the key section at the bent joint the same
   * way (Hyun et al. 2005, The Visual Computer 21(8-10):542-550, Section 4.4).
   *
   * @param target The rest volume, cubic metres.
   * @param volume The posed volume at a joint factor.
   * @returns The last factor tried.
   */
  export function settleSweepVolume(
    target: number,
    volume: (factor: number) => number,
  ): number {
    return settleVolumeFromUnitTrial(target, volume(1), volume);
  }

  /**
   * Solve, in place, the control positions whose Catmull-Clark limit points are
   * the targets.
   *
   * The free vertices satisfy `L P = T` for the limit stencils `L`, solved by
   * Jacobi iteration `P <- P + (T - L P)` from `P = T`; held vertices keep
   * their target as their control position. The iteration converges when every
   * eigenvalue of `L` lies between 0 and 2; on a regular grid they lie between
   * 1/9 and 1. It stops when the largest residual of a free vertex falls below
   * 1e-10 of the targets' extent or after 2,000 sweeps, and returns that
   * residual, so a caller can refuse a fit that did not converge.
   *
   * @param props.stencil Limit stencils of the cage; only read.
   * @param props.targets Packed targets `[x, y, z, ...]`; only read.
   * @param props.free 1 for each vertex to solve, 0 for one held at its target;
   *   only read.
   * @param props.positions Receives the controls, `3 * count` numbers.
   * @param props.scratch A second buffer of the same length, overwritten.
   * @returns The largest remaining residual of a free vertex, in the targets'
   *   unit; 0 when none is free.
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
   * Build the Catmull-Clark limit stencil of every vertex of a quad cage.
   *
   * An interior vertex of valence `n` goes to `(n^2 P + 4 sum E + sum D) / (n
   * (n
   *
   * - 5))`, its edge neighbours `E`and the opposite corners`D`of its quads
   *   (Halstead, Kass and DeRose 1993, SIGGRAPH, "Efficient, fair interpolation
   *   using Catmull-Clark surfaces"); a boundary vertex, whose boundary is an
   *   infinitely sharp crease, goes to`(A + 4 P + B) / 6`along its two boundary
   *   neighbours, the cubic B-spline limit`subdivideSurface` gives boundaries.
   *
   * @param faces Quads as four vertex indices, a manifold with consistent
   *   winding; only read.
   * @param count Number of vertices.
   * @returns The stencils.
   * @throws Error when a face is not a quad, an index is out of range, a vertex
   *   belongs to no face, or a vertex has other than zero or two boundary
   *   edges.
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
   * Create the buffers of a spine of `count` points and the in-place compiler
   * of its curve, tangent and rotation-minimizing frames.
   *
   * `update` builds the centripetal Catmull-Rom spline through the points
   * (Yuksel, Schaefer and Keyser 2011, Computer-Aided Design 43(7):747-755),
   * continued straight beyond its ends through phantom points reflected from
   * the second and second-last points. Each segment is stored in its cubic
   * Hermite form, its end derivatives the spline's knot tangents `(P_k - P_k-1)
   * / d_k-1 - (P_k+1 - P_k-1) / (d_k-1 + d_k) + (P_k+1 - P_k) / d_k` over the
   * centripetal spacings `d` scaled by the segment's spacing, so positions and
   * tangents are closed forms. A declared end tangent replaces the first or
   * last derivative's direction and keeps its length. Within a segment the
   * parameter runs linearly from its start point's chord-length share to its
   * end point's. With frames, `update` then transports the first axis, `normal`
   * made perpendicular to the first tangent, by the double reflection method of
   * Wang, Juttler, Zheng and Liu (2008, ACM Trans. Graph. 27(1):2), 64 steps
   * per segment, each reflecting across the bisector plane of the step's chord
   * and then across the plane mapping the reflected tangent onto the next; a
   * frame between two table entries reflects once more from the entry below.
   *
   * @param count Number of spine points, at least two.
   * @param frames Whether to build the frame table; a curve sampled for points
   *   only omits it.
   * @returns The transport, its arrays zero until written.
   * @throws Error when `count` is below two; and from `update` when a point,
   *   the normal or an end tangent is not finite, two consecutive points
   *   coincide, the path reverses at a point, the normal is parallel to the
   *   first tangent, or the tangent vanishes somewhere on the path.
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

  /*
   * Pose one binding, reusing the network's rigid bone transforms when supplied.
   */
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

  /*
   * Continue the secant search after measuring the unit-factor trial.
   */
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

/*
 * One pre-registered point writer.
 */
type IWriter = (out: Float64Array, at: number) => void;

/*
 * One observation's metadata and generating writers.
 */
interface IEntry {
  kind: IAutoMovieSurfaceConstruction["kind"];
  name: string;
  closed: boolean;
  writers: IWriter[];
}

interface IPrepareSurfaceConstructionDomain {
  u: number;
  v: number;
}

/*
 * Nonzero reaches carry positive representable trapezoid weights.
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

/*
 * Stable signed mean; an exact cancelling zero is valid in Cartesian space.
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

interface ISampleSweepSectionCurve {
  point: (t: number) => IAutoMovieSweepSection.IPoint;
  segments: number;
}

interface ICompileSweepFeaturePoint {
  at: number;
  angle: number;
  value: number;
}

interface ICompileSweepFeatureLast {
  at: number;
  angle: number;
  value: number;
}

interface ICompileSweepFeaturePointResult {
  u: number;
  v: number;
}

/*
 * Solve the dense system `a x = b` of order `n` by Gaussian elimination with
 * partial pivoting, into `x`; `a` and `b` are left intact.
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

interface IHoldSurfaceGirthsLevelResult {
  sweep: string;
  u: number;
  turn: number;
}

/*
 * Scale knots and base values shared by all trials of a joint multiplier.
 */
interface IPreparedJointScale {
  knots: Float64Array;
  scaleAtKnot: (index: number, factor: number) => number;
}

/*
 * Read the authored scale once at each knot in the settlement profile.
 */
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

/*
 * Read scale at the centre of each volume integration step.
 */
function readSweepVolumeScales(
  read: (u: number) => number,
  out: Float64Array,
): void {
  for (let i: number = 0; i < out.length; ++i)
    out[i] = read((i + 0.5) / out.length);
}

/*
 * Read the frame changes for the standard volume integration grid.
 */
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

/*
 * Project one pose's frame changes onto the integration planes.
 */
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

/*
 * Sum the volume at a trial scale with the section moments and pose fixed.
 */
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

/*
 * The change from frame `a` to frame `b` of the vector at offset `k`, the
 * origin or an axis, against frame `m`'s normal.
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

/* Keep the ordinary directed UV interpolation and recover finite convex values. */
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

/*
 * A corner of a band quad in the band's own coordinates.
 */
type ICorner = Pick<IAutoMovieSurfaceCoordinate, "s" | "t">;

type IPoint = Pick<IAutoMovieSurfaceCoordinate, "s" | "t">;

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

/* The Jacobian determinant of a bilinear chart is affine on the square. */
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

function inFace(value: number): boolean {
  return value >= -SLACK && value <= 1 + SLACK;
}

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

interface IInvertResult {
  u: number;
  v: number;
}

interface ILocateSweepPointBest {
  u: number;
  v: number;
  offset: number;
}

/*
 * A sweep point awaiting its writer: the sweep, domain point, the finest
 * spacing reported on each side, and the writer once made.
 */
interface IPending {
  sweep: string;
  u: number;
  v: number;
  cell: [number, number, number, number];
  write: (out: Float64Array, at: number) => void;
}

interface IRegisterSurfaceVerticesBinding {
  key: string;
  bind: (sample: IAutoMovieSurfaceRegistry.ISweep | null) => void;
}

interface ISolveSubdivisionLimitPositions {
  [index: number]: number;
  length: number;
}

interface ISolveSubdivisionLimitNext {
  [index: number]: number;
  length: number;
}

interface ISolveSubdivisionLimitSwap {
  [index: number]: number;
  length: number;
}

/*
 * Directions each section is sampled in; the radius between two is linear in
 * angle.
 */
const GUIDE_DIRECTIONS: number = 512;

interface ISweepSectionRow {
  profile: (v: number) => number;
  shape: (v: number, loop?: number) => IAutoMovieSweepSection.IPoint;
}

interface ICompiledSweepSurface extends IAutoMovieSweepSurface {
  prepareRow: (u: number, dense?: boolean) => ISweepSectionRow;
  scalePoint: (
    point: IAutoMovieSweepSection.IPoint,
    scale: number,
  ) => IAutoMovieSweepSection.IPoint;
}

interface IRigSweepScaleSlot {
  index: number;
  row: ISweepSectionRow | undefined;
}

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

/*
 * Parameter step of the central differences for normals and derivatives.
 */
const GUIDE_STEP: number = 1e-4;

/*
 * Samples of a smooth section under parameter correspondence; a polygon is
 * sampled at its corners.
 */
const PARAMETER_SAMPLES: number = 512;

/*
 * Compile one loop of a sweep by parameter: each station's curve sampled at the
 * same parameters, each sample's coordinates interpolated along the spine by
 * the spline, linear between samples.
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

/*
 * Correct a row of section radii by the guides, the Gordon surface's guide term
 * less its tensor term.
 *
 * The row is the profile interpolant at `u`. At each guide's direction the
 * guide interpolant gives the guide's radius and the tensor interpolant gives
 * the row's own radius there, so the correction is their difference at the
 * guide directions, interpolated round the turn by the periodic spline scheme
 * over the guide directions.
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

/*
 * One loop of a sweep by parameter: its point at any spine and loop parameter.
 */
interface ICompiledLoop {
  point: (u: number, v: number) => IAutoMovieSweepSection.IPoint;
}

interface ICompileSweepFeatureResult {
  u: number;
  v: number;
}

/*
 * Points per loop of a curved section when the caller gives no count.
 */
const RING_COLUMNS: number = 32;

/*
 * Chord-length shares of the spine points, in authored order.
 */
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

/*
 * Walls whose triangles own their corners and plane normals.
 */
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

/*
 * Walls sharing each ring point, with a repeated seam point per ring and loop.
 */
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

/*
 * Distance between two points of a ring in its section plane.
 */
function ringGap(ring: IRing, a: number, b: number): number {
  return Math.hypot(
    ring.plan.points[b]!.x - ring.plan.points[a]!.x,
    ring.plan.points[b]!.y - ring.plan.points[a]!.y,
  );
}

/*
 * One ring of the mesh: its plane, its distance along the spine, and its
 * canonical layout in the plane and in space.
 */
interface IRing {
  frame: IAutoMovieSweepFrame;
  along: number;
  winding: number[];
  plan: Omit<IAutoMovieRegionTriangulation, "triangles">;
  points: IAutoMovieVector3[];
}

interface IPoseSweepMotionResult {
  rotation: IAutoMovieQuaternion;
  apply: (point: IAutoMovieVector3) => IAutoMovieVector3;
}

/*
 * Decimal places domain parameters are rounded to when they name a shared
 * vertex.
 */
const KEY_DIGITS: number = 9;

/*
 * Fit residual above which the rest cage is refused, relative to the cage's
 * extent.
 */
const FIT_LIMIT: number = 1e-6;

/*
 * One fixed-footprint differential probe; writers own only precompiled sampling
 * terms.
 */
interface IProbe {
  points: Array<(out: Float64Array, at: number) => void>;
  span: number;
}

interface IRigSweepBindBones {
  points: number[];
  stations: number[][];
}
