import type { IAutoMovieGeometryPartSpaceCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePartSpace,
  IAutoMovieStagingBody,
  IAutoMovieTransform,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import { rigidFrame } from "../../rig-reading/rigidFrame";
import { resolveOccurrencePathForReplacement } from "./resolveOccurrencePathForReplacement";

/**
 * Let bodies begin where the placed parts and the opening models stand that they replace.
 *
 * A body with a start of its own keeps it. A path that names nothing in the space, and a second
 * body for one path, are told.
 */
export function standForPlacement(
  bodies: readonly IAutoMovieStagingBody[],
  { occurrences, openings }: IAutoMovieGeometryPartSpaceCompiled,
  errors: IAutoMovieCompilerFinding[],
  space?: IAutoMoviePartSpace,
): readonly IAutoMovieStagingBody[] {
  const frames: ReadonlyMap<string, IAutoMovieTransform> = new Map([
    ...occurrences.map(({ path, worldFrame }) => [JSON.stringify(path), worldFrame] as const),
    ...openings.map(({ path, modelWorldFrame }) => [JSON.stringify(path), modelWorldFrame] as const),
  ]);
  const taken: Map<string, string> = new Map();
  return bodies.map((body, i) => {
    if (body.replaces === undefined) return body;
    const { path, iterations } = body.replaces;
    const resolvedPath =
      iterations.length > 0 && space !== undefined
        ? resolveOccurrencePathForReplacement(body.replaces, space)
        : path;
    const expandedRepeat: boolean =
      iterations.length > 0 && resolvedPath.length > path.length;
    const key: string = JSON.stringify(resolvedPath);
    const name: string = resolvedPath.join("/");
    const sources = body.location ? [body.location] : [];
    const at: readonly (string | number)[] = ["bodies", i, "replaces", "path"];
    const frame: IAutoMovieTransform | undefined =
      iterations.length === 0 || expandedRepeat ? frames.get(key) : undefined;
    if (frame === undefined) {
      errors.push({
        ...finding(
          "reference",
          at,
          sources,
          name,
          "The path of a placed part or of an installed opening, without iterations",
          `The body "${body.id}" stands for "${name}", which the space does not place.`,
          "Name the spaces around the thing and then the thing.",
        ),
        feasible: {
          kind: "alternatives",
          values: [...occurrences, ...openings].map((one) => one.path.join("/")),
        },
      });
      return body;
    }
    const other: string | undefined = taken.get(key);
    if (other !== undefined)
      errors.push(
        finding(
          "conflict",
          at,
          sources,
          name,
          "One body for each placed thing",
          `The bodies "${other}" and "${body.id}" both stand for "${name}".`,
          "Let one of them stand for it.",
        ),
      );
    taken.set(key, body.id);
    return body.start === undefined
      ? { ...body, start: { in: { type: "world" }, place: rigidFrame(frame) } }
      : body;
  });
}
