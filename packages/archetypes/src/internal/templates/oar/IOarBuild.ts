import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

export interface IOarBuild {
  readonly material: AutoMovieArchetypeMatter.Kind;
  readonly lockClosed: boolean;
}
