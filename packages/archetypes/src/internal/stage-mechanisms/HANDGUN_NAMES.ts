import type { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";

/** Each frame's model name. */
export const HANDGUN_NAMES: Readonly<
  Record<AutoMovieArchetypeHandgun.Frame, string>
> = {
  fullSize: "full-size handgun",
  compact: "compact handgun",
  revolver: "revolver",
  flintlock: "flintlock pistol",
};
