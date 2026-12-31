import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import { EnvironmentFault } from "../environment-runtime/EnvironmentFault";
import { normalize } from "../rotation/quaternion";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import type { ITraveller } from "./ITraveller";
import { preparePace } from "./preparePace";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Read the solids and the stops of a body that moves. From stop to stop its origin runs straight and it
 * turns the shorter way about one axis, both evenly.
 *
 * @param tell Hears of each stop and each solid that cannot be read. The others go on.
 * @returns Null where nothing is left that stands anywhere.
 */
export function prepareTraveller(
  { id, solids, stops }: IAutoMovieCompilerEnvironment.ITraveller,
  path: readonly (string | number)[], tell: (fault: EnvironmentFault) => void,
): ITraveller | null {
  const kept: ITraveller.IStop[] = [];
  for (const [i, { time, place: { position, rotation } }] of stops.entries()) {
    if (kept.length && time <= kept.at(-1)!.time)
      tell(new EnvironmentFault([...path, "stops", i, "time"], `The stop of ${id} is not later than the one before it, so it is left out.`,
        undefined, undefined, time));
    else kept.push({ time, position, rotation: normalize(rotation) });
  }
  if (!kept.length)
    tell(new EnvironmentFault([...path, "stops"], `${id} has no stop, so it stands nowhere.`));
  const read: ITraveller.ISolid[] = solids.flatMap((solid, i) => {
    // A remote link offset can swallow the entire rim of a cylinder
    // or merge distinct mesh vertices. Keep the solid in its own frame
    // until the two link placements are known.
    const { value: body, ...result } = prepareSurfaceGap(solid.kind === "terrain" ? solid : {
      ...solid,
      transform: STILL,
    });
    if (!result.success)
      for (const { reason } of result.errors)
      tell(new EnvironmentFault([...path, "solids", i], reason));
    if (body === null) return [];
    // The farthest corner of the local root box includes the offset of
    // the solid from its axis of rotation. Scale before squaring it.
    const axes = ["x", "y", "z"] as const;
    const size: number[] = [0, 1, 2].map((axis) => {
      if (body.floor !== null && axis === 1) return Infinity;
      const half: number = Math.max(Math.abs(body.nodes[axis]!), Math.abs(body.nodes[axis + 3]!));
      if (solid.kind !== "terrain") {
        const { position, rotation } = solid.transform;
        const along: boolean = rotation[axes[(axis + 1) % 3]!] === 0 &&
          rotation[axes[(axis + 2) % 3]!] === 0;
        const key: "x" | "y" | "z" = axes[axis]!;
        const width: number = solid.kind === "sphere" ? body.cores![0]!.radius :
          solid.kind === "capsule" || solid.kind === "cylinder"
            ? up(solid.radius + (along && axis !== 1 ? 0 : solid.halfLength))
            : along ? half : [0, 1, 2].reduce((sum, i) =>
              up(sum + Math.max(Math.abs(body.nodes[i]!), Math.abs(body.nodes[i + 3]!))), 0);
        return up(Math.abs(position[key]) + width);
      }
      return up(up(half) + body.spread);
    });
    const largest: number = Math.max(...size);
    const reach: number = body.floor !== null || largest === Infinity
      ? Infinity
      : largest === 0 ? 0 : up(largest * up(Math.sqrt(size.reduce((sum, x) => {
          const scaled: number = up(x / largest);
          return up(sum + up(scaled * scaled));
        }, 0))));
    return [
      {
        id: solid.id,
        source: solid,
        path: [...path, "solids", i],
        body,
        frame: solid.kind === "terrain" ? STILL
          : { position: solid.transform.position, rotation: normalize(solid.transform.rotation) },
        widths: size,
        reach,
      },
    ];
  });
  if (!solids.length)
    tell(new EnvironmentFault([...path, "solids"], `${id} has no solid, so it touches nothing.`));
  if (!kept.length || !read.length) return null;

  // A pace that is rejected by its box needs none of this.
  const paces: (ReturnType<typeof preparePace> | undefined)[] = [];
  let cursor = -1;
  return {
    id,
    solids: read,
    start: kept[0]!.time,
    end: kept.at(-1)!.time,
    stops: kept,
    passed,
    place,
    glance,
    sweep,
    angularSpeed: (time) => paceAt(time)?.angularSpeed ?? 0,
  };

  function up(value: number): number {
    return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
  }

  /** The pace in which a second lies, undefined where it rests before the first stop or after the last. */
  function paceAt(time: number): ReturnType<typeof preparePace> | undefined {
    const index: number = passed(time);
    const from: ITraveller.IStop | undefined = kept[index];
    const to: ITraveller.IStop | undefined = kept[index + 1];
    if (!from || !to) return undefined;
    paces[index] ??= preparePace(from, to);
    return paces[index];
  }

  function sweep(from: number, to: number, out: Float64Array): boolean {
    const pace: ReturnType<typeof preparePace> | undefined = paceAt(from);
    if (!pace) {
      out.fill(0);
      return true;
    }
    if (!pace.vector) return false;
    const share: number = shareOf(pace.from.time, pace.to.time, from, to);
    for (let axis: number = 0; axis < 3; ++axis) out[axis] = share * pace.vector[axis]!;
    return true;
  }

  /** The last stop that is passed, -1 before the first. */
  function passed(time: number): number {
    if (cursor >= 0 && kept[cursor]!.time > time) {
      // A new pair can start anywhere in the track.
      let low = -1;
      let high = cursor;
      while (high - low > 1) {
        const mid = (low + high) >>> 1;
        if (kept[mid]!.time <= time) low = mid;
        else high = mid;
      }
      cursor = low;
    } else while (cursor + 1 < kept.length && kept[cursor +
      1]!.time <= time)
      ++cursor;
    return cursor;
  }

  function place(time: number): IAutoMovieRigidTransform {
    return stand(time, (pace) => pace.place(time));
  }

  function glance(time: number): IAutoMovieRigidTransform {
    return stand(time, (pace, share) => pace.glance(share));
  }

  function stand(
    time: number,
    turned: (pace: ReturnType<typeof preparePace>, share: number) => IAutoMovieQuaternion,
  ): IAutoMovieRigidTransform {
    const { position, rotation, time: begin }: ITraveller.IStop = kept[Math.max(0, passed(time))]!;
    const pace: ReturnType<typeof preparePace> | undefined = paceAt(time);
    if (!pace || time === begin) return { position, rotation };
    const share: number = shareOf(begin, pace.to.time, begin, time);
    const last: IAutoMovieVector3 = pace.to.position;
    return {
      position: {
        x: interpolate(position.x, last.x, share),
        y: interpolate(position.y, last.y, share),
        z: interpolate(position.z, last.z, share),
      },
      rotation: turned(pace, share),
    };
  }

  /** Share of a pace that lies between two of its seconds. */
  function shareOf(begin: number, end: number, from: number, to: number): number {
    const duration: number = end - begin;
    // Opposite ends of the time range can overflow their difference.
    return duration === Infinity
      ? (to / 2 - from / 2) / (end / 2 - begin / 2)
      : (to - from) / duration;
  }

  function interpolate(a: number, b: number, share: number): number {
    const delta: number = b - a;
    // Convex interpolation remains bounded when the displacement overflows.
    return Math.abs(delta) === Infinity ? (1 - share) * a + share * b : a + share * delta;
  }
}
