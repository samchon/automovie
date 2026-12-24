import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { prepareFigureTracks } from "./prepareFigureTracks";
import { preparePropAttachments } from "./preparePropAttachments";

/**
 * The placements of one computed take, and how a pose at any second is read
 * from them.
 *
 * The values run frame after frame; in a frame, group after group in `orders`
 * order; in a group, entry after entry in its order; and for each entry its
 * world position in metres (x, y, z) then its rotation as a unit quaternion (x,
 * y, z, w). That is `frames × Σ entries × STRIDE` values.
 *
 * Positions are stored in millimetres and quaternion components are scaled by
 * 32767. A track whose positions fit within ±32.7 m uses signed 16-bit values.
 * Tracks that span more space keep the same precision in 32 bits.
 *
 * Frames follow the sampling rate up to the final frame, whose timestamp is the
 * exact end and may shorten the last interval. Each figure's joints move in
 * their rotating parent frames. A carried prop follows its decoded bone.
 * Roots translate linearly unless a plant holds the figure in the world or on
 * the entry that carries it.
 * Freely moving prop entries translate linearly.
 * Rotations follow the shorter arc in the frame in which they were recorded.
 */
export namespace SceneTrack {
  /**
   * Prefix of a prop part's model-local placement, relative to the group's
   * first entry.
   */
  export const PROP_PART: string = "part:";
  /** Values an entry takes in a frame: position, then rotation. */
  export const STRIDE: number = 7;

  /** Stored units in a metre. */
  export const POSITION_SCALE: number = 1000;

  /** Stored units in a quaternion component of 1. */
  export const ROTATION_SCALE: number = 32767;

  /** Compact values, or wide values when a track spans a larger world. */
  export type Values = Int16Array | Int32Array;

  /** The decoded transform of one packed entry. */
  export type ITransform = IAutoMovieRigidTransform;

  /** One entry's placement, the shape `buildHumanPolygon`'s `setPose` takes. */
  export type IPlacement = IAutoMovieHumanBonePlacement;

  /** The joint that the played rig turns a bone about, as the rig states it. */
  export interface IJoint {
    /** The axes of its three angles in the bone's rest frame. */
    readonly axes?: IAutoMovieJointAxes;

    /** The range of each angle, null for an angle it does not have. Omit for a free joint. */
    readonly constraint?: IAutoMovieJointConstraint | null;

    /** The bone's rest orientation in its parent's frame. Omit for none. */
    readonly restRotation?: IAutoMovieQuaternion;
  }

  /** A bone's name, its parent and its joint. */
  export type IBone = Pick<IAutoMovieHumanBindBone, "bone" | "parent"> & IJoint;

  /** A figure supplies parent links and joints by name, independently of packed order. */
  export interface IFigure {
    /** Parts that stay in one place between two film seconds. */
    readonly plants?: readonly {
      readonly bone: string;
      readonly start: number;
      readonly end: number;
      /** The entry in whose frame it stays, by its group and name. Omit for the world. */
      readonly carrier?: { readonly group: number; readonly bone: string };
    }[];
    bones: readonly IBone[];
    /** Whether the figure is stored with X and Z exchanged, as a Human is displayed. */
    readonly reflected: boolean;
  }

  /** One prop root in a figure's bone frame, between exact custody changes. */
  export interface IAttachment {
    /** Prop group index after all figures. */
    group: number;
    /** Carrying figure group and bone name. */
    figure: number;
    bone: string;
    /** The displayed figure swaps X and Z relative to the prop's world. */
    reflected?: boolean;
    /** Film seconds at closure and release. */
    start: number;
    end: number;
    /** Local frame at closure and, only for a moving grip, at release. */
    local: ITransform;
    final?: ITransform;
    /** Boundary placements for the adjoining world-space paths. */
    closed: ITransform;
    released: ITransform;
  }

  /** A track ready to be read. */
  export interface ITrack {
    /** Frames a second. */
    fps: number;

    /** Frames in the track. */
    frames: number;

    /** Final frame's timestamp in seconds, absent for a fixed-rate track. */
    duration?: number;

    /** Each entry group's order: a figure's bones, or a prop's one frame. */
    orders: string[][];

    /** Leading figure groups share the take's skeletons. Other groups are props. */
    figures?: readonly IFigure[];

    /** Omitted on older recordings and takes without bone attachments. */
    attachments?: readonly IAttachment[];

    /** The values. */
    values: Values;
  }

  /** Packed values and the number of complete frames they hold. */
  export interface IEncoded {
    /** The complete packed frame rows in film order. */
    values: Values;

    /** The number of complete frame rows. */
    frames: number;
  }

