import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "./IRootSection";

/** What gives the root of each body its place, with all that this was read from. */
export interface IPreparedRoots extends Pick<
  ITimed,
  "staging" | "schedule" | "holders" | "ways"
> {
  /** The sections with the bases, in order of time. */
  readonly sections: readonly IRootSection[];

  /** With one phase and no ways, a numeric hold can change the giver in place. */
  readonly slots?: ReadonlyMap<number, {
    readonly index: number;
    readonly held: ITimed["holders"][number];
  }>;
}
