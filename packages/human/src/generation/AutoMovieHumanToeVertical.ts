import type {
  IAutoMovieHumanFootConnection,
  IAutoMovieHumanToeVertical,
} from "@automovie/interface";

import { humanToeVerticalCreate } from "../internal/digit/toe-vertical/humanToeVerticalCreate";

/**
 * A toe's origin and plantar edge as one same-clock linear source combination.
 *
 * @evidence contracts/common.md#principled-implementation Root and hidden contacts read the actual parent full field; H=R+P, upper=R and lower=-R share one angle clock, knot partition and two normalized jets.
 * @evidence contracts/common.md#clear-and-simple-design One original vertical owner supplies axis, two radial curves and the nonnegative absolute plantar source.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No independent physical-affine height, point clamp, global dorsal depth or absent-jet zero replacement supplies attachment placement.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes local chord transfer and retained distal depth from a complete shared contact arc, measured joint or cap G2 certificate.
 * @evidence contracts/performance.md#efficient-algorithms A fixed five-knot family uses bounded scalar preparations and constant-time-sized query closures, without loft construction.
 * @evidence contracts/performance.md#reuse-equivalent-work All final curves derive from the same admitted radial/plantar originals and explicit parameter jets.
 * @evidence contracts/performance.md#bound-retention-and-release-resources A toe definition owns four finite outlines, their prepared readers and two parent contacts; no persistent cache or handle exists.
 */
export namespace AutoMovieHumanToeVertical {
  /**
   * Author root contact and retained distal depth together; unavailable parent jets are not invented.
   *
   * @evidence contracts/common.md#principled-implementation Transfers regular physical chord jets through the actual angle Jacobian and authors every final knot's value/two normalized jets by the same linear combination.
   * @evidence contracts/common.md#clear-and-simple-design Two admitted scalar originals determine four final curves and a shared reading closure.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Range admission refuses incompatible source inputs; it never clamps coordinates or treats singular pole derivatives as finite physical2.
   * @evidence contracts/common.md#meaningful-documentation Identifies root/hidden authority, nonnegative absolute floor and physical-versus-parameter derivative units.
   * @evidence contracts/performance.md#efficient-algorithms The fixed five-station family needs six small scalar preparations plus O(n) knot reads, no mesh or repeated loft.
   * @evidence contracts/performance.md#reuse-equivalent-work Original radial and plantar preparations supply all final values/jets; final preparations are reused by every downstream station reading.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The returned toe owner retains only its finite original curves/readers and actual parent contact records.
   */
  export function create(
    stations: readonly number[],
    root: IAutoMovieHumanFootConnection.IChord,
    hidden: IAutoMovieHumanFootConnection.IChord,
    distal: number,
  ): IAutoMovieHumanToeVertical.ISource {
    return humanToeVerticalCreate(stations, root, hidden, distal);
  }
}
