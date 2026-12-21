import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { prepareHumanDisplay } from "../internal/canonical-body/canonical-body/prepareHumanDisplay";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieGarmentSolver,
  IAutoMovieHumanBindBone,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanParameterRig } from "../internal/model/IHumanParameterRig";
import type { IPrepareHumanParameterRigRequest } from "../internal/model/IPrepareHumanParameterRigRequest";
import type { IPrepareHumanParameterRigResult } from "../internal/model/IPrepareHumanParameterRigResult";
import { decodeHumanParameterRig } from "../internal/model/decodeHumanParameterRig";
import { encodeHumanParameterRig } from "../internal/model/encodeHumanParameterRig";
import type { humanParameterRig } from "../internal/model/humanParameterRig";
import { humanParameterRigAddress } from "../internal/model/humanParameterRigAddress";
import type { IHumanPrunedMesh } from "../internal/skin-charts/IHumanPrunedMesh";
import { installHumanModel } from "../internal/model/installHumanModel";
import { prepareHumanParameterRig } from "../internal/model/prepareHumanParameterRig";
import { projectHumanParameterRigInput } from "../internal/model/projectHumanParameterRigInput";
import { pruneCoveredHumanSkin } from "../internal/model/pruneCoveredHumanSkin";
import { verifyHumanArchive } from "../internal/model/verifyHumanArchive";
import { verifyHumanPreparation } from "../internal/model/verifyHumanPreparation";

/** Human projections installed by the model family in the shared database. */
export namespace AutoMovieHumanModel {
  /** Projected parameter input read by calibrated Human parameter-rig derivation. */
  export type IParameterRigInput = humanParameterRig.IInput;

  /** Calibrated Human skeleton, native bind, resolved measures and observations. */
  export type IParameterRig = IHumanParameterRig;

  /** Request to hydrate or rebuild and store a calibrated Human parameter rig. */
  export type IParameterRigRequest = IPrepareHumanParameterRigRequest;

  /** Result of hydrating or rebuilding a durable digest-keyed Human parameter rig. */
  export type IParameterRigPreparation = IPrepareHumanParameterRigResult;

  /** Project Human parameters strictly to fields read by `human.parameterRig`. */
  export function projectParameterRigInput(
    input: IParameterRigInput,
  ): IParameterRigInput {
    return projectHumanParameterRigInput(input);
  }

  /** Derive the content-addressed storage key for a calibrated parameter rig. */
  export function parameterRigAddress(
    rigInputDigest: string,
    sdkIdentity: string,
    digest: (value: unknown) => string,
  ): string {
    return humanParameterRigAddress(rigInputDigest, sdkIdentity, digest);
  }

  /** Encode a calibrated parameter rig and provenance header into canonical binary bytes. */
  export function encodeParameterRig(
    rig: IParameterRig,
    inputDigest: string,
    sdkIdentity: string,
  ): Uint8Array<ArrayBuffer> {
    return encodeHumanParameterRig(rig, inputDigest, sdkIdentity);
  }

  /** Decode and provenance-verify a stored parameter-rig archive without re-running calibration. */
  export function decodeParameterRig(
    bytes: Uint8Array,
    inputDigest: string,
    sdkIdentity: string,
  ): IParameterRig | null {
    return decodeHumanParameterRig(bytes, inputDigest, sdkIdentity);
  }

  /** Hydrate a calibrated parameter rig from durable compiler storage or rebuild and store it. */
  export function prepareParameterRig(
    request: IParameterRigRequest,
  ): Promise<
    IAutoMovieResult<
      IParameterRigPreparation,
      IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
      null
    >
  > {
    return prepareHumanParameterRig(request);
  }

  /** Atomically prune skin vertices fully covered by opaque garments in lockstep with rig/morph/contact/UVs. */
  export function pruneCoveredSkin(
    mesh: Parameters<typeof pruneCoveredHumanSkin>[0],
    coveredTriangles: Iterable<number>,
    coordinates?: ArrayLike<number>,
  ): IHumanPrunedMesh {
    return pruneCoveredHumanSkin(mesh, coveredTriangles, coordinates);
  }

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
