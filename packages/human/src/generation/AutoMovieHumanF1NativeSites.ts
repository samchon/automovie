import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";
import type { AutoMovieHumanPathRuns } from "./AutoMovieHumanPathRuns";
import { HUMAN_F1_NATIVE_SITES_F1 } from "../internal/calibration/f1-native-sites/HUMAN_F1_NATIVE_SITES_F1";
import { HUMAN_F1_NATIVE_SITES_REFERENCE } from "../internal/calibration/f1-native-sites/HUMAN_F1_NATIVE_SITES_REFERENCE";
import { humanF1NativeSitesCarry } from "../internal/calibration/f1-native-sites/humanF1NativeSitesCarry";
import { humanF1NativeSitesEvaluate } from "../internal/calibration/f1-native-sites/humanF1NativeSitesEvaluate";
import { humanF1NativeSitesMaps } from "../internal/calibration/f1-native-sites/humanF1NativeSitesMaps";
import { humanF1NativeSitesResolve } from "../internal/calibration/f1-native-sites/humanF1NativeSitesResolve";
import { humanF1NativeSitesRuns } from "../internal/calibration/f1-native-sites/humanF1NativeSitesRuns";
import { humanF1NativeSitesWindows } from "../internal/calibration/f1-native-sites/humanF1NativeSitesWindows";


/**
 * The one owner of the native path's measurement sites: where each tissue field is read on its family's path, by the site's published
 * definition (ISO 8559-1:2017, ISO 7250-1:2017, ANSUR II), evaluated on f1's stored families, frames, datums and port loops.
 *
 * Every site is a path station, mm, with the run of its path that carries it to another person: the stretch between two path
 * centres (a limb's joints) or, on the trunk's one straight path, between the segment origins (the hip centres' midpoint, suprasternale,
 * the bitragion midpoint). A person's site keeps its run and its tau (`AutoMovieHumanPathRuns.map`), so the site follows the person's
 * segment lengths and is the reference station exactly at f1's.
 *
 * A definition is evaluated on the reference, never on the person's generated wall: a site such as the widest calf read on a wall that its
 * own caliper generates would be circular. Sites whose definition f1's skin cannot show (the thyroid cartilage, the head's own boundary)
 * are `provisional`: f1's authored station, carried by its run and tau, until a definition is readable.
 *
 * Findings against the stations the native path held before this owner (2026-11-17), kept as the definitions give them:
 * - the hand's site stands at 579.37 mm, 39.37 mm past the former 540: 540 was a mid-palm proxy, and ISO 7250-1 6.3.3 and ANSUR II take
 *   the hand's breadth and circumference at the metacarpal heads;
 * - the foot's site stands at 964.21 mm, 16.21 mm past the former 948: 948 was a forefoot knot, and ANSUR II takes the ball of the foot
 *   over the first and fifth metatarsal heads;
 * - omphalion stands at 267.42 mm against 268.6 (the navel net's pit on the bare wall), the hip level at 105 against 104 (the scan's
 *   1 mm grid) and the bust point at 474.65 against 475.16 (the apex scan's 128 phases); every other site agrees within 0.003 mm.
 * A consumer that still anchors a profile or a tape at a former station reads another section than the calibration's caliper.
 */
export namespace AutoMovieHumanF1NativeSites {
  /** A path station's run: its path centres or segment origins, its index on the path and its normalized place. */
  export interface IRun {
    /** The run's first end: a path centre or segment origin by name. */
    from: string;

    /** The run's last end. */
    to: string;

    /** The run's index among the path's runs. */
    index: number;

    /** `(s - start) / (end - start)` on the reference path. */
    tau: number;
  }

  /** One measurement site on a family's path. */
  export interface ISite {
    /** The family whose path holds the site. */
    family: "trunk" | "arm" | "hand" | "leg";

    /** The site's path station, mm, arclength from the path's first centre. */
    station: number;

    /** The written definition the station is read by, with its standard. */
    definition: string;

    /** `definition`: read by its definition on the reference; `provisional`: f1's authored station of an unreadable definition. */
    basis: "definition" | "provisional";

    /** The run that carries the site to another person. */
    run: IRun;

