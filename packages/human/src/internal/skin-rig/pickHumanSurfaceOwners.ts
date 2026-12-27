import { HUMAN_SURFACE_PARTS } from "./HUMAN_SURFACE_PARTS";
import type { IHumanSurfacePart } from "./IHumanSurfacePart";

/** Owners of all parts of a skin that a reader accepts, on both sides. */
export function pickHumanSurfaceOwners(
  accepts: (part: IHumanSurfacePart) => boolean,
): ReadonlySet<string> {
  return new Set(
    Object.values(HUMAN_SURFACE_PARTS).filter(accepts).flatMap(
      ({ owners }) => owners,
    ),
  );
}
