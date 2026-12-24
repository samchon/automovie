import type { IButton } from "./IButton";
import type { IRelease } from "./IRelease";
import type { IZip } from "./IZip";

/** One stroke on the closure. */
export type ICommand = IButton | IZip | IRelease;