    /** The bind segment whose length or frame carries the run (`SEGMENTS`), by its chain name. */
    segment: string;
  }

  /** A digit's measurement site on its own path. */
  export interface IDigitSite {
    /** The digit family whose path holds the site, by its name. */
    family: string;

    /** The site's station on that path, mm, arclength from its first centre (the digit's first joint). */
    station: number;

    /** The written definition the station is read by. */
    definition: string;
  }

  /** Every site of the native path. */
  export interface ISites {
    /** The trunk's wall sites, the trunk path's stations. */
    wall: Record<"hip" | "omphalion" | "underbust" | "bust" | "neck" | "head", ISite>;

    /** The arm's sites on its path; the wrist lies on the hand family's domain of the same path. */
    arm: Record<"upperArm" | "elbow" | "forearm" | "wrist", ISite>;

    /** The leg's sites on its path. */
    leg: Record<"thigh" | "knee" | "calf" | "ankle", ISite>;

    /** The hand's metacarpal site on the hand family and the foot's ball site on the leg family. */
    extremities: Record<"hand" | "foot", ISite>;

    /**
     * The representative finger's and toe's caliper sites, each a station of that digit's own path, mm. A digit's girth has no field of
     * its own yet (one finger and one toe stand for theirs), so the site is the representative digit's; the station is a material
     * station of the digit's path and is carried to a person by that path's own map.
     */
    digits: Record<"finger" | "toe", IDigitSite>;

    /** The run ends of each path, mm: trunk by segment origins, limbs by path centres. */
    runs: Record<"trunk" | "arm" | "hand" | "leg", number[]>;

    /** The blend window's half length at each interior run end of each path, mm (`windows`); absent, every window is zero. */
    windows?: Record<"trunk" | "arm" | "hand" | "leg", number[]>;
  }

  /** What a site reads: the person's frames, datums, families and the mammary port loops, as one assembly holds them. */
  export interface IInput {
    /** Every segment's frame at the pose, in the figure's frame. */
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

    /** A stored datum in the figure's frame, mm. */
    point: (name: string) => AutoMovieVector3Tuple;

    /** The families whose paths hold sites. */
    body: Record<"trunk" | "arm" | "hand" | "leg" | "breast", IAutoMovieHumanConicLoft.IFamily>;

    /** The breast's stored port loops on the trunk's chart; the first is the stored side's. */
    roots: IInputRoots;

    /** The representative finger's and toe's families, the digits whose calipers stand for their hand's and foot's digits. */
    digits: Record<"finger" | "toe", IAutoMovieHumanConicLoft.IFamily>;
  }

  /** The roots object of {@link IInput}. */
  export type IInputRoots = {
    /** The breast's port loops; the first is the stored side's. */
    breast: readonly IAutoMovieConstructionPortLoop[];
  };

  /**
   * The run ends of a person's four paths, mm. The trunk's path is straight, so its run ends are the projections of the pelvis's, the
   * thorax's and the head's frame origins on it, between 0 and its length; a limb's are its path's nearest approaches to its centres.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The trunk's runs end at the segment origins whose offsets are the trunk lengths; the limbs' at their path centres, the limb law's joints.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One projection per trunk origin and one `AutoMovieHumanPathRuns.ends` per limb path.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An absent segment frame is refused; non-increasing run ends are refused by the limb reader and by the map that consumes them.
   * @evidence contracts/development/implementation.md#efficient-algorithms One millimetre scan of each limb path per interior centre.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work `evaluate`, `carry` and `maps` all read their runs here.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns four fresh arrays.
   */
  export function runs(input: IInput): ISites["runs"] {
    return humanF1NativeSitesRuns(input);
  }

