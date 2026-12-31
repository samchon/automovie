import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBranch,
  IAutoMovieHumanFace,
  IAutoMovieHumanJointRange,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieModel,
} from "@automovie/interface";

import type { IBoneEnd } from "../body-correctives/IBoneEnd";
import type { IHumanFaceStations } from "../face-motion/IHumanFaceStations";
import type { IHumanWorkDivision } from "../self-contact/IHumanWorkDivision";
import type { IHumanSkinHold } from "../skin-weights/IHumanSkinHold";
import type { IHumanEyePiece } from "./IHumanEyePiece";
import type { IHumanJawLimits } from "./IHumanJawLimits";
import type { IHumanSkinChain } from "./IHumanSkinChain";
import type { IHumanSkinPiece } from "./IHumanSkinPiece";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { IHumanStageKeeper } from "./IHumanStageKeeper";

/** Inputs when preparing a realistic Human skin for posing. */
export interface IPrepareHumanSkinOptions {
  /** Observe the work that produces the final mesh within this construction request. */
  observe?: <T>(stage: string, operation: () => T) => T;

  /** Revision key identifying the shape input (default `"default"`). */
  revision?: string;

  /** Name of the rig that the skin is bound to. Without it the preparation's own name holds. */
  skeletonId?: string;

  /** Bake and resolve skin contact by default. */
  contact?: boolean;

  /**
   * Greatest error of a point of the drawn skin that is allowed, metres. Without it
   * `HUMAN_SKIN_ACCURACY` holds.
   *
   * @exclusiveMinimum 0
   */
  accuracy?: number;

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
   * The globes of the eyes. Either side may be omitted. Only
   * a supplied globe with lid bindings replaces that side's carried shapes.
   */
  eyePieces?: readonly IHumanEyePiece[];

  /**
   * The teeth, the gums and the tongue. The tongue bends with the chain
   * `tongue`, which follows from `mouth`.
   */
  mouthPieces?: readonly IHumanSkinPiece[];

  /** Further parts, such as a beard, a trunk or a wing. The skin gives them after those of the mouth. */
  pieces?: readonly IHumanSkinPiece[];

  /** Separately bound links in admitted parent order. Absent on the original drawing. */
  branches?: readonly IAutoMovieHumanBranch[];

  /** The chains of links that these parts bend with. Each name is its own and none is `tongue`. */
  chains?: readonly IHumanSkinChain[];

  /** Materials of these parts beside those that every skin has. */
  materials?: IAutoMovieModel["materials"];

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

  /** Joints of this person that go otherwise than usual. Without it all have the usual ranges. */
  jointRanges?: readonly IAutoMovieHumanJointRange[];

  /** The bone ends that this person's bent hinges bare. Without them the skin over a hinge stays as the blend bends it. */
  boneEnds?: readonly IBoneEnd[];

  /** The rings of this person's skin at which the turns of the limbs end. Without them the turn of a limb fades out over the trunk. */
  holds?: readonly IHumanSkinHold[];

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
