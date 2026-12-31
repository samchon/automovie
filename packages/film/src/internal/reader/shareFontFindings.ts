import type { AutoMovieGeometryTypography } from "@automovie/geometry";
import type { IAutoMovieFontSource } from "@automovie/interface";

import type { IFindings } from "../diagnostics/IFindings";
import { fontFindings } from "./fontFindings";

/**
 * Check the fonts of the shots of one film, each list once however often its shot
 * plays. The plays share the findings, so a reader copies them before it adds any.
 */
export function shareFontFindings(
  ledger?: AutoMovieGeometryTypography.IFontSourceLedger,
): (fonts: readonly IAutoMovieFontSource[]) => IFindings {
  const known: Map<readonly IAutoMovieFontSource[], IFindings> = new Map();
  return (fonts: readonly IAutoMovieFontSource[]): IFindings => {
    let found: IFindings | undefined = known.get(fonts);
    if (found === undefined) {
      found = fontFindings(fonts, ledger);
      known.set(fonts, found);
    }
    return found;
  };
}
