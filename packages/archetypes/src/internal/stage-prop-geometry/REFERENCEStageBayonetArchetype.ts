import { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";

import type { AutoMovieArchetypeStageBayonet } from "../../weapons/AutoMovieArchetypeStageBayonet";

/** A gallery reference fitted to the default musket. */
export function REFERENCEStageBayonetArchetype(): Readonly<AutoMovieArchetypeStageBayonet.IParams> {
  return {
    gun: AutoMovieArchetypeLongGun.create({
      kind: "musket",
      id: "bayonet-reference-musket",
    }),
  };
}
