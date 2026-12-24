import type {
  IAutoMovieEnvironment,
  IAutoMovieFilmView,
  IAutoMovieResolvedCoordinate,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStagedFeature } from "../staged/IStagedFeature";
import type { IStagedScene } from "../staged/IStagedScene";
import { linkFrame } from "../staged/linkFrame";
import { stagedBody } from "../staged/stagedBody";
import { stagedFeature } from "../staged/stagedFeature";
import type { IFactReader } from "./IFactReader";

/**
 * Measure facts in a sample of a staging.
 *
 * A joint is one of the rig, whatever the body is, and its axis is one of that
 * joint. Its rest value stands in the sample like any other one.
 */
export function stagedFacts(
  scene: Pick<IStagedScene, "motion" | "names" | "placed" | "features">,
  sample: Pick<IAutoMovieStagedSample, "bodies" | "second">,
  environment: IAutoMovieFilmView["environment"],
): IFactReader {
  const { motion, names, features } = scene;
  return {
    point(selector): IAutoMovieVector3 | string {
      if (selector.kind === "point") return selector.position;
      if (selector.kind === "feature") {
        const feature: IStagedFeature | undefined = features.get(selector);
        return (feature && stagedFeature(sample, feature)?.position) ?? absent(selector.frame.performer);
      }
      if (selector.kind !== "node")
        return `A place of the kind "${selector.kind}" cannot be measured.`;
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
