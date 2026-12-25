import type {
  IAutoMovieModelRelation,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

/** A name after its repeat is expanded. */
export interface IRelationName {
  readonly thing: IAutoMovieModelRelation.Thing;
  /** The repeat it is a copy of, or null. */
  readonly repeat: IAutoMovieModelRepeat | null;
  readonly copy: number;
}
