import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsSurfacePreparing } from "../../services/AutoMovieKinematicsSurfacePreparing";
import { listLines } from "./listLines";

/**
 * Give the bodies onto which some frames are laid their solids once, for a caller that places these
 * frames at many seconds. All others stay as they are.
 *
 * @param parts The frames and every frame inside them.
 */
export function holdLines(
  bodies: readonly IBody[],
  parts: readonly IAutoMovieResolvedFrame[],
): readonly IBody[] {
  const under: ReadonlySet<number> = new Set(
    parts.flatMap((part) =>
      (part.type === "derived" && part.rule.type === "projected" ? [...part.bodies] : [])),
  );
  if (under.size === 0) return bodies;
  return bodies.map((body, number): IBody => {
    if (body.lines !== undefined || !under.has(number)) return body;
    const lines: readonly AutoMovieKinematicsSurfacePreparing.ILine[] = listLines(
      body.rig,
    );
    return { ...body, lines: () => lines };
  });
}

type IBody = AutoMovieKinematicsFrameReading.IBody;
