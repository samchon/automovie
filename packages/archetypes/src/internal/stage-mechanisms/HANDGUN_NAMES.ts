import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/** Each frame's model name. */
export const HANDGUN_NAMES: Readonly<
  Record<AutoMovieArchetypeHandgun.Frame, string>
> = {
  fullSize: "full-size handgun",
  compact: "compact handgun",
  revolver: "revolver",
  flintlock: "flintlock pistol",
};
