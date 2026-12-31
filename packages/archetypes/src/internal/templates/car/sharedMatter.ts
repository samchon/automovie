import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { Matter } from "./Matter";

export function sharedMatter(kind: AutoMovieArchetypeMatter.Kind, color: string, extra?: Partial<Matter>): Matter {
  return { ...AutoMovieArchetypeMatter.shared(kind), color, ...extra };
}
