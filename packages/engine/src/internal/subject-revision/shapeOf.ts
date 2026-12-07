import {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieSubjectDescription,
} from "@automovie/interface";

import type { IRevision } from "./IRevision";

export function shapeOf(
  revision: IRevision,
  description: IAutoMovieSubjectDescription,
): unknown {
  if (description.kind === "prototype")
    return revision.models.get(description.model!);
  if (description.kind === "part")
    return revision.partOf(description.model!, description.id);
  if (description.kind === "element")
    return {
      semanticKind: description.semanticKind,
      model: description.model,
      materials: description.materials,
      members: description.members,
    };
  if (description.kind === "instance-set") {
    const set: IAutoMovieCompiledInstanceSet = revision.sets.get(
      description.id,
    )!;
    return {
      count: set.count,
      model: set.model,
      prototypes: set.prototypes,
      layout: set.layout,
      route: set.route,
      seed: set.seed,
      variation: set.variation,
    };
  }
  // A building unit's shape is the unit record: which element hierarchy covers
  // it and which space tree indexes it. Its extent is not read here, because
  // the elements it is measured over report their own movement; a unit would
  // otherwise be reshaped every time one wall it owns moved a millimetre.
  return revision.records.get(description.id);
}
