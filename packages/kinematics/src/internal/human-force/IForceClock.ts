import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import type { AutoMoviePhysicsPhysicalBalance as Balance } from "@automovie/physics";

export interface IForceClock {
  readonly seconds: number;
  readonly anchors: Readonly<Record<string, number>>;
  readonly events: readonly Reader.IAnchor[];
  readonly span: Balance.ISpan;
  readonly center: IAutoMovieVector3;
  readonly push: number;
  readonly external?: number;
  readonly refusal?: IAutoMovieCompilerRegistry.IRelative<string>;
}
