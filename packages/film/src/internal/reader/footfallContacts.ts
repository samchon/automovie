import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieAcousticMaterial,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentGround,
  IAutoMovieFilmView,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionSoundEvent,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { CONTACT_MODES } from "../contact-foley/CONTACT_MODES";
import type { IShotReader } from "./IShotReader";

// Use the same explicit unclassified-ground and shoe defaults as
// prepareDeriveProductionSoundFootfall. Never infer a step from a stance.
// @todo Both bodies stand at 0.3 m. Once the engine publishes one stream of
// contacts for all bodies, with the patch, normal speed and impulse of each, this
// function goes and a step is read like any other contact.
export function footfallContacts(
  request: IAutoMovieCompilerRequest, binding: IBinding, reader: IAutoMoviePerformanceReader,
  stage: IAutoMovieFilmView["environment"], draws: IAutoMovieFilmView["draws"],
  placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>,
): IShotReader.IPerformed["footfalls"] {
  const contacts: Map<string, IAutoMovieProductionSoundEvent.IContact> = new Map();
  const footwear: Map<string, AutoMovieAcousticMaterial> = new Map();
  for (const step of reader.footfalls) {
    const id: string = step.performer;
    if (!footwear.has(id)) {
      const selected: IBinding["models"][number] | undefined = binding.models.find(
        (item): boolean => item.id === id,
      );
      const placement: string = placed.get(id)?.id ?? id;
      const shoe: AutoMovieAcousticMaterial | undefined = selected
        ? request.model.product(selected.selection, { type: "scene" }).value?.footwear
        : draws.find((item): boolean => item.placement === placement)?.model.footwear;
      footwear.set(id, shoe ?? "soft");
    }
    const { x, y, z } = step.point;
    const surfaces: IAutoMovieEnvironmentGround[] = [];
    if (stage) for (const space of stage.spaces) {
      const ground = request.environment.ground({
        environment: stage,
        spaceId: space.id,
        x,
        z,
        below: y,
      });
      if (ground.success && ground.value?.height === y)
        surfaces.push(ground.value);
    }
    if (surfaces.length > 1) continue;
    const surface: IAutoMovieEnvironmentGround | undefined = surfaces[0];
    const sizeMeters: number = CONTACT_MODES.referenceSizeMeters;
    contacts.set(step.id, {
      participants: [
        { subject: id, material: footwear.get(id)!, sizeMeters },
        {
          subject: surface?.surfaceId ?? "ground",
          material: surface?.acoustic ?? "soft",
          sizeMeters,
        },
      ],
      impactSpeed: AutoMovieGeometryVector3.length(step.velocity),
    });
  }
  return contacts;
}
