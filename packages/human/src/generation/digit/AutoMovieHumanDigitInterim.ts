import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitWalk,
} from "@automovie/interface";

import { humanDigitInterimFinger } from "../../internal/digit/digit-interim/humanDigitInterimFinger";
import { humanDigitInterimWalk } from "../../internal/digit/digit-interim/humanDigitInterimWalk";

/**
 * The digits' walks from their published joints. Each finger and the thumb
 * takes its breadth and tape at its two joints nearest the tip
 * (`AutoMovieHumanDigitJoints`, Rastgoo Balov et al. 2026, scaled by the
 * person's hand length). Its depth there is the one whose inscribed ellipse
 * with that breadth runs the tape (`AutoMovieHumanArmInterim.ellipseDepth`).
 *
 * The joint nearer the knuckle (the proximal interphalangeal joint, the
 * thumb's metacarpophalangeal joint) holds from the base to that joint, the
 * shaft between the two joints takes their mean, and the joint nearest the
 * tip (the distal interphalangeal joint, the thumb's interphalangeal joint)
 * holds to the end. No source splits a digit's depth about its bone, so the
 * split is even, and the section is the ellipse's conic. The tip stands half
 * the end's depth past the last centre, a dome's reach.
 *
 * The toes take theirs from the forefoot (`AutoMovieHumanFootInterim.toes`).
 */
export namespace AutoMovieHumanDigitInterim {
  /**
   * A finger's or the thumb's walk.
   *
   * @param name The chain name.
   * @param centres The joints from the knuckle (or thumb CMC) followed by the declared skin apex. The terminal centre is set back by the cap reach once.
   * @param dorsal The back of the hand's direction.
   * @param sex The person's sex.
   * @param handLength The person's hand length, world mm.
   * @param digit 1 (thumb) to 5 (little).
   * @param scale Calibration millimetres per world millimetre.
   * @returns The walk's input.
   */
  export function finger(
    name: string,
    centres: AutoMovieVector3Tuple[],
    dorsal: AutoMovieVector3Tuple,
    sex: AutoMovieHumanSex,
    handLength: number,
    digit: 1 | 2 | 3 | 4 | 5,
    scale: number,
  ): IAutoMovieHumanDigitWalk.IInput {
    return humanDigitInterimFinger(
      name,
      centres,
      dorsal,
      sex,
      handLength,
      digit,
      scale,
    );
  }

  /**
   * A digit's walk from its two joint laws.
   *
   * @param name The chain name.
   * @param centres The centres from the base to the tip.
   * @param dorsal The digit's back direction.
   * @param near The law at the joint nearer the base.
   * @param far The law at the joint nearer the tip.
   * @returns The walk's input.
   */
  export function walk(
    name: string,
    centres: AutoMovieVector3Tuple[],
    dorsal: AutoMovieVector3Tuple,
    near: IAutoMovieHumanDigitWalk.ISiteLaw,
    far: IAutoMovieHumanDigitWalk.ISiteLaw,
  ): IAutoMovieHumanDigitWalk.IInput {
    return humanDigitInterimWalk(name, centres, dorsal, near, far);
  }
}
