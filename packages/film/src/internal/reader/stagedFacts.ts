import type {
  IAutoMovieEnvironment,
  IAutoMovieFilmView,
  IAutoMovieResolvedCoordinate,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICameraSample } from "../camera/ICameraSample";
import type { IStagedScene } from "../staged/IStagedScene";
import { linkFrame } from "../staged/linkFrame";
import { namedBodies } from "../staged/namedBodies";
import { stagedBody } from "../staged/stagedBody";
import type { IFactReader } from "./IFactReader";

/**
 * Measure facts in a sample of a staging.
 *
 * A joint is one of the rig, whatever the body is, and its axis is one of that
 * joint. Its rest value stands in the sample like any other one.
 */
export function stagedFacts(
  scene: Pick<IStagedScene, "motion" | "names" | "placed" | "follow">,
  sample: Pick<IAutoMovieStagedSample, "bodies" | "second" | "side">,
  environment: IAutoMovieFilmView["environment"],
): IFactReader {
  const { motion, names } = scene;
  const followed: ICameraSample = scene.follow(sample.second, sample.side);
  return {
    point(selector): IAutoMovieVector3 | string {
      if (selector.kind === "point") return selector.position;
      if (selector.kind === "feature") {
        const gone: string | undefined = [...namedBodies(selector.frame)].find((
          id,
        ): boolean => {
          const number: number | undefined = names.bodies.get(id);
          return number !== undefined &&
            sample.bodies[number]!.type !== "present";
        });
        return followed.place(selector) ??
          (gone === undefined ? `The named frame has no place at ${sample.second} s.` : absent(gone));
      }
      const body: number | null = stagedBody(scene, selector.id);
      if (body !== null) {
        const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
        return state.type === "present" ? linkFrame(state, 0).position : absent(selector.id);
      }
      const still: IAutoMovieEnvironment.IPlacement | undefined =
        environment?.placements.find(({ id }): boolean => id === selector.id);
      return still?.frame.position ?? `"${selector.id}" is neither a body of the staging nor a placement of the environment.`;
    },
    angle({ actor, bone, axis }): number | string {
      const body: number | null = stagedBody(scene, actor);
      if (body === null) return `"${actor}" is no body of the staging.`;
      const known: readonly IAutoMovieResolvedCoordinate[] = motion.bodies[body]!.rig.coordinates;
      const turns: readonly number[] = (names.coordinates[body]!.get(bone) ?? []).filter((
        n,
      ): boolean => known[n]!.unit === "deg");
      const found: number | undefined = turns.find((n): boolean => known[n]!.axis === axis);
      if (found === undefined) return `"${actor}" has no axis "${axis}" of a joint "${bone}" that turns.${
        turns.length ? ` It has ${turns.map((n): string | null => known[n]!.axis).join(", ")}.` : ""}`;
      const state: IAutoMovieStagedSampleBody = sample.bodies[body]!;
      return state.type === "present" ? state.values[found]! : absent(actor);
    },
  };
  function absent(id: string): string {
    return `"${id}" does not exist at ${sample.second} s.`;
  }
}
