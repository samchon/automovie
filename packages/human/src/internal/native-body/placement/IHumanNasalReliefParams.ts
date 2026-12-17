import type { IAutoMovieLoftRelief } from "@automovie/interface";

/** A symmetric displacement net fitted to one specimen (Own). */
export interface IHumanNasalReliefParams {
  readonly name: string;
  readonly stations: IAutoMovieLoftRelief.IRange;
  readonly phases: IAutoMovieLoftRelief.IRange;
  readonly rows: number;
  readonly columns: number;
  /** Heights in mm through the middle column of each row, inclusive. */
  readonly half: readonly number[];
  /** Rotate the displacement direction with phase about the window centre. */
  readonly turning?: true;
}
