import type { IAutoMovieHumanBonePlacement, IAutoMovieRigidTransform } from "@automovie/interface";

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
 * exact end and may shorten the last interval. Reading between two frames
 * interpolates each position linearly and each rotation along the shorter arc,
 * so a take posed at a low rate still plays smoothly.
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

    /** The values. */
    values: Values;
  }

  /**
   * Write placements into a track's values.
   *
   * @param frames For each frame, for each group, its placements in that
   *   group's order.
   * @param orders Each group's order.
   * @returns The values.
   * @throws {Error} When a frame has the wrong entries or a position cannot be
   *   stored in signed 32-bit millimetres.
   */
  export function encode(
    frames: readonly (readonly (readonly IPlacement[])[])[],
    orders: readonly (readonly string[])[],
  ): Values {
    const width: number = orders.reduce(
      (sum: number, order: readonly string[]): number => sum + order.length,
      0,
    );
    let values: Values = new Int16Array(frames.length * width * STRIDE);
    function position(metres: number): number {
      const stored: number = Math.round(metres * POSITION_SCALE);
      if (stored < -2147483648 || stored > 2147483647)
        throw new Error(
          `A position of ${metres} m cannot be stored in the track`,
        );
      if ((stored < -32767 || stored > 32767) && values instanceof Int16Array)
        values = new Int32Array(values);
      return stored;
    }
    let k: number = 0;
    frames.forEach(
      (groups: readonly (readonly IPlacement[])[], frame: number): void =>
        groups.forEach(
          (placements: readonly IPlacement[], group: number): void => {
            const order: readonly string[] = orders[group]!;
            if (
              placements.length !== order.length ||
              placements.some(
                (p: IPlacement, i: number): boolean => p.bone !== order[i],
              )
            )
              throw new Error(
                `Frame ${frame} gives group ${group} other entries than its order`,
              );
            for (const p of placements) {
              const x: number = position(p.position.x);
              const y: number = position(p.position.y);
              const z: number = position(p.position.z);
              values[k] = x;
              values[k + 1] = y;
              values[k + 2] = z;

              // q and -q are one rotation; storing the one with w ≥ 0 keeps
              // neighbouring frames on one side, so interpolation turns the
              // short way.
              const { x: qx, y: qy, z: qz, w: qw } = p.rotation;
              const sign: number = qw < 0 ? -1 : 1;
              values[k + 3] = Math.round(sign * qx * ROTATION_SCALE);
              values[k + 4] = Math.round(sign * qy * ROTATION_SCALE);
              values[k + 5] = Math.round(sign * qz * ROTATION_SCALE);
              values[k + 6] = Math.round(sign * qw * ROTATION_SCALE);
              k += STRIDE;
            }
          },
        ),
    );
    return values;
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

  /**
   * Bind the group offsets and the track's fields without unpacking it.
   *
   * After ozz-animation `src/animation/runtime/sampling_job.cc`:
   * `SamplingJob::Context::Resize` binds the workspace once, and
   * `SamplingJob::Run` writes each sample into caller-owned output.
   */
  export function prepare(track: ITrack): IReader {
    const fps: number = track.fps;
    const frames: number = track.frames;
    const duration: number | undefined = track.duration;
    const values: Values = track.values;
    const offsets: number[] = [];
    let width: number = 0;
    for (const order of track.orders) {
      offsets.push(width);
      width += order.length * STRIDE;
    }

    let a: number = 0;
    let b: number = 0;
    let t: number = 0;
    function seek(seconds: number): void {
      const frame: number = frameAt(fps, frames, duration, seconds);
      const lower: number = Math.floor(frame);
      const upper: number = Math.min(frames - 1, lower + 1);
      t = frame - lower;
      a = lower * width;
      b = upper * width;
    }
    function read(offset: number, into: ITransform): void {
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
    return { width, offsets, seek, read };
  }

  /**
   * The placements of every group at a second.
   *
   * @param track The track.
   * @param seconds The film second; held at the ends outside the film.
   * @returns For each group, its placements in its order.
   */
  export function sample(track: ITrack, seconds: number): IPlacement[][] {
    const { offsets, seek, read }: IReader = prepare(track);
    seek(seconds);
    return track.orders.map((order: string[], group: number): IPlacement[] =>
      order.map((bone: string, entry: number): IPlacement => {
        const placement: IPlacement = {
          bone,
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        };
        read(offsets[group]! + entry * STRIDE, placement);
        return placement;
      }),
    );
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
    const ax: number = v[a]! / s;
    const ay: number = v[a + 1]! / s;
    const az: number = v[a + 2]! / s;
    const aw: number = v[a + 3]! / s;
    let bx: number = v[b]! / s;
    let by: number = v[b + 1]! / s;
    let bz: number = v[b + 2]! / s;
    let bw: number = v[b + 3]! / s;

    let cos: number = ax * bx + ay * by + az * bz + aw * bw;
    if (cos < 0) {
      cos = -cos;
      bx = -bx;
      by = -by;
      bz = -bz;
      bw = -bw;
    }

    // Nearly equal rotations blend linearly, where the arc's sine vanishes.
    let p: number = 1 - t;
    let q: number = t;
    if (t !== 0 && cos < 0.9995) {
      const angle: number = Math.acos(cos);
      const sin: number = Math.sin(angle);
      p = Math.sin((1 - t) * angle) / sin;
      q = Math.sin(t * angle) / sin;
    }
    const x: number = p * ax + q * bx;
    const y: number = p * ay + q * by;
    const z: number = p * az + q * bz;
    const w: number = p * aw + q * bw;
    const length: number = Math.hypot(x, y, z, w) || 1;
    into.x = x / length;
    into.y = y / length;
    into.z = z / length;
    into.w = w / length;
  }
}