  /** The film address of a sampled placement. */
  export interface IFilmAddress {
    /** One subject per group in track order. */
    subjects: readonly string[];

    /** The original presentation second of a frame. */
    time: (frame: number) => number;
  }

  /** A recorded track with its group layout and optional packing measurement. */
  export interface IRecording {
    orders: string[][];
    packed: ReturnType<typeof encode>;
    packedMs: number;
    /** Last complete frame's time in seconds, or zero for an empty prefix. */
    end: number;
  }

  /**
   * Consume each pose before requesting the next, as with the reusable output
   * of ozz-animation's SamplingJob::Run (744eb9d9, sampling_job.cc).
   *
   * The first pose supplies prop orders after the declared figure orders.
   * Stop at the first frame that cannot be encoded, or for which the reader
   * returns null, so the caller never samples past the prefix. A reader that
   * stops reports why itself: the packed prefix then fails with no error.
   */
  export function record(
    count: number,
    read: (frame: number, seconds: number) => readonly (readonly IPlacement[])[] | null,
    address: IFilmAddress,
    figures: readonly string[][],
    measure: boolean,
  ): IRecording {
    let previous: number = 0;
    let seconds: number = address.time(0);
    const first: readonly (readonly IPlacement[])[] | null = read(0, seconds);
    const orders: string[][] = [
      ...figures,
      ...(first ?? []).slice(figures.length).map((group) => group.map(({ bone }) => bone)),
    ];
    const start: number = measure ? performance.now() : 0;
    let samplingMs: number = 0;
    const packed = pack(count, (frame) => {
      if (frame === 0) return first;
      const before: number = measure ? performance.now() : 0;
      previous = seconds;
      seconds = address.time(frame);
      const pose: readonly (readonly IPlacement[])[] | null = read(frame, seconds);
      if (measure) samplingMs += performance.now() - before;
      return pose;
    }, orders, { subjects: address.subjects, time: () => seconds });
    return {
      orders,
      packed,
      packedMs: measure ? performance.now() - start - samplingMs : 0,
      end: packed.success ? seconds : previous,
    };
  }

  /**
   * Write placements into a track's values.
   *
   * @param frames For each frame, for each group, its placements in that
   *   group's order.
   * @param orders Each group's order.
   * @param address The subjects and film clock of the packed values.
   * @returns The encoded track or its complete frame prefix and the refused coordinate.
   * @throws {Error} When a frame's groups or entries differ from its declared layout.
   */
  export function encode(
    frames: readonly (readonly (readonly IPlacement[])[])[],
    orders: readonly (readonly string[])[],
    address?: IFilmAddress,
  ): IAutoMovieResult<IEncoded, IAutoMovieConstraintError, IEncoded | null> {
    return pack(frames.length, (frame) => frames[frame]!, orders, address);
  }

  function pack(
    count: number,
    read: (frame: number) => readonly (readonly IPlacement[])[] | null,
    orders: readonly (readonly string[])[],
    address?: IFilmAddress,
  ): ReturnType<typeof encode> {
    const width: number = orders.reduce(
      (sum: number, order: readonly string[]): number => sum + order.length,
      0,
    );
    const stride: number = width * STRIDE;
    let values: Values = new Int16Array(count * stride);
    let wide: boolean = false;
    let k: number = 0;
    const prefix = (frames: number): IEncoded | null =>
      frames === 0 ? null : { frames, values: values.slice(0, frames * stride) };
    for (let frame: number = 0; frame < count; ++frame) {
      const groups = read(frame);
      if (groups === null) return { success: false, value: prefix(frame), errors: [] };
      if (groups.length !== orders.length)
        throw new Error(`Frame ${frame} gives other groups than its order`);
      for (let group: number = 0; group < groups.length; ++group) {
        const placements = groups[group]!;
        const order = orders[group]!;
        if (placements.length !== order.length)
          throw new Error(`Frame ${frame} gives group ${group} other entries than its order`);
        for (let index: number = 0; index < placements.length; ++index)
          if (placements[index]!.bone !== order[index])
            throw new Error(`Frame ${frame} gives group ${group} other entries than its order`);
        for (let index: number = 0; index < placements.length; ++index) {
          const placement = placements[index]!;
          const { position } = placement;
          const x = Math.round(position.x * POSITION_SCALE);
          const y = Math.round(position.y * POSITION_SCALE);
          const z = Math.round(position.z * POSITION_SCALE);
          const axis = !fitsWide(x) ? "x" : !fitsWide(y) ? "y" : !fitsWide(z) ? "z" : undefined;
          if (axis !== undefined)
            return {
              success: false,
              value: prefix(frame),
              errors: [{
                domain: "constraint", kind: "range", severity: "error",
                path: `track.frames[${frame}].groups[${group}].${placement.bone}.position.${axis}`,
                value: position[axis], axis,
                expected: "a finite position representable in signed 32-bit millimetres",
                reason: `A position of ${position[axis]} m cannot be stored in the track`,
                fix: "Place the subject or its local part within the track's position range.",
                location: {
                  subject: address?.subjects[group],
                  filmTime: address?.time(frame),
                  ...(placement.bone === "frame" ? { point: position } : {}),
                },
              }],
            };
          if (
            !wide &&
            (x < -32767 || x > 32767 || y < -32767 || y > 32767 || z < -32767 || z > 32767)
          ) {
            values = new Int32Array(values);
            wide = true;
          }
          values[k] = x;
          values[k + 1] = y;
          values[k + 2] = z;

          // Keep equivalent quaternion signs consistent between neighbouring frames.
          const { x: qx, y: qy, z: qz, w: qw } = placement.rotation;
          const sign: number = qw < 0 ? -1 : 1;
          values[k + 3] = Math.round(sign * qx * ROTATION_SCALE);
          values[k + 4] = Math.round(sign * qy * ROTATION_SCALE);
          values[k + 5] = Math.round(sign * qz * ROTATION_SCALE);
          values[k + 6] = Math.round(sign * qw * ROTATION_SCALE);
          k += STRIDE;
        }
      }
    }
    return { success: true, value: { values, frames: count } };
  }

