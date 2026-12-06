import type { KneelWriter } from "../KneelWriter";
import type { Solver } from "./Solver";

export interface IKneelBalance {
  landing: (write: KneelWriter, end: number) => number;
  trajectory: (write: KneelWriter) => Solver;
}
