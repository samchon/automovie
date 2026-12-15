import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadDome,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_HEAD_DOME_LAYERS } from "../../../internal/head/head-dome/HUMAN_HEAD_DOME_LAYERS";
import { HUMAN_HEAD_DOME_ORDER } from "../../../internal/head/head-dome/HUMAN_HEAD_DOME_ORDER";
import { HUMAN_HEAD_DOME_SAMPLES } from "../../../internal/head/head-dome/HUMAN_HEAD_DOME_SAMPLES";
import { HUMAN_HEAD_DOME_STEM } from "../../../internal/head/head-dome/HUMAN_HEAD_DOME_STEM";
import { humanHeadDomeAttempt } from "../../../internal/head/head-dome/humanHeadDomeAttempt";
import { humanHeadDomeOf } from "../../../internal/head/head-dome/humanHeadDomeOf";
import { humanHeadDomeSagitta } from "../../../internal/head/head-dome/humanHeadDomeSagitta";

/**
 * A small part rising from its base to an apex along its own axis, drawn from
 * its views: the shared form of the face's masses (brow ridge, zygoma, cheek,
 * chin pad, jaw angle), the nose's and the lips' bodies, the auricle, and of
 * the cutters that hollow the face (orbit, temple, sulci).
 *
 * In the part's frame the unit axis `w` points from the cap base toward its
 * apex, inward for a cutter; `u` is the footprint's long direction and `v = u x
 * w`. A constant-footprint stem starts behind the nominal cap base by twice the
 * host-sagitta estimate. Each cap extent falls to the apex along the quarter
 * super-ellipse `e(s) = e0 (1 - (s/h)^p)^(1/p)`, the part's projection profile
 * in its side views, and the apex is the part's pole. Each quarter's fullness
 * is one conic shoulder. The declared profile is preserved even for a shallow
 * cap: an engine join limitation must remain a join diagnostic rather than
 * reshape its source.
 */
export namespace AutoMovieHumanHeadDome {
  /**
   * Attempt the actual caller once and optionally collect every sibling
   * outcome.
   *
   * @param dome Actual original cap definition, before any parent query.
   * @param parent Actual selected material source, if present.
   * @param point Original source placement anchor, world mm.
   * @param attempts Explicit inspection sink; its composer must reject
   *   aggregate failure.
   * @returns Actual original part, or null only in explicit failure collection
   *   mode.
   */
  export function attempt(
    dome: Omit<IAutoMovieHumanHeadDome.IDome, "host">,
    parent: IAutoMovieViewPart | undefined,
    point: AutoMovieVector3Tuple,
    attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  ): IAutoMovieHumanHeadDome.IPart | null {
    return humanHeadDomeAttempt(dome, parent, point, attempts);
  }

  /**
   * Layers of the sunk stem under the base.
   */
  export const STEM = HUMAN_HEAD_DOME_STEM;

  /**
   * Layers from the base to the apex.
   */
  export const LAYERS = HUMAN_HEAD_DOME_LAYERS;

  /**
   * Control points per section, a multiple of 4.
   */
  export const ORDER = HUMAN_HEAD_DOME_ORDER;

  /**
   * Ring samples of the emitted chain.
   */
  export const SAMPLES = HUMAN_HEAD_DOME_SAMPLES;

  /**
   * The dome as a view part.
   *
   * @param dome Its views.
   * @returns The part, its top a pole at the apex.
   */
  export function of(dome: IAutoMovieHumanHeadDome.IDome): IAutoMovieViewPart {
    return humanHeadDomeOf(dome);
  }

  /**
   * The depth a curved host falls away by under the footprint's longest half
   * extent: `e^2 / (2 R)`.
   *
   * @param dome The dome.
   * @returns Depth, mm.
   */
  export function sagitta(dome: IAutoMovieHumanHeadDome.IDome): number {
    return humanHeadDomeSagitta(dome);
  }
}
