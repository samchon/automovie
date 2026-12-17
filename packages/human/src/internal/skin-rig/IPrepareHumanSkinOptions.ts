import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkinJaw,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinPreparationStage,
} from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";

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

  /** Skinning blend method (`"linear"` when `bodyRig` is true, `"dual-quaternion"` otherwise). */
  method?: "linear" | "dual-quaternion";

  /** Include shape-scaled joint-driven corrective morph targets (default `true`). */
  correctives?: boolean;

  /**
   * Transfer MPFB2 body weights from HM08 and distribute them across 8-slot
   * linear-blended driven helpers in place of roll joints and bump shapes.
   * The skin must enclose the joints and supply trusted matches for inpainting.
   * Default false.
   */
  bodyRig?: boolean;

  /** Bake and resolve skin contact by default. */
  contact?: boolean;

  /**
   * Receive elapsed milliseconds after each cold stage. Observer work is
   * excluded from the next stage. Errors propagate. Cache hits run no stages.
   */
  onStage?: (stage: IAutoMovieHumanSkinPreparationStage) => void;

  /**
   * Optional bounded sub-stage profiling observer for cold preparation hot
   * loops (`weights`, `weld`, `bodyTransfer`, `bodyWeights`, `faceBinding`,
   * `lining`, `faceUnits`, `model`). Emits aggregated sub-stage timings and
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

  /** Lash and contact stations in mm per continuous lid and pocket chart. */
  lidMargins?: Readonly<Record<string, {
    readonly anterior: number;
    readonly posterior: number;
  }>>;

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

  /**
   * Optional mouth pieces (metres): `mouth.teeth.upper` and `mouth.gum.upper`
   * follow `head`. The lower teeth and gum follow `jaw`. The tongue blends
   * the jaw with tongue helpers. Its rest thickness sets the half-amplitude
   * wavelength of the strain correction and the reach of consonant contact.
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

  /** Registered recipient jaw motion. Omission selects the unmeasured chord calibration. */
  jaw?: IAutoMovieHumanPreparedSkinJaw.IRegistration;

  /**
   * The face's landmarks (millimetres), which register MakeHuman's HM08 face
   * onto the skin: its targets and its `head` and `jaw` weights.
   */
  faceLandmarks: IAutoMovieHumanFaceLandmarks;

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
