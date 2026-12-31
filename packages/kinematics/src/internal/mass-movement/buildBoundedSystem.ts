import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { IBoundedValues } from "./IBoundedValues";
import { writeBoundedSystem } from "./writeBoundedSystem";

/**
 * Assemble the scaled bounded-contact linear system for feasibility (`farthest === null`),
 * unboxed free-place projection (`farthest === Infinity`), or boxed directional search
 * (`farthest` finite).
 *
 * Contacts that satisfy `isScalarNormalContact` allocate one signed normal magnitude unknown
 * per corner (`f = fn * normal`) instead of three Cartesian force unknowns and two tangent
 * zero equalities, while sliding, frictional, normal-free, and infinite-pull contacts keep
 * their full 3D force unknowns and laws.
 */
export function buildBoundedSystem(
  question: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: IAutoMovieVector3,
  length: number,
  farthest: number | null,
): IBoundedSystem | null {
  const rows: number[] = [];
  const columns: number[] = [];
  const values: number[] = [];
  const system: IBoundedValues | null = writeBoundedSystem(
    question,
    about,
    length,
    farthest,
    values,
    { rows, columns },
  );
  return system && {
    ...system,
    entryRows: Int32Array.from(rows),
    entryCols: Int32Array.from(columns),
    entryVals: Float64Array.from(values),
    entryCount: values.length,
  };
}
