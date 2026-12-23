import type { IAutoMovieModelProducts, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IModelRecord } from "../model-runtime/IModelRecord";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { cross } from "../vectors/vector3/cross";
import { distance } from "../vectors/vector3/distance";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import type { IRelationThing } from "./IRelationThing";

/**
 * Bound how far any point of a thing moves for each unit of each coordinate that
 * carries it, metres a metre or metres a degree, whatever the others are at.
 *
 * A turn moves a point by its distance from the axis. Where joints beyond it move
 * the point too, that distance is at most the sum of the lengths between the
 * joints, their slides and the thing's own reach.
 *
 * @reference `computeCoefficients` of
 *   `humanoid-path-planner/hpp-core@bc815168ed` (BSD-2-Clause),
 *   `src/continuous-validation/solid-solid-collision.cc:216-248`.
 */
export function relationSpeeds(record: IModelRecord, thing: IRelationThing): ReadonlyMap<string, readonly number[]> {
  const joints: Map<string, IAutoMovieModelProducts.IJoint> = new Map(record.joints.map((joint) => [joint.id, joint]));
  const speeds: Map<string, readonly number[]> = new Map();
  for (const { joints: chain, points, radius } of thing.bodies) {
    const frames: IAutoMovieTransform[] = [];
    for (const id of chain) {
      const { rest } = joints.get(id)!;
      frames.push(frames.length ? compose(frames.at(-1)!, rest) : rest);
    }
    let reach: number = 0;
    for (let k: number = chain.length - 1; k >= 0; --k) {
      const { axes } = joints.get(chain[k]!)!;
      const { translation: origin, rotation } = frames[k]!;
      const last: boolean = k === chain.length - 1;
      reach = last ? Math.max(...points.map((point) => distance(point, origin))) + radius
        : reach + distance(origin, frames[k + 1]!.translation);
      for (const { unit, range } of axes) if (unit === "m") reach += Math.max(...range!.map(Math.abs));
      const own: readonly number[] = axes.map(({ unit, direction }) => {
        if (unit === "m") return 1;
        const line: IAutoMovieVector3 = rotateVector(rotation, direction);
        const arm: number = last && axes.length === 1
          ? Math.max(...points.map((point) => length(cross(line, subtract(point, origin))))) + radius : reach;
        return arm * (Math.PI / 180);
      });
      const before: readonly number[] | undefined = speeds.get(chain[k]!);
      speeds.set(chain[k]!, before ? own.map((speed, i) => Math.max(speed, before[i]!)) : own);
    }
  }
  return speeds;
}
