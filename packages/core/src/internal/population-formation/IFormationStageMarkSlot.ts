import type {
  IAutoMovieFormationSlotState,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IFormationStageMarkSlot {
  rest: IAutoMovieVector3;
  target: IAutoMovieFormationSlotState;
}
