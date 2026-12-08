import type { AutoMovieArchetypeStageBayonet } from "../../weapons/AutoMovieArchetypeStageBayonet";
import { createLongGunArchetype } from "../stage-mechanisms/createLongGunArchetype";

/** A gallery reference fitted to the default musket. */
export function galleryStageBayonetParams(): Readonly<AutoMovieArchetypeStageBayonet.IParams> {
  return {
    gun: createLongGunArchetype({
      kind: "musket",
      id: "bayonet-reference-musket",
    }),
  };
}
