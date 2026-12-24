import type { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";

/** The head of each named tool. */
export const SLEDGEHAMMER_FORMS: Readonly<
  Record<
    AutoMovieArchetypeSledgehammer.Kind,
    AutoMovieArchetypeSledgehammer.IForm
  >
> = {
  sledgehammer: { name: "a sledgehammer", head: "block" },
  pickaxe: { name: "a pickaxe", head: "pick" },
};
