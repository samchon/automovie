import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { IHumanTrunkLengthParams } from "../../internal/trunk-connections/trunk-length/IHumanTrunkLengthParams";
import { HUMAN_F1_TRUNK_LENGTH_ANCHORS } from "../../internal/trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_ANCHORS";
import { HUMAN_F1_TRUNK_LENGTH_BITRAGION } from "../../internal/trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_BITRAGION";
import { HUMAN_F1_TRUNK_LENGTH_END } from "../../internal/trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_END";
import { HUMAN_F1_TRUNK_LENGTH_HIP } from "../../internal/trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_HIP";
import { HUMAN_F1_TRUNK_LENGTH_NECK } from "../../internal/trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_NECK";
import { HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE } from "../../internal/trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE";
import { HUMAN_F1_TRUNK_LENGTH_VAULT } from "../../internal/trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_VAULT";
import { HUMAN_F1_TRUNK_LENGTH_WINDOW_MM } from "../../internal/trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_WINDOW_MM";
import { humanF1TrunkLengthCarry } from "../../internal/trunk/f1-trunk-length/humanF1TrunkLengthCarry";
import { humanF1TrunkLengthLocal } from "../../internal/trunk/f1-trunk-length/humanF1TrunkLengthLocal";
import { humanF1TrunkLengthMap } from "../../internal/trunk/f1-trunk-length/humanF1TrunkLengthMap";
import { humanF1TrunkLengthOffset } from "../../internal/trunk/f1-trunk-length/humanF1TrunkLengthOffset";
import { humanF1TrunkLengthPreimage } from "../../internal/trunk/f1-trunk-length/humanF1TrunkLengthPreimage";
import { humanF1TrunkLengthReliefs } from "../../internal/trunk/f1-trunk-length/humanF1TrunkLengthReliefs";
import type { AutoMovieHumanPathRuns } from "../body/surface/AutoMovieHumanPathRuns";
import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "./HUMAN_F1_TRUNK_LENGTH_PARAMS";

/**
 * How the trunk's length from the hip centres' midpoint to suprasternale
 * (`pelvisToThorax`) enters f1. The trunk, the neck and the head are one family
 * on one straight path (`axisFloor` to `axisCrown`), so the length does not
 * stretch the family's stations: it moves suprasternale along that path, and
 * the material map of the path says where each trunk station stands at the
 * person.
 *
 * The map follows the measured covariation of the trunk's landmarks, not one
 * ratio. In ANSUR II, a landmark's height above trochanterion regressed on the
 * trochanterion-to-suprasternale length rises by more than its share of that
 * length: iliocristale by 0.46 of the change at a share of 0.31, the tenth rib
 * by 0.57 at 0.44, the chest point by 0.72 at 0.67 and the axilla by 0.88 at
 * 0.81. The acromion moves with suprasternale
 * (`docs/sources/ansur-ii-trunk-ratios.md`, women, as f1). Each landmark is a
 * corner of the map at its share of f1's run, where the trunk moves by the
 * slope times the change; between corners the move is linear, and each corner
 * is rounded over `WINDOW_MM` either side so the map is C2 (`map`). Below the
 * hip centres the pelvis is rigid. Above suprasternale the thorax translates.
 *
 * The neck's length (`thoraxToHead`, suprasternale to the bitragion midpoint)
 * moves the head along the same path, and the neck between them stretches as
 * one ramp from suprasternale's level up to the head's underside, where the
 * head stands rigid. That underside is oblique: the jaw's lower border in front
 * (the menton) and the skull's base behind (the occiput), with the mastoid and
 * the ear lobe between (`NECK`). In ANSUR II cervicale moves 0.50 of the neck's
 * change at 0.38 of its length, near the uniform ramp's share at the back. A
 * level section cannot hold an oblique ramp, so the map ramps the neck to the
 * side's level, and two reliefs along the path, one in front and one behind,
 * carry each phase's ramp to its own top (`reliefs`). They vanish under the
 * ears, where the side's level is the top.
 *
 * Trochanterion stands in for the hip centres, as the greater trochanter's top
 * is level with the femoral head's centre. Every share, slope and window is
 * read on women; one person cannot test them, so they are provisional for the
 * cross-person campaign (#3205).
 *
 * Either length moves its far origin along the path, not along the stored
 * offset (`offset`). A longer trunk is taller, not leaning further forward:
 * scaled as a vector, the offset's forward part would push the thorax and the
 * head forward with the length and tilt the path.
 *
 * Whatever the thorax carries below suprasternale is carried by the same map,
 * so it stays on the wall it was laid on (`carry`, `local`): the breast's and
 * the humerus's joint centres, and the thorax's own datums. Carried rigidly
 * with suprasternale instead, the arm's root at station 520 stands 11.5 mm off
 * the wall beneath it at a tenth more length
 * (`docs/techniques/centres-and-paths.md`).
 */
