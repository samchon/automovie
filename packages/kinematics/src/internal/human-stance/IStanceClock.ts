import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionHumanSupport as Support,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface IStanceClock {
  readonly seconds: number;
  readonly anchors: Readonly<Record<string, number>>;
  readonly events: readonly Reader.IAnchor[];
  readonly defaults: Reader.IAction["defaults"];
  readonly support: Extract<IHumanAction.Part, { type: "support" }> & {
    readonly props: { readonly minimumJerk: true };
  };
}

export namespace IStanceClock {
  export type Entry = ReadonlyMap<Support.Part, Base.ISupportContact<string>>;
}
