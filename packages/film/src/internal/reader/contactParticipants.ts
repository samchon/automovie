import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieEnvironment,
  IAutoMovieFilmView,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { boxEdges } from "../contact-foley/boxEdges";
import type { IShotReader } from "./IShotReader";

/**
 * What the model of each body tells of its sound in a contact: the acoustic class
 * that it states and the edges of its shape, for the subjects of the declared
 * contacts and for further ones.
 *
 * @param touching Bodies of the touches that no shot has to declare.
 */
export function contactParticipants(
  model: IAutoMovieCompilerModel, binding: IBinding, stage: IAutoMovieFilmView["environment"],
  placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>, touching: Iterable<string> = [],
  activeDeclaredIds?: ReadonlySet<string>,
): IShotReader["contacts"] {
  const participants: Map<string, NonNullable<ReturnType<IShotReader["contacts"]["get"]>>> = new Map();
  const declared: readonly string[] = (binding.shot.events ?? []).flatMap(
    ({ id, kind, subjects }) =>
      kind === "contact" &&
      (activeDeclaredIds === undefined || activeDeclaredIds.has(id))
        ? subjects
        : [],
  );
  const subjects = new Set([...declared, ...touching]);
  if (!subjects.size) return participants;
  const models = new Map<string, IBinding["models"][number]["selection"]>();
  for (const item of binding.models)
    if (subjects.has(item.id) && !models.has(item.id)) models.set(item.id, item.selection);
  let placements: Map<string, IAutoMovieEnvironment.IPlacement> | undefined;
  function placementOf(id: string): IAutoMovieEnvironment.IPlacement | undefined {
    if (!placements) {
      placements = new Map();
      for (const item of stage?.placements ?? [])
        if (subjects.has(item.id) && !placements.has(item.id)) placements.set(item.id, item);
    }
    return placements.get(id);
  }
  for (const subject of subjects) {
    const selected: IAutoMovieModelPublication | IBinding["models"][number]["selection"] | undefined =
      models.get(subject) ??
        (placed.get(subject) ?? placementOf(subject))?.model ??
        undefined;
    if (!selected) continue;
    const material: IAutoMovieModelProducts["acoustic"] | null = model.product(
      selected,
      { type: "acoustic" },
    ).value;
    const extent: IAutoMovieModelProducts.IExtent | null = model.product(
      selected,
      { type: "restExtent" },
    ).value;
    participants.set(subject, {
      material: material ?? undefined,
      edges: extent
        ? boxEdges(AutoMovieGeometryVector3.subtract(extent.max, extent.min))
        : undefined,
    });
  }
  return participants;
}
