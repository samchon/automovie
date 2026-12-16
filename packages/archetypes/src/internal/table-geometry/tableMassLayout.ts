import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMoviePrimitiveShape, IAutoMovieVector3 } from "@automovie/interface";

import { primitiveMassArchetype } from "../physical-properties/primitiveMassArchetype";
import { weightOfMass } from "../physical-properties/weightOfMass";
import type { ITableTopFace } from "./ITableTopFace";
import type { ITableMassLayout } from "./ITableMassLayout";
import { emitTableSolids } from "./emitTableSolids";

/** Admit the same local solids as the builder without optical materials, pose or colliders. */
export function tableMassLayout(top: ITableTopFace): ITableMassLayout {
  const names: string[] = [];
  const weights: number[] = [];
  const centres: IAutoMovieVector3[] = [];
  const units: IAutoMovieVector3[] = [];
  const empty: Readonly<Record<string, number>> = {};
  function append(
    id: string,
    shape: IAutoMoviePrimitiveShape,
    centre: IAutoMovieVector3,
    density: number | undefined,
  ): void {
    const local: ReturnType<typeof primitiveMassArchetype> = primitiveMassArchetype(shape);
    if (local === null) throw new Error(`Table part "${id}" has no solid volume`);
    names.push(id);
    weights.push(weightOfMass(
      id, local.volume, density === undefined ? empty : { [id]: density }, empty,
    ));
    centres.push(centre);
    units.push(local.unit);
  }
  emitTableSolids(top, {
    box(id, size, at, options): void {
      append(id, { type: "box", width: size.x, height: size.y, depth: size.z }, at, options?.density);
    },
    rod(id, radius, from, to, options): void {
      const span: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(to, from);
      if (span.x !== 0 || span.z !== 0 || span.y <= 0 || options?.round)
        throw new Error(`Table support "${id}" must be an upright cylinder`);
      append(
        id,
        { type: "cylinder", radius, height: AutoMovieCoreVector3.length(span) },
        AutoMovieCoreVector3.scale(AutoMovieCoreVector3.add(from, to), 0.5),
        options?.density,
      );
    },
  });
  return { names, weights, centres, units };
}
