import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

export namespace JumpData {
  /*
   * Offset decay time of a cut out of the settled jump, seconds (a deliberate
   * change of the whole body's action, `AutoMovieMotionHumanCut.blend`).
   */
  export const BLEND: number = AutoMovieMotionHumanCut.blend("deliberate");
}
