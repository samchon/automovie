import type {
  IAutoMovieMotionHumanToolWork,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/* Measurements and grip frames shared by the one-handed tool planner. */
export namespace ToolCycleData {
  export interface IWork {
    /*
     * The tool's unit line toward its working point, world frame.
     */
    axis: IAutoMovieVector3;

    /*
     * The grip's place, world metres.
     */
    grip: IAutoMovieVector3;

    /*
     * The hand's rotation, world frame.
     */
    rotation: IAutoMovieQuaternion;
  }

  /*
   * The cycle of a work that keeps its own rhythm, seconds: a saw's push and
   * pull at the 2.0 Hz mean spontaneous sawing frequency of Starke and Baber
   * 2017 (PLOS ONE 12:e0173281); a hammer's strike at the 2 Hz its strikers
   * kept without pausing, where at 1 Hz they paused after each impact (Petrič
   * et al. 2017, Front Comput Neurosci 11:45). A screwdriver's 0.7 s has no
   * located measurement (self-paced screwdriving rates are reported only under
   * pacing); a stir's cycle follows from its circle (`STROKE_SPEED`).
   */
  export const PERIODS: Readonly<
    Record<Exclude<IAutoMovieMotionHumanToolWork.Kind, "stir">, number>
  > = {
    hammer: 0.5,
    saw: 0.5,
    screwdriver: 0.7,
  };

  /*
   * A tool stroke's mean hand speed, metres per second: two excursions of 14.0
   * cm per cycle at 2.10 Hz, real sawing in Starke and Baber 2017 (experiment
   * 5). A circling stroke (a stir, a wipe) goes round its circle at this
   * speed.
   */
  export const STROKE_SPEED: number = 2 * 0.14 * 2.1;

  /*
   * The slopes below the horizontal a saw's blade is tried at, degrees; the
   * arm's least strain picks one. The band holds Disston's crosscutting 45 and
   * ripping 60 (Tool Manual for School Shops, 1927); its shallower end has no
   * located source, and the sourced two alone leave a small body's arm 30 mm
   * short of the work, which the law does not yet answer by leaning or
   * stepping.
   */
  export const SLOPES: readonly number[] = [20, 30, 40, 50, 60];

  /*
   * The hammer's raise about the wrist from the strike to the full windup,
   * degrees: the 70 ± 10 degrees of wrist motion from windup to impact in a
   * simulated hammering task (Leventhal et al. 2010, J Hand Surg Am 35:1097,
   * Results, "Wrist and Forearm Motion").
   */
  export const RAISE: number = 70;

  /*
   * The screwdriver's turn each way of the forearm's neutral, degrees: a stroke
   * of 60, the most comfortable rotation of Bano, Mallick and Khan 2013 (Int J
   * Ergonomics 4:1), inside the functional 50 of pronation and of supination of
   * Morrey, Askew and Chao 1981 (J Bone Joint Surg Am 63:872).
   */
  export const TURN: number = 30;

  /*
   * The coefficient of variation of a stroke's amplitude at novice and elite
   * path skill (provisional; experts vary less, Bril et al. 2010).
   */
  export const AMPLITUDE_NOVICE: number = 0.12;
  export const AMPLITUDE_ELITE: number = 0.03;
}
