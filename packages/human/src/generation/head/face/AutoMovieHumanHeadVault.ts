import type {
  IAutoMovieHumanHeadBackProfile,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadSection,
} from "@automovie/interface";

import { humanHeadVaultBackProfile } from "../../../internal/head/head-vault/humanHeadVaultBackProfile";
import { humanHeadVaultClosing } from "../../../internal/head/head-vault/humanHeadVaultClosing";
import { humanHeadVaultCranial } from "../../../internal/head/head-vault/humanHeadVaultCranial";
import { humanHeadVaultCranialBack } from "../../../internal/head/head-vault/humanHeadVaultCranialBack";
import { humanHeadVaultCranialFront } from "../../../internal/head/head-vault/humanHeadVaultCranialFront";
import { humanHeadVaultCranialWidth } from "../../../internal/head/head-vault/humanHeadVaultCranialWidth";
import { humanHeadVaultFrontTaper } from "../../../internal/head/head-vault/humanHeadVaultFrontTaper";
import { humanHeadVaultGauge } from "../../../internal/head/head-vault/humanHeadVaultGauge";
import { humanHeadVaultVaultPower } from "../../../internal/head/head-vault/humanHeadVaultVaultPower";

/**
 * Retained analytic cranial templates and section-gauge helpers: front and
 * back median profiles, cranial half width and a bounded horizontal Lame
 * tape proxy. The production mass declares its original curves separately;
 * HeadCaliper closes their posterior maximum distance. Neither this proxy
 * exponent nor the older radial gauge closes the actual oblique head tape.
 * Skull centre, vertex and the generating landmarks are the inputs.
 */
export namespace AutoMovieHumanHeadVault {
  /**
   * The cranium's front apex at a height: the vault's ellipse over the
   * glabella, continued under it by the parabola of the same curvature
   * (`crownShare`), so the apex is C2 through the glabella and recedes at most
   * about one millimetre per millimetre of height down to the nose's base.
   *
   * Under the nasion the cranium owns no skin in front of the face's lateral
   * boundary Z (`IAutoMovieHumanHeadSection.brow`), so its front apex only
   * shapes its own flank behind the temple sector. A front that fell from the
   * glabella's place to the zygion's within 33 mm of height (2.3 mm per mm)
   * swept its wide flank across each forward place within a few millimetres
   * of height and cut a 15 mm cliff along the temple, the groove from the eye
   * to the ear.
   */
  export function cranialFront(
    plan: IAutoMovieHumanHeadLayout,
    y: number,
  ): number {
    return humanHeadVaultCranialFront(plan, y);
  }

  /**
   * The taper of the cranium's front half, solved from the minimum frontal
   * breadth: the half width there is `width (1 + k u^3)` at the forward share
   * `u` of the front half-length, so the vault passes the frontotemporale at
   * half the input minimum frontal width (Farkas ft-ft) at the glabella's
   * height. A front exponent under 2 would narrow it too, but a super-ellipse
   * under 2 has unbounded curvature at its widest point, the eurion line E
   * whose jet the temple sector copies; the cube leaves the value, slope and
   * curvature at `u = 0` untouched, so E's jet is the symmetric vault's.
   *
   * @param plan The landmark skeleton: glabella and frontotemporale places, the
   *   skull's centre, length and breadth, the vault exponent and the frontal width.
   * @returns `k`, held so the front half's width stays at least a fifth of the vault's.
   */
  export function frontTaper(plan: IAutoMovieHumanHeadLayout): number {
    return humanHeadVaultFrontTaper(plan);
  }

  /**
   * The cranium's gauge at a point of a section's plane: the super-ellipse of
   * its front and back half-lengths, half width and exponent, the front half
   * tapered by the section's `taper`. One gauge serves the cranium alone and
   * the cranium joined to the face.
   *
   * @param section The section's measures.
   * @param x Forward place in the section's plane, mm.
   * @param z Lateral place, mm.
   * @returns The Lame gauge, 1 on the outline.
   */
  export function gauge(
    section: IAutoMovieHumanHeadSection,
    x: number,
    z: number,
  ): number {
    return humanHeadVaultGauge(section, x, z);
  }

  /**
   * The cranium's back apex behind its centre at a height: the median back
   * template from the neck ring over its horizontal-tangent reference.
   * The production caliper closes the actual emitted source's maximum
   * chord, rather than requiring its maximizer to stand at that reference.
   */
  export function cranialBack(
    plan: IAutoMovieHumanHeadLayout,
    y: number,
  ): number {
    return humanHeadVaultCranialBack(plan, y);
  }

  /** The back profile's owners for a person. */
  export function backProfile(
    plan: IAutoMovieHumanHeadLayout,
  ): IAutoMovieHumanHeadBackProfile.IProfile {
    return humanHeadVaultBackProfile(plan);
  }

  /** The cranium's half-width share at a height, before the neck. */
  export function cranialWidth(
    plan: IAutoMovieHumanHeadLayout,
    y: number,
  ): number {
    return humanHeadVaultCranialWidth(plan, y);
  }

  /** The cranium's radius along a ray. */
  export function cranial(
    section: IAutoMovieHumanHeadSection,
    ox: number,
    theta: number,
  ): number {
    return humanHeadVaultCranial(section, ox, theta);
  }

  /**
   * The vault's exponent for a layout: the super-ellipse through the glabella
   * and the cranium's back at the glabella's height, as wide as the head's
   * breadth. This retained horizontal Lame proxy precedes conic-quarter
   * conversion and is not the public oblique maximum-tape closure.
   *
   * @param plan The layout, its `vault` not yet solved.
   * @returns The bounded exponent of that retained proxy.
   */
  export function closing(plan: IAutoMovieHumanHeadLayout): number {
    return humanHeadVaultClosing(plan);
  }

  /**
   * Bounded exponent of the horizontal super-ellipse proxy for a tape.
   * Bisection stays in [1.6,6]; an unattainable target approaches an end.
   * This does not close the actual conic or the anatomical oblique path.
   */
  export function vaultPower(
    length: number,
    breadth: number,
    tape: number,
  ): number {
    return humanHeadVaultVaultPower(length, breadth, tape);
  }
}
