import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieHumanUnderwear,
  IAutoMovieResult,
} from "@automovie/interface";

import type { GarmentWitnessFailure } from "../internal/garment-coverage/GarmentWitnessFailure";
import type { IGarmentCoverageReport } from "../internal/garment-coverage/IGarmentCoverageReport";
import type { IGarmentInterval } from "../internal/garment-coverage/IGarmentInterval";
import type { IGarmentOpening } from "../internal/garment-coverage/IGarmentOpening";
import type { IGarmentRegionReport } from "../internal/garment-coverage/IGarmentRegionReport";
import type { IGarmentShellReport } from "../internal/garment-coverage/IGarmentShellReport";
import type { IGarmentWitness } from "../internal/garment-coverage/IGarmentWitness";
import type { IGarmentWitnessReport } from "../internal/garment-coverage/IGarmentWitnessReport";
import { prepareGarmentCoverage } from "../internal/garment-coverage/prepareGarmentCoverage";
import { prepareUnderwearCoverage } from "../internal/garment-coverage/prepareUnderwearCoverage";
import type { IUnderwearFit } from "../internal/underwear/IUnderwearFit";
import type { IUnderwearShell } from "../internal/underwear/IUnderwearShell";
import { garmentWeb } from "../internal/underwear/garmentWeb";
import { offsetUnderwear } from "../internal/underwear/offsetUnderwear";
import { prepareUnderwear } from "../internal/underwear/prepareUnderwear";
import { prepareUnderwearPose } from "../internal/underwear/prepareUnderwearPose";

/** Stretch garments attached to a neutral skin by vertex and edge anchors. */
export namespace AutoMovieArchetypeUnderwear {
  export interface IPresentation {
    /** Generation covering skin, topology, pose and clothing. */
    readonly revision: string;
    /** Current generation, checked before fitting and again before returning. */
    readonly current: () => string;
    readonly wearer: IAutoMovieGarmentWearer;
    /** Final skin in the same source order, after corrective deformation. */
    readonly positions: ArrayLike<number>;
    readonly underwear?: IAutoMovieHumanUnderwear;
  }

  export interface ILayer {
    readonly name: string;
    readonly positions: Float32Array;
    readonly indices: readonly number[];
    readonly colors: readonly number[];
  }

  export interface IVerified {
    readonly revision: string;
    readonly layers: readonly ILayer[];
    readonly report: ICoverageReport;
  }

  /**
   * Check one detailed public pose. Missing appearance uses opaque sports
   * layers. Explicit omissions fail. Retain only the returned draw buffers,
   * render them opaquely and discard them whenever the revision changes.
   * This operation neither changes saved parameters nor certifies motion.
   */
  export function verifyPresentation(
    input: IPresentation,
  ): IAutoMovieResult<IVerified, IAutoMovieGeometryError, null> {
    return garmentWeb(input);
  }

  /** One indexed garment with its own positions, linear colours and skin binding. */
  export type IShell = IUnderwearShell;

  /** Initial garments and cut-edge bindings for repeated poses. */
  export type IFit = IUnderwearFit;

  /** Reusable fitted layers with caller-owned Float32 draw buffers. */
  export interface IPose {
    readonly shells: readonly IShell[];
    /** Keep every layer hidden until the report succeeds for these exact buffers. */
    readonly update: (
      skin: ArrayLike<number>,
      layers: readonly Float32Array[],
    ) => ICoverageReport;
  }

  /**
   * Bind kinematic coverage checks to a single wearer generation.
   * Supply posed skin after all deformations. Allocate a separate draw buffer
   * for each shell. The check covers only this pose and the sampled regions.
   * Rebind on a topology change. Invalid geometry or buffer layouts throw.
   */
  export function preparePose(
    wearer: IAutoMovieGarmentWearer,
    choices: IAutoMovieHumanUnderwear,
  ): IPose {
    return prepareUnderwearPose(wearer, choices);
  }

  /** Geometry findings for all required regions and all supplied layers in one pose. */
  export type ICoverageReport = IGarmentCoverageReport;

  /** Binding, winding and clearance findings for one layer. */
  export type IShellReport = IGarmentShellReport;

  /** Required and covered area, gaps and visibility samples for one region. */
  export type IRegionReport = IGarmentRegionReport;

  /** A shell edge entering the interior of a required region. */
  export type IOpening = IGarmentOpening;

