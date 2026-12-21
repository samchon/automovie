import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { prepareHumanDisplay } from "../internal/canonical-body/canonical-body/prepareHumanDisplay";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieGarmentSolver,
  IAutoMovieModelProducts,
  IAutoMovieHumanBindBone,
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

  /** Project canonical motion slots into the measured polygon bind order. */
  export function prepareDisplay(
    humanoid: IAutoMovieModelProducts.IHumanoid,
    bind: readonly IAutoMovieHumanBindBone[],
  ): ReturnType<typeof prepareHumanDisplay> {
    return prepareHumanDisplay(humanoid, bind, (bone) => AutoMovieGeometryBoneIndex[bone]);
  }

  export function install(
    registry: IAutoMovieCompilerRegistry,
    solver?: IAutoMovieGarmentSolver,
  ): (request: IAutoMovieCompilerRequest) => Pick<IAutoMovieCompilerModel, "product" | "encodeSkin" | "rings" | "polygonContacts" | "prepareSites"> {
    return installHumanModel(registry, solver);
  }
}
