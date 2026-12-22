import type { IHumanAction } from "../human-action/IHumanAction";
import type { IFittedRelease } from "./IFittedRelease";

/** What solved swings give, by the launch and then by the released prop. */
export type FittedReleases = ReadonlyMap<IHumanAction.Part, ReadonlyMap<string, IFittedRelease>>;
