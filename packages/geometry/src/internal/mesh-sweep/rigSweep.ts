import type {
  IAutoMovieBoneBuffer,
  IAutoMovieOrientedPlane,
  IAutoMovieQuaternion,
  IAutoMovieRigSweep,
  IAutoMovieSweep,
  IAutoMovieSweepSection,
  IAutoMovieSweepSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { IAutoMovieSweepOrientation } from "../../geometry/sweep/IAutoMovieSweepOrientation";
import type { IAutoMovieSweepRig } from "../../geometry/sweep/IAutoMovieSweepRig";
import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { blendQuaternionRows } from "../quaternion-rows/blendQuaternionRows";
import { multiplyQuaternionRows } from "../quaternion-rows/multiplyQuaternionRows";
import { normalizeQuaternionRow } from "../quaternion-rows/normalizeQuaternionRow";
import { quaternionFromBasis } from "../rotation/rotationOperations";
import { preserveSweepVolume } from "../sweep-volume/preserveSweepVolume";
import type { ICompiledSweepSurface } from "./ICompiledSweepSurface";
import type { IRigSweepProbe } from "./IRigSweepProbe";
import type { IRigSweepScaleSlot } from "./IRigSweepScaleSlot";
import type { ISweepSectionRow } from "./ISweepSectionRow";
import { compileSweep } from "./compileSweep";
import { orientSweep } from "./orientSweep";
import { sampleParameterSweep } from "./sampleParameterSweep";
import { sweepTentWeights } from "./sweepTentWeights";
import { transportSweepSpine } from "./transportSweepSpine";

/** Prepare a sweep rig open for sample registration. */
export function rigSweep(props: IAutoMovieRigSweep.IProps): IAutoMovieSweepRig {
  const { sweep, binding }: typeof props = props;
  const surface: IAutoMovieSweepSurface & Partial<ICompiledSweepSurface> =
    compileSweep(sweep);
  if (binding !== undefined) {
    if (binding.points.length !== sweep.spine.points.length)
      throw new Error("sweep binding needs one joint per spine point");
    if (binding.stations.length !== sweep.stations.length)
      throw new Error("sweep binding needs the joints of every station");
  }
  const frameAt: Map<number, number> = new Map();
  const scaleAt: Map<number, IRigSweepScaleSlot> = new Map();
  const frameU: number[] = [];
  const scaleU: number[] = [];
  // Four writers share one fixed cell per probe; their frame/scale slots are deduplicated with all other samples.
  const probeWriters: IRigSweepProbe[] = [];
  let sealed: boolean = false;
  function open(): void {
    if (sealed) throw new Error("a sweep rig takes no slot after it is sealed");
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
      frame: 12 * frame(u),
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
      return sampleParameterSweep({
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
      const angle: number = 2 * Math.PI * v;
      const cos: number = cosBinary64(angle);
      const sin: number = sinBinary64(angle);
      const around: Array<[number, number]> = sweepTentWeights(cell[2], cell[3]);
      for (const [du, wu] of sweepTentWeights(cell[0], cell[1])) {
        const at: number = Math.min(1, Math.max(0, u + du));
        slots.push(
          registerScale(at, (row: ISweepSectionRow | undefined): void => {
            let r: number = 0;
            let positive: boolean = false;
            for (const [dv, wv] of around) {
              const value: number =
                row === undefined
                  ? surface.profile(at, v + dv)
                  : row.profile(v + dv);
              positive ||= value > 0;
              r += wu * wv * value;
            }
            if (r < 0 || (positive && r === 0) || overflowsBinary64(r))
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
        if ([tx, ty, px, py].some(overflowsBinary64))
          throw new Error("scaled sweep sample is not representable");
      }
      if (positive && px === 0 && py === 0)
        throw new Error("scaled sweep sample is not representable");
      for (let c: number = 0; c < 3; ++c) {
        const across: number = rig.frames[f + 3 + c]! * px;
        const normal: number = rig.frames[f + 6 + c]! * py;
        const value: number = rig.frames[f + c]! + (across + normal);
        if ([across, normal, across + normal, value].some(overflowsBinary64))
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
    volume: 1,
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
        const definition: IRigSweepProbe = probeWriters[p]!;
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
        // A path that turns back stands still at that point and keeps its direction.
        let reach: number = 0;
        for (const value of scratch) reach = Math.max(reach, Math.abs(value));
        const still: boolean =
          hypotBinary64(ax, ay, az) * span <= weldDistance(reach);
        const along: number = definition.frame + 9;
        const dx: number = still ? rig.frames[along]! : ax;
        const dy: number = still ? rig.frames[along + 1]! : ay;
        const dz: number = still ? rig.frames[along + 2]! : az;
        const nx: number = ry * dz - rz * dy;
        const ny: number = rz * dx - rx * dz;
        const nz: number = rx * dy - ry * dx;
        const size: number = hypotBinary64(nx, ny, nz);
        if (size <= 0 || overflowsBinary64(size))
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
    f: IAutoMovieOrientedPlane,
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
      if (value <= 0 || overflowsBinary64(value))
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
    bones: IAutoMovieRigSweep.IPropsBinding,
  ): (motion: IAutoMovieBoneBuffer | null) => void {
    const n: number = sweep.spine.points.length;
    const s: number = sweep.stations.length;
    const transport: IAutoMovieSweepTransport = transportSweepSpine(n, true);
    const knots: Float64Array = Float64Array.from(
      sweep.stations,
      (st: Pick<IAutoMovieSweep.IStation, "at">): number => st.at,
    );
    const orientation: IAutoMovieSweepOrientation = orientSweep({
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
    knots.forEach((at: number, k: number): void => {
      const f: IAutoMovieOrientedPlane = surface.frame(at);
      const q: IAutoMovieQuaternion = quaternionFromBasis(f.x, f.y, f.normal);
      planes.set([q.x, q.y, q.z, q.w], 4 * k);
    });
    const weights: number[][] = bones.stations.map((shares): number[] => shares.map(({ weight }) => weight));
    const joints: boolean[] = weights.map(({ length }): boolean => length > 1);
    const turned: Float64Array = new Float64Array(4 * Math.max(...weights.map(({ length }) => length)));
    const { volumeDeviation }: typeof props = props;
    const volume: (() => number) | null =
      volumeDeviation !== undefined && joints.some((j: boolean): boolean => j)
        ? preserveSweepVolume({
            surface,
            orientation,
            joints,
            scaleU,
            girth,
            scales: rig.scales,
            deviation: volumeDeviation,
          })
        : null;
    return (motion: IAutoMovieBoneBuffer | null): void => {
      if (motion === null) {
        rig.frames.set(restFrames);
        rig.scales.set(restScales);
        rig.volume = 1;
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
        const shares: IAutoMovieRigSweep.IStationShare[] = bones.stations[k]!;
        for (let j: number = 0; j < shares.length; ++j) {
          multiplyQuaternionRows(
            motion.rotations,
            4 * shares[j]!.bone,
            planes,
            4 * k,
            turned,
            4 * j,
          );
          normalizeQuaternionRow(turned, 4 * j);
        }
        blendQuaternionRows(turned, weights[k]!, orientation.rotations, 4 * k);
      }
      orientation.update();
      for (let f: number = 0; f < frameU.length; ++f)
        orientation.frame(frameU[f]!, rig.frames, 12 * f);
      if (volume !== null) rig.volume = volume();
      probeAll();
    };
  }
  return rig;
}
