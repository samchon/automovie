import type {
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanDigitSpan,
} from "@automovie/interface";

import { humanDigitProfileNail } from "../../internal/digit/digit-profile/humanDigitProfileNail";
import { humanDigitProfileOf } from "../../internal/digit/digit-profile/humanDigitProfileOf";
import { humanDigitProfilePlateOf } from "../../internal/digit/digit-profile/humanDigitProfilePlateOf";
import { humanDigitProfileSpan } from "../../internal/digit/digit-profile/humanDigitProfileSpan";
import { humanDigitProfileWindows } from "../../internal/digit/digit-profile/humanDigitProfileWindows";
import type { IHumanNailPlateParams } from "../../internal/limbs/nails/IHumanNailPlateParams";

/**
 * A digit's section shape along its centre line, composed from the digit's
 * pieces, each on its own axis:
 *
 * 1. the base section: for a finger the phalanx span law
 *    ({@link AutoMovieHumanDigitSpan}) on each bone from the web to the PIP,
 *    the PIP to the DIP and the DIP to the cap's start, scaled to the digit's
 *    own root section; for the thumb its own sections on its bones (the span
 *    law is observed on the fingers);
 * 2. the joint swellings ({@link AutoMovieHumanDigitJointRelief}) at the two
 *    distal joints, all round the section;
 * 3. the palmar flexion creases ({@link AutoMovieHumanDigitCrease}), grooves of
 *    the palmar depth;
 * 4. the fingertip pulp ({@link AutoMovieHumanHandWindow.PULP}) on the palmar
 *    side of the distal phalanx;
 * 5. the nail plate ({@link AutoMovieHumanNailPlate}), whose transverse arch sets
 *    the dorsal midline's curvature over the plate, and the proximal nail fold
 *    ({@link AutoMovieHumanNailFold}) behind its root.
 *
 * Every relief vanishes with its slope and curvature at its window's edge, so
 * the profile is C2 along the line wherever the base is.
 */
export namespace AutoMovieHumanDigitProfile {
  /**
   * A finger's base section from the span law, scaled to its root section.
   *
   * @param root The finger's own half width and half depth at its root, mm.
   * @param stations Arc lengths of the root, PIP, DIP and the cap's start, mm.
   * @param knots Optional per-ray width and depth readings in web units.
   */
  export function span(
    root: IAutoMovieHumanDigitProfile.SpanRoot,
    stations: IAutoMovieHumanDigitProfile.SpanStations,
    knots?: IAutoMovieHumanDigitSpan.Knots,
  ): IAutoMovieHumanDigitProfile.SpanResult {
    return humanDigitProfileSpan(root, stations, knots);
  }

  /**
   * The windows of the profile's reliefs narrower than a joint's turn, which
   * the digit's stations must resolve (`AutoMovieHumanDigitStations`): the
   * palmar creases, the proximal nail fold's band behind the plate's root and
   * the plate's apex window over its length.
   *
   * @param input The digit's base and loci.
   */
  export function windows(
    input: IAutoMovieHumanDigitProfile.IInput,
    params?: IHumanNailPlateParams,
  ): IAutoMovieHumanDigitProfile.IWindow[] {
    return humanDigitProfileWindows(
      input,
      humanDigitProfilePlateOf(input, params),
    );
  }

  /**
   * The nail plate's window along the line: its root, its free edge at the
   * cap's start, and its width, the window the skin's nail part takes on the
   * digit's chain.
   *
   * @param input The digit's base and loci.
   */
  export function nail(
    input: IAutoMovieHumanDigitProfile.IInput,
    params?: IHumanNailPlateParams,
  ): IAutoMovieHumanDigitProfile.INailResult {
    return humanDigitProfileNail(
      input,
      humanDigitProfilePlateOf(input, params),
    );
  }

  /**
   * The section shape at every arc length.
   *
   * @param input The digit's base and loci.
   */
  export function of(
    input: IAutoMovieHumanDigitProfile.IInput,
    params?: IHumanNailPlateParams,
  ): IAutoMovieHumanDigitProfile.OfResult {
    return humanDigitProfileOf(input, humanDigitProfilePlateOf(input, params));
  }
}
