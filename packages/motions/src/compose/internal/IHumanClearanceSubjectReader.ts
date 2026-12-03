import type { IHumanClearanceSubjectsLaid } from "./IHumanClearanceSubjectsLaid";
import {
  type IHumanClearanceObstacleReader,
} from "./IHumanClearanceObstacleReader";

export interface IHumanClearanceSubjectReader {
  /** Fixed shapes by their profile index, kept even if placements omit a bone. */
  profile?: IHumanClearanceObstacleReader["profile"];
  read: (t: number) => IHumanClearanceSubjectsLaid;
}
