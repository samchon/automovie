import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { IAutoMovieArchetypeSolid } from "../../../primitives/shapes/IAutoMovieArchetypeSolid";
import type { M } from "./M";

/** The matter of one solid, allocated inside a stated total or weighed by density. */
export function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  kg: M | undefined,
  color?: string,
): IAutoMovieArchetypeSolid["matter"] {
  const matter = kg === undefined ? AutoMovieArchetypeMatter.weighed(kind) : AutoMovieArchetypeMatter.shared(kind);
  return color === undefined ? matter : { ...matter, color };
}
