import type {
  AutoMovieHumanoidBone,
  IAutoMovieBoneBuffer,
  IAutoMovieGeometryError,
  IAutoMovieResolvedBone,
  IAutoMovieRigSurfaceNetwork,
  IAutoMovieSubdivisionStencil,
  IAutoMovieSubdivisionStencilTable,
  IAutoMovieSurfaceCage,
  IAutoMovieSurfaceConstruction,
  IAutoMovieSurfaceCurveRig,
  IAutoMovieSurfaceNetwork,
  IAutoMovieSurfaceRig,
  IAutoMovieSweepBinding,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IAutoMoviePlanSurfaceRigPatchesOutput,
} from "../../geometry/surface/IAutoMoviePlanSurfaceRigPatchesOutput";
import type { IAutoMovieSurfacePoint } from "../../geometry/surface/IAutoMovieSurfacePoint";
import type { IAutoMovieSurfaceRegistry } from "../../geometry/surface/IAutoMovieSurfaceRegistry";
import type { IAutoMovieSurfaceSample } from "../../geometry/surface/IAutoMovieSurfaceSample";
import type { IAutoMovieSweepRig } from "../../geometry/sweep/IAutoMovieSweepRig";
import { powBinary64 } from "../binary64/binary64Operations";
import { missGeometry } from "../geometry-result/missGeometry";
import { bufferBones } from "../mesh-sweep/bufferBones";
import { checkBindingNames } from "../mesh-sweep/checkBindingNames";
import { rigSweep } from "../mesh-sweep/rigSweep";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { refineSubdivisionCage } from "../subdivision-limit/refineSubdivisionCage";
import { solveSubdivisionLimit } from "../subdivision-limit/solveSubdivisionLimit";
import { stencilSubdivisionLimit } from "../subdivision-limit/stencilSubdivisionLimit";
import { missSweepVolume } from "../sweep-volume/missSweepVolume";
import type { ISurfaceDivisions } from "./ISurfaceDivisions";
import { SURFACE_NETWORK_FIT_LIMIT } from "./SURFACE_NETWORK_FIT_LIMIT";
import { SURFACE_NETWORK_KEY_DIGITS } from "./SURFACE_NETWORK_KEY_DIGITS";
import { chooseSurfaceDivisions } from "./chooseSurfaceDivisions";
import { collectSurfaceRigMetadata } from "./collectSurfaceRigMetadata";
import { holdSurfaceGirths } from "./holdSurfaceGirths";
import { planSurfaceRigPatches } from "./planSurfaceRigPatches";
import { prepareSurfaceConstruction } from "./prepareSurfaceConstruction";
import { reachSurfaceCell } from "./reachSurfaceCell";
import { registerSurfaceVertices } from "./registerSurfaceVertices";
import { rigSurfaceCurve } from "./rigSurfaceCurve";

/**
 * Compile a tier's rest cage and fixed topology for repeated posing.
 *
 * What the cage or a pose misses is named beside the nearest one.
 *
 * @param chosen Cage segments along each segment that the tier states.
 */
