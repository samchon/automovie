import { createLongGunArchetype } from "../stage-mechanisms/createLongGunArchetype";

import type { AutoMovieArchetypeStageBayonet } from "../../weapons/AutoMovieArchetypeStageBayonet";

/** A gallery reference fitted to the default musket. */
export function galleryStageBayonetParams(): Readonly<AutoMovieArchetypeStageBayonet.IParams> {
  return {
    gun: createLongGunArchetype({
      kind: "musket",
      id: "bayonet-reference-musket",
    }),
  };
}
