import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EnvironmentFault } from "../environment-runtime/EnvironmentFault";
import { turnOfVector } from "../rotation-vector/turnOfVector";
import { vectorOfTurn } from "../rotation-vector/vectorOfTurn";
import { inverse, multiply, normalize } from "../rotation/quaternion";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { addScaled, scale, subtract } from "../vectors/vector3";
import type { ITraveller } from "./ITraveller";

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
  const kept: { time: number; position: IAutoMovieVector3; rotation: IAutoMovieQuaternion }[] = [];
  for (const [i, { time, place: { position, rotation } }] of stops.entries()) {
    if (kept.length && time <= kept.at(-1)!.time)
      tell(new EnvironmentFault([...path, "stops", i, "time"], `The stop of ${id} is not later than the one before it, so it is left out.`,
        undefined, undefined, time));
    else kept.push({ time, position, rotation: normalize(rotation) });
  }
  if (!kept.length)
    tell(new EnvironmentFault([...path, "stops"], `${id} has no stop, so it stands nowhere.`));
  const read: ITraveller.ISolid[] = solids.flatMap((solid, i) => {
    const { value: body, ...result } = prepareSurfaceGap(solid);
    if (!result.success)
      for (const { reason } of result.errors)
      tell(new EnvironmentFault([...path, "solids", i], reason));
    if (body === null) return [];
    const [x, y, z] = body.centre;
    return [
      {
        id: solid.id,
        body,
        reach: Math.sqrt(x! * x! + y! * y! + z! * z!) + body.reach,
      },
    ];
  });
  if (!solids.length)
    tell(new EnvironmentFault([...path, "solids"], `${id} has no solid, so it touches nothing.`));
  if (!kept.length || !read.length) return null;

  /** The turn from each stop to the next, as an axis times radians. */
  const turns: Float64Array[] = kept.slice(1).map(({ rotation }, i) => {
    const { x, y, z, w } = multiply(inverse(kept[i]!.rotation), rotation);
    const turn: Float64Array = new Float64Array(3);
    vectorOfTurn(x, y, z, w, turn, 0);
    return turn;
  });
  let cursor = -1;
  const part: Float64Array = new Float64Array(4);
  return {
    id,
    solids: read,
    start: kept[0]!.time,
    end: kept.at(-1)!.time,
    place,
    pace,
  };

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
    const share: number = (time - from.time) / (to.time - from.time);
    const [x, y, z] = turns[k]!;
    turnOfVector(share * x!, share * y!, share * z!, part, 0);
    return {
      position: addScaled(
        from.position,
        subtract(to.position, from.position),
        share,
      ),
      rotation: normalize(
        multiply(from.rotation, {
          x: part[0]!,
          y: part[1]!,
          z: part[2]!,
          w: part[3]!,
        }),
      ),
    };
  }

  function pace(time: number): ITraveller.IPace {
    const k: number = passed(time);
    const to = kept[k + 1];
    if (!to) return REST;
    const from = kept[k];
    if (!from) return { ...REST, until: to.time };
    const seconds: number = to.time - from.time;
    const [x, y, z] = turns[k]!;
    return {
      until: to.time,
      velocity: scale(subtract(to.position, from.position), 1 / seconds),
      turn: Math.sqrt(x! * x! + y! * y! + z! * z!) / seconds,
    };
  }
}
