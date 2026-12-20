import type {
  IAutoMovieCompilerModel, IAutoMovieEnvironment, IAutoMovieFilmView, IAutoMovieModelProducts, IAutoMovieModelPublication,
  IAutoMovieProductionSoundEvent,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";

export function contactParticipants(
  model: IAutoMovieCompilerModel, binding: IBinding, stage: IAutoMovieFilmView["environment"],
  placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>,
): ReadonlyMap<string, IAutoMovieProductionSoundEvent.IContactParticipant> {
  const participants: Map<string, IAutoMovieProductionSoundEvent.IContactParticipant> = new Map();
  for (const event of binding.shot.events ?? []) {
    if (event.kind !== "contact") continue;
    for (const subject of event.subjects) {
      if (participants.has(subject)) continue;
      const placement: IAutoMovieEnvironment.IPlacement | undefined =
        placed.get(subject) ?? stage?.placements.find((item): boolean => item.id === subject);
      const selected: IAutoMovieModelPublication | IBinding["models"][number]["selection"] | undefined =
        binding.models.find((item): boolean => item.id === subject)?.selection ?? placement?.model ?? undefined;
      if (!selected) continue;
      const material: IAutoMovieModelProducts["acoustic"] | null = model.product(selected, { type: "acoustic" }).value;
      const extent: IAutoMovieModelProducts.IExtent | null = model.product(selected, { type: "restExtent" }).value;
      const sizeMeters: number = extent ? Math.max(extent.max.x - extent.min.x,
        extent.max.y - extent.min.y, extent.max.z - extent.min.z) : CONTACT_MODES.referenceSizeMeters;
      participants.set(subject, { subject, material: material ?? "soft", sizeMeters });
    }
  }
  return participants;
}