export namespace AutoMovieHumanF1TrunkLength {
  /** One corner of the trunk's material map. */
  export interface IAnchor {
    /** The landmark, by its ANSUR II name. */
    name: string;

    /**
     * Its share of f1's run from the hip centres' midpoint to suprasternale:
     * ANSUR II women's mean height over the mean length.
     */
    share: number;

    /**
     * How far it moves per millimetre of the run's change: ANSUR II women's
     * regression slope.
     */
    slope: number;
  }

  /**
   * The map's corners between the hip centres and suprasternale, in order up
   * the trunk. The data are ANSUR II women, 1,986 subjects, heights above
   * trochanterion regressed on the trochanterion-to-suprasternale length
   * (`docs/sources/ansur-ii-trunk-ratios.md`, "Landmark heights against the
   * trunk's length").
   */
  export const ANCHORS = HUMAN_F1_TRUNK_LENGTH_ANCHORS;

  /**
   * The half window, mm, over which the map's slope turns at each corner. A
   * landmark's height scatters about its regression by 12.5 to 20.7 mm residual
   * SD (women), so the map cannot place its turns more sharply than that. It
   * must also stay under half the least gap between corners (63.8 mm,
   * iliocristale to the tenth rib on f1).
   */
  export const WINDOW_MM = HUMAN_F1_TRUNK_LENGTH_WINDOW_MM;

  /**
   * F1's station of the hip centres' midpoint (the pelvis's origin) on the
   * trunk path, mm.
   */
  export const HIP = HUMAN_F1_TRUNK_LENGTH_HIP;

  /** F1's station of suprasternale (the thorax's origin), mm. */
  export const SUPRASTERNALE = HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE;

  /** F1's station of the bitragion midpoint (the head's origin), mm. */
  export const BITRAGION = HUMAN_F1_TRUNK_LENGTH_BITRAGION;

  /** F1's trunk path length, mm. */
  export const END = HUMAN_F1_TRUNK_LENGTH_END;

  /**
   * The head's underside on f1, where the neck's ramp ends and the head stands
   * rigid above it.
   */
  export interface INeck {
    /**
     * Under the chin, at the median front (phase 0): the menton, the chin's
     * lowest point, mm of station.
     */
    front: number;

    /**
     * Under the ears (phase a right angle either side): below the ear lobe,
     * over the mastoid, mm of station.
     */
    side: number;

    /**
     * At the median back (phase pi): the occiput, level with the bitragion
     * midpoint, mm of station.
     */
    back: number;

    /**
     * The phases, radians from the front, between which the top stands at
     * `side`. Toward the front and the back the top turns to `front` and `back`
     * by the quintic smoothstep in the phase, C2 at both ends.
     */
    flat: readonly [number, number];
  }

  /**
   * F1's neck top. The menton is the station where the trunk's front extreme
   * leaves the throat for the chin, 703 mm between the knots at 696 and 716
   * (`docs/techniques/centres-and-paths.md`). The side stands 16 mm under
   * f1's lowest ear point (the helix, 771.2 mm at 81 degrees), so the ear and
   * its root ride the head. The back is the bitragion midpoint's level, where
   * the occiput turns out from the nape. The side's flat band spans the ear.
   * These are f1's readings and provisional estimates, not population values.
   */
  export const NECK = HUMAN_F1_TRUNK_LENGTH_NECK;

