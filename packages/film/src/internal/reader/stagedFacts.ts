import type {
  IAutoMovieEnvironment,
  IAutoMovieFilmView,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import type { ICameraSample } from "../camera/ICameraSample";
import type { IStagedScene } from "../staged/IStagedScene";
import { namedBodies } from "../staged/namedBodies";
import { stagedBody } from "../staged/stagedBody";
import type { IFactReader } from "./IFactReader";

/**
 * Measure facts in a sample of a staging.
 *
 * A coordinate is one of the rig, whatever the body is, and a share is the sum of
 * its parts. A rest value stands in the sample like any other one.
 */
export function stagedFacts(
  scene: Pick<IStagedScene, "motion" | "names" | "placed" | "follow" | "timedReplaces">,
  sample: Pick<IAutoMovieStagedSample, "bodies" | "second" | "side">,
  environment: IAutoMovieFilmView["environment"] | (() => IAutoMovieFilmView["environment"]),
): IFactReader {
  const { motion, names } = scene;
  let followed: ICameraSample | undefined;
  return {
    point(selector): IAutoMovieVector3 | string {
      if (selector.kind === "point") return selector.position;
      if (selector.kind === "feature") {
        followed ??= scene.follow(sample.second, sample.side);
        const point = followed.place(selector);
        if (point !== null && point !== undefined) return point;
        const gone: string | undefined = [...namedBodies(selector.frame)].find((
          id,
        ): boolean => {
          const number: number | undefined = names.bodies.get(id);
          return number !== undefined &&
            sample.bodies[number]!.type !== "present";
        });
        return gone === undefined ? `The named frame has no place at ${sample.second} s.` : absent(gone);
      }
      const body: number | null = stagedBody(scene, selector.id);
      const pickup = scene.timedReplaces?.get(selector.id);
      // Before takeover the placement still belongs to its layout. An
      // explicit body id continues to name that body, even while absent.
      const stillRiding = pickup && !names.bodies.has(selector.id) &&
        (sample.side === "left" ? sample.second <= pickup.from : sample.second < pickup.from);
      if (body !== null && !stillRiding) {
        const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
        return state.type === "present"
          ? AutoMovieKinematicsStagedSampling.linkFrame(state, 0).position
          : absent(selector.id);
      }
      const stage = typeof environment === "function" ? environment() : environment;
      const still: IAutoMovieEnvironment.IPlacement | undefined =
        stage?.placements.find(({ id }): boolean => id === selector.id);
      return still?.frame.position ?? `"${selector.id}" is neither a body of the staging nor a placement of the environment.`;
    },
    coordinate({ body: id, of, axis }): IFactReader.IMeasure | string {
      const body: number | null = stagedBody(scene, id);
      if (body === null) return `"${id}" is no body of the staging.`;
      const { rig, coordinates, shares } = motion.bodies[body]!.rig;
      const own: readonly number[] = names.coordinates[body]!.get(of) ?? [];
      const share: number = rig.shares?.findIndex((one): boolean => one.id === of) ?? -1;
      const parts: readonly number[] = share >= 0 && axis === undefined
        ? Array.from(shares[share]!.coordinates)
        : own.filter((n): boolean => axis === undefined ? own.length === 1 : coordinates[n]!.axis === axis);
      if (parts.length === 0) return `"${id}" has no coordinate "${axis === undefined ? of : `${of}/${axis}`}".${
        own.length > 0 ? ` The axes of "${of}" are ${own.map((n): string => coordinates[n]!.axis ?? "none").join(", ")}.` : ""}`;
      const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
      return state.type === "present"
        ? { value: parts.reduce((sum, n): number => sum + state.values[n]!, 0), unit: coordinates[parts[0]!]!.unit }
        : absent(id);
    },
  };
  function absent(id: string): string {
    return `"${id}" does not exist at ${sample.second} s.`;
  }
}