  /** Closed range of measured distances in metres. */
  export type IInterval = IGarmentInterval;

  /** Outward samples, their spacing and the failures they reveal. */
  export type IWitnessReport = IGarmentWitnessReport;

  /** One failed sample at a skin triangle centroid. */
  export type IWitness = IGarmentWitness;

  /** How the nearest surfaces failed a sample. */
  export type WitnessFailure = GarmentWitnessFailure;

  /**
   * Measure a single pose of the prepared topology, in model metres.
   *
   * @param skin Current skin XYZ triples in the original wearer order.
   * @param layers Current offset XYZ triples, one buffer per prepared shell
   *   in the same order, after all pose and corrective deformation.
   * @returns Geometric coverage evidence for this pose. A false success
   *   flag means the requested coverage was not established.
   * @throws Error for a different skin length, nonfinite skin coordinates,
   *   separated copies of a declared seam or a different layer count.
   */
  export type CheckCoverage = (
    skin: ArrayLike<number>,
    layers: readonly ArrayLike<number>[],
  ) => ICoverageReport;

  /**
   * Bind chest and pelvis checks to one neutral wearer and shell topology.
   *
   * Both regions are required even if a garment was omitted. The check
   * tests panel attachment, openings, clearance and outward visibility at
   * sampled triangle centroids. Samples cannot establish opacity, coverage
   * between poses or visibility along unsampled rays.
   *
   * @param wearer Neutral mesh and joint centres used to define the regions.
   * @param choices Garments required for the chest and pelvis.
   * @param shells Actual layer triangles and skin anchors in drawing order.
   * @returns A reusable pose check. Prepare again after changing topology,
   *   anchors, landmarks, accepted skin regions or garment choices.
   * @throws Error for malformed wearer geometry, seams or landmarks.
   */
  export function prepareCoverage(
    wearer: IAutoMovieGarmentWearer,
    choices: IAutoMovieHumanUnderwear,
    shells: readonly IShell[],
  ): CheckCoverage {
    return prepareGarmentCoverage(
      wearer,
      shells,
      prepareUnderwearCoverage(wearer, choices),
    );
  }

  /**
   * Cut the requested layers in the neutral frame with a 2 mm anchor offset.
   *
   * @param wearer Indexed surface and joint landmarks in model metres.
   * @param choices Lower and upper cuts and their shared sRGB colour.
   * @returns Lower then upper garment, omitting each unrequested layer.
   * @throws Error on invalid input or an empty requested region.
   */
  export function prepare(
    wearer: IAutoMovieGarmentWearer,
    choices: IAutoMovieHumanUnderwear,
  ): IShell[] {
    return prepareUnderwear(wearer, choices).shells;
  }

  /**
   * Cut garments and bind edge normals to all incident skin faces,
   * including those beyond each cut. Reuse this fit for repeated poses. Its
   * offset limits each displacement as {@link offset} does, and each update
   * searches the whole layer for contact.
   *
   * @param wearer Neutral wearer with the same topology as the posed skin.
   * @param choices Lower and upper cuts and their shared sRGB colour.
   * @returns The same neutral shells as {@link prepare} and a posed offset
   *   operation using their prepared skin bindings.
   * @throws Error on invalid input or an empty requested region.
   */
  export function prepareFit(
    wearer: IAutoMovieGarmentWearer,
    choices: IAutoMovieHumanUnderwear,
  ): IFit {
    return prepareUnderwear(wearer, choices);
  }

  /**
   * Displace each vertex by up to 2 mm from the shell alone. Prefer
   * {@link prepareFit} when the posed skin is available at cut edges.
   * Directions start at the area-weighted normals and turn toward one another
   * across compressed edges. A displacement shortens where a triangle would
   * turn over or the layer would meet itself between facing skin walls, but
   * stays at least 0.5 mm above the plane of every triangle around the vertex
   * that its course can clear. Check the resulting clearance with
   * prepareCoverage.
   *
   * @param shell First replace all positions with the current unoffset skin
   *   points interpolated from sources to partners by blends. Calling twice
   *   without updating the positions would apply clearance twice.
   * @param scratch Optional reusable normal storage, at least as many entries
   *   as the position array. The operation overwrites the used prefix.
   * @throws Error for insufficient storage or nonfinite geometry.
   */
  export function offset(shell: IShell, scratch?: Float64Array): void {
    offsetUnderwear(shell, scratch);
  }
}
