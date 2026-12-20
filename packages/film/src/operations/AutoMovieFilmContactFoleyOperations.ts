import { deriveProductionSoundContact as internalDeriveProductionSoundContact } from "../internal/contact-foley/deriveProductionSoundContact";
import { prepareDeriveProductionSoundFootfall as internalPrepareDeriveProductionSoundFootfall } from "../internal/contact-foley/prepareDeriveProductionSoundFootfall";

/** Shared contact foley operations. */
export namespace AutoMovieFilmContactFoleyOperations {
  export const deriveProductionSoundContact = internalDeriveProductionSoundContact;
  export const prepareDeriveProductionSoundFootfall = internalPrepareDeriveProductionSoundFootfall;
}
