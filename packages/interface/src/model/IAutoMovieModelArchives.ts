import type { IAutoMovieModelProducts } from "./IAutoMovieModelProducts";

/** Each kind of archive that a model service can write, with what it is written from. */
export interface IAutoMovieModelArchives {
  /** A skin with its skeleton. */
  readonly skin: {
    /** The verified construction inputs. */
    readonly preparation: IAutoMovieModelProducts.ISkinPreparation;

    /** The bytes beside the identity of these inputs. */
    readonly archive: IAutoMovieModelProducts.ISkinArchive;
  };
}
