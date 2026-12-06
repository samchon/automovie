import type { ICandidateChangeCommand } from "./ICandidateChangeCommand";
import type { ICandidatePresentCommand } from "./ICandidatePresentCommand";
import type { ICandidateRateCommand } from "./ICandidateRateCommand";

/** A parsed `pnpm run candidate` command. */
export type ICandidateCommand =
  | ICandidateChangeCommand
  | ICandidatePresentCommand
  | ICandidateRateCommand;