  function fitsWide(stored: number): boolean {
    return stored >= -2147483648 && stored <= 2147483647;
  }

  /**
   * A track's packed layout and a cursor on its frames, bound once.
   *
   * After `seek`, every `read` decodes at that second into caller-owned
   * frames, so a seek allocates nothing and reads no field of the track.
   */
  export interface IReader {
    /** The number of packed values in one frame. */
    width: number;

    /** The first packed value of each group within a frame. */
    offsets: readonly number[];

    /** Choose the frame interval every later `read` decodes; frame 0 first. */
    seek(seconds: number): void;

    /** Decode the entry at a packed offset within a frame, at the last seek. */
    read(offset: number, into: ITransform): void;
  }

  /** A reader with whole-pose sampling and bounds for curved joint paths. */
  export interface IPrepared extends IReader {
    /** Return independent placements in packed order. */
    sample(seconds: number): IPlacement[][];

    /** Reads during and after a visit use the last seek, even if the visitor throws. */
    sweep(visit: VisitArc): void;
  }

  /** Consume each world point before the next call. Both position and chord padding are in metres. */
  export type VisitArc = (point: Readonly<ITransform["position"]>, padding: number) => void;

  /**
   * Bind the group offsets and prepare each figure's parent-local keys.
   *
   * After ozz-animation `src/animation/runtime/sampling_job.cc`:
   * `SamplingJob::Context::Resize` binds the workspace once, and
   * `SamplingJob::Run` writes each sample into caller-owned output.
   */
  export function prepare(track: ITrack): IPrepared {
    return bind(track);
  }

