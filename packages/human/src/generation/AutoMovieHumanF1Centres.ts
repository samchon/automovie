import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_CENTRES_ANCHORS } from "../internal/native-body/f1-centres/HUMAN_F1_CENTRES_ANCHORS";
import { humanF1CentresDescribe } from "../internal/native-body/f1-centres/humanF1CentresDescribe";
import { humanF1CentresInventory } from "../internal/native-body/f1-centres/humanF1CentresInventory";
import { humanF1CentresLocal } from "../internal/native-body/f1-centres/humanF1CentresLocal";
import { humanF1CentresOffsets } from "../internal/native-body/f1-centres/humanF1CentresOffsets";
import { humanF1CentresPath } from "../internal/native-body/f1-centres/humanF1CentresPath";
import { humanF1CentresTurns } from "../internal/native-body/f1-centres/humanF1CentresTurns";

/**
 * f1's centres before her curves (the Human skill's Centres Before Curves): which points every part is lofted about, what kind each is,
 * the rule that generates it from the joint centres, the segment frames and the person's measures, and how far each path stands from
 * its own sections and from its bone.
 *
 * A path is the engine's jointed axis (`AutoMovieEngineViewAxis.jointed`): straight runs between consecutive centres and, at each interior
 * centre, a turn of half arclength `h` whose angle follows the quintic smoothstep, so the tangent and the curvature are continuous. The
 * turn cuts its corner by a set-back, so the path does not pass through an interior centre: it stands inside the corner there.
 *
 * Three kinds of centre make a path. A joint centre is an articulated joint of the bind skeleton (the origin of its segment); it moves
 * with the segment lengths (`AutoMovieHumanF1SegmentLengths`). A segment origin that is no joint is set by landmarks (the hip centres'
 * midpoint, suprasternale, the bitragion midpoint, tragion, subnasale, the breast's frame). An authored path datum is a point stored in
 * a segment's frame that no joint or landmark defines; each is generated here by a declared offset law in its bone's frame, with f1's
 * own offset as the provisional value, exact at f1.
 *
 * Turn half lengths stay f1's stored values. Read against the section's mean guide reach at each turn (`turns`), they follow no law of
 * the section's size: the digits' are 5 mm at every joint (0.37 to 0.83 of the reach), the helix's 3 mm and the antihelix's 2 mm, and the
 * limbs' run from 0.24 of the reach (the ball of the foot) to 1.5 (the ankle), larger where the turn's angle is larger. They are authored
 * per joint, so no law replaces them here.
 */
export namespace AutoMovieHumanF1Centres {
  /** What a path centre is. */
  export type Kind = "joint" | "origin" | "datum";

  /**
   * One path centre's inventory row.
   *
   * @evidence contracts/development/design.md#principled-representation The centre's kind, the frame that holds it, where f1's value comes from and the rule that should generate it.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Five members, all read by the centre table.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts A datum with no generating rule yet says so in `rule` rather than passing as a joint.
   * @evidence contracts/development/common.md#meaningful-documentation Each member states what it holds.
   */
  export interface ICentre {
    /** The centre's name in `AutoMovieHumanF1Placing.POINTS`. */
    name: string;
    /** The segment whose frame holds it. */
    frame: string;
    /** Its kind. */
    kind: Kind;
    /** Where f1's value comes from. */
    source: string;
    /** The rule that generates it from joint centres, segment frames and the person's measures. */
    rule: string;
  }

  /**
   * One turn of a path, measured.
   *
   * @evidence contracts/development/design.md#principled-representation The engine's own turn (angle, set-back, station) beside the section's size there, the quantities a half-length law would relate.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Each member is one column of the turn table.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts The section's size is read from the family's own fields, not from a loft.
   * @evidence contracts/development/common.md#meaningful-documentation Members state units.
   */
  export interface ITurn {
    /** The interior centre's name. */
    centre: string;
    /** The stored half arclength, mm. */
    half: number;
    /** The turn's angle, radians. */
    angle: number;
    /** How far the turn leaves each segment's line before the centre, mm. */
    setback: number;
    /** How far the path stands from the centre at the turn's middle, mm. */
    gap: number;
    /** The station of the turn's middle, mm. */
    station: number;
    /** The mean of the section's four guide reaches at that station, mm; null outside the family's knots. */
    radius: number | null;
  }

  /**
   * How far a path stands from its section and from its bone at one station.
   *
   * @evidence contracts/development/design.md#principled-representation The section's centre as the mean of its four guide extremes in the section chart, and the path point's distance to the bone line.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Three members, the offset table's columns.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts A family without a bone line reports null, not zero.
   * @evidence contracts/development/common.md#meaningful-documentation Members state units and frames.
   */
  export interface IOffset {
    /** The station, mm. */
    station: number;
    /** The mean of the four guide extremes in the section chart `[u, v]`, mm from the path point. */
    centroid: [number, number];
    /** The path point's distance to the bone line, mm; null where the family has no bone line or the station lies past its ends. */
    bone: number | null;
  }

