import { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";

import type { AutoMovieArchetypeStageBayonet } from "../../weapons/AutoMovieArchetypeStageBayonet";

export function REFERENCEStageBayonetArchetype(): Readonly<AutoMovieArchetypeStageBayonet.IParams> {
  return {
    gun: AutoMovieArchetypeLongGun.create({
      kind: "musket",
      id: "bayonet-reference-musket",
    }),
  };
}
