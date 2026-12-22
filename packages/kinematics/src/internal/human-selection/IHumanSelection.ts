import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionPerformance as Performance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IEnteredHands } from "./IEnteredHands";
import type { prepareHumanDraw } from "./prepareHumanDraw";

export interface IHumanSelection {
  readonly performer: string;
  readonly action: string;
  readonly occurrence: IAutoMovieMotionOccurrence;
  readonly start: number;
  readonly performers: readonly Context.IData<Pick<Performance.IPerformer, "id" | "profile" | "seed">>[];
  readonly props: readonly Context.IData<Pick<Performance.IProp, "id" | "held">>[];
  readonly previous: readonly IHumanAction[];
  readonly draw: ReturnType<typeof prepareHumanDraw>;
  beforeHands?(performer: string, start: number): void;
  /**
   * Place every earlier action that names a prop. False when something other
   * than a performer's own act can have moved it before that second.
   */
  handled?(prop: string, second: number): boolean;
  hands(performer: string): IEnteredHands;
  stance?(performer: string): AutoMovieHumanSide | undefined;
  oneFooted?(performer: string): boolean;
  readonly body?: IPerformanceCall["bar"];
  spawn?(performer: string): IAutoMovieRigidTransform | undefined;
  entry?(performer: string): IAutoMovieRigidTransform | undefined;
  station?(id: string, site?: string): IAutoMovieRigidTransform | undefined;
  against(key: Performance.IActionKey): readonly IHumanAction[];
  siteBone?(performer: string, site: string): AutoMovieHumanoidBone | undefined;
}