export function rigSurfaceNetwork(
  props: IAutoMovieRigSurfaceNetwork.IProps,
  chosen: ISurfaceDivisions = props.deviation === undefined
    ? { divisions: 1, missed: null }
    : chooseSurfaceDivisions(
        props.deviation,
        (divisions: number): IAutoMovieSurfaceCage =>
          rigSurfaceNetwork({ network: props.network, tier: props.tier, fit: false }, { divisions, missed: null }).cage,
      ),
): IAutoMovieSurfaceRig {
  const { network, tier }: typeof props = props;
  const { divisions }: ISurfaceDivisions = chosen;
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
    props.rest === undefined ? null : bufferBones(props.rest);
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
      r = rigSweep({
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
    const n: number | undefined = counts[tier];
    if (n === undefined || !Number.isSafeInteger(n) || n < 1)
      throw new Error(
        `${what} needs a positive integer count at tier ${tier}`,
      );
    return n * divisions;
  }
  const SCALE: number = powBinary64(10, SURFACE_NETWORK_KEY_DIGITS);
  function round(x: number): number {
    return Math.round(x * SCALE);
  }
  // v is read modulo one turn after rounding, so v near 0 and near 1 name the same point
  function sweepKey(name: string, u: number, v: number): string {
    return `s|${name}|${round(Math.min(1, Math.max(0, u)))}|${positiveModulo(round(v), SCALE)}`;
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
    if (n === undefined) throw new Error(`network names unknown node ${name}`);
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
      r = rigSurfaceCurve({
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
    registerSurfaceVertices(sweepRig);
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
            i === n ? edge.to.u : edge.from.u + (uSpan * i) / n;
          const v: number =
            i === n ? edge.to.v : edge.from.v + (vSpan * i) / n;
          const [ub, ua]: [number, number] = reachSurfaceCell(
            du,
            i === 0,
            i === n,
          );
          const [vb, va]: [number, number] = reachSurfaceCell(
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
    if (edges.length === 0) throw new Error(`${what} needs at least one edge`);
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
    planSurfaceRigPatches({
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
    if (ring.hold?.type === "positions") {
      const { positions }: IAutoMovieSurfaceNetwork.IRingPositions = ring.hold;
      if (positions.length !== members.length)
        throw new Error(
          `ring ${ring.name} has ${members.length} vertices but ${positions.length} positions`,
        );
      const bone: number = boneOf(bindings.rings?.[ring.name]);
      members.forEach((v: number, k: number): void => {
        const p: IAutoMovieVector3 = positions[k]!;
        const write: (out: Float64Array, at: number) => void = riding(p, bone);
        pins.push((targets: Float64Array): void => write(targets, 3 * v));
        pinned[v] = true;
      });
    }
    rings[ring.name] = members;
  }
  const metadata = collectSurfaceRigMetadata({
    network,
    layout,
    faces,
    rings,
    count,
  });
  const inspect: () => IAutoMovieSurfaceConstruction[] =
    prepareSurfaceConstruction({
      network,
      sweepRig,
      curveRig,
      samples: props.construction,
    });
  registry.finalize();
  for (const rig of sweeps.values()) rig.seal();

  const fit: boolean = props.fit ?? true;
  const stencil: IAutoMovieSubdivisionStencil | null = fit
    ? stencilSubdivisionLimit(faces, vertices, metadata.creases)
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
    for (const rig of sweeps.values()) rig.pose(posed === null ? null : bones);
    for (const curve of curves.values()) curve.update();
    for (const write of writers) write(targets);
    for (const pin of pins) pin(targets);
  }
  function place(positions: Float64Array): number {
    if (stencil === null) {
      positions.set(targets);
      return 0;
    }
    return solveSubdivisionLimit({
      stencil,
      targets,
      free,
      positions,
      scratch,
    });
  }

  // Name a fit that leaves more than its share of the targets' extent.
  function missFit(residual: number): IAutoMovieGeometryError[] {
    if (stencil === null) return [];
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
    if (residual <= SURFACE_NETWORK_FIT_LIMIT * extent) return [];
    return [missGeometry("surface", `the limit surface misses a point of its network by ${residual} m`, {
      path: "fit",
      value: residual,
      expected: `A limit surface within ${SURFACE_NETWORK_FIT_LIMIT * extent} m of every sampled point.`,
      fix: "Take a finer tier, move the points that lie too close together or leave the fit out.",
    })];
  }

  const restPositions: Float64Array = new Float64Array(3 * vertices);
  const findings: IAutoMovieGeometryError[] = holdSurfaceGirths({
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
  findings.push(...missFit(residual));
  if (chosen.missed !== null)
    findings.push(missGeometry("surface",
      `a surface network stays ${chosen.missed} m from its surface, however finely it is divided`, {
        path: "deviation",
        value: chosen.missed,
        expected: `Faces within ${props.deviation} m of the surface.`,
        fix: "Let an edge of a patch run along the crease of the surface, or state a greater deviation.",
      }));
  const cage: IAutoMovieSurfaceCage = {
    tier,
    ...(props.deviation === undefined ? {} : { divisions }),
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
    semanticLoops: metadata.semanticLoops,
    patchTags: metadata.patchTags,
    creases: metadata.creases,
    residual,
    ...(findings.length === 0 ? {} : { findings }),
  };
  const level: number = props.subdivisionLevel ?? 0;
  const subdivision: IAutoMovieSubdivisionStencilTable | undefined =
    level === 0
      ? undefined
      : refineSubdivisionCage({
          cage: {
            positions: Array.from(restPositions),
            faces,
            uvs: layout.uvs,
            uvFaces: layout.uvFaces,
            creases: metadata.creases,
          },
          levels: level,
          projectToLimit: true,
          semanticCageLoops: metadata.semanticLoops,
          semanticCageFaces: metadata.patchTags,
        });
  let missed: IAutoMovieGeometryError[] = [];
  return {
    cage,
    get findings(): readonly IAutoMovieGeometryError[] {
      return missed;
    },
    construction: inspect(),
    bones: bones?.bones ?? [],
    ...(subdivision === undefined ? {} : { subdivision }),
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
      const left: number = place(positions);
      missed = missFit(left);
      for (const [name, rig] of sweeps)
        if (rig.volume !== 1)
          missed.push(missSweepVolume(`network.sweeps.${name}`, rig.volume));
      return left;
    },
  };
}