  /**
   * A trunk segment's offset at a person's length: the thorax's from the pelvis
   * (`pelvisToThorax`) or the head's from the thorax (`thoraxToHead`). Its part
   * along the trunk path is solved so the offset's length is the field, and
   * its part square to the path is kept.
   *
   * @param segment The segment whose offset it is, `thorax` or `head`.
   * @param offset F1's stored offset in the parent's frame, mm.
   * @param length The person's length, mm.
   * @returns The person's offset, or the stored one when the length is f1's.
   */
  export function offset(
    segment: "thorax" | "head",
    offset: AutoMovieVector3Tuple,
    length: number,
  ): AutoMovieVector3Tuple {
    return humanF1TrunkLengthOffset(segment, offset, length);
  }

  /**
   * The trunk path's material map at a person: f1's trunk station to the
   * person's, C2. Its move is the sum of three parts, each exact outside its
   * own stretch: the hip centres' shift; the trunk's change carried
   * piecewise-linearly through the hip centres, every anchor and suprasternale,
   * each corner rounded over `WINDOW_MM` either side; and the neck's change
   * carried by one ramp from suprasternale to the neck's side top. Below the
   * hip centres' window only the shift moves a station, above suprasternale's
   * window the trunk's whole change, and above the neck's top the neck's too,
   * so the pelvis and the head stand rigid and one change never leaks into the
   * other's stretch.
   *
   * @param frames The person's segment frames, unposed.
   * @returns The map; the shared identity for f1's frames or whenever the
   *   trunk's ends are f1's.
   */
  export function map(
    frames: IAutoMovieHumanF1Placement.IFrames,
    crown?: AutoMovieVector3Tuple,
    params: IHumanTrunkLengthParams = HUMAN_F1_TRUNK_LENGTH_PARAMS,
  ): AutoMovieHumanPathRuns.IMap {
    return humanF1TrunkLengthMap(frames, crown, params);
  }

  /**
   * The neck's reliefs at a person: one in front and one behind, each a height
   * along the person's trunk path that carries the map's level ramp to the
   * ramp ending at each phase's own top (`NECK`). Empty at f1's neck length.
   *
   * @param frames The person's segment frames, unposed.
   * @returns The reliefs to add to the trunk's.
   */
  export function reliefs(
    frames: IAutoMovieHumanF1Placement.IFrames,
    params: IHumanTrunkLengthParams = HUMAN_F1_TRUNK_LENGTH_PARAMS,
  ): IAutoMovieLoftRelief[] {
    return humanF1TrunkLengthReliefs(frames, params);
  }

  /**
   * The material station a person's trunk station comes from: the map's
   * preimage, by bisection over the path, since the map rises everywhere.
   *
   * @param m The trunk's material map.
   * @param station A station on the person's path, mm.
   * @returns F1's station that the map carries there, mm, within 1e-9 mm.
   */
  export function preimage(m: AutoMovieHumanPathRuns.IMap, station: number): number {
    return humanF1TrunkLengthPreimage(m, station);
  }

  /**
   * The chain with the thorax's children below suprasternale carried by the
   * trunk's map: each joint centre's offset in the thorax's frame moved along
   * the path by what the map leaves it short of suprasternale's own move.
   * f1's chain, or a chain whose trunk is f1's, is returned as given.
   *
   * @param chain The person's chain after its segment lengths.
   * @returns The chain with the thorax's carried children.
   */
  export function carry(
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ): readonly IAutoMovieHumanSegmentJoint[] {
    return humanF1TrunkLengthCarry(chain);
  }

  /**
   * A thorax datum's local coordinates at a person: its stored coordinates
   * moved along the path as `carry` moves a joint centre.
   *
   * @param name The datum's name in `AutoMovieHumanF1Placing.POINTS`; it must
   *   stand in the thorax's frame.
   * @param local Its stored local coordinates, mm.
   * @param chain The person's chain.
   * @returns Its local coordinates at the person.
   */
  export function local(
    name: string,
    local: AutoMovieVector3Tuple,
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ): AutoMovieVector3Tuple {
    return humanF1TrunkLengthLocal(name, local, chain);
  }

  /**
   * Where the head's height starts to stretch on f1, mm: the cranial vault over
   * the ears. The ear reaches 820.7 mm and the nose's band 801.2 mm on f1's
   * trunk path, so the window under this station clears both, and the face,
   * the eyes, the ears and the nose stand rigid on the head.
   */
  export const VAULT = HUMAN_F1_TRUNK_LENGTH_VAULT;
}
