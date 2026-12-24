import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";

/** The parts of each crosswise tool that has a name. */
export const RAKE_FORMS: Readonly<
  Record<AutoMovieArchetypeRake.Kind, AutoMovieArchetypeRake.IForm>
> = {
  rake: { name: "a garden rake", head: "tines" },
  hoe: { name: "a hoe", head: "blade" },
};
