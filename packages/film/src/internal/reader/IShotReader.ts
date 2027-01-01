import type {
  AutoMovieAcousticMaterial,
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieFilmView,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { ICameraSample } from "../camera/ICameraSample";
import type { frameInputs } from "../camera/frameInputs";
import type { ContactEdges } from "../contact-foley/ContactEdges";
import type { IStagedScene } from "../staged/IStagedScene";
import type { prepareRidingPlaces } from "./prepareRidingPlaces";
import type { prepareStagePoses } from "./prepareStagePoses";
import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";

/** A prepared shot, with what moves in its scene. */
export interface IShotReader {
  readonly binding: IBinding;
  /** The exact target declarations used to resolve practical screens. */
  readonly screenTargets?: ReadonlyMap<string, resolveShotScreenLayers.IShotDeclaration>;
  readonly staged: IStagedScene;
  readonly inputs: ReturnType<typeof frameInputs>;
  readonly stage: IAutoMovieFilmView["environment"];
  /** Read the same posed layout and its findings with an existing staging sample. */
  readonly posedStageAt?: ReturnType<typeof prepareStagePoses>["resolvePosedStageAt"];
  /** The retained carrier bindings for the selected layout. */
  ridingAt?(second: number, side?: AutoMovieCompilerSide): prepareRidingPlaces.IPrepared | null;
  /**
   * Active retained environment snapshot at a staging second, reflecting any
   * active timed set choices and posed opening/side states without mutating
   * `stage` (#8892-#8894).
   */
  stageAt?(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieFilmView["environment"];
  /**
   * Placement ids already posed via `environment.pose` in `stageAt(second, side)`
   * so downstream sound readers do not double-scale their opening fill areas
   * while still supporting rigidly-moving unposed placements (#8894).
   */
  posedPlacementsAt?(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ReadonlySet<string> | undefined;
  /** Where the push holds the camera from each second on. Null where it could not place it, so the camera stands as intended. */
  readonly pushes: readonly {
    readonly second: number;
    readonly position: IAutoMovieVector3 | null;
    readonly sweep: IAutoMovieCompilerFilm.ISweep | null;
  }[];
  /** Layout findings already included when preparing the push grid. */
  readonly pushLinks?: ReadonlySet<ReturnType<IStagedScene["links"]>>;
  /** The push that placed the camera, absent before the first station. */
  pushAt(second: number, side?: AutoMovieCompilerSide): IShotReader["pushes"][number] | undefined;
  /** What the model of each subject of a contact tells of its sound. What it does not tell is undefined. */
  readonly contacts: ReadonlyMap<string, {
    readonly material: AutoMovieAcousticMaterial | undefined;
    readonly edges: ContactEdges | undefined;
  }>;
  /** Image ids carried directly on drawn placement models when image graphic layers exist. */
  readonly carriedImageIds?: ReadonlyMap<string, ReadonlySet<string>>;
  /** First declaration in source order, if the shot has any events. */
  readonly eventDeclarations?: ReadonlyMap<string, NonNullable<IBinding["shot"]["events"]>[number]>;
  /** The picture at a film second. Null where the scene has no pose or the camera no place. */
  read(
    second: number,
    side?: AutoMovieCompilerSide,
    /** Records the exact station used, including a miss before the first push. */
    placement?: { push?: ReturnType<IShotReader["pushAt"]> },
  ): IFilmResult<IAutoMovieFilmView, IAutoMovieFilmView | null>;
  /** The camera of `read`. What moves is read only when the camera follows it. */
  camera(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<Pick<IAutoMovieFilmView, "camera" | "projection">>;
  /**
   * Camera observation sample at a film second with any riding-place deltas and
   * active timed environment state applied to environment targets (#8922).
   */
  follow?(second: number, side?: AutoMovieCompilerSide): ICameraSample | null;
  /** Lens and subject frames from one camera sample when no display finding is possible. */
  focusSample?(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<IShotReader.IFocus, IShotReader.IFocus | null> | undefined;
  /**
   * Lightweight validity check matching `read` errors and warnings without
   * evaluating flames, lighting, materials, graphics or scene display views.
   */
  probe?(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<true, true | null>;
}

export namespace IShotReader {
  export interface IFocus extends Pick<IAutoMovieFilmView,
    "camera" | "projection" | "lens" | "settings" | "focus" | "focusPoint" | "pupilDiameter" | "exposure"
  > {
    readonly followed: ICameraSample;
  }
}
