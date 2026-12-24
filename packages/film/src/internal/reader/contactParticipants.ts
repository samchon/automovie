import type {
  IAutoMovieCompilerModel,
  IAutoMovieEnvironment,
  IAutoMovieFilmView,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieProductionSoundEvent,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IShotReader } from "./IShotReader";

/**
 * What each body sounds as in a contact: the acoustic class and the size of its
 * model, for the subjects of the declared contacts and for further ones.
 *
 * @param touching Bodies of the touches that no shot has to declare.
 */
export function contactParticipants(
  model: IAutoMovieCompilerModel, binding: IBinding, stage: IAutoMovieFilmView["environment"],
  placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>, touching: Iterable<string> = [],
): IShotReader["contacts"] {
  const participants: Map<string, { participant: IAutoMovieProductionSoundEvent.IContactParticipant; measured: boolean }> = new Map();
  const declared: readonly string[] = (binding.shot.events ?? []).flatMap(
    ({ kind, subjects }) => kind === "contact" ? subjects : [],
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
    const sizeMeters: number = extent
      ? Math.max(
          extent.max.x - extent.min.x,
          extent.max.y - extent.min.y,
          extent.max.z - extent.min.z,
        )
      : CONTACT_MODES.referenceSizeMeters;
    participants.set(subject, {
      participant: { subject, material: material ?? "soft", sizeMeters },
      measured: extent !== null,
    });
  }
  return participants;
}
