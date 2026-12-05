import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieConstructionBandProfile, IAutoMovieConstructionFill, IAutoMovieConstructionNode, IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieHumanF1NativeRoot, IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewLoft, IAutoMovieViewPart } from "@automovie/interface";
import { humanF1NailsBedded } from "../../digit/f1-nails/humanF1NailsBedded";
import { HUMAN_F1_LAYER_MM } from "./HUMAN_F1_LAYER_MM";
import { HUMAN_F1_NATIVE_CALIBRATION_LEG } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_LEG";
import { HUMAN_F1_NOSE_COLUMNS } from "./HUMAN_F1_NOSE_COLUMNS";
import { HUMAN_F1_NOSE_RAILS_MM } from "./HUMAN_F1_NOSE_RAILS_MM";
import { HUMAN_F1_NOSTRIL_MOUTH_MM } from "./HUMAN_F1_NOSTRIL_MOUTH_MM";
import { HUMAN_F1_NOSTRIL_RIM_MM } from "./HUMAN_F1_NOSTRIL_RIM_MM";
import { HUMAN_F1_NOSTRIL_SPREAD_MM } from "./HUMAN_F1_NOSTRIL_SPREAD_MM";
import { HUMAN_F1_RAIL_MM } from "./HUMAN_F1_RAIL_MM";
import { HUMAN_F1_SHOULDER_COLUMNS } from "./HUMAN_F1_SHOULDER_COLUMNS";
import { cutHumanF1EyelidOpenings } from "../../head/f1-eye-construction/cutHumanF1EyelidOpenings";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import { humanConicLoftMirror } from "../../conic/conic-loft/humanConicLoftMirror";
import { humanConicLoftPart } from "../../conic/conic-loft/humanConicLoftPart";
import { humanF1DrawnIn } from "./humanF1DrawnIn";
import { humanF1Mammary } from "./humanF1Mammary";
import { humanF1NailsCreate } from "../../digit/f1-nails/humanF1NailsCreate";
import { humanF1Nostril } from "./humanF1Nostril";
import { humanF1SourceScope } from "./humanF1SourceScope";
import { humanF1SpreadOut } from "./humanF1SpreadOut";
import { humanNativeScaleProfileSmooth } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileSmooth";
import { humanRootMerge } from "../../root-attachment/root-merge/humanRootMerge";
import { humanRootMergeRegister } from "../../root-attachment/root-merge/humanRootMergeRegister";
import { humanRootMergeSize } from "../../root-attachment/root-merge/humanRootMergeSize";
import { separateHumanF1Thighs } from "../../leg/f1-thigh-separation/separateHumanF1Thighs";
import { AutoMovieHumanF1ArmRoot } from "../../arm/AutoMovieHumanF1ArmRoot";
import { AutoMovieHumanF1DigitRoots } from "../../digit/AutoMovieHumanF1DigitRoots";


/**
 * The trunk's layers below this station, mm, and their spacing there: the
 * inguinal crease crosses the level rings aslant, and 3 mm apart they drew it
 * as a stair.
 */
const GROIN_MM: number = 130;

const GROIN_LAYER_MM: number = 1.5;

/**
 * The band joining the arm's end to the hand
 * (`IAutoMovieConstructionContinuation.band`): its rail into the hand, mm,
 * its columns and its rows. The rail, 10 mm, puts the hand's ring at 458,
 * past the fit's first knot interval (448 to 468 at its 10 mm midpoint), so
 * the band meets the hand where its sections are fitted, not at their free
 * start. 256 columns space the wrist's 165 mm girth 0.65 mm apart, finer than
 * either face's phases there (`PHASE_TURN.arm`), and 12 rows space the 13 mm
 * span about 1.1 mm apart, as the fingers' bands.
 */
const WRIST: { rail: number; count: number; rows: number } = {
  rail: 10,
  count: 256,
  rows: 12,
};

/** The numbers of the band between the head and the ear. */
interface IEarPort {
  /** Where the band lands on the ear, mm of its path. */
  rail: number;

  /** Columns round the band. */
  columns: number;

  /** Rows of the band. */
  rows: number;
}

/**
 * The band between the head and the ear: its rail on the ear, mm of the ear's
 * path (about a millimetre of its wall), and its columns and rows.
 */
const EAR_PORT: IEarPort = {
  rail: 0.96,
  columns: 192,
  rows: 8,
};

// F1 estimate for the relative growth at which the sill's outward relief fades out.
const NOSE_SILL_DEPTH_EXCESS: number = 0.2;

const NOSE_RAIL_DEPTH_EXCESS: number = 0.3;

const NOSE_RAIL_RETREAT_MM: number = 0.5;

/**
 * The nose's band's cross profiles (`IAutoMovieConstructionPort.IProfile`),
 * depths in metres along its inward normal, on its loop clock (0 at the
 * dorsum, a quarter turn at the +Z wing, a half turn under the columella).
 * Read by `FamilyConicScan.ts band band.nose 64`: the reference skin's depth
 * below the plain band along its normal at shares 0.1 to 0.9 of its span,
 * with the sidewall's net (`AutoMovieHumanF1Nose`, `nose.side`) on, averaged
 * over each window's columns and over the two sides (`+Z` and its mirror
 * clock):
 *
 * - Behind each wing, the alar-facial groove (clocks 1.57 to 2.36 and 3.93 to
 *   4.71): the plain band stands 0.42, 0.70, 0.45 and 0.09 mm proud of the
 *   skin at the shares 0.2, 0.4, 0.6 and 0.8, a hollow nearer the face than
 *   the wing.
 * - Under each nostril's sill (clocks 2.6 to 3.0 and 3.28 to 3.68): the plain
 *   band lies 0.12, 0.52 and 0.87 mm inside the skin at 0.4, 0.6 and 0.8,
 *   where the lip rolls into the floor; the band must end flat on the nose's
 *   ring, which lies 0.9 to 1.2 mm inside there itself, so the last knot
 *   takes 0.6 mm and the ring's own share is left to the floor's net. Each
 *   window fades over 0.2 rad of clock (0.15 under the sill, where the
 *   columella's columns between the two stand within 0.35 mm).
 */
