import type {
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelSweepSample,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieGeometrySeparationOperations } from "../operations";

/** Geometry and findings borrowed from one prepared reader for one transition. */
export interface IAutoMovieGeometryModelSweep {
  readonly parts: readonly (Pick<IAutoMovieModelPart, "id"> &
    Partial<Pick<IAutoMovieModelPart, "transform">>)[];
  readonly joints: IAutoMovieModelProducts["joints"];
  readonly links: Readonly<Record<string, string>>;
  readonly forms: IAutoMovieModelProducts["forms"];
  readonly drives: readonly string[];
  readonly solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;
  readonly start: IAutoMovieModelReader.IState;
  readonly end: IAutoMovieModelReader.IState;
  /** Resolve the transmission knots only when a readable obstacle requires them. */
  readonly pieces: () => readonly IAutoMovieGeometryModelSweep.IMoment[];
  readonly pose: (state: IAutoMovieModelReader.IState) => IAutoMovieGeometryModelSweep.IPose;
  /** A rejected obstacle retains its index and contributes a finding. */
  readonly obstacles: readonly (IAutoMovieGeometryModelSweep.IObstacle | undefined)[];
  readonly tell: (
    kind: "reference" | "uncertain", segments: readonly (string | number)[], reason: string, part: string,
  ) => void;
}

export namespace IAutoMovieGeometryModelSweep {
  /** The SDK supplies the physical decision when installing the model family. */
  export type Read = (geometry: IAutoMovieGeometryModelSweep) => IAutoMovieModelSweepSample;

  /** Joint and channel coordinates at a fraction of the transition. */
  export interface IMoment {
    readonly phase: number;
    readonly state: IAutoMovieModelReader.IState;
    /** Motion up to the next moment when the endpoint rows cannot be interpolated. */
    readonly motion?: IMotion;
  }

  /** Original transmission law and absolute scalar rates over the whole transition. */
  export interface IMotion {
    /** Evaluate the model at an absolute phase between the supplied endpoints. */
    readonly at: (phase: number) => IAutoMovieModelReader.IState;
    /** Coordinate units per phase by follower id. Infinity leaves travel undecided. */
    readonly rates: ReadonlyMap<string, number>;
  }

  export interface IObstacle {
    readonly solid: IAutoMoviePhysicalShape;
    readonly box: IAutoMoviePhysicalShapeBox;
  }

  /** Model-space shapes and frames by drawing ordinal and joint identifier. */
  export interface IPose {
    readonly joint: (id: string) => IAutoMovieTransform;
    readonly shapes: (index: number) => readonly IAutoMoviePhysicalShape[];
    /** Placed cores share the reader's shape preparation across poses. */
    readonly cores: (index: number) => readonly AutoMovieGeometrySeparationOperations.IPlacedCore[];
  }
}
