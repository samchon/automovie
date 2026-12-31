import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { Matter } from "./Matter";

export function sharedMatter(kind: AutoMovieArchetypeMatter.Kind, color?: string): Matter {
  return color === undefined
    ? AutoMovieArchetypeMatter.shared(kind)
    : { ...AutoMovieArchetypeMatter.shared(kind), color };
}
