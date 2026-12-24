import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

import type { IFaceSource } from "../human-face/IFaceSource";
import type { prepareHumanLayers } from "../human-layers/prepareHumanLayers";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import type { scheduleGazes } from "./scheduleGazes";

export interface IPerformanceSnapshot {
  /** A throwing prefix resolves launch facts without playing the subsequent trajectory. */
  readonly releaseOnly?: boolean;
  readonly selection: IAutoMovieCompilerSelection<"performance">;
  readonly timing: IPerformanceTiming;
  readonly gazes?: NonNullable<ReturnType<typeof scheduleGazes>["value"]>;
  /** What the performers show on their faces. The actions of `timing` hold their bodies alone. */
  readonly faces?: readonly IFaceSource[];
  /** What the carriage and the layers of each performer add to the body, by performer. */
  readonly additions?: ReadonlyMap<string, IPerformanceSnapshot.IAdditions>;
  readonly performers: readonly (Context.IData<Pick<Performance.IPerformer, "id" | "source" | "pose" | "skins" | "profile" | "seed">> &
    { readonly measures?: readonly (keyof IAutoMovieBodyMeasure)[];
      /** Whether `faces` shows this performer, whose sample then needs a pose to carry it. */
      readonly shown?: true;
      /** Whether somebody's eyes go over this performer's face, which then needs its mouth. */
      readonly watched?: true;
      /** Whether a layer of a dressing lies on this performer, who then needs solids even while standing still. */
      readonly clothed?: true })[];
  readonly environment: Context.IData<Performance["environment"]>;
  readonly round?: readonly string[];
  readonly domainActors?: readonly string[];
  readonly simulations: Context.IData<NonNullable<Performance["simulations"]>>;
  readonly props: Context.IData<NonNullable<Performance["props"]>>;
  readonly groupContacts: Context.IData<NonNullable<Performance["groupContacts"]>>;
  readonly forces: Context.IData<NonNullable<Performance["forces"]>>;
}

export namespace IPerformanceSnapshot {
  /** What `prepareHumanLayers` reads of a performer. */
  export type IAdditions = Pick<prepareHumanLayers.IProps, "seed" | "mood" | "layers" | "lines" | "led">;
}
