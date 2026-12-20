import type { ILaneCourse } from "./ILaneCourse";

export interface ITrafficLane {
  readonly source: ILaneCourse;
  readonly left?: number;
  readonly right?: number;
  readonly next: readonly number[];
  readonly controls: number[];
}