  /**
   * The authored path datums that follow a joint centre of their own frame: each keeps f1's offset from that joint centre in the frame
   * they share. The arm's path starts inside the thorax below the glenohumeral centre and the armpit's cutters stand beside it, so all
   * of them follow the shoulder's joint centre when a shoulder breadth moves it. Provisional: one person gives the offset, not its law.
   */
  export const ANCHORS = HUMAN_F1_CENTRES_ANCHORS;

  /**
   * One centre's inventory row: its kind by the placing table, and its generating rule.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A point at its segment's origin is a joint centre when the segment is articulated and a landmark origin otherwise; any other point is an authored datum whose rule is stated by its frame and role.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Kind from the table, rule from one ordered list of cases.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An unknown point is refused; a datum with no law yet is named unresolved in its rule.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure description coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
   */
  export function describe(name: string): ICentre {
    return humanF1CentresDescribe(name);
  }

  /**
   * Every path's centres, described, by family name.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Reads the placing table's paths, the one list of what each family is lofted about.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One `describe` per centre.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No family is skipped: cutters and ear parts are listed with the body.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the table.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure listing coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh records.
   */
  export function inventory(): Record<string, ICentre[]> {
    return humanF1CentresInventory();
  }

  /**
   * A stored point's local coordinates at a person: spread or scaled with its segment (`AutoMovieHumanF1SegmentLengths.local`), then, for
   * an anchored datum (`ANCHORS`), moved by its joint centre's own move in the frame they share. Any other datum of the thorax rides the
   * trunk's wall (`AutoMovieHumanF1TrunkLength.local`). At f1's lengths and chain the stored coordinates themselves are returned.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The offset law: datum = joint centre + (f1 datum - f1 joint centre), both in the frame that holds them; f1's offset is the provisional value.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One length map and one anchored translation.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An anchor that is not a child of the datum's frame is refused; an unmoved anchor adds nothing, so f1 is exact bit for bit.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work plus one chain lookup.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The stored coordinates are borrowed when nothing moves.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the stored triple or one new triple.
   */
  export function local(name: string, fields: IAutoMovieHumanF1SegmentLengths.IFields | undefined = undefined, chain?: readonly IAutoMovieHumanSegmentJoint[]): AutoMovieVector3Tuple {
    return humanF1CentresLocal(name, fields, chain);
  }

  /**
   * A family's path centres at a person, figure frame, mm: each centre of `AutoMovieHumanF1Placing.PATHS` through the person's chain
   * (`AutoMovieHumanF1SegmentLengths.chain`, or the given chain) and pose. With f1's lengths, the stored chain and no pose the stored
   * centres are reproduced bit for bit.
   *
   * @evidence contracts/development/implementation.md#principled-implementation `o + A q` of each centre's local coordinates in its segment's frame, the placing table's own definition, on the chain the lengths make.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One chain, one frame map, one point per centre.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A family the table has no path for is refused; no centre is interpolated.
   * @evidence contracts/development/implementation.md#efficient-algorithms One chain composition and constant work per centre.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work f1 borrows the reference frames through `AutoMovieHumanF1Placement.frames`.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh points.
   */
  export function path(
    family: string,
    fields: IAutoMovieHumanF1SegmentLengths.IFields | undefined = undefined,
    chain?: readonly IAutoMovieHumanSegmentJoint[],
    pose?: IAutoMovieHumanF1Placement.IPose,
  ): AutoMovieVector3Tuple[] {
    return humanF1CentresPath(family, fields, chain, pose);
  }

  /**
   * A family's turns, measured: each interior centre's stored half length beside the turn's angle, set-back, distance from its centre and
   * the section's mean guide reach at the turn's middle.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The angle, set-back and station are the engine's own path preparation; the gap is the path point's distance to the centre at the turn's middle.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One path preparation and one section read per turn.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An inadmissible path is refused with the engine's reason; a turn outside the family's knots reports a null section radius.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the turns.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure measurement coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns plain records.
   */
  export function turns(family: IAutoMovieHumanConicLoft.IFamily): ITurn[] {
    return humanF1CentresTurns(family);
  }

  /**
   * How far a family's path stands from its sections' own centres and from its bone line, at every knot.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The section's centre is the mean of its four guide extremes in the chart about the path point (zero when the path is the section's centre line); the bone distance is the path point's distance to the polyline through the joint centres.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One section read and one point-to-polyline distance per knot.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Reads the stored fields only, no loft; a family with fewer than two joint centres reports no bone distance.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the knots times the bone line's segments.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure measurement coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns plain records.
   */
  export function offsets(family: IAutoMovieHumanConicLoft.IFamily): IOffset[] {
    return humanF1CentresOffsets(family);
  }
}
