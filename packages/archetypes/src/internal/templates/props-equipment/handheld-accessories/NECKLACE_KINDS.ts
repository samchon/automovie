import type { AutoMovieArchetypeNecklace } from "../../../../templates/props/AutoMovieArchetypeNecklace";
import { kindsOf } from "../authored-measures/kindsOf";

export const NECKLACE_KINDS: readonly AutoMovieArchetypeNecklace.Kind[] = kindsOf<AutoMovieArchetypeNecklace.Kind>({
  chain: true,
  ribbon: true,
});
