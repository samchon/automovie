import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * Describe a gun the bayonet cannot fit.
 */
export function refuseStageBayonet(gunId: string | undefined): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: "stageBayonet",
    axis: "gun",
    value: gunId,
    feasible: null,
    reason:
      "a socket bayonet needs a separate generated musket with a round barrel",
    fix: "supply the admitted musket display from createLongGun",
  });
}
