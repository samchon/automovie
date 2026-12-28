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
  for (const subject of new Set([...declared, ...touching])) {
    const placement: IAutoMovieEnvironment.IPlacement | undefined =
      placed.get(subject) ??
        stage?.placements.find((item): boolean => item.id === subject);
    const selected: IAutoMovieModelPublication | IBinding["models"][number]["selection"] | undefined =
      binding.models.find((item): boolean => item.id === subject)?.selection ??
        placement?.model ??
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
