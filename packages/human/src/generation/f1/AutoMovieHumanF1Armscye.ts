import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionChartPoint,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_F1_ARMSCYE_CARRIED_MM } from "../../internal/native-body/f1-armscye/HUMAN_F1_ARMSCYE_CARRIED_MM";
import { HUMAN_F1_ARMSCYE_LANDMARKS_MM } from "../../internal/native-body/f1-armscye/HUMAN_F1_ARMSCYE_LANDMARKS_MM";
import { HUMAN_F1_ARMSCYE_NEAR_MM } from "../../internal/native-body/f1-armscye/HUMAN_F1_ARMSCYE_NEAR_MM";
import { HUMAN_F1_ARMSCYE_RING_MM } from "../../internal/native-body/f1-armscye/HUMAN_F1_ARMSCYE_RING_MM";
import { humanF1ArmscyeCreate } from "../../internal/native-body/f1-armscye/humanF1ArmscyeCreate";
import { humanF1ArmscyeSurface } from "../../internal/native-body/f1-armscye/humanF1ArmscyeSurface";
import type { IHumanArmscyeParams } from "../../internal/trunk-connections/armscye/IHumanArmscyeParams";
import type { AutoMovieHumanLandmarkSurface } from "../body/measurement/AutoMovieHumanLandmarkSurface";
import { HUMAN_F1_ARMSCYE_PARAMS } from "./HUMAN_F1_ARMSCYE_PARAMS";

/**
 * The armscye's loop, generated for the person from the two fields that meet there: where the arm's wall, carried inward of its first
 * knot, crosses the trunk's skin nearest the arm's root ring, and that ring itself where the two skins run together.
 *
 * Round the shoulder the trunk's skin and the arm's are two readings of one skin. Measured on f1 by the reference conic family's
 * armscye join (`docs/techniques/armscye-join.md`): under the arm and at the two fold feet
 * the arm's wall leaves the trunk's solid transversally, at 23 to 90 degrees, between stations 26 and 36 of the arm's path; over the
 * cap the two skins weave through each other within half a millimetre and cross at grazing angles all along. One closed contact
 * therefore stands a few millimetres either side of the arm's ring at `RING`, and it is found, not stored: every point of it is a
 * function of the two sources, so a person whose arm or trunk changes gets her own loop, and a posed arm its own.
 *
 * The loop is handed to the engine as `IAutoMovieConstructionPort.ILoop` on the trunk's chart, the declared contact of a shared-loop
 * join (`IAutoMovieConstructionJoin.loop`): the engine reads the turn between the two surfaces round it and sets each rail by the
 * fold's law, so the cap needs no band to turn and the armpit no cutter.
 */
export namespace AutoMovieHumanF1Armscye {
  /**
   * The generated contact.
   */
  export interface IContact {
    /** The loop on the trunk's chart, `count` shares about its own centre. */
    loop: IAutoMovieConstructionPortLoop;

    /** The arm's chart point at clock 0: station in metres and phase in radians. */
    part: IAutoMovieConstructionChartPoint;

    /** The trunk's chart point at clock 0: station in metres and phase in radians. */
    host: IAutoMovieConstructionChartPoint;

    /** The largest distance between the arm's face and the trunk's skin on the loop, mm: what the join's tolerance must admit. */
    gap: number;

    /** The loop's station on the arm's path at each arm phase read, mm, after fairing. */
    stations: number[];
  }

  /**
   * How the contact's station is sought at each phase of the part: about a ring of the part (`ring`, the crossing nearest it within
   * `near` mm of its path, and the ring itself where there is none), or as the last station at which the part's station line leaves
   * the host within `within` mm of the face's start (`outermost`), for a part whose path leaves the host obliquely; or where the
   * part's station line passes the dividing surface the two parts were fitted either side of (`surface`, positive on the part's side).
   * The first two read the crossing of the two fitted walls, which is the contact only where both walls are skin: fitted either side
   * of one surface, the host's wall past it and the part's before it are closures, and their crossing is nobody's curve (measured on
   * f1: it jumped between arm stations 74 and 119 over the shoulder's cap). The third reads the surface itself, where both are skin
   * (`AutoMovieHumanJoinLoop`), and is not faired: a skin cut by a smooth surface is a smooth curve.
   */
  export type IRule = IRingRule | IOutermostRule | ISurfaceRule;

