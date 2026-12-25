import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";

/**
 * Estimated build of a curtain whose author states none: the spacings between
 * the rings of one side, as many as between the eyelets of its cloth, and the
 * rod's fittings over its diameter.
 */
export const CURTAIN_BUILD: Readonly<{
  spacings: number;
  fittings: Readonly<AutoMovieArchetypeWindowCovering.ICurtainFittings>;
}> = {
  spacings: 10,
  fittings: { ring: 1, tube: 0.1, finial: 0.9, bracket: 0.35 },
};