const NOSE_PROFILES: IAutoMovieConstructionBandProfile[] = [
  {
    start: 1.57,
    end: 2.36,
    transition: 0.2,
    knots: [
      [0.3, 0.0003],
      [0.5, 0.0004],
      [0.7, 0.0002],
    ],
  },
  {
    start: 3.93,
    end: 4.71,
    transition: 0.2,
    knots: [
      [0.3, 0.0003],
      [0.5, 0.0004],
      [0.7, 0.0002],
    ],
  },
  {
    start: 2.6,
    end: 3.0,
    transition: 0.15,
    knots: [
      [0.4, -0.0001],
      [0.6, -0.0002],
    ],
  },
  {
    start: 3.28,
    end: 3.68,
    transition: 0.15,
    knots: [
      [0.4, -0.0001],
      [0.6, -0.0002],
    ],
  },
];

/**
 * Spacing of a digit's layers at its root, mm, and how far from its first
 * station that holds, mm. Each digit meets its limb in a curve a few
 * millimetres across with a blend 1 mm wide; on layers 4 mm apart the digit's
 * root was a few flat facets.
 */
const WEB_LAYER_MM: number = 1;

/**
 * Trunk station from which its layers are spaced on the skin over the crown
 * (`construction` `domed`), mm: 1,640 mm high, above the ears (their roots
 * reach 1,610 mm) and below where the skull's top turns over toward the
 * vertex.
 */
const CROWN_MM: number = 860;

/**
 * The trunk's mesh over the face, apart from its nets: from station 690 to
 * 830 mm (the chin to the brow) layers at most 1 mm apart, and phases at most
 * 0.016 rad apart round the whole trunk (`IFamily.phase`). The layers and
 * phases had followed the face's finest nets (the chin's 0.95 mm rows, the
 * eyes' 105 columns); with those nets coarsened for their own sake to 1.4 to
 * 2 mm rows and 73 columns, the face's mesh read in level bands across the
 * cheeks and the nose and in blocks over the lips and the chin, and the
 * head's skin round the ear in steps.
 */
const TRUNK_FACE_LAYERS: [number, number, number] = [690, 830, 1];

/**
 * The rows by which a net cuts its family's layers (`leaf`), where they are
 * not the net's own: a layer interval inside a net's window is cut as fine as
 * `(stations[1] - stations[0]) / (rows - 3)`, and these nets were stored at
 * coarser grids for their numbers' sake (issue #3197, stage B2), which would
 * have thinned the layers with them (the nose's from 54 to 41). Each entry is
 * the row count the net had when its family's layers were last accepted, so
 * the mesh stays as it was; a twin and a mirrored family's net read their
 * original's entry. Tessellation, not shape.
 */
const NET_LAYER_ROWS: Record<string, number> = {
  "leg.hollow.1": 18,
  "nose.under": 31,
  "auricle.height": 163,
};

/**
 * Station spacing of a digit's layers, mm. At 4 mm the rings showed as fine
 * level stripes along the thumb and the fingers under flat shading, and at 2
 * along the blends at their roots.
 */
const DIGIT_LAYER_MM: number = 1;

/**
 * The largest turn of a digit's ring between two neighbouring phases, radians
 * (`AutoMovieHumanConicLoft.IFamily.turn`), as the arm's (`PHASE_TURN`), and
 * the largest distance between them, mm (`pitch`). On phases set by its girth
 * the thumb's flat side turned into its edges between few columns and drew a
 * sawtooth of long thin facets.
 */
const DIGIT_TURN: number = 0.1;

const DIGIT_PITCH_MM: number = 0.8;

/**
 * The share of the tighter radius a finger's blend keeps to
 * (`AutoMovieHumanRootMerge.IMerge.share`).
 */
const FINGER_SHARE: number = 0.5;

/**
 * When a layer is added midway between two of a family that carries reliefs:
 * its skin there stands off the middle of the chord between the two by more
 * than `sagitta` mm at some phase. No interval is cut below `least` mm.
 * Layers are level rings, so a fold that crosses them aslant, as the one
 * under the breast does, is drawn in steps as tall as the layers are apart;
 * where the skin turns that fast the layers must stand closer than the 4 mm
 * that carries the rest.
 *
 * Over a crease's stations on its family (`creases`: the fold under each
 * breast, 400 to 490 mm on the trunk) a layer is also added where the skin
 * turns along the station by more than `turn` degrees between the two halves
 * of the interval, at `fine` phases. Flat shading shows the turn, not the
 * sagitta: the fold turned 14 to 20 degrees across one layer 2 to 4 mm tall,
 * a sagitta of 0.1 mm, and stood in level steps from the front. The rule
 * holds only there: everywhere on the trunk it added 166 rings and moved the
 * head's, whose rings the ear's band is triangulated against. The mouth's
 * band of the trunk (722 to 758 mm, `trunk.mouth`'s stations) takes it too:
 * the lips turn through their whole roll within a few millimetres of height,
 * and on the layers the sagitta left there, 2 to 2.6 mm apart, each lip stood
 * in level bands of light and dark from the front and in steps in profile
 * (mouth.front px 200..720 x 330..640, mouth.left).
 */
