import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "./IRootSection";

/** What gives the root of each body its place, with all that this was read from. */
export interface IPreparedRoots extends Pick<
  ITimed,
  "staging" | "schedule" | "holders" | "ways"
> {
  /** The sections with the bases, in order of time. */
  readonly sections: readonly IRootSection[];
}
