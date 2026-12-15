import { humanFootToeRootFlarePrepareFactor } from "../../../internal/digit/foot-toe-root-flare/humanFootToeRootFlarePrepareFactor";

/**
 * A toe's root flare: the proximal phalanx's base is broader than its shaft and
 * the web's soft tissue fills toward the neighbour, so the toe flares by
 * {@link FLARE} over the shaft's breadth at its metatarsal head, fading to
 * nothing over the first {@link FADE} of the line by a smoothstep. A toe
 * narrowed to its shaft at the web read as a neck.
 */
export namespace AutoMovieHumanFootToeRootFlare {
  /**
   * The flare's factor at a length along the line.
   *
   * @param length The line's length, mm.
   * @returns The factor at a length from the metatarsal head, in millimetres.
   */
  export function prepareFactor(length: number): (s: number) => number {
    return humanFootToeRootFlarePrepareFactor(length);
  }
}