const FOLD: {
  sagitta: number;
  least: number;
  phases: number;
  turn: number;
  fine: number;
  creases: { family: string; stations: [number, number] }[];
} = {
  sagitta: 0.15,
  least: 0.5,
  phases: 96,
  turn: 4,
  fine: 192,
  creases: [
    { family: "trunk", stations: [400, 490] },
    { family: "trunk", stations: [722, 758] },
  ],
};

/** Columns round each band and rows across it. */
const BAND: { count: number; rows: number } = { count: 96, rows: 8 };

/**
 * Columns round each leg's band at the crotch and round each arm's at the
 * armscye. A band twists from its loop's direction to its ring's, so each of
 * its quads is two triangles of different slope, and a column wider than
 * about 2 mm shows as a pair of stripes: at 96 columns a ring of facets stood
 * round each thigh, at 144 upright hatching, and at 288, 2 mm apart round a
 * thigh's girth of 565 mm, neither.
 */
const THIGH_COLUMNS: number = 288;

/**
 * Spacing of the breast's layers, mm. Over the dome a ring moves 1.5 to 4 mm
 * across the skin for each millimetre of station, so layers 4 mm apart stood
 * as concentric steps on `fold.front`, and at 1 mm the rings still showed as
 * ring facets folding by about 4 degrees ([118, 1272, 90]).
 */
const BREAST_LAYER_MM: number = 0.5;

/**
 * Largest distance between the breast's neighbouring phases, mm
 * (`AutoMovieHumanConicLoft.IFamily.pitch`). At the figure's 4 mm the
 * breast's girth of about 315 mm took about 80 phases, and with its layers
 * half a millimetre apart the dome still showed radial spokes and ring facets
 * on `fold.front` (px 300..500 x 200..300): the phases' facets, converging on
 * the tip. 1.5 mm is the ear rim's pitch.
 */
const BREAST_PITCH_MM: number = 1.5;

/**
 * Columns round a nostril's blend and rows across it. An edge with a roll is
 * resolved only when every sampling across it is at most a quarter of the
 * roll (lofting.md, Fitting and verification), 0.375 mm of the rim's 1.5. On
 * 48 columns, equal steps of the cutter's phase, the traced curve, 25.5 mm
 * long, had its columns 0.28 to 0.98 mm apart, and 4 rows spanned the 2.21 mm
 * from rail to rail 0.55 mm apart (`FamilyConicScan.ts strips cut.nostril`):
 * the stepped collar round each nostril, saw-toothed along its outer edge
 * (`nose.front`, `nose.low-oblique`). The counts stay: on 128 columns, 0.10
 * to 0.37 mm apart, with 4 rows or 8, the nose's face was refused by the
 * triangulation ("face has coincident distinct source authorities") and both
 * cutters stood out of the nose uncut, so the rule is not yet met here.
 */
const NOSTRIL_BLEND: { count: number; rows: number } = { count: 48, rows: 4 };

/**
 * Spacing of a nostril cutter's layers over its whole length, mm. The
 * cutter's wall turns from its flared mouth into the canal within about 2.5
 * mm of station above the cut (its station line at 0.4 rad round turns 72
 * degrees between 10.4 and 13 mm along its path, where its knots at 9 and
 * 11 mm change its section by 7 mm), and on layers 1.6 mm apart there the
 * mesh folded 64 to 72 degrees along one ring inside each nostril, a faint
 * streak down its walls (mouth.front px 555..600 x 190..260). On layers 1 mm
 * apart the folds were 44 degrees.
 */
const NOSTRIL_LAYER_MM: number = 0.5;

/**
 * The radius the skin is faired over where the breast's band fans against the
 * trunk below the breast's side, mm, about the thorax's datum
 * `AutoMovieHumanF1Joints.breastFan` on the +Z side and its mirror image on
 * the other: a dark dash on `fold.left` (px 600..640 x 335..345), folds of 14
 * degrees in the band's own triangles (`creases.ts`), where the loop's
 * distance falls from 56 to 47 mm within an eighth of a turn.
 */
const BREAST_FAN_FILL_MM: number = 4;

/**
 * Declare the sewn body from one already resolved assembly in figure-world
 * mm. Every source, host loop, child rail, descendant datum and station
 * window reads that invocation. No pose argument can be silently ignored or
 * applied twice. Existing bare-root loft helpers and anatomical priors remain
 * unchanged; this ownership prerequisite does not establish a new anatomical
 * boundary law. A neutral-shoulder capture can request the same three sources
 * and operators without constructing unrelated distal joints. The supplied
 * central pelvis/thorax/head frames, paths/datums and pose preserve the
 * fixed bilateral figure plane z=0 consumed by twins, fans and fills. This
 * function does not validate arbitrary supplied frame callbacks, and a valid
 * logical topology alone does not establish that premise.
 *
 * @param placed Complete immutable generating inputs, already placed exactly
 *   once.
 * @param layer Physical sampling resolution in mm.
 * @evidence contracts/development/implementation.md#principled-implementation All construction consumers borrow the same resolved families, reference-station lookup, station transport, frames and datums; the existing operators and root helpers own their geometry.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure The old public constructor resolves one assembly and delegates here; this distinct entry point accepts no pose or replacement source map.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No template tree is paired with later replacement leaves, no ambient deformation is applied, and no unavailable derivative is filled. Existing loft-derived bare root loops remain a separate boundary-law limitation.
 * @evidence contracts/development/common.md#meaningful-documentation States figure-world mm, resolved-input lifetime, once-only placement, bare-root scope and lack of anatomical acceptance.
 * @evidence contracts/development/implementation.md#efficient-algorithms Retains the existing per-family refinement, root-loop sampling and tree construction costs; the reference and station lookups add constant map work at each existing consumer.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Each source leaf is built once from its invocation's family and shared by the returned source map; all roots use the same assembly instead of another default assembly.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned tree and source map own their generated records and borrow the assembly's transitive immutable inputs for reader lifetime; no module cache or background process is added.
 */
