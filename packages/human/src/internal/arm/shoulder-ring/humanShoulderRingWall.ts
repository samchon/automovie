import type { IAutoMovieHumanShoulderRing } from "@automovie/interface";
import { humanShoulderGirdleSection } from "../shoulder-girdle/humanShoulderGirdleSection";
import { humanTrunkRingControls } from "../../trunk/trunk-ring/humanTrunkRingControls";

/**
 * The ring of the girdle and the thoracic wall alone at a height, the arm's
 * arc left out: the torso continued above the vault. The trunk's chain reads
 * it above its top layer for its station rule only, so the trunk's top
 * layer carries the derivatives of the torso running on into the shoulders
 * and agrees with the shoulders' chain wherever the arm's arc is absent.
 *
 * @param input What the ring reads.
 * @param y Height, mm.
 * @returns The 256-control section.
 */
export function humanShoulderRingWall(
  input: IAutoMovieHumanShoulderRing.IInput,
  y: number,
): number[] {
  return humanTrunkRingControls(
    humanShoulderGirdleSection(input, y),
  );
}