  /** Search on either side of the given arm-path ring up to the stated distance. */
  export interface IRingRule {
    /** Discriminates the ring search. */
    type: "ring";

    /** The ring of the part's path the search centres on. */
    ring: number;

    /** Millimetres along the part's path searched on each side of `ring`. */
    near: number;
  }

  /** Take the last station at which the part's station line leaves the host. */
  export interface IOutermostRule {
    /** Discriminates the outermost search. */
    type: "outermost";

    /** Millimetres from the face's start the search covers. */
    within: number;
  }

  /** Take the station where the part's station line passes the dividing surface. */
  export interface ISurfaceRule {
    /** Discriminates the dividing-surface search. */
    type: "surface";

    /** Signed side of a point, positive on the part's side of the surface. */
    side: (p: readonly number[]) => number;
  }

  /**
   * The arm's root ring the contact is sought about, mm of the arm's path: one millimetre before its first knot, which stands 2 mm
   * outside the armpit's sagittal plane (`AutoMovieHumanF1Joints.armpit`). The trunk owns the skin medial of that plane and the arm the
   * skin lateral of it, so the two fields were fitted to meet there.
   */
  export const RING_MM = HUMAN_F1_ARMSCYE_RING_MM;

  /**
   * How far from the ring a crossing still belongs to the contact, mm of the arm's path. f1's crossings stand 26.4 to 35.8 mm along
   * the path, within 4.8 mm of the ring; a crossing farther off is another meeting of the two walls (the arm's wall re-entering the
   * trunk's front 11 mm inside the ring at the anterior fold), and the ring stands in for the contact there.
   */
  export const NEAR_MM = HUMAN_F1_ARMSCYE_NEAR_MM;

  /** How far before its first knot the arm's face is carried so the contact lies on it, mm: past the deepest crossing by 16 mm. */
  export const CARRIED_MM = HUMAN_F1_ARMSCYE_CARRIED_MM;

  /**
   * The armscye's four landmarks on f1's skin, mm in the thorax's frame: the skin straight above the shoulder joint, the axillary
   * slit's front and back upper ends, and its apex (ISO 8559-1's shoulder point, armpit front and back fold points and armpit point;
   * construction.md, Ports). They are f1's traced points moved onto the skin, read from the reference conic family's armscye loop,
   * whose surface clips the trunk's and the arm's fits. Stored in the thorax's frame they ride the thorax; a law that places them for
   * a person from their measures is not written yet.
   */
  export const LANDMARKS_MM = HUMAN_F1_ARMSCYE_LANDMARKS_MM;

  /**
   * The surface that divides the shoulder's skin between the trunk and the +Z arm: through the four landmarks, about the shoulder
   * joint, its far side toward the elbow (`AutoMovieHumanLandmarkSurface`).
   *
   * @param thorax The thorax's frame at the person.
   * @param shoulder The glenohumeral centre, mm in the figure's frame.
   * @param elbow The elbow's centre, mm.
   */
  export function surface(
    thorax: IAutoMovieHumanSegmentFrame,
    shoulder: Readonly<AutoMovieVector3Tuple>,
    elbow: Readonly<AutoMovieVector3Tuple>,
    params: Pick<IHumanArmscyeParams, "landmarksThoraxMm"> = HUMAN_F1_ARMSCYE_PARAMS,
  ): AutoMovieHumanLandmarkSurface.ISurface {
    return humanF1ArmscyeSurface(thorax, shoulder, elbow, params);
  }

  /**
   * Generate the contact of an arm on a trunk.
   *
   * @param trunk The trunk's complete source, level sections on a straight path.
   * @param arm The arm's complete source on the stored side (+Z), carried inward to at least `RING_MM - NEAR_MM`.
   * @param count The join's column count: the loop's shares.
   * @param rule How the contact is sought; absent, about the arm's ring `RING_MM` within `NEAR_MM`.
   */
  export function create(
    trunk: IAutoMovieViewPart,
    arm: IAutoMovieViewPart,
    count: number,
    rule: IRule | undefined = undefined,
    params: IHumanArmscyeParams = HUMAN_F1_ARMSCYE_PARAMS,
  ): IContact {
    return humanF1ArmscyeCreate(trunk, arm, count, rule, params);
  }
}
