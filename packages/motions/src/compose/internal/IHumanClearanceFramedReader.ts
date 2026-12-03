import {
  type IHumanClearanceSubjectReader,
} from "./IHumanClearanceSubjectReader";
import type { IHumanClearanceFramed } from "./IHumanClearanceFramed";

export interface IHumanClearanceFramedReader {
  profile: () => IHumanClearanceSubjectReader["profile"];
  read: (t: number) => readonly IHumanClearanceFramed[];
}
