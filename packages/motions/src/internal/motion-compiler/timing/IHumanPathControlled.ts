import type { IHumanPathParameterizationStage } from "./IHumanPathParameterizationStage";
import type { prepareSolveHumanPathStage } from "./prepareSolveHumanPathStage";

/** A path's stages with the speeds from which its end can still be reached. */
export interface IHumanPathControlled {
  /** Whether every gridpoint has such a speed. */
  success: boolean;

  /** The stage of each gridpoint. */
  stages: readonly IHumanPathParameterizationStage[];

  /** The program of each interval's stage. */
  solve: readonly ReturnType<typeof prepareSolveHumanPathStage>[];

  /** Each gridpoint's least and greatest controllable squared path speed. */
  controllable: [number, number][];

  /** The path acceleration that admits each interval's greatest squared speed. */
  fastControls: readonly number[];

  /** The path acceleration that admits each interval's least squared speed. */
  slowControls: readonly number[];
}
