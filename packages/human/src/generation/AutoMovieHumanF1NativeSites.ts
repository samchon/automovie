import {
  AutoMovieEngineConstructionPortCurve,
  AutoMovieEngineLoftRelief,
  AutoMovieEngineLoftViewFullSource,
  AutoMovieEngineLoftViewRead,
  AutoMovieEngineLoftViewSource,
  AutoMovieEngineViewChain,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftRelief,
  IAutoMovieLoftViewFullSource,
  IAutoMovieViewAxis,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "./AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "./AutoMovieHumanConicSection";
import { AutoMovieHumanF1Placement } from "./AutoMovieHumanF1Placement";
import "./AutoMovieHumanF1Placing";
import { AutoMovieHumanPathRuns } from "./AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";
import { AutoMovieHumanF1Arm } from "../internal/arm/AutoMovieHumanF1Arm";
import { AutoMovieHumanF1Breast } from "../internal/chest/AutoMovieHumanF1Breast";
import { AutoMovieHumanF1FingerMiddle } from "../internal/digit/AutoMovieHumanF1FingerMiddle";
import { AutoMovieHumanF1Hand } from "../internal/hand/AutoMovieHumanF1Hand";
import { AutoMovieHumanF1Leg } from "../internal/leg/AutoMovieHumanF1Leg";
import { AutoMovieHumanF1RootControls } from "../internal/root-attachment/AutoMovieHumanF1RootControls";
import { AutoMovieHumanF1ToeBig } from "../internal/digit/AutoMovieHumanF1ToeBig";
import { AutoMovieHumanF1Trunk } from "../internal/native-body/AutoMovieHumanF1Trunk";
import { AutoMovieHumanF1NativeSitesData } from "../internal/calibration/AutoMovieHumanF1NativeSitesData";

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

    /** The breast's port loops on the trunk's chart (`AutoMovieHumanF1RootControls.breast`); the first is the stored side's. */
    roots: IInputRoots;

    /** The representative finger's and toe's families, the digits whose calipers stand for their hand's and foot's digits. */
    digits: Record<"finger" | "toe", IAutoMovieHumanConicLoft.IFamily>;
  }

  /** The roots object of {@link IInput}. */
  export type IInputRoots = { breast: readonly IAutoMovieConstructionPortLoop[] };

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
    const { trunk, arm, hand, leg } = input.body;
    const trunkAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(
      trunk,
    );
    const trunkLength: number = AutoMovieHumanPathRuns.length(trunk.centres);
    const foot0: AutoMovieVector3Tuple = [
      ...trunkAxis.at(0).origin,
    ] as AutoMovieVector3Tuple;
    const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.sub(
        [...trunkAxis.at(trunkLength).origin] as AutoMovieVector3Tuple,
        foot0,
      ),
    );
    function origin(name: string): number {
      const found: IAutoMovieHumanSegmentFrame | undefined = input.frames.get(
        name,
      );
      if (found === undefined) throw new Error("native sites need the segment frame " + name);
      return AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanSegmentFrame.sub(found.origin, foot0),
        tangent,
      );
    }
    return {
      trunk: [
        0,
        origin("pelvis"),
        origin("thorax"),
        origin("head"),
        trunkLength,
      ],
      arm: AutoMovieHumanPathRuns.joints(arm.centres, arm.halves),
      hand: AutoMovieHumanPathRuns.joints(hand.centres, hand.halves),
      leg: AutoMovieHumanPathRuns.joints(leg.centres, leg.halves),
    };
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
    const { trunk, arm, hand, leg } = input.body;
    const ends: number[] = runs(input).trunk;
    const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(trunk);
    function reach(s: number): number {
      if (s < trunk.knots[0]! || s > trunk.knots.at(-1)!) return 0;
      const chain: IAutoMovieHumanConicSection.IChain = AutoMovieHumanConicSection.resolve(
        read(s),
        trunk.layout,
      );
      return chain.guides.reduce((sum: number, k: number): number => sum + Math.hypot(chain.input.points[k]![0], chain.input.points[k]![1]), 0) / chain.guides.length;
    }
    return {
      trunk: [1, 2, 3].map((k: number): number =>
        Math.min(
          reach(ends[k]!),
          (ends[k]! - ends[k - 1]!) / 2,
          (ends[k + 1]! - ends[k]!) / 2,
        ),
      ),
      arm: [...arm.halves],
      hand: [...hand.halves],
      leg: [...leg.halves],
    };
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
    const own: ISites["runs"] = runs(person);
    function map(path: keyof ISites["runs"]): AutoMovieHumanPathRuns.IMap {
      return AutoMovieHumanPathRuns.smooth(
        reference.runs[path],
        own[path],
        reference.windows?.[path] ?? reference.runs[path].slice(2).map((): number => 0),
      );
    }
    return {
      trunk: map("trunk"),
      arm: map("arm"),
      hand: map("hand"),
      leg: map("leg"),
    };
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
    const { trunk, arm, hand, leg, breast } = input.body;
    function point(name: string): AutoMovieVector3Tuple {
      return input.point(name);
    }

    // The trunk path is straight: a point's station is its projection on the path from its first centre.
    const trunkAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(
      trunk,
    );
    const trunkLength: number = AutoMovieHumanPathRuns.length(trunk.centres);
    const foot0: AutoMovieVector3Tuple = [
      ...trunkAxis.at(0).origin,
    ] as AutoMovieVector3Tuple;
    const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.sub(
        [...trunkAxis.at(trunkLength).origin] as AutoMovieVector3Tuple,
        foot0,
      ),
    );
    function trunkStation(p: AutoMovieVector3Tuple): number {
      return AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanSegmentFrame.sub(p, foot0),
        tangent,
      );
    }
    const paths: ISites["runs"] = runs(input);
    const trunkRuns: number[] = paths.trunk;
    const armRuns: number[] = paths.arm;
    const legRuns: number[] = paths.leg;
    const armAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(arm);
    const handAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(
      hand,
    );
    const legAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(leg);
    function site(family: ISite["family"], station: number, definition: string, basis: ISite["basis"]): ISite {
      const ends: number[] = paths[family];
      const names: readonly string[] = AutoMovieHumanF1NativeSitesData.ENDS[family];
      const { run, tau } = AutoMovieHumanPathRuns.place(station, ends);
      return {
        family,
        station,
        definition,
        basis,
        run: { from: names[run]!, to: names[run + 1]!, index: run, tau },
        segment: AutoMovieHumanF1NativeSitesData.SEGMENTS[family][run]!,
      };
    }

    // ISO 8559-1 5.3.13 hip level, the buttocks' greatest posterior projection: the largest bare posterior reach of the trunk's side
    // outline from its first knot up to midway between the hip centres' midpoint and suprasternale (above it the back's kyphosis and
    // scapulae project farther, outside the pelvis). The bare wall excludes the `trunk.low` net, as the calipers it locates do.
    const trunkSource: ReturnType<typeof AutoMovieEngineLoftViewSource.create> = AutoMovieEngineLoftViewSource.create(
      AutoMovieHumanConicLoft.source(trunk),
    );
    if (trunkSource === null || trunkSource.source === null) throw new Error("native sites need the trunk's bare source");
    const bare = trunkSource.source;
    // Null where the bare source has no section at the station.
    function posterior(s: number): number | null {
      const values: ReturnType<typeof AutoMovieEngineLoftViewRead.values> =
        AutoMovieEngineLoftViewRead.values(bare, s);
      return !values.success ? null : values.value.extents[2]!;
    }
    const hip: number = AutoMovieHumanPathRuns.extreme(
      posterior,
      trunk.knots[0]!,
      (trunkRuns[1]! + trunkRuns[2]!) / 2,
      AutoMovieHumanF1NativeSitesData.STEP_MM,
      1,
    );

    // ANSUR II omphalion, the centre of the navel: the pit of the `trunk.navel` net, the net that draws the umbilicus. The net is its own
    // mirror image about its middle phase (the median line), so the pit lies on that phase, at the station where the net's height is
    // largest in magnitude. The window's middle is not the navel: the net also carries the skin above and below the pit.
    const navel: IAutoMovieLoftRelief | undefined = (trunk.reliefs ?? []).find(
      (relief: IAutoMovieLoftRelief): boolean => relief.name === "trunk.navel",
    );
    if (navel === undefined) throw new Error("native sites need the trunk's navel net");
    const median: number = navel.phases.start + AutoMovieEngineLoftRelief.width(navel) / 2;
    const omphalion: number = AutoMovieHumanPathRuns.extreme(
      (s: number): number =>
        Math.abs(AutoMovieEngineLoftRelief.height(navel, s, median)[0]),
      navel.stations.start,
      navel.stations.end,
      AutoMovieHumanF1NativeSitesData.PIT_STEP_MM,
      1,
    );

    // ISO 8559-1 5.3.8 under bust level, "directly below breast": the lowest trunk station of the stored side's mammary landmark loop.
    const loop: IAutoMovieConstructionPortLoop | undefined = input.roots.breast[0];
    if (loop?.shape === undefined) throw new Error("native sites need the mammary loop's column controls");
    const underbust: number = Math.min(
      ...AutoMovieEngineConstructionPortCurve.chart(loop, loop.shape.length).addresses.map(([s]: [number, number]): number => s),
    );

    // ISO 8559-1 5.3.4 bust point level, the bust's most anterior point (on the bare breast, not in a bra): the breast source's
    // farthest-forward point over 65 stations by 128 phases, on the trunk path.
    const breastReader: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
      AutoMovieHumanConicLoft.source(breast),
    );
    let apex: AutoMovieVector3Tuple | null = null;
    for (let i: number = 0; i <= 64; ++i) {
      const s: number = breastReader.domain[0] + ((breastReader.domain[1] - breastReader.domain[0]) * i) / 64;
      const at = breastReader.pointAt(s);
      for (let k: number = 0; k < 128; ++k) {
        const p: readonly number[] = at((2 * Math.PI * k) / 128);
        if (apex === null || p[0]! > apex[0]) apex = [p[0]!, p[1]!, p[2]!];
      }
    }
    const bust: number = trunkStation(apex!);

    // The limbs: ANSUR II and ISO 8559-1 girth sites by their landmarks (the limb law's `sites`).
    // Each reader yields null where the family's section is faulted.
    function girth(family: IAutoMovieHumanConicLoft.IFamily): ((s: number) => number | null) {
      const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(
        family,
      );
      return (s: number): number | null => {
        const section: IAutoMovieViewChain.ISection = AutoMovieHumanConicSection.chain(
          read(s),
          family.layout,
        );
        if (section.fault !== null) return null;
        let total: number = 0;
        let previous: [number, number] | null = null;
        let first: [number, number] | null = null;
        for (let j: number = 0; j < AutoMovieHumanF1NativeSitesData.GIRTH_PHASES; ++j) {
          const phi: number = (2 * Math.PI * j) / AutoMovieHumanF1NativeSitesData.GIRTH_PHASES;
          const r: number = AutoMovieEngineViewChain.radius(section, phi);
          const q: [number, number] = [r * Math.cos(phi), r * Math.sin(phi)];
          if (previous !== null) total += Math.hypot(q[0] - previous[0], q[1] - previous[1]);
          first ??= q;
          previous = q;
        }
        return total + Math.hypot(first![0] - previous![0], first![1] - previous![1]);
      };
    }
    const armLength: number = armRuns.at(-1)!;
    const handLength: number = paths.hand.at(-1)!;
    const legLength: number = legRuns.at(-1)!;
    const armGirth: (s: number) => number | null = girth(arm);
    const legGirth: (s: number) => number | null = girth(leg);
    const crotchHeight: number = trunkAxis.at(trunk.knots[0]!).origin[1]!;
    let thigh: number = 0;
    while (thigh < legRuns[1]! && legAxis.at(thigh).origin[1]! > crotchHeight) thigh += 0.25;

    // A digit's site: ISO 7250-1 takes a finger's breadth at a named joint (the proximal one between the proximal and the middle
    // phalanx), so the site is the station of the digit's path at its second centre, the first joint along it past its root. A digit's
    // first knot, where the caliper stood before, is where its fitted skin begins: no joint, and inside the palm's or the foot's envelope
    // once a digit's family starts at its root joint.
    function digit(family: IAutoMovieHumanConicLoft.IFamily, what: string): IDigitSite {
      return ({
      family: family.name,
      station: AutoMovieHumanPathRuns.joints(family.centres, family.halves)[1]!,
      definition: what,
    });
    }

    return {
      runs: paths,
      windows: windows(input),
      digits: {
        finger: digit(
          input.digits.finger,
          "ISO 7250-1 finger breadth, proximal: across the joint between the proximal and the middle phalanx, the station of the finger's path at that joint's centre",
        ),
        toe: digit(
          input.digits.toe,
          "toe breadth across its interphalangeal joint (no ISO or ANSUR II measure names a toe's breadth): the station of the toe's path at that joint's centre",
        ),
      },
      wall: {
        hip: site(
          "trunk",
          hip,
          "ISO 8559-1 5.3.13 hip level: the buttocks' greatest posterior projection, the largest bare posterior reach of the trunk's side outline below midway from the hip centres' midpoint to suprasternale",
          "definition",
        ),
        omphalion: site(
          "trunk",
          omphalion,
          "ANSUR II omphalion: the centre of the navel, the pit of the `trunk.navel` net on the median line",
          "definition",
        ),
        underbust: site(
          "trunk",
          underbust,
          "ISO 8559-1 5.3.8 under bust level, directly below the breast: the lowest trunk station of the mammary landmark loop",
          "definition",
        ),
        bust: site(
          "trunk",
          bust,
          "ISO 8559-1 5.3.4 bust point level: the bare breast's most anterior point",
          "definition",
        ),
        neck: site(
          "trunk",
          AutoMovieHumanF1NativeSitesData.NECK_F1_MM,
          "ISO 8559-1 5.3.2 neck girth just below the thyroid cartilage: unreadable on f1's skin; f1's authored neck-skin station, carried in the suprasternale-to-bitragion run",
          "provisional",
        ),
        head: site(
          "trunk",
          AutoMovieHumanF1NativeSitesData.HEAD_F1_MM,
          "the head's own sections: no published measure; f1's authored head knot, 9 mm above the bitragion midpoint, carried in the bitragion-to-crown run",
          "provisional",
        ),
      },
      arm: {
        upperArm: site(
          "arm",
          AutoMovieHumanPathRuns.nearest(
            armAxis,
            armLength,
            AutoMovieHumanSegmentFrame.mid(point("upperarm"), point("lowerarm")),
          ),
          "ISO 8559-1 upper arm girth at mid upper arm, midway between the acromion and the olecranon (ISAK mid-acromiale-radiale); the shoulder and elbow joint centres stand in for the acromion and olecranon",
          "definition",
        ),
        elbow: site(
          "arm",
          AutoMovieHumanPathRuns.nearest(armAxis, armLength, point("lowerarm")),
          "elbow girth at the elbow joint centre, the epicondyles' level (ISO 7250-1 elbow breadth's landmarks)",
          "definition",
        ),
        forearm: site(
          "arm",
          AutoMovieHumanPathRuns.extreme(
            armGirth,
            armRuns[2]!,
            (armRuns[2]! + armRuns[3]!) / 2,
            AutoMovieHumanF1NativeSitesData.STEP_MM,
            1,
          ),
          "ISO 8559-1 forearm girth, the forearm's maximum relaxed girth: the largest wall girth in the forearm run's proximal half",
          "definition",
        ),
        wrist: site(
          "hand",
          AutoMovieHumanPathRuns.nearest(
            handAxis,
            handLength,
            AutoMovieHumanSegmentFrame.mid(
              point("styloidRadial"),
              point("styloidUlnar"),
            ),
          ),
          "ANSUR II wrist circumference over stylion: the station nearest the radial and ulnar styloids' midpoint",
          "definition",
        ),
      },
      leg: {
        thigh: site(
          "leg",
          thigh,
          "ANSUR II thigh circumference at the gluteal furrow, perpendicular to the thigh: the furrow does not show on f1, so the crotch's height (the trunk's first knot) stands in for it",
          "definition",
        ),
        knee: site(
          "leg",
          AutoMovieHumanPathRuns.nearest(legAxis, legLength, point("calf")),
          "knee girth at the knee joint centre, the femoral epicondyles' level (ISO 8559-1 5.3.22 takes the patella's centre)",
          "definition",
        ),
        calf: site(
          "leg",
          AutoMovieHumanPathRuns.extreme(
            legGirth,
            legRuns[1]!,
            legRuns[2]!,
            AutoMovieHumanF1NativeSitesData.STEP_MM,
            1,
          ),
          "ISO 8559-1 5.3.24 and ANSUR II calf circumference: the widest girth of the shank run",
          "definition",
        ),
        ankle: site(
          "leg",
          AutoMovieHumanPathRuns.extreme(
            legGirth,
            (legRuns[1]! + legRuns[2]!) / 2,
            legRuns[2]!,
            AutoMovieHumanF1NativeSitesData.STEP_MM,
            -1,
          ),
          "ANSUR II ankle circumference, the minimum: the least girth of the shank run's distal half",
          "definition",
        ),
      },
      extremities: {
        hand: site(
          "hand",
          AutoMovieHumanPathRuns.nearest(
            handAxis,
            handLength,
            AutoMovieHumanSegmentFrame.mid(point("index1"), point("pinky1")),
          ),
          "ISO 7250-1 6.3.3 hand breadth at the metacarpals and ANSUR hand circumference at metacarpale: the station nearest the second and fifth metacarpal heads' midpoint",
          "definition",
        ),
        foot: site(
          "leg",
          AutoMovieHumanPathRuns.nearest(legAxis, legLength, point("footBall")),
          "ANSUR II ball of foot circumference over the first and fifth metatarsal heads: the station nearest the ball-of-foot datum",
          "definition",
        ),
      },
    };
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
    const own: ISites["runs"] = runs(person);
    const forward: Record<keyof ISites["runs"], AutoMovieHumanPathRuns.IMap> = maps(
      reference,
      person,
    );
    function moved<K extends string>(group: Record<K, ISite>): Record<K, ISite> {
      return Object.fromEntries(
        (Object.entries(group) as [K, ISite][]).map(
          ([key, value]: [K, ISite]): [K, ISite] => [
            key,
            { ...value, station: forward[value.family](value.station) },
          ],
        ),
      ) as Record<K, ISite>;
    }
    return {
      runs: own,
      windows: windows(person),
      digits: reference.digits,
      wall: moved(reference.wall),
      arm: moved(reference.arm),
      leg: moved(reference.leg),
      extremities: moved(reference.extremities),
    };
  }

  /** f1 as stored, at the reference pose: the families of `AutoMovieHumanF1.BODY`, the placing table and the stored mammary loops. */
  export const F1: IInput = {
    frames: AutoMovieHumanF1Placement.REFERENCE,
    point: (name: string): AutoMovieVector3Tuple =>
      AutoMovieHumanF1Placement.point(name),
    body: {
      trunk: AutoMovieHumanF1Trunk,
      arm: AutoMovieHumanF1Arm,
      hand: AutoMovieHumanF1Hand,
      leg: AutoMovieHumanF1Leg,
      breast: AutoMovieHumanF1Breast,
    },
    roots: { breast: AutoMovieHumanF1RootControls.breast },
    digits: {
      finger: AutoMovieHumanF1FingerMiddle,
      toe: AutoMovieHumanF1ToeBig,
    },
  };

  /** f1's sites by their definitions, evaluated once. */
  export const REFERENCE: ISites = evaluate(F1);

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
    return carry(REFERENCE, person);
  }
}
