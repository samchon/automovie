import type { AutoMovieHumanSex } from "@automovie/interface";

import type { HumanMeasureName } from "../../measure-estimate/HumanMeasureName";

/** The few measures that make a person of the tests. All others are the most likely ones under these. */
export interface IHumanTestRecord {
  readonly sex: AutoMovieHumanSex;

  /** Measures as they were taken, mm, and the mass in kg. */
  readonly measures?: Readonly<Partial<Record<HumanMeasureName, number>>>;

  /** Share of all people of the sex that lie under this person, each among those who have the measures before it. */
  readonly percentiles?: Readonly<Partial<Record<HumanMeasureName, number>>>;

  /** Share by which the right hand, foot, eye and ear are larger than the left ones. */
  readonly apart?: number;
}
