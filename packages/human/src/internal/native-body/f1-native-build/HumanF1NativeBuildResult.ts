import type { IHumanF1NativeFullBuildResult } from "./IHumanF1NativeFullBuildResult";
import type { IHumanF1NativeTapeBuildResult } from "./IHumanF1NativeTapeBuildResult";

/**
 * Complete assembly or the two exact tape-family definitions from that same
 * builder.
 */
export type HumanF1NativeBuildResult = IHumanF1NativeFullBuildResult | IHumanF1NativeTapeBuildResult;
