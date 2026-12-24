import {
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometrySurfaceLineOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { listSolids } from "../motion-measuring/listSolids";

/** A solid of a link as lines are met with it. */
interface ILine {
  /** Number of the link. */
  readonly link: number;

  /** The solid in the axes of the link, or of the world for a ground. */
  readonly body: AutoMovieGeometrySurfaceLineOperations.ISurfaceLineBody;

  /** Whether its axes are those of the world. */
  readonly inWorld: boolean;

  /** The solid as its rig states it. */
  readonly solid: IAutoMovieRigSolid;

  /** The solid as distances from it are read, in the same axes, or `null` when nothing of it is a surface. It is prepared when it is asked for. */
  readonly gap: () => AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null;
}

/** The solids of each rig that a line was laid onto before. A rig never changes. */
const PREPARED: WeakMap<IAutoMovieResolvedRig, readonly ILine[]> = new WeakMap();

/** Every solid of a rig that has a surface. What is wrong with a solid is told where its rig is read. */
export function listLines(rig: IAutoMovieResolvedRig): readonly ILine[] {
  const known: readonly ILine[] | undefined = PREPARED.get(rig);
  if (known !== undefined) return known;
  const lines: readonly ILine[] = listSolids(rig).flatMap((
    { solid, link },
  ): readonly ILine[] => {
    const { value: body } = AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine(solid);
    let near: ReturnType<ILine["gap"]> | undefined;
    const gap: ILine["gap"] = () => {
      if (near === undefined)
        near = AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(solid).value;
      return near;
    };
    return body === null ? [] : [{ link, body, inWorld: solid.kind === "terrain", solid, gap }];
  });
  PREPARED.set(rig, lines);
  return lines;
}
