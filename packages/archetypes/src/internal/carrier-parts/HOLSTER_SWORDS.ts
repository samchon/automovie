import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";

/** The sword to which a scabbard or a sheath is made, by the name of its blade. */
export const HOLSTER_SWORDS: Readonly<
  Record<
    AutoMovieArchetypeHolster.Blade,
    { readonly kind: AutoMovieArchetypeSword.Kind; readonly model?: string }
  >
> = {
  crecy: { kind: "longsword", model: "crecy" },
  regent: { kind: "longsword", model: "regent" },
  knight: { kind: "armingSword", model: "knight" },
  poitiers: { kind: "armingSword", model: "poitiers" },
  sabre: { kind: "sabre" },
  katana: { kind: "katana" },
  rapier: { kind: "rapier" },
  dagger: { kind: "dagger" },
  knife: { kind: "knife" },
};
