import { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigSiteOnLoose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import { partPlace } from "./partPlace";
import { weighsAtPlace } from "./weighsAtPlace";

/**
 * Read the parts that lie on limp matter.
 *
 * A part with a solid stays stiff. It weighs at the points that carry it, and these keep as far from
 * other things as half of its least thickness, as a ball of that size at its place would. A part without a solid
 * is a print or a twine: it bends with the matter, and its weight is spread over the whole. So is the
 * weight of a part that has no place.
 *
 * @param pointsAt The points that carry a place of the model.
 * @param readPlace Rest locations shared with the sizing pass of this model.
 */
export function carriedParts(
  source: Pick<IModelSource, "features" | "masses" | "moments" | "solids">,
  parts: readonly string[],
  pointsAt: (
    place: IAutoMovieVector3,
  ) => readonly IAutoMovieRigSiteOnLoose.IPoint[],
  readPlace = partPlace.reader(source),
): ICarriedParts {
  const carries: IAutoMovieRigLooseMatter.ICarried[] = [];
  let spread: number = 0;
  for (const part of parts) {
    const place: IAutoMovieVector3 | null = readPlace(part);
    const solids: readonly IAutoMoviePhysicalShape[] = source.solids[part] ??
      [];
    const mass: number = source.masses[part] ?? 0;
    const stiff: boolean = weighsAtPlace(source, part, place);
    if (!stiff) spread += mass;
    if (place === null) continue;
    const reach: number = Math.max(0, ...solids.map(halfThickness));
    carries.push({
      part,
      points: pointsAt(place),
      ...(stiff ? {} : { bends: true }),
      ...(stiff && mass > 0 ? { mass } : {}),
      ...(stiff && reach > 0 ? { reach } : {}),
    });
  }
  return { carries, spread };
}

/** What lies on limp matter. */
interface ICarriedParts {
  /** The parts with the points that carry them. */
  readonly carries: readonly IAutoMovieRigLooseMatter.ICarried[];

  /** Kilograms that are spread over the matter. */
  readonly spread: number;
}

/** Half of the least thickness of a solid, metres. */
function halfThickness(solid: IAutoMoviePhysicalShape): number {
  return solid.kind === "box" || solid.kind === "hull"
    ? (AutoMovieGeometrySheetMeshOperations.thinnestFace(solid)?.thickness ?? 0) / 2
    : solid.radius;
}