  /**
   * The half length of the blend window at every interior run end of a person's four paths, mm, for the smooth material map
   * (`AutoMovieHumanPathRuns.smooth`). A limb's are its turns' own half lengths: the stretch of path the joint already bends over.
   * The trunk's path has no turn, so each of its windows is the wall's mean guide reach at that run end (a change of length at a
   * segment origin spreads over about the wall's own radius there), held to half of each neighbouring run so no two windows overlap.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A limb's window is its joint's turn; the trunk's is the section's own size at the segment origin, bounded by the runs it lies between.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure The limbs' halves are borrowed; the trunk takes one section read per origin.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A run end outside the trunk's knots takes no window rather than an extrapolated section.
   * @evidence contracts/development/implementation.md#efficient-algorithms Three section reads.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Reads the runs once through `runs`.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns four fresh arrays.
   */
  export function windows(input: IInput): ISites["runs"] {
    return humanF1NativeSitesWindows(input);
  }

  /**
   * The material station map of each path from the reference to a person: every knot, tip, window and site of a family is carried by
   * its run, each run end going to its run end, with the two neighbouring runs' ratios blended over each run end's window
   * (`AutoMovieHumanPathRuns.smooth`, `windows`), so the map and its first two derivatives are continuous and a source function composed
   * with it keeps its own continuity. A station inside a window is carried by the blended map; outside the windows by its run's ratio. A
   * person whose run ends are the reference's numbers gets the shared identity, which returns its input bit for bit.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The limb law's station law (a segment's length moves its run's far end, the run's stations follow and the next run translates), made twice differentiable across each joint's own turn.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One map per path from the two run tables.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Mismatched or non-increasing runs are refused by the map; nothing is clamped.
   * @evidence contracts/development/implementation.md#efficient-algorithms One run evaluation of the person and four constant-size closures.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The reference's runs are read from its one evaluation.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Each closure retains two run arrays.
   */
  export function maps(reference: ISites, person: IInput): Record<keyof ISites["runs"], AutoMovieHumanPathRuns.IMap> {
    return humanF1NativeSitesMaps(reference, person);
  }

  /**
   * The ANSUR II and ISO 8559-1 sites of the native path read by their definitions on `input` itself.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Each site is its standard's definition on the stored families, frames, datums and loops: path stations nearest joint centres and landmark midpoints, girth extrema in their runs, the lowest station of the mammary landmark loop, the breast's most anterior point and the navel net's pit on the median line.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One evaluation per site, all sharing one run table per path.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No station is a stored material address except the two provisional sites, named as such; an unreadable section is skipped, never zero-filled.
   * @evidence contracts/development/implementation.md#efficient-algorithms Path scans every millimetre, three girth scans over parts of two runs at 360 phases and one 65 by 128 breast scan; no loft or skin is built.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The reference evaluation is done once at load (`REFERENCE`) and every person is carried from it.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns plain site records; readers and sources are released with the call.
   */
  export function evaluate(input: IInput): ISites {
    return humanF1NativeSitesEvaluate(input);
  }

  /**
   * The reference sites carried to a person by their runs: each keeps its run and tau on the person's path. A person whose run ends are
   * the reference's numbers keeps every station bit for bit.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A site moves with its run (`AutoMovieHumanPathRuns.map`), so a segment length moves its sites and the next run's sites translate.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One material map per path, applied to every site of that path.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Definitions are not re-read on the person's generated wall, which would be circular; mismatched run counts are refused by the map.
   * @evidence contracts/development/implementation.md#efficient-algorithms One run evaluation per path of the person and one map read per site.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Reuses the reference evaluation and its definitions' text.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns fresh site records only.
   */
  export function carry(reference: ISites, person: IInput): ISites {
    return humanF1NativeSitesCarry(reference, person);
  }

  /** f1 as stored, at the reference pose: the families of `AutoMovieHumanF1.BODY`, the placing table and the stored mammary loops. */
  export const F1 = HUMAN_F1_NATIVE_SITES_F1;

  /** f1's sites by their definitions, evaluated once. */
  export const REFERENCE = HUMAN_F1_NATIVE_SITES_REFERENCE;

  /**
   * A person's sites: the reference's carried by the person's runs.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Delegates to `carry` from the one reference evaluation.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One call.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nothing is re-fitted to the person.
   * @evidence contracts/development/implementation.md#efficient-algorithms As `carry`.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Shares `REFERENCE`.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources As `carry`.
   */
  export function resolve(person: IInput): ISites {
    return humanF1NativeSitesResolve(person);
  }
}
