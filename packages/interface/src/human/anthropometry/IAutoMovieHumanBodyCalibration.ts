import type { IAutoMovieLoftChain } from "../../construction/assembly/IAutoMovieLoftChain";
import type { IAutoMovieLoftContract } from "../../construction/assembly/IAutoMovieLoftContract";
import type { IAutoMovieSolidBody } from "../../construction/solid/IAutoMovieSolidBody";
import type { IAutoMovieHumanBranchEvent } from "../construction/IAutoMovieHumanBranchEvent";
import type { IAutoMovieHumanCalibrationBone } from "./IAutoMovieHumanCalibrationBone";
import type { IAutoMovieHumanEyeSeat } from "../face/IAutoMovieHumanEyeSeat";
import type { IAutoMovieHumanHeadAttachmentLandmarks } from "./IAutoMovieHumanHeadAttachmentLandmarks";
import type { IAutoMovieHumanLoftAperture } from "../lofting/IAutoMovieHumanLoftAperture";
import type { IAutoMovieHumanNailWindow } from "../hand/IAutoMovieHumanNailWindow";
import type { IAutoMovieHumanOralAnatomy } from "../face/IAutoMovieHumanOralAnatomy";
import type { IAutoMovieHumanSurfaceAppendage } from "../lofting/IAutoMovieHumanSurfaceAppendage";
import type { IAutoMovieHumanSurfaceMerge } from "../lofting/IAutoMovieHumanSurfaceMerge";
import type { IAutoMovieHumanSurfacePole } from "../lofting/IAutoMovieHumanSurfacePole";
import type { IAutoMovieHumanTrunkLandmarks } from "./IAutoMovieHumanTrunkLandmarks";

/**
 * Shared shape coefficients (theta) of the generated body surface.
 *
 * The chains are principal layers fitted from saved Recovery/Hermite sections
 * of a calibration specimen. They lie in the registered frame: forward +X, up
 * +Y, lateral +Z, millimetres, floor at y = 0. The generator reads this object
 * and the public parameters only; it never reads reference files.
 *
 * ## Chain tree
 *
 * Chains are joined by {@link IAutoMovieHumanBranchEvent}s. At an event, the
 * parent's end section is the contact of several child sections touching at
 * pinch points. A `down` event sits at the parent's bottom with its children
 * below, as at a crotch, an axilla or a finger web. An `up` event sits at the
 * parent's top with its children above, as where an ear rim leaves the head.
 * The parent generates the contact ring once. Each child's adjacent end is the
 * arcs of that ring along the parent's phases, so the chains share those
 * vertices. A chain end with no event closes at an
 * {@link IAutoMovieHumanSurfacePole}.
 *
 * The coefficients reproduce one calibration specimen.
 */
export interface IAutoMovieHumanBodyCalibration {
  /** Achieved stature input of the calibration specimen in mm. */
  stature: number;

  /** All chains of the tree. */
  chains: IAutoMovieLoftChain[];

  /** Branch events, at most one per chain end. */
  events: IAutoMovieHumanBranchEvent[];

  /** Closing points of chain ends without an event. */
  poles: IAutoMovieHumanSurfacePole[];

  /**
   * Anatomical openings cut from the skin by world position, e.g. the eyelid
   * apertures.
   */
  apertures: IAutoMovieHumanLoftAperture[];

  /** Eyeball globes seated behind the eyelid apertures. */
  eyes: IAutoMovieHumanEyeSeat[];

  /**
   * Contracts the body law's pieces broke while building this calibration, each
   * piece degraded to its base (`construction-levels.md`, Totality and
   * diagnostics). The body law creates the list once, and every stage that
   * spreads the calibration records into it where it degrades.
   * The generator carries it into the shape's own diagnostics. A
   * calibration built by hand, as a part viewer's or a test's, may leave it
   * out.
   */
  diagnostics?: IAutoMovieLoftContract.IDiagnostic[];

  /**
   * Chains rooted in a closed loop on another chain's surface, such as an
   * auricle on the head or a limb on the trunk. They share no contact ring.
   * Absent means none.
   */
  appendages?: IAutoMovieHumanSurfaceAppendage[];

  /**
   * Solid merges and diffs drawn by the solid tessellation
   * (`AutoMovieHumanBodySurfaceSolids`). Each is a join's blend, published as a
   * chain between a host chain and a part chain. Every chain a merge names is
   * drawn as a trimmed face, not by events or rings. Absent means none.
   */
  merges?: IAutoMovieHumanSurfaceMerge[];

  /**
   * Solids built as bodies of trimmed faces (`AutoMovieCoreSolidBody`): merges onto
   * merged hosts, whose rails cross faces, published with
   * `AutoMovieCoreSolidBody.publish`. Every face is a chain of `chains` (the blends
   * included) and is drawn by the solid tessellation
   * (`AutoMovieHumanBodySurfaceSolids`), not by events or rings. Absent means
   * none.
   */
  bodies?: IAutoMovieSolidBody.IPublished[];

  /**
   * The bind skeleton the limbs were lofted on, placed before any limb skin by
   * `AutoMovieHumanSkeletonLaw`. Absent on a calibration still being built.
   */
  skeleton?: IAutoMovieHumanCalibrationBone[];

  /**
   * The mouth behind the `mouth` aperture: the lips' contact line, the teeth,
   * the cavity's lining and the tongue, placed by `AutoMovieHumanMouth`. Absent
   * on a calibration whose head has no generated mouth.
   */
  mouth?: IAutoMovieHumanOralAnatomy;

  /**
   * The head's landmarks as its construction solved them, so parts placed on
   * the head (hair, garments) attach through landmarks instead of coordinates.
   * Absent on a calibration whose head is not generated.
   */
  head?: IAutoMovieHumanHeadAttachmentLandmarks;

  /**
   * The trunk's landmarks as its solve placed them, left side. The shoulders'
   * arm arc stands on their glenohumeral centre, so the arm and the skeleton
   * share it instead of reading one off the skin. Absent on a calibration whose
   * trunk is not generated.
   */
  trunk?: IAutoMovieHumanTrunkLandmarks;

  /**
   * The nail plates, one per digit chain. Each is a window of the digit chain's
   * own surface from the plate's root to its free edge, as wide as the plate
   * (`AutoMovieHumanNailPlate`). The skin's nail parts are that window of the
   * chain lifted by the plate's thickness. Absent on a calibration without
   * digits.
   */
  nails?: IAutoMovieHumanNailWindow[];
}
