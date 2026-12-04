import type {
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanOralCavitySection,
} from "@automovie/interface";

import * as implementation from "../internal/head/humanMouth";

/**
 * The mouth of one person: the oral fissure the skin is opened along, and the
 * frame the teeth, the tongue and the cavity's lining stand in, all placed
 * from the head's own lips in calibration millimetres (forward +X, up +Y,
 * left +Z).
 *
 * Centres first. The lips' contact line, which the head construction draws,
 * is the fissure: a slit along it, a stadium in the face's plane from one
 * cheilion to the other whose half-height is the 0.5 mm station spacing the
 * skin takes near an opening, so no skin edge steps over it and its rim is
 * one loop. The lips meet at rest:
 * across the slit the lining's two inner faces come together at the contact
 * line, so no gap and no tooth shows until the lips part.
 * The upper incisors stand behind the upper lip by the lip's published
 * thickness, their edges below the lip by the published rest display; the
 * occlusal plane runs back from them at Downs' cant. Teeth take their crown
 * sizes from the dental table and stand side by side on the beta arch, the
 * lower arch inside the upper by the overjet. The cavity's lining runs from
 * the slit round the outside of the gums to the pharynx above the angles of
 * the jaw, and the tongue fills its floor inside the lower arch.
 *
 * Everything here is data, so the calibration that carries it can be cloned
 * and compared.
 */
export namespace AutoMovieHumanMouth {
  /** Place the mouth from the head. */
  export function create(
    inputs: IAutoMovieHumanMouthConstruction.IInputs,
  ): IAutoMovieHumanMouthConstruction.IOutput {
    return implementation.create(inputs);
  }

  /** Height of the contact line at a lateral place, flat beyond the cheilia. */
  export function contactAt(
    mouth: IAutoMovieHumanOralAnatomy,
    z: number,
  ): number {
    return implementation.contactAt(mouth, z);
  }

  /** Half-height of the slit at a lateral place: whole, then a half circle at each cheilion. */
  export function slitAt(mouth: IAutoMovieHumanOralAnatomy, z: number): number {
    return implementation.slitAt(mouth, z);
  }

  /** Forward place of a section's wall at a lateral share. */
  export function sweepAt(
    section: IAutoMovieHumanOralCavitySection,
    share: number,
  ): number {
    return implementation.sweepAt(section, share);
  }

  /**
   * Station spacing the skin takes near an opening, mm: the finest station
   * pitch any head chain takes (`AutoMovieHumanHeadStationDensity`).
   */
  export const PITCH = implementation.PITCH;

  /**
   * Distance each side of the closed rim keeps from the contact line, mm:
   * far under any skin edge, and over the float32 resolution of a head's
   * coordinates, so the two sides stay apart in every consumer.
   */
  export const CLOSED = implementation.CLOSED;
}
