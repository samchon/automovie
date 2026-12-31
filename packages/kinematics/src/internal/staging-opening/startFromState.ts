import type {
  IAutoMovieResolvedBody,
  IAutoMovieStagedState,
} from "@automovie/interface";

import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { velocityOfLink } from "../frame-moving/velocityOfLink";

/** Write the state of a body as a start in the world, or `null` when it does not exist then. */
export function startFromState(
  { rig, sample }: Pick<IAutoMovieStagedState["bodies"][number], "rig" | "sample">,
): IAutoMovieResolvedBody.IStart | null {
  if (sample.type !== "present") return null;
  return {
    in: WORLD_FRAME,
    place: frameOfLink(sample.frames, 0),
    values: sample.values,
    rates: sample.rates ?? new Float64Array(rig.coordinates.length),
    velocity: sample.velocities
      ? velocityOfLink(sample.velocities, 0)
      : { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
  };
}
export namespace startFromState {
  /** The start of a body that nothing places: the origin of the world, with every joint at its rest. */
  export function rest(
    { coordinates }: IAutoMovieStagedState["bodies"][number]["rig"],
  ): IAutoMovieResolvedBody.IStart {
    return {
      in: WORLD_FRAME,
      place: WORLD_FRAME.transform,
      values: Float64Array.from(coordinates, ({ rest: value }) => value),
      rates: new Float64Array(coordinates.length),
      velocity: null,
    };
  }
}
