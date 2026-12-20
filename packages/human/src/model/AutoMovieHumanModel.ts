import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { installHumanModel } from "../internal/model/installHumanModel";
import { verifyHumanArchive } from "../internal/model/verifyHumanArchive";
import { verifyHumanPreparation } from "../internal/model/verifyHumanPreparation";

/** Human projections installed by the model family in the shared database. */
export namespace AutoMovieHumanModel {
  /** Check the neutral construction and its producer revision before reuse. */
  export function verifyPreparation(
    preparation: IAutoMovieModelProducts.ISkinPreparation,
    digest: (input: unknown) => string,
  ): boolean {
    return verifyHumanPreparation(preparation, digest);
  }

  /** Verify a size-admitted archive without allocating the prepared mesh. */
  export function verifyArchive(
    preparation: Pick<IAutoMovieModelProducts.ISkinPreparation, "identity">,
    archive: Uint8Array,
  ): boolean {
    return verifyHumanArchive(preparation, archive);
  }

  export function install(
    registry: IAutoMovieCompilerRegistry,
  ): (request: IAutoMovieCompilerRequest) => Pick<IAutoMovieCompilerModel, "product" | "encodeSkin" | "rings" | "polygonContacts"> {
    return installHumanModel(registry);
  }
}
