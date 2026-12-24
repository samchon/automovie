import type {
  IAutoMovieEntity,
  IAutoMovieModelProducts,
  IAutoMovieTransform,
} from "@automovie/interface";

/** An entity from outside whose links are its root and those that a joint moves. */
export interface IFoldedEntity {
  readonly entity: IAutoMovieEntity;

  /** The joints that move, each after the one that carries it. */
  readonly joints: readonly IAutoMovieModelProducts.IJoint[];

  /** Frame of each stated link at rest, in the model. */
  readonly frames: ReadonlyMap<string, IAutoMovieTransform>;

  /** The link of the folded entity that a stated link belongs to. */
  carrier(link: string): string | undefined;
}
