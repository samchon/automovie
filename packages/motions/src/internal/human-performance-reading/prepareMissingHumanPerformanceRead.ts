import { refuseMissingHumanPerformer } from "./refuseMissingHumanPerformer";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * A reader of a person the performance declares none under, refused where it
 * is read.
 */
export function prepareMissingHumanPerformanceRead(
  self: IHumanPerformanceState,
  subject: string,
): () => never {
  return (): never => {
    throw refuseMissingHumanPerformer(self, subject);
  };
}
