import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentSolver,
  IAutoMovieHumanBindBone,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanDisplay } from "../internal/canonical-body/canonical-body/prepareHumanDisplay";
import { HUMAN_PRODUCTS } from "../internal/model/HUMAN_PRODUCTS";
import type { IHumanParameterRig } from "../internal/model/IHumanParameterRig";
import type { IHumanPlacedSite } from "../internal/model/IHumanPlacedSite";
import type { IHumanPolygonContactProfile } from "../internal/model/IHumanPolygonContactProfile";
import type { IHumanPolygonContacts } from "../internal/model/IHumanPolygonContacts";
import type { IHumanRings } from "../internal/model/IHumanRings";
import type { IHumanSites } from "../internal/model/IHumanSites";
import type { IPrepareHumanParameterRigRequest } from "../internal/model/IPrepareHumanParameterRigRequest";
import type { IPrepareHumanParameterRigResult } from "../internal/model/IPrepareHumanParameterRigResult";
import { decodeHumanParameterRig } from "../internal/model/decodeHumanParameterRig";
import { encodeHumanParameterRig } from "../internal/model/encodeHumanParameterRig";
import type { humanParameterRig } from "../internal/model/humanParameterRig";
import { humanParameterRigAddress } from "../internal/model/humanParameterRigAddress";
import { humanPolygonContacts } from "../internal/model/humanPolygonContacts";
import { humanRings } from "../internal/model/humanRings";
import { installHumanModel } from "../internal/model/installHumanModel";
import { prepareHumanParameterRig } from "../internal/model/prepareHumanParameterRig";
import { prepareHumanSites } from "../internal/model/prepareHumanSites";
import { projectHumanParameterRigInput } from "../internal/model/projectHumanParameterRigInput";
import { pruneCoveredHumanSkin } from "../internal/model/pruneCoveredHumanSkin";
import { verifyHumanArchive } from "../internal/model/verifyHumanArchive";
import { verifyHumanPreparation } from "../internal/model/verifyHumanPreparation";
import type { IHumanPrunedMesh } from "../internal/skin-charts/IHumanPrunedMesh";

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

  /** Sections of the polygon figure in the bind frame. */
  export type IRings = IHumanRings;

  /** What decides which parts of the polygon figure can collide. */
  export type IPolygonContactProfile = IHumanPolygonContactProfile;

  /** Contact policy of the parts of a polygon figure. */
  export type IPolygonContacts = IHumanPolygonContacts;

  /** Measured sites of one body, read on its placed bones. */
  export type ISites = IHumanSites;

  /** One site of a body in the world. */
  export type IPlacedSite = IHumanPlacedSite;

  /** Resolve polygon sections from measured bind bones without constructing a skin. */
  export function rings(
    bones: Parameters<typeof humanRings>[0],
  ): ReturnType<typeof humanRings> {
    return humanRings(bones);
  }

  /**
   * Bind the emitted polygon parts to the collision profile once per body.
   *
   * Repeated identifiers and ambiguous carriers are errors. Parts without a
   * carrier can collide with every other part.
   */
  export function polygonContacts(
    profile: IPolygonContactProfile, partIds: readonly string[],
  ): ReturnType<typeof humanPolygonContacts> {
    return humanPolygonContacts(humanPolygonContacts.input(profile, partIds));
  }

  /**
   * Bind ordered surface frames of a body once.
   *
   * The reader keeps its measurements across edits and after the session closes.
   *
   * @param model The session's model service, which measures each site.
   */
  export function prepareSites(
    model: Pick<IAutoMovieCompilerModel, "product">,
    source: IAutoMovieCompilerModel.IInput<"human">,
    sites: readonly IAutoMovieCompilerModel.IHumanoidSite["site"][],
  ): IAutoMovieResult<ISites, IAutoMovieCompilerFinding, null> {
    return prepareHumanSites(sites, (site) =>
      model.product(source, { type: "humanoidSite", site }),
    );
  }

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
    return prepareHumanDisplay(
      humanoid,
      bind,
      (bone) => AutoMovieGeometryBoneIndex[bone],
    );
  }

  /**
   * Calculate persons, their skins and what they wear for the model service.
   *
   * @param solver Lays cloth that has no closed form. Absent, only stated fits are laid.
   */
  export function provider(
    solver?: IAutoMovieGarmentSolver,
  ): IAutoMovieCompilerModelProvider {
    return {
      products: {
        human: [...HUMAN_PRODUCTS, "solids"],
        skin: HUMAN_PRODUCTS,
        dressing: HUMAN_PRODUCTS,
      },
      archives: ["skin"],
      install: (registry) => installHumanModel(registry, solver),
    };
  }
}
