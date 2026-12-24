import { AutoMovieGeometrySurfaceLineOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { listSolids } from "../motion-measuring/listSolids";

/** A solid of a link as lines are met with it. */
interface ILine {
  /** Number of the link. */
  readonly link: number;

  /** The solid in the axes of the link, or of the world for a ground. */
  readonly body: AutoMovieGeometrySurfaceLineOperations.ISurfaceLineBody;

  /** Whether its axes are those of the world. */
  readonly inWorld: boolean;
}

/** The solids of each rig that a line was laid onto before. A rig never changes. */
const PREPARED: WeakMap<IAutoMovieResolvedRig, readonly ILine[]> = new WeakMap();

/** Every solid of a rig that has a surface. What is wrong with a solid is told where its rig is read. */
export function listLines(rig: IAutoMovieResolvedRig): readonly ILine[] {
  const known: readonly ILine[] | undefined = PREPARED.get(rig);
  if (known !== undefined) return known;
  const lines: readonly ILine[] = listSolids(rig).flatMap(({ solid, link }): readonly ILine[] => {
    const { value: body } = AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine(solid);
    return body === null ? [] : [{ link, body, inWorld: solid.kind === "terrain" }];
  });
  PREPARED.set(rig, lines);
  return lines;
}
