import type {
  AutoMovieHumanSex,
  IAutoMovieHumanHeadArcs,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_HEAD_ARCS_ARCS } from "../../../internal/head/head-arcs/HUMAN_HEAD_ARCS_ARCS";
import { HUMAN_HEAD_ARCS_ON_CIRCUMFERENCE } from "../../../internal/head/head-arcs/HUMAN_HEAD_ARCS_ON_CIRCUMFERENCE";
import { HUMAN_HEAD_ARCS_TRAGION_DROP_ON_CIRCUMFERENCE } from "../../../internal/head/head-arcs/HUMAN_HEAD_ARCS_TRAGION_DROP_ON_CIRCUMFERENCE";
import { humanHeadArcsOf } from "../../../internal/head/head-arcs/humanHeadArcsOf";
import { humanHeadArcsTragionDrop } from "../../../internal/head/head-arcs/humanHeadArcsTragionDrop";

/**
 * The head's surface arcs over the head from tragion to tragion and the
 * tragion's drop below the vertex: the girths the head mass's fullness is
 * solved to and the ear's height on the side outline.
 *
 * Source: ANSUR 1988 (Gordon et al. 1989, NATICK/TR-89/044; 2,208 women and
 * 1,774 men, `docs/sources/ansur-1988.md`) takes six bitragion arcs, from
 * tragion to tragion over the coronal plane, the crinion, the minimum frontal
 * breadth, the subnasale, the menton and under the mandible; ANSUR II (Gordon
 * et al. 2014; 1,986 women and 4,082 men) takes the tragion to the top of the
 * head. Each is the ordinary least squares line by sex on the Human head input
 * with the best R2 (`test_human_survey_head_arcs`): the head circumference
 * for the vault's arcs and the tragion's drop, the bizygomatic breadth (the
 * Human's `faceWidth`, zy-zy) for the face's arcs.
 *
 * Limits: the head's arcs follow any one input weakly (R2 0.14 to 0.46), so a
 * default places a person near the survey's arc for the input, not near their
 * own; the arcs are surface lengths over the skin and hair-free scalp as the
 * survey's tape takes them.
 */
export namespace AutoMovieHumanHeadArcs {
  /**
   * Each arc's line, women and men: the vault's on the head circumference
   * (coronal R2 0.35 and 0.32, crinion 0.38 and 0.42, minimum frontal 0.42 and
   * 0.46), the face's on the bizygomatic breadth (subnasale 0.37 and 0.40,
   * menton 0.29 and 0.31, submandibular 0.26 and 0.26).
   */
  export const ARCS = HUMAN_HEAD_ARCS_ARCS;

  /** The arcs read on the head circumference; the rest read the bizygomatic breadth. */
  export const ON_CIRCUMFERENCE = HUMAN_HEAD_ARCS_ON_CIRCUMFERENCE;

  /** Tragion to the top of the head on the head circumference, ANSUR II: R2 0.14 and 0.15, residual SD 6.1 and 5.7 mm. */
  export const TRAGION_DROP_ON_CIRCUMFERENCE = HUMAN_HEAD_ARCS_TRAGION_DROP_ON_CIRCUMFERENCE;

  /**
   * The person's six arcs.
   *
   * @param head The person's resolved head measures.
   * @param sex The person's sex.
   */
  export function of(
    head: IAutoMovieHumanHeadIdentity,
    sex: AutoMovieHumanSex,
  ): IAutoMovieHumanHeadArcs.IArcs {
    return humanHeadArcsOf(head, sex);
  }

  /**
   * The tragion's drop below the vertex: the person's own ANSUR II tragion to top of head (head in FH) when given, else the women's or men's line on the head circumference.
   *
   * @param head The person's resolved head measures.
   * @param sex The person's sex.
   * @returns Vertex to tragion, vertical, mm.
   */
  export function tragionDrop(
    head: IAutoMovieHumanHeadIdentity,
    sex: AutoMovieHumanSex,
  ): number {
    return humanHeadArcsTragionDrop(head, sex);
  }
}
