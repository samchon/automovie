import type { IHumanNoseLawInput } from "../../internal/head/nose-law/IHumanNoseLawInput";
import { humanNoseLawOutline } from "../../internal/head/nose-law/humanNoseLawOutline";
import { humanNoseLawTip } from "../../internal/head/nose-law/humanNoseLawTip";

/**
 * Sagittal nasal profile and tip-triangulation law delegating to the
 * specimen-agnostic builders under `internal/head/nose-law`.
 */
export namespace AutoMovieHumanF1NoseLaw {
  /** Subject-specific sagittal nasal triangle lengths, mm. */
  export type INose = IHumanNoseLawInput;

  /** Solve pronasale `[stationMm, anteriorProjectionMm]` in the nasal sagittal frame. */
  export function tip(nose: INose): [number, number] {
    return humanNoseLawTip(nose);
  }

  /** Evaluate median sagittal nasal projection ahead of subnasale–nasion at station `t`, mm. */
  export function outline(nose: INose, t: number): number {
    return humanNoseLawOutline(nose, t);
  }
}
