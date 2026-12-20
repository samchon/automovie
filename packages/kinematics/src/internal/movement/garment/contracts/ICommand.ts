import type { IButton } from "./IButton";
import type { IZip } from "./IZip";
import type { IRelease } from "./IRelease";

/** One stroke on the closure. */
export type ICommand = IButton | IZip | IRelease;