export function humanF1ConstructionFrom(
  placed: IAutoMovieHumanF1.IAssembly,
  layer: number = HUMAN_F1_LAYER_MM,
  neutralShoulder?: 1 | -1,
): IAutoMovieHumanF1.IConstruction {
  const sources: Map<string, IAutoMovieViewPart> = new Map();
  const digits: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
  // A digit with its nail's bed, made once from its own skin; its twin's bed is the reflection's.
  const bedded = (name: string): IAutoMovieHumanConicLoft.IFamily => {
    let family: IAutoMovieHumanConicLoft.IFamily | undefined =
      digits.get(name);
    if (family === undefined) {
      const skin: IAutoMovieHumanConicLoft.IFamily = placed.digits.find(
        (d: IAutoMovieHumanF1.IDigit): boolean => d.family.name === name,
      )!.family;
      family = humanF1NailsBedded(
        skin,
        humanF1NailsCreate(skin, placed.frames),
      );
      digits.set(name, family);
    }
    return family;
  };
  const faceLayers: [number, number, number] = [
    placed.station(placed.body.trunk.name, TRUNK_FACE_LAYERS[0]),
    placed.station(placed.body.trunk.name, TRUNK_FACE_LAYERS[1]),
    placed.station(
      placed.body.trunk.name,
      TRUNK_FACE_LAYERS[0],
      TRUNK_FACE_LAYERS[2],
    ),
  ];
  function leaf(
    family: IAutoMovieHumanConicLoft.IFamily,
    fine: number = -Infinity,
    close: number = WEB_LAYER_MM,
    pitch: number = layer,
    until: number = Infinity,
    dome: number = Infinity,
  ): IAutoMovieConstructionNode {
    const from: number = family.knots[0]!;
    const to: number = Math.min(family.knots.at(-1)!, until);
    const count: number = Math.ceil((to - from) / pitch) + 1;
    const even: number[] = Array.from(
      { length: count },
      (_: unknown, i: number): number =>
        i === count - 1 ? to : from + ((to - from) * i) / (count - 1),
    );

    // Inside a relief whose net is finer along the station than the layers, each layer interval is cut until it is as fine: rings 4 mm
    // apart showed the face's net, 2.6 mm apart, as level steps.
    const stations: number[] = even.flatMap(
      (s: number, i: number): number[] => {
        if (i === 0) return [s];
        const before: number = even[i - 1]!;
        const step: number = Math.min(
          pitch,
          before < fine ? close : pitch,
          ...(family.name === placed.body.trunk.name &&
          s > faceLayers[0] &&
          before < faceLayers[1]
            ? [faceLayers[2]]
            : []),
          ...(family.reliefs ?? [])
            .filter(
              (relief): boolean =>
                relief.stations.start < s && relief.stations.end > before,
            )
            .map(
              (relief): number =>
                (relief.stations.end - relief.stations.start) /
                ((NET_LAYER_ROWS[
                  relief.name.replace(/(\.twin)?(\.mirror)?$/, "")
                ] ?? relief.rows) -
                  3),
            ),
        );
        const cuts: number = Math.ceil((s - before) / step - 1e-9);
        return Array.from(
          { length: cuts },
          (_: unknown, k: number): number =>
            before + ((s - before) * (k + 1)) / cuts,
        );
      },
    );
    sources.set(
      family.name,
      humanConicLoftPart(
        family,
        folded(family, domed(family, swept(family, stations), dome)),
      ),
    );
    return { type: "source", name: family.name, source: family.name };
  }

  // The same stations with each interval from `from` on cut until no ring point of the wall moves farther than a layer between two
  // rings. Over a dome the skin faces up, and a ring point moves across it several times as far as the station: on f1's crown the wall
  // narrows 1.2 to 1.3 mm a millimetre of station, rings 4 mm apart stood 6 to 7 mm apart on the skin and drew concentric terraces on
  // `head.high-oblique`. Measured on the wall alone, without the reliefs, and only over the crown, so the head's rings below, which the
  // ear's band is triangulated against, stay where they were.
  function domed(
    family: IAutoMovieHumanConicLoft.IFamily,
    stations: number[],
    from: number,
  ): number[] {
    if (from === Infinity) return stations;
    const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
      { ...family, reliefs: undefined },
      stations,
    );
    if (loft.chain === null) return stations;
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
      loft.chain;
    function moved(s: number, t: number): number {
      const [atS, atT]: ((phase: number) => number[])[] = [s, t].map(
        (x: number): ((phase: number) => number[]) =>
          AutoMovieEngineLoftPoint.sampler(chain, x),
      );
      return Math.max(
        ...Array.from(
          { length: FOLD.phases },
          (_: unknown, j: number): number => {
            const phase: number = (2 * Math.PI * j) / FOLD.phases;
            const p: number[] = atS!(phase);
            const q: number[] = atT!(phase);
            return Math.hypot(
              p![0]! - q![0]!,
              p![1]! - q![1]!,
              p![2]! - q![2]!,
            );
          },
        ),
      );
    }
    return stations.flatMap((s: number, i: number): number[] => {
      if (i === 0) return [s];
      const before: number = stations[i - 1]!;
      const cuts: number =
        before < from
          ? 1
          : Math.max(1, Math.ceil(moved(before, s) / layer - 1e-9));
      return Array.from(
        { length: cuts },
        (_: unknown, k: number): number =>
          before + ((s - before) * (k + 1)) / cuts,
      );
    });
  }

  // The same stations with each interval cut until no ring point moves farther than a layer by the path frame's own sweep. Round a
  // turn a point off the path moves by `1 + kappa d` times the station, `d` its distance toward the turn's outside: round the shoulder
  // the deltoid's cap moved 7 to 10 mm between layers 4 mm apart, round the heel 8 to 10, and every ring showed as a stripe. Measured by
  // the frame alone, not by the rings' whole change, so a section that changes shape on a straight path keeps its layers.
  function swept(
    family: IAutoMovieHumanConicLoft.IFamily,
    stations: number[],
  ): number[] {
    if (family.centres.length < 3) return stations;
    const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
      { ...family, reliefs: undefined },
      stations,
    );
    if (loft.chain === null) return stations;
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
      loft.chain;
    const path: IAutoMovieViewAxis.IAxis =
      humanConicLoftAxis(family);
    function reach(s: number, t: number): number {
      const [from, to]: IAutoMovieLoftSectionFrame[] = [
        path.at(s),
        path.at(t),
      ];
      const at: (phase: number) => number[] =
        AutoMovieEngineLoftPoint.sampler(chain, s);
      return Math.max(
        ...Array.from(
          { length: FOLD.phases },
          (_: unknown, j: number): number => {
            const p: number[] = at((2 * Math.PI * j) / FOLD.phases);
            const r: number[] = [0, 1, 2].map(
              (k: number): number => p[k]! - from.origin[k]!,
            );
            const [x, y]: number[] = [from.u, from.v].map(
              (e: [number, number, number]): number =>
                r[0]! * e[0] + r[1]! * e[1] + r[2]! * e[2],
            );
            return Math.hypot(
              ...[0, 1, 2].map(
                (k: number): number =>
                  to.origin[k]! + x! * to.u[k]! + y! * to.v[k]! - p[k]!,
              ),
            );
          },
        ),
      );
    }
    return stations.flatMap((s: number, i: number): number[] => {
      if (i === 0) return [s];
      const before: number = stations[i - 1]!;
      const cuts: number = Math.ceil(
        Math.max(reach(before, s), reach(s, before)) / layer - 1e-9,
      );
      return Array.from(
        { length: Math.max(1, cuts) },
        (_: unknown, k: number): number =>
          before + ((s - before) * (k + 1)) / Math.max(1, cuts),
      );
    });
  }

  // The same stations with a layer added wherever the family's relieved skin turns too fast between two of them (`FOLD`).
  function folded(
    family: IAutoMovieHumanConicLoft.IFamily,
    stations: number[],
  ): number[] {
    if ((family.reliefs ?? []).length === 0) return stations;
    const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
      family,
      stations,
    );
    if (loft.chain === null) return stations;
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
      loft.chain;
    function ring(s: number): number[][] {
      const at: (phase: number) => number[] =
        AutoMovieEngineLoftPoint.sampler(chain, s);
      return Array.from(
        { length: FOLD.phases },
        (_: unknown, j: number): number[] =>
          at((2 * Math.PI * j) / FOLD.phases),
      );
    }
    function between(
      a: number,
      low: number[][],
      b: number,
      high: number[][],
    ): number[] {
      if (b - a <= 2 * FOLD.least) return [];
      const middle: number = (a + b) / 2;
      const mid: number[][] = ring(middle);
      const off: boolean = mid.some(
        (p: number[], j: number): boolean =>
          Math.hypot(
            p[0]! - (low[j]![0]! + high[j]![0]!) / 2,
            p[1]! - (low[j]![1]! + high[j]![1]!) / 2,
            p[2]! - (low[j]![2]! + high[j]![2]!) / 2,
          ) > FOLD.sagitta,
      );
      return off
        ? [
            ...between(a, low, middle, mid),
            middle,
            ...between(middle, mid, b, high),
          ]
        : [];
    }
    const rings: number[][][] = stations.map(ring);
    const cut: number[] = stations.flatMap((s: number, i: number): number[] =>
      i === 0
        ? [s]
        : [...between(stations[i - 1]!, rings[i - 1]!, s, rings[i]!), s],
    );

    // Over a crease's window, where the skin turns along the station faster than `FOLD.turn` between an interval's halves.
    const windows: [number, number][] = FOLD.creases
      .filter((crease): boolean => crease.family === family.name)
      .map((crease): [number, number] => [
        placed.station(family.name, crease.stations[0]),
        placed.station(family.name, crease.stations[1]),
      ]);
    if (windows.length === 0) return cut;
    function fine(s: number): number[][] {
      const at: (phase: number) => number[] =
        AutoMovieEngineLoftPoint.sampler(chain, s);
      return Array.from(
        { length: FOLD.fine },
        (_: unknown, j: number): number[] =>
          at((2 * Math.PI * j) / FOLD.fine),
      );
    }
    function turned(low: number[], mid: number[], high: number[]): number {
      const u: number[] = [0, 1, 2].map(
        (k: number): number => mid[k]! - low[k]!,
      );
      const w: number[] = [0, 1, 2].map(
        (k: number): number => high[k]! - mid[k]!,
      );
      const cosine: number =
        (u[0]! * w[0]! + u[1]! * w[1]! + u[2]! * w[2]!) /
        (Math.hypot(u[0]!, u[1]!, u[2]!) * Math.hypot(w[0]!, w[1]!, w[2]!));
      return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
    }
    function bend(
      a: number,
      low: number[][],
      b: number,
      high: number[][],
    ): number[] {
      if (b - a <= 2 * FOLD.least) return [];
      const middle: number = (a + b) / 2;
      const mid: number[][] = fine(middle);
      const off: boolean = mid.some(
        (p: number[], j: number): boolean =>
          turned(low[j]!, p, high[j]!) > FOLD.turn,
      );
      return off
        ? [
            ...bend(a, low, middle, mid),
            middle,
            ...bend(middle, mid, b, high),
          ]
        : [];
    }
    function inside(a: number, b: number): boolean {
      return windows.some(
        (window: [number, number]): boolean =>
          a >= window[0] && b <= window[1],
      );
    }
    const sharp: (number[][] | null)[] = cut.map(
      (s: number, i: number): number[][] | null =>
        inside(cut[Math.max(0, i - 1)]!, s) ||
        inside(s, cut[Math.min(cut.length - 1, i + 1)]!)
          ? fine(s)
          : null,
    );
    return cut.flatMap((s: number, i: number): number[] =>
      i === 0
        ? [s]
        : [
            ...(inside(cut[i - 1]!, s)
              ? bend(cut[i - 1]!, sharp[i - 1]!, s, sharp[i]!)
              : []),
            s,
          ],
    );
  }
  function twin(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IAutoMovieHumanConicLoft.IFamily {
    return humanConicLoftMirror(family, family.name + ".mirror");
  }
  // A digit as stored, whose stations the constants below are given in; `placed.station` carries each to the pose.
  function stored(name: string): IAutoMovieHumanConicLoft.IFamily {
    return placed.reference(name);
  }
  const trunk: string = placed.body.trunk.name;
  function reach(
    family: IAutoMovieHumanConicLoft.IFamily,
    mm: number,
  ): number {
    return placed.station(family.name, stored(family.name).knots[0]!, mm);
  }

  function trunkLeaf(): IAutoMovieConstructionNode {
    return leaf(
      humanF1SourceScope(placed, "trunk").family,
      placed.station(trunk, GROIN_MM),
      GROIN_LAYER_MM,
      layer,
      Infinity,
      placed.station(trunk, CROWN_MM),
    );
  }
  // The arm's loft is carried into the trunk along its own path and closes there, and the trunk ends at the shoulder without it
  // (`AutoMovieHumanF1Trunk`): the two cross all round, over the deltoid, under the axilla and down both folds.
  function armLeaf(side: 1 | -1): {
    node: IAutoMovieConstructionNode;
    face: string;
  } {
    const scope = humanF1SourceScope(placed, "arm");
    const family = side > 0 ? scope.family : twin(scope.family);
    return {
      node: leaf(
        family,
        -Infinity,
        WEB_LAYER_MM,
        AutoMovieHumanF1ArmRoot.layer,
        scope.wallDomain[1],
      ),
      face: family.name,
    };
  }
  function attachArm(
    host: IAutoMovieConstructionNode,
    arm: { node: IAutoMovieConstructionNode; face: string },
    side: 1 | -1,
  ): IAutoMovieConstructionNode {
    const shoulder = humanRootMerge({
      name: "root." + arm.face,
      host,
      hostFace: trunk,
      part: arm.node,
      partFace: arm.face,
      chords: AutoMovieHumanF1ArmRoot.chords,
      scale:
        humanRootMergeSize(placed.body.arm) /
        humanRootMergeSize(stored(placed.body.arm.name)),
      along: true,
      mirrored: side < 0,
      columns: AutoMovieHumanF1ArmRoot.columns,
      rows: AutoMovieHumanF1ArmRoot.rows,
    });
    return {
      ...shoulder,
      // The native port estimates a 4 mm margin around a traced contact
      // that doubles back in the arm chart and cannot keep a simple merge.
      ...(placed.nativePorts === undefined ? {} : { contactPort: 0.004 }),
    };
  }

  if (neutralShoulder !== undefined)
    return {
      root: attachArm(
        trunkLeaf(),
        armLeaf(neutralShoulder),
        neutralShoulder,
      ),
      sources,
      fills: [],
    };

  // A limb with its digits: the limb closes as a dome and each digit, carried back into it, is merged onto it
  // (`AutoMovieHumanRootMerge`, `AutoMovieHumanF1DigitRoots`) before the limb is attached to the trunk, so the engine traces each digit
  // against its limb alone.
  function limb(
    which: "arm" | "leg",
    side: 1 | -1,
  ): { node: IAutoMovieConstructionNode; face: string } {
    const scope = humanF1SourceScope(placed, which === "arm" ? "hand" : "leg");
    const family: IAutoMovieHumanConicLoft.IFamily =
      side > 0 ? scope.family : twin(scope.family);
    let node: IAutoMovieConstructionNode = leaf(
      family,
      -Infinity,
      WEB_LAYER_MM,
      layer,
      scope.wallDomain[1],
    );
    for (const { digit, chords, places } of AutoMovieHumanF1DigitRoots[which]) {
      const own: IAutoMovieHumanConicLoft.IFamily = {
        ...humanRootMergeRegister(
          bedded(digit),
          scope.family,
          places ?? [],
        ),
        turn: DIGIT_TURN,
        pitch: DIGIT_PITCH_MM,
      };
      const part: IAutoMovieHumanConicLoft.IFamily =
        side > 0 ? own : twin(own);
      node = humanRootMerge({
        name: "root." + part.name,
        host: node,
        hostFace: family.name,
        part: leaf(part, -Infinity, WEB_LAYER_MM, DIGIT_LAYER_MM),
        partFace: part.name,
        chords,
        scale:
          humanRootMergeSize(own) /
          humanRootMergeSize(stored(digit)),
        ...(which === "arm" ? { share: FINGER_SHARE } : {}),
        along: places !== undefined,
        mirrored: side < 0,
      });
    }
    if (which === "leg") return { node, face: family.name };

    // The arm ends open before the wrist (`ARM_TO_MM`) and the hand, a family of its own on a wider knuckle turn, continues it across a
    // band (`WRIST`), since the two families' sections need not share one ring.
    const arm = armLeaf(side);
    return {
      node: {
        type: "continue",
        name: "wrist." + arm.face,
        host: arm.node,
        hostFace: arm.face,
        hostEnd: "top",
        part: node,
        partFace: family.name,
        partEnd: "bottom",
        band: {
          rail: reach(placed.body.hand, WRIST.rail) / 1000,
          count: WRIST.count,
          rows: WRIST.rows,
          correspondence: "length",
        },
      },
      face: arm.face,
    };
  }

  // The trunk's section chart has +u forward and +v to +Z, so the seam from phase 0 to pi gives the first child the +Z half of the end.
  const legs: { node: IAutoMovieConstructionNode; face: string }[] = [
    limb("leg", 1),
    limb("leg", -1),
  ];
  if (placed.nativePorts !== undefined) {
    const knee: number = HUMAN_F1_NATIVE_CALIBRATION_LEG.find(
      ([name]): boolean => name === "knee",
    )![1];
    const [left, right]: [IAutoMovieViewPart, IAutoMovieViewPart] =
      separateHumanF1Thighs(
        sources.get(legs[0]!.face)!,
        sources.get(legs[1]!.face)!,
        placed.station(placed.body.leg.name, knee),
      );
    sources.set(left.name, left);
    sources.set(right.name, right);
  }
  let root: IAutoMovieConstructionNode = {
    type: "split",
    name: "crotch",
    host: trunkLeaf(),
    hostFace: trunk,
    hostEnd: "bottom",
    // Widen the outer loft while keeping the original fork points and jets.
    // The 18 mm peak is an F1 estimate checked in matched hip views.
    hostCut: { riseMetres: 0.018, originPhase: 0 },
    seam: { startPhaseRad: 0, endPhaseRad: Math.PI },
    profile: placed.crotchProfile,
    count: THIGH_COLUMNS,
    rows: BAND.rows,
    children: [
      {
        band: "band." + legs[0]!.face,
        part: legs[0]!.node,
        partFace: legs[0]!.face,
        partEnd: "bottom",
        rail: reach(placed.body.leg, HUMAN_F1_RAIL_MM.leg) / 1000,
      },
      {
        band: "band." + legs[1]!.face,
        part: legs[1]!.node,
        partFace: legs[1]!.face,
        partEnd: "bottom",
        rail: reach(placed.body.leg, HUMAN_F1_RAIL_MM.leg) / 1000,
      },
    ],
  };
  for (const side of [1, -1] as const) {
    const arm: { node: IAutoMovieConstructionNode; face: string } = limb(
      "arm",
      side,
    );
    root = attachArm(root, arm, side);
    // The ear: its first ring is joined to the head by a band across which the two skins run on.
    const ear: IAutoMovieHumanConicLoft.IFamily =
      side > 0 ? placed.body.ear : twin(placed.body.ear);
    root = {
      type: "port",
      name: "auricular." + ear.name,
      host: root,
      hostFace: trunk,
      loop: placed.roots.ear[side > 0 ? 0 : 1],
      band: "band." + ear.name,
      part: leaf(ear),
      partFace: ear.name,
      partEnd: "bottom",
      rail: EAR_PORT.rail / 1000,
      correspondence: "length",
      ribbons: "common",
      count: EAR_PORT.columns,
      rows: EAR_PORT.rows,
    };

    // The breast, which the trunk's sections leave out: its band spans the fold under it from the chest to the breast's own wall. Its
    // layers stand half a millimetre apart all along it (`BREAST_LAYER_MM`) and its phases 1.5 mm (`BREAST_PITCH_MM`).
    const breast: IAutoMovieHumanConicLoft.IFamily =
      side > 0
        ? { ...placed.body.breast, pitch: BREAST_PITCH_MM }
        : twin({ ...placed.body.breast, pitch: BREAST_PITCH_MM });
    const breastPort: IAutoMovieHumanF1NativeRoot.IRootSpec | undefined =
      placed.nativePorts?.get(breast.name);
    root = {
      type: "port",
      name: "mammary." + breast.name,
      host: root,
      hostFace: trunk,
      loop: humanF1Mammary(side, placed),
      band: "band." + breast.name,
      part: leaf(breast, Infinity, BREAST_LAYER_MM),
      partFace: breast.name,
      partEnd: "bottom",
      rail:
        breastPort === undefined
          ? reach(placed.body.breast, HUMAN_F1_RAIL_MM.breast) / 1000
          : breastPort.railDistances[0]! / 1000,
      count: HUMAN_F1_SHOULDER_COLUMNS,
      rows: BAND.rows,
    };
  }
  const nosePort: IAutoMovieHumanF1NativeRoot.IRootSpec | undefined =
    placed.nativePorts?.get(placed.body.nose.name);
  const noseDepthExcess: number = placed.nativeNoseDepthExcess ?? 0;
  const noseSillScale: number = Math.max(
    0,
    1 - noseDepthExcess / NOSE_SILL_DEPTH_EXCESS,
  );
  // Once the sill flattens, the narrower nose needs a shorter port band.
  const requestedNoseRailRetreat: number =
    NOSE_RAIL_RETREAT_MM *
    humanNativeScaleProfileSmooth(
      (noseDepthExcess - NOSE_SILL_DEPTH_EXCESS) /
        (NOSE_RAIL_DEPTH_EXCESS - NOSE_SILL_DEPTH_EXCESS),
    );
  const noseRailRoom: number =
    nosePort === undefined
      ? 0
      : nosePort.range[0] -
        (nosePort.railStations[0]! - nosePort.railDistances[0]!);
  const noseRailRetreat: number =
    requestedNoseRailRetreat < noseRailRoom ? requestedNoseRailRetreat : 0;
  root = {
    type: "port",
    name: "nostril." + placed.body.nose.name,
    host: root,
    hostFace: trunk,
    loop: humanF1Nostril(placed),
    band: "band." + placed.body.nose.name,
    part: leaf(humanF1SourceScope(placed, "nose").family),
    partFace: placed.body.nose.name,
    partEnd: "bottom",
    rail:
      nosePort === undefined
        ? reach(placed.body.nose, Math.min(...HUMAN_F1_NOSE_RAILS_MM)) / 1000
        : (Math.min(...nosePort.railDistances) - noseRailRetreat) / 1000,
    rails:
      nosePort === undefined
        ? HUMAN_F1_NOSE_RAILS_MM.map(
            (rail: number): number => reach(placed.body.nose, rail) / 1000,
          )
        : nosePort.railDistances.map(
            (mm: number): number => (mm - noseRailRetreat) / 1000,
          ),
    correspondence: "length",
    profiles:
      noseSillScale === 1
        ? NOSE_PROFILES
        : NOSE_PROFILES.map(
            (profile): IAutoMovieConstructionBandProfile => ({
              ...profile,
              knots: profile.knots.map(([share, depth]) => [
                share,
                depth < 0 ? depth * noseSillScale : depth,
              ]),
            }),
          ),
    count: HUMAN_F1_NOSE_COLUMNS,
    rows: BAND.rows,
  };
  // Each nostril is cut from the head: its loft comes up out of the nose's underside and closes inside it. The band lands behind it, so the
  // cut lies wholly on the nose's own face and its blend may be as wide as the rim's roll; while the cut crossed the band at the sill only
  // a blend 0.15 mm wide found its rails there.
  for (const side of [1, -1] as const) {
    const drawn: IAutoMovieHumanConicLoft.IFamily = humanF1SpreadOut(
      humanF1DrawnIn(placed.nostril, HUMAN_F1_NOSTRIL_RIM_MM),
      placed.station(placed.nostril.name, HUMAN_F1_NOSTRIL_MOUTH_MM),
      placed.station(
        placed.nostril.name,
        HUMAN_F1_NOSTRIL_MOUTH_MM,
        HUMAN_F1_NOSTRIL_SPREAD_MM,
      ),
    );
    const hollow: IAutoMovieHumanConicLoft.IFamily =
      side > 0 ? drawn : twin(drawn);
    root = {
      type: "join",
      kind: "diff",
      name: "cut." + hollow.name,
      host: root,
      part: leaf(hollow, Infinity, NOSTRIL_LAYER_MM),
      seed: placed.nativeSeed?.(
        hollow,
        {
          phase: 0,
          from: 0,
          to: 0.9,
        },
        placed.body.nose.name,
      ) ?? {
        type: "search",
        partFace: hollow.name,
        hostFace: placed.body.nose.name,
        phase: 0,
        from: 0,
        to: 0.9,
      },
      parameter: { type: "phase" },
      partWidth: { type: "chord", value: HUMAN_F1_NOSTRIL_RIM_MM / 1000 },
      hostWidth: { type: "chord", value: HUMAN_F1_NOSTRIL_RIM_MM / 1000 },
      continuity: "G2",
      count: NOSTRIL_BLEND.count,
      rows: NOSTRIL_BLEND.rows,
      tolerance: 1e-12,
      grazing: 0.05,
      clamp: true,
    };
  }
  root = cutHumanF1EyelidOpenings(placed, root, trunk, sources);
  const breastFan: [number, number, number] = placed.point("breastFan");
  const fills: IAutoMovieConstructionFill[] = [1, -1].map(
    (side): IAutoMovieConstructionFill => {
      const radius: number = BREAST_FAN_FILL_MM / 1000;
      if (placed.nativePorts !== undefined) {
        // The original fan is nearest to 0.287 of the band's span at phase
        // 1.9574. Carry that address through changes in the mammary port.
        return {
          anchor: {
            face: side > 0 ? "band.breast" : "band.breast.mirror",
            stationShare: 0.287,
            phase: 1.9574,
          },
          radius,
        };
      }
      return {
        point: [
          breastFan[0] / 1000,
          breastFan[1] / 1000,
          (side * breastFan[2]) / 1000,
        ],
        radius,
      };
    },
  );
  return { root, sources, fills };
}
