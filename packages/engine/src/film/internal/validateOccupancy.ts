import {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMoviePropBox,
  IAutoMoviePropRelation,
} from "@automovie/interface";
import type {
  IAutoMoviePassageBlockage,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";
import { AutoMovieEngineProp } from "../AutoMovieEngineProp";
import { boxContains } from "./boxContains";
import type { IStagedProp } from "./IStagedProp";
import { openingFillBounds } from "./openingFillBounds";

/*
 * Containment, opening fit, and passage intrusion for one located prop.
 */
export function validateOccupancy(
  entry: IStagedProp,
  environment: IAutoMovieBuiltEnvironment,
  out: IAutoMovieViolationAppendSink,
  blocked: (bounds: IAutoMoviePropBox) => IAutoMoviePassageBlockage[],
): void {
  const path: string = `$input.props[${entry.index}]`;
  const bounds: IAutoMoviePropBox = entry.occupancy;
  const filled: Set<string> = new Set<string>();
  entry.prop.placement!.relations.forEach(
    (relation: IAutoMoviePropRelation, index: number): void => {
      const rp: string = `${path}.placement.relations[${index}]`;
      const target: IAutoMoviePropRelation["target"] = relation.target;
      if (
        relation.kind === "in-space" &&
        target.kind === "space" &&
        target.environment === environment.id
      ) {
        if (
          !environment.spaces.some(
            (space: IAutoMovieBuiltSpace): boolean => space.id === target.space,
          )
        )
          return;
        if (
          !AutoMovieEngineProp.propSpaceContainsBounds({ environment, space: target.space, bounds })
        )
          out.push(
            "range",
            `${rp}.target.space`,
            `staged occupancy leaves logical space "${target.space}"`,
            target.space,
          );
        return;
      }
      if (relation.kind !== "fill-opening" || target.kind !== "opening") return;
      if (target.environment !== environment.id) return;
      filled.add(target.opening);
      const reveal: IAutoMoviePropBox | null = openingFillBounds(
        environment,
        target.opening,
      );
      if (reveal !== null && !boxContains(reveal, bounds))
        out.push(
          "range",
          `${rp}.target.opening`,
          `staged occupancy does not fit the fill element of opening "${target.opening}"`,
          target.opening,
        );
    },
  );
  for (const blockage of blocked(bounds)) {
    if (blockage.kind === "opening" && filled.has(blockage.id)) continue;
    out.push(
      "range",
      `${path}.placement`,
      `staged occupancy blocks ${blockage.kind} "${blockage.id}"`,
      blockage.id,
    );
  }
}
