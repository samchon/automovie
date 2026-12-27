import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import { EnvironmentFault } from "../environment-runtime/EnvironmentFault";
import { vectorOfTurn } from "../rotation-vector/vectorOfTurn";
import { inverse, multiply, normalize } from "../rotation/quaternion";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { scale, subtract } from "../vectors/vector3";
import type { ITraveller } from "./ITraveller";
import { arcRotation } from "./arcRotation";

const REST: ITraveller.IPace = {
  until: Infinity,
  velocity: { x: 0, y: 0, z: 0 },
  turn: 0,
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
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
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
        widths: size,
        reach,
      },
    ];
  });
  if (!solids.length)
    tell(new EnvironmentFault([...path, "solids"], `${id} has no solid, so it touches nothing.`));
  if (!kept.length || !read.length) return null;

  // A rejected pace and a translating sphere need no rotation vector.
  const turns: (Float64Array | undefined)[] = [];
  let cursor = -1;
  return {
    id,
    solids: read,
    start: kept[0]!.time,
    end: kept.at(-1)!.time,
    stops: kept,
    passed,
    place,
    pace,
    angularSpeed,
  };

  function up(value: number): number {
    return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
  }

  function turnAt(index: number): Float64Array {
    const known: Float64Array | undefined = turns[index];
    if (known) return known;
    const from: ITraveller.IStop = kept[index]!;
    const to: ITraveller.IStop = kept[index + 1]!;
    const turn: Float64Array = new Float64Array(3);
    const axes = ["x", "y", "z", "w"] as const;
    if (!axes.every((key) => from.rotation[key] === to.rotation[key]) &&
        !axes.every((key) => from.rotation[key] === -to.rotation[key])) {
      const { x, y, z, w } = multiply(inverse(from.rotation), to.rotation);
      vectorOfTurn(x, y, z, w, turn, 0);
    }
    turns[index] = turn;
    return turn;
  }

  function angularSpeed(time: number): number {
    const index: number = passed(time);
    const from: ITraveller.IStop | undefined = kept[index];
    const to: ITraveller.IStop | undefined = kept[index + 1];
    if (!from || !to) return 0;
    // The shorter rotation is 4 asin(chord/2) <= pi * chord.
    // Both stored quaternion norms exceed 1/2, so projecting to the
    // unit sphere increases their distance by at most two. Bound the
    // chord before any rounded Hamilton products can cancel a turn.
    let same: number = 0;
    let opposite: number = 0;
    for (const key of ["x", "y", "z", "w"] as const) {
      const a: number = from.rotation[key];
      const b: number = to.rotation[key];
      if (a !== b) same = up(same + up(Math.abs(a - b)));
      if (a !== -b) opposite = up(opposite + up(Math.abs(a + b)));
    }
    const chord: number = Math.min(same, opposite);
    if (chord === 0) return 0;
    const angle: number = Math.min(up(Math.PI), 8 * chord);
    const seconds: number = to.time - from.time;
    const duration: number = seconds === Infinity ? Number.MAX_VALUE : adjacentFloat64(seconds, false);
    return duration > 0 ? up(angle / duration) : Infinity;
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
    const k: number = Math.max(0, passed(time));
    const from = kept[k]!;
    const to = kept[k + 1];
    if (!to || time <= from.time)
      return { position: from.position, rotation: from.rotation };
    const duration: number = to.time - from.time;
    // Opposite ends of the time range can overflow their difference.
    const share: number = duration === Infinity
      ? (time / 2 - from.time / 2) / (to.time / 2 - from.time / 2)
      : (time - from.time) / duration;
    return {
      position: {
        x: interpolate(from.position.x, to.position.x, share),
        y: interpolate(from.position.y, to.position.y, share),
        z: interpolate(from.position.z, to.position.z, share),
      },
      rotation: angularSpeed(time) === 0 ? from.rotation : arcRotation(from, to, time),
    };
  }

  function interpolate(a: number, b: number, share: number): number {
    const delta: number = b - a;
    // Convex interpolation remains bounded when the displacement overflows.
    return Math.abs(delta) === Infinity ? (1 - share) * a + share * b : a + share * delta;
  }

  function pace(time: number): ITraveller.IPace {
    const k: number = passed(time);
    const to = kept[k + 1];
    if (!to) return REST;
    const from = kept[k];
    if (!from) return { ...REST, until: to.time };
    const seconds: number = to.time - from.time;
    const [x, y, z] = turnAt(k);
    return {
      until: to.time,
      velocity: scale(subtract(to.position, from.position), 1 / seconds),
      turn: Math.sqrt(x! * x! + y! * y! + z! * z!) / seconds,
    };
  }
}
