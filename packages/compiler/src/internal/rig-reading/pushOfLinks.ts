import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigFlow,
  IAutoMovieRigLink,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsInfluencePreparing } from "@automovie/physics";

import type { IModelTree } from "./IModelTree";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** The world, which stands still. */
const WORLD: AutoMoviePhysicsInfluencePreparing.IFrameMoving = {
  type: "moves",
  move: {
    place: stand("place", [0, 0, 0]),
    attitude: stand("attitude", [0, 0, 0, 1]),
  },
};

/**
 * Measure how hard a stream pushes the links of a model at rest, by the law that every movement reads.
 *
 * The fluid has no viscosity, so what is found grows with the square of the speed alone.
 *
 * @param out Unit direction in the model from which the stream comes.
 * @param flow What every link states about a stream, or `null` for what the law takes by itself.
 * @returns The push along the stream as an area, square metres: the force over half the density times
 *   the square of the speed.
 */
export function pushOfLinks(
  links: readonly IAutoMovieRigLink[],
  { frames }: Pick<IModelTree, "frames">,
  out: IAutoMovieVector3,
  flow: IAutoMovieRigFlow | null,
): number {
  return links.reduce((
    sum: number,
    { id, solids }: IAutoMovieRigLink,
  ): number => {
    if (solids.length === 0) return sum;
    const from: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(frames.get(id)!.rotation), out);
    const { value } = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [{ mass: 1, centre: ZERO, solids, flow, moves: null }] },
      laws: [{
        // Half of this density times the square of this speed is 1.
        type: "fluid", statement: 0, during: { start: 0, end: 1 }, size: null, on: [0], surface: WORLD, bounded: false,
        density: 2, viscosity: 0, flow: AutoMovieGeometryVector3.scale(from, -1),
      }],
      gravity: ZERO, interval: { start: 0, end: 1 }, tolerance: 1e-9,
    });
    const force: Float64Array = new Float64Array(6);
    value.read(0, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0), force);
    return sum - (force[0]! * from.x + force[1]! * from.y + force[2]! * from.z);
  }, 0);
}

function stand(
  kind: "place" | "attitude",
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
  };
}
