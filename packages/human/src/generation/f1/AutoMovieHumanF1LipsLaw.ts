import { HUMAN_LIPS_LAW_PUBLISHED_PARAMS } from "../../internal/head/lips-law/HUMAN_LIPS_LAW_PUBLISHED_PARAMS";
import type { IHumanLipsLawInput } from "../../internal/head/lips-law/IHumanLipsLawInput";
import type { IHumanLipsLawParams } from "../../internal/head/lips-law/IHumanLipsLawParams";
import { humanLipsLawLine } from "../../internal/head/lips-law/humanLipsLawLine";
import { humanLipsLawLower } from "../../internal/head/lips-law/humanLipsLawLower";
import { humanLipsLawUpper } from "../../internal/head/lips-law/humanLipsLawUpper";

/**
 * Labial vermilion and oral-fissure curve laws delegating to the
 * specimen-agnostic parameterized builders under `internal/head/lips-law`.
 */
export namespace AutoMovieHumanF1LipsLaw {
  /** Subject-specific mouth dimensions in the oral muzzle frame. */
  export type IMouth = IHumanLipsLawInput;

  /** Injectable labial proportion parameters. */
  export type IParams = IHumanLipsLawParams;

  /** Philtral crest half-spacing as a share of mouth breadth (`Source`: FaceBase, Jayaratne 2013). */
  export const CREST_SHARE: number = HUMAN_LIPS_LAW_PUBLISHED_PARAMS.crestShare;

  /** Evaluate the closed oral-fissure line height at lateral station `s`, mm. */
  export function line(mouth: IMouth, s: number): number {
    return humanLipsLawLine(mouth, s);
  }

  /** Evaluate the upper vermilion border height at lateral station `s`, mm. */
  export function upper(
    mouth: IMouth,
    s: number,
    params?: IParams,
  ): number {
    return humanLipsLawUpper(mouth, s, params);
  }

  /** Evaluate the lower vermilion border height at lateral station `s`, mm. */
  export function lower(mouth: IMouth, s: number): number {
    return humanLipsLawLower(mouth, s);
  }
}
