import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanFace,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPair,
  IAutoMovieHumanSkinPreparationStage,
} from "@automovie/interface";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import type { IHumanFaceStations } from "../face-motion/IHumanFaceStations";
import type { IHumanWorkDivision } from "../self-contact/IHumanWorkDivision";
import type { IHumanEyeGlobe } from "../skin-appearance/IHumanEyeGlobe";
import type { IHumanJawLimits } from "./IHumanJawLimits";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { IHumanStageKeeper } from "./IHumanStageKeeper";

/** Inputs when preparing a realistic Human skin for posing. */
export interface IPrepareHumanSkinOptions {
  /**
   * Complete left eye, limb and digit frames, keyed like the right side.
   * Use world millimetres with +X forward, +Y up and +Z anatomical right.
   * Omission reflects the right side across the midsagittal plane.
   */
  leftFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

  /** Revision key identifying the shape input (default `"default"`). */
  revision?: string;

  /** Skeleton id published in `skeleton.id` (default `"human-realistic"`). */
  skeletonId?: string;

  /** Bake and resolve skin contact by default. */
  contact?: boolean;

  /**
   * Receive elapsed milliseconds after each cold stage. Observer work is
   * excluded from the next stage. Errors propagate. Cache hits run no stages.
   */
  onStage?: (stage: IAutoMovieHumanSkinPreparationStage) => void;

  /**
   * Optional bounded sub-stage profiling observer for cold preparation hot
   * loops (`bodyWeights`, `faceBinding`, `lining`,
   * `faceUnits`, `model`). Emits aggregated sub-stage timings and
   * repeated-work counters only when supplied; observer work is excluded from
   * parent stage clocks and function-valued options are omitted from content
   * hashing.
   */
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;

  /**
   * Report each operation as cold contact preparation enters it. Joint
   * operations include the bone name. Observer time is excluded from the
   * contact stage. Disabled contact and cache hits emit nothing.
   */
  onContactProgress?: (part: string) => void;

  /** Prepare the contact in several threads. The skin is the same. */
  divide?: IHumanWorkDivision;

  /** Keep the results of stages. The skin is the same. */
  keep?: IHumanStageKeeper;

  /**
   * Independent globes in metres. A name ending in `.mirror` binds to
   * `leftEye`, the other to `rightEye`. Either side may be omitted. Only
   * a supplied globe with lid bindings replaces that side's carried shapes.
   */
  eyePieces?: readonly {
    name: string;
    positions: readonly number[];
    indices: readonly number[];
  }[];

  /** Measures of the globes, which place the iris and the pupil. Without them the mean of adults holds. */
  eyeGlobe?: IAutoMovieHumanPair<IHumanEyeGlobe.IDimensions>;

  /**
   * Optional mouth pieces (metres): `mouth.teeth.upper` and `mouth.gum.upper`
   * follow `head`. The lower teeth and gum follow `jaw`. The tongue blends
   * the jaw with tongue helpers. Its rest thickness sets the half-amplitude
   * wavelength of the strain correction.
   */
  mouthPieces?: readonly {
    name: string;
    positions: readonly number[];
    indices: readonly number[];
  }[];

  /**
   * The mouth whose fissure the skin opens (millimetres): its teeth place the
   * jaw joint, and its lining's binding splits the lining's `head` and `jaw`
   * shares.
   */
  mouth: IAutoMovieHumanOralAnatomy;

  /** How far this person's jaw goes. Without it the means of adults hold. */
  jaw?: IHumanJawLimits;

  /** How far this person's eyes turn. Without it the measured adults hold. */
  eyeTurn?: IAutoMovieHumanFace["eyeTurn"];

  /** This person's own strength of the motions of the face. Without it each is the usual one. */
  gains?: IAutoMovieHumanFace["gains"];

  /**
   * The face's landmarks (millimetres), which register the measured face units
   * onto the skin: their targets and their `head` and `jaw` weights.
   */
  faceLandmarks: IHumanFaceStations;

  /**
   * The realization's geometry diagnostics, retained on the prepared skin as
   * provenance so a loaded skin still reports the construction it came from.
   */
  diagnostics?: readonly IAutoMovieConstructionDiagnostic[];

  /**
   * Each declared eye or mouth piece's construction diagnostics by piece
   * name, retained with the same provenance.
   */
  pieceDiagnostics?: Readonly<Record<string, readonly string[]>>;
}
