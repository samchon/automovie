import type { IAutoMovieHumanDigitProfile } from "@automovie/interface";

import { HUMAN_DIGIT_STATIONS_JOINT_STEP } from "../../internal/digit/digit-stations/HUMAN_DIGIT_STATIONS_JOINT_STEP";
import { HUMAN_DIGIT_STATIONS_JOINT_WINDOW } from "../../internal/digit/digit-stations/HUMAN_DIGIT_STATIONS_JOINT_WINDOW";
import { HUMAN_DIGIT_STATIONS_RESOLVE } from "../../internal/digit/digit-stations/HUMAN_DIGIT_STATIONS_RESOLVE";
import { HUMAN_DIGIT_STATIONS_STEP } from "../../internal/digit/digit-stations/HUMAN_DIGIT_STATIONS_STEP";
import { humanDigitStationsOf } from "../../internal/digit/digit-stations/humanDigitStationsOf";

/**
 * Where along a digit's centre line its sections stand.
 *
 * The reference's bone-normal sections of f1's digits stand every 1.9 mm
 * (39 to 52 per finger, 51 on the thumb); a digit with fewer sections than
 * its reference has lost curves the reference holds, so the rule here keeps
 * the reference's density, derived from the digit's own bones and not copied
 * from any person:
 *
 * - one section every {@link STEP} mm of the line from the first section past
 *   the web to where the tip rounds, the reference's spacing;
 * - one every {@link JOINT_STEP} mm within {@link JOINT_WINDOW} mm either side
 *   of each interphalangeal joint, so the turn of the centre line and the
 *   joint's relief window are resolved by more than one section;
 * - one every quarter of a relief's half width within each window of the
 *   profile's narrow reliefs (the palmar creases, the proximal nail fold, the
 *   plate's apex window), so each relief is read as the bump it is;
 * - the tip's three rings, close together, so the cap's sections keep the
 *   rounded end tangent.
 *
 * Counts follow from the digit's length: an adult finger of 55 to 95 mm from
 * its first section gives about 33 to 52 sections.
 */
export namespace AutoMovieHumanDigitStations {
  /** Spacing of a digit's sections along its line, mm: the reference's own spacing of 1.9 mm, rounded. */
  export const STEP = HUMAN_DIGIT_STATIONS_STEP;

  /** Spacing within a joint's window, mm: half the base spacing. */
  export const JOINT_STEP = HUMAN_DIGIT_STATIONS_JOINT_STEP;

  /**
   * Half width of a joint's window, mm: about half of the half-length over
   * which the line turns (the elbow's rule scaled to the joint, 0.9 of its
   * radius, near 8 mm for a finger's PIP), a convention of the hand's joints.
   */
  export const JOINT_WINDOW = HUMAN_DIGIT_STATIONS_JOINT_WINDOW;

  /**
   * Stations per half width inside a relief window: a C2 window read by the
   * loft's cubic spline through samples a quarter of its half width apart
   * keeps its height to about one percent; one or two samples across a
   * window narrower than the base step turn its bump into a step.
   */
  export const RESOLVE = HUMAN_DIGIT_STATIONS_RESOLVE;

  /**
   * The stations of one digit, increasing, from its first section to its cap.
   *
   * @param first Arc length of the first own section along the digit's line, mm.
   * @param cap Arc length where the rounded tip starts, mm.
   * @param joints Arc lengths of the digit's interphalangeal joints along the line, mm.
   * @param windows The profile's narrow reliefs along the line (`AutoMovieHumanDigitProfile.windows`), each of a positive half width.
   * @throws {RangeError} For a window whose half width is not positive, or a station step the line's arc lengths cannot represent.
   */
  export function of(
    first: number,
    cap: number,
    joints: readonly number[],
    windows: readonly IAutoMovieHumanDigitProfile.IWindow[],
  ): number[] {
    return humanDigitStationsOf(first, cap, joints, windows);
  }
}
