import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionPose as Pose,
} from "@automovie/interface";

export function prepareBodyWave(
  links: readonly (IHarmonic & { length: number })[],
  turns: readonly (IHarmonic & { swing: number })[],
  axis: IAutoMovieVector3, placement: Frame, start: number, end: number,
  frequency: number, phase: number, transverse: boolean,
) {
  const about = Q.prepareAxisAngle(axis);
  const period = 1 / Math.abs(frequency);
  const initial = phase % 1;
  function clock(time: number) {
    const t = Math.max(start, Math.min(end, time));
    const angle = 2 * Math.PI * (initial + (t % period) * frequency);
    return { cos: Math.cos(angle), sin: Math.sin(angle) };
  }
  function angle(
    row: typeof turns[number] | typeof links[number],
    t: ReturnType<typeof clock>,
  ): number {
    const value = row.fixed + row.cos * t.cos + row.sin * t.sin;
    return transverse ? Math.atan(value) * Rotation.RAD2DEG : value;
  }
  function head(
    t: ReturnType<typeof clock>,
    heading = angle(links[0]!, t),
  ): Frame {
    return {
      position: { ...placement.position },
      rotation: Q.multiply(placement.rotation, about(heading)),
    };
  }
  function pose(time: number, hinges: readonly string[]): Pose {
    const t = clock(time);
    const travels: Record<string, number> = Object.create(null);
    if (!transverse) {
      for (const [i, link] of hinges.entries())
        travels[link] =
        angle(turns[i]!, t);
      return { root: head(t), travels, links: {} };
    }
    let previous = angle(links[0]!, t);
    const root = head(t, previous);
    for (const [i, link] of hinges.entries()) {
      const next = angle(links[i + 1]!, t);
      travels[link] = next - previous;
      previous = next;
    }
    return { root, travels, links: {} };
  }

  // Unrigged readers share the current prefix. A head-only read never
  // places the tail, and changing the film time starts from the head.
  function parts(): Moved.IBody[] {
    let at = NaN;
    let t: ReturnType<typeof clock>;
    const frames: Frame[] = [];
    function sample(index: number, time: number): Frame {
      if (time !== at) {
        at = time;
        t = clock(time);
        frames.length = 0;
        frames.push(head(t));
      }
      while (frames.length <= index) {
        const i = frames.length;
        const previous = frames[i - 1]!;
        const delta = Q.rotateVector(previous.rotation, {
          x: 0,
          y: 0,
          z: -links[i - 1]!.length,
        });
        const { x, y, z } = previous.position;
        frames.push({
          position: { x: x + delta.x, y: y + delta.y, z: z + delta.z },
          rotation: Q.multiply(placement.rotation, about(angle(links[i]!, t))),
        });
      }
      const frame = frames[index]!;
      return {
        position: { ...frame.position },
        rotation: { ...frame.rotation },
      };
    }
    return links.map((_, index) => ({
      start,
      end,
      cycles: [],
      instants: [],
      root: (time) => sample(index, time),
      pose: (time) => ({ root: sample(index, time), links: {}, travels: {} }),
      rate: () => null,
      frame: () => null,
    }));
  }
  return {
    axis,
    turns,
    root: (time: number) => head(clock(time)),
    pose,
    parts,
  };
}

interface IHarmonic {
  fixed: number;
  cos: number;
  sin: number;
}