  /** At a key, auxiliary joint snapping depends on both adjacent intervals. */
  function bind(track: ITrack, at?: number): IPrepared {
    const fps: number = track.fps;
    const frames: number = track.frames;
    const duration: number | undefined = track.duration;
    const values: Values = track.values;
    const orders: string[][] = track.orders;
    const figures: readonly IFigure[] | undefined = track.figures;
    const offsets: number[] = [];
    let width: number = 0;
    for (const order of orders) {
      offsets.push(width);
      width += order.length * STRIDE;
    }

    const fixed: number | undefined = at === undefined
      ? undefined : frameAt(fps, frames, duration, at);
    const first = fixed === undefined ? 0 : Math.max(0, Math.ceil(fixed) - 1);
    const last = fixed === undefined ? frames - 1 : Math.min(frames - 1, Math.floor(fixed) + 1);
    const skeleton: ReturnType<typeof prepareFigureTracks> | undefined =
      figures === undefined || figures.length === 0
        ? undefined
        : prepareFigureTracks(figures, orders, values, width,
            first, last - first + 1,
            STRIDE, POSITION_SCALE, { fps, frames, duration });
    let a: number = 0;
    let b: number = 0;
    let t: number = 0;
    let time: number = 0;
    const attached = track.attachments?.length
      ? preparePropAttachments(track, offsets, STRIDE, POSITION_SCALE, read)
      : undefined;
    function seek(seconds: number): void {
      time = seconds;
      const frame: number = fixed ?? frameAt(fps, frames, duration, seconds);
      const lower: number = Math.floor(frame);
      const upper: number = Math.min(frames - 1, lower + 1);
      t = frame - lower;
      a = lower * width;
      b = upper * width;
      if (t !== 0) skeleton?.pose(lower, t);
      else if (skeleton?.hasConstrained) skeleton.snap(lower);
    }
    function read(offset: number, into: ITransform): void {
      if (skeleton !== undefined && offset < skeleton.size * STRIDE) {
        const index: number = offset / STRIDE;
        if (t !== 0) {
          const p: number = index * 3;
          const r: number = index * 4;
          into.position.x = skeleton.positions[p]!;
          into.position.y = skeleton.positions[p + 1]!;
          into.position.z = skeleton.positions[p + 2]!;
          into.rotation.x = skeleton.rotations[r]!;
          into.rotation.y = skeleton.rotations[r + 1]!;
          into.rotation.z = skeleton.rotations[r + 2]!;
          into.rotation.w = skeleton.rotations[r + 3]!;
          return;
        }
        if (skeleton.snapped[index] === 1) {
          into.position.x = translation(offset);
          into.position.y = translation(offset + 1);
          into.position.z = translation(offset + 2);
          const r: number = index * 4;
          into.rotation.x = skeleton.rotations[r]!;
          into.rotation.y = skeleton.rotations[r + 1]!;
          into.rotation.z = skeleton.rotations[r + 2]!;
          into.rotation.w = skeleton.rotations[r + 3]!;
          return;
        }
      }
      if (t !== 0 && attached?.place(offset, time, a, b, into)) return;
      into.position.x = translation(offset);
      into.position.y = translation(offset + 1);
      into.position.z = translation(offset + 2);
      slerp(values, a + offset + 3, b + offset + 3, t, into.rotation);
    }
    function translation(offset: number): number {
      const first = values[a + offset]!;
      const last = values[b + offset]!;
      return (first + (last - first) * t) / POSITION_SCALE;
    }
    function sweep(visit: VisitArc): void {
      skeleton?.sweep(visit, attached?.sweep);
    }
    function sample(seconds: number): IPlacement[][] {
      seek(seconds);
      const out: IPlacement[][] = new Array<IPlacement[]>(orders.length);
      for (let group: number = 0; group < orders.length; ++group) {
        const order: string[] = orders[group]!;
        const base: number = offsets[group]!;
        const row: IPlacement[] = new Array<IPlacement>(order.length);
        for (let entry: number = 0; entry < order.length; ++entry) {
          const placement: IPlacement = {
            bone: order[entry]!,
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          };
          read(base + entry * STRIDE, placement);
          row[entry] = placement;
        }
        out[group] = row;
      }
      return out;
    }
    return { width, offsets, seek, read, sample, sweep };
  }

  /**
   * The placements of every group at a second.
   *
   * @param track The track.
   * @param seconds The film second; held at the ends outside the film.
   * @returns For each group, its placements in its order.
   */
  export function sample(track: ITrack, seconds: number): IPlacement[][] {
    return bind(track, seconds).sample(seconds);
  }

  /**
   * Fractional frame number at a film second, accounting for the final
   * interval.
   */
  function frameAt(
    fps: number,
    frames: number,
    duration: number | undefined,
    seconds: number,
  ): number {
    const last: number = frames - 1;
    if (duration === undefined)
      return Math.min(last, Math.max(0, seconds * fps));
    if (seconds >= duration) return last;
    if (seconds <= 0 || last === 0) return 0;

    const tail: number = (last - 1) / fps;
    if (seconds < tail) return Math.min(last - 1, seconds * fps);
    return last - 1 + (seconds - tail) / (duration - tail);
  }

  /**
   * The rotation a share `t` of the way along the shorter arc between two
   * stored quaternions.
   */
  function slerp(
    v: Values,
    a: number,
    b: number,
    t: number,
    into: ITransform["rotation"],
  ): void {
    const s: number = ROTATION_SCALE;
    const ax: number = v[a]!;
    const ay: number = v[a + 1]!;
    const az: number = v[a + 2]!;
    const aw: number = v[a + 3]!;
    const bx: number = v[b]!;
    const by: number = v[b + 1]!;
    const bz: number = v[b + 2]!;
    const bw: number = v[b + 3]!;
    const result: IAutoMovieQuaternion =
      t === 0 || (ax === bx && ay === by && az === bz && aw === bw)
        ? AutoMovieGeometryQuaternion.normalize({
            x: ax / s,
            y: ay / s,
            z: az / s,
            w: aw / s,
          })
        : AutoMovieGeometryQuaternion.prepareSlerp(
            { x: ax / s, y: ay / s, z: az / s, w: aw / s },
            { x: bx / s, y: by / s, z: bz / s, w: bw / s },
          )(t);
    into.x = result.x;
    into.y = result.y;
    into.z = result.z;
    into.w = result.w;
  }
}
