import { AutoMovieGeometryConstruction, AutoMovieGeometryLoftPoint } from "@automovie/geometry";
import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyIdentity,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { HUMAN_F1_ARM } from "../../arm/f1-arm/HUMAN_F1_ARM";
import { HUMAN_F1_ARM_MATCH } from "../../arm/f1-arm/HUMAN_F1_ARM_MATCH";
import { HUMAN_F1_ARM_SKETCHES } from "../../arm/f1-arm/HUMAN_F1_ARM_SKETCHES";
import { buildHumanArmSketches } from "../../arm/f1-arm/buildHumanArmSketches";
import { editHumanArmSketches } from "../../arm/f1-arm/editHumanArmSketches";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import { editHumanJointSketches } from "../../conic/measured-section/editHumanJointSketches";
import type { IHumanConstructionClusterCache } from "../../construction-cache/IHumanConstructionClusterCache";
import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import { realizeHumanEyePieces } from "../../head/eye-construction/realizeHumanEyePieces";
import { humanEyelidPortBand } from "../../head/eyelid-port/humanEyelidPortBand";
import type { IHumanMouthConstructionParams } from "../../head/mouth-construction/IHumanMouthConstructionParams";
import { HUMAN_F1_LEG_SKETCHES } from "../../leg/f1-leg/HUMAN_F1_LEG_SKETCHES";
import { buildHumanLegSketches } from "../../leg/f1-leg/buildHumanLegSketches";
import { orderHumanDigitFan } from "../../limbs/digit-roots/orderHumanDigitFan";
import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { HUMAN_DIGIT_FAN_SAMPLING } from "../body-construction/HUMAN_DIGIT_FAN_SAMPLING";
import type { IHumanConstructionTopology } from "../body-construction/IHumanConstructionTopology";
import { findHumanDigitValley } from "../body-construction/findHumanDigitValley";
import { measureHumanDigitFanSeams } from "../body-construction/measureHumanDigitFanSeams";
import { measureHumanDigitRootSection } from "../body-construction/measureHumanDigitRootSection";
import { resolveHumanBodyScope } from "../body-construction/resolveHumanBodyScope";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import type { IHumanMasterLodMouthProfile } from "../master-lod/IHumanMasterLodMouthProfile";
import type { IHumanMasterLodProfile } from "../master-lod/IHumanMasterLodProfile";
import type { IHumanNeutralAssembly } from "../placement/IHumanNeutralAssembly";
import { createHumanSkinNeutralTarget } from "../placement/createHumanSkinNeutralTarget";
import { placeHumanAssembly } from "../placement/placeHumanAssembly";
import { retractHumanSectionExtremes } from "../section-offset/retractHumanSectionExtremes";
import { stretchHumanCutterMouth } from "../section-offset/stretchHumanCutterMouth";
import { applyHumanExtremityEdit } from "../segment-lengths/applyHumanExtremityEdit";
import { HUMAN_F1_TRUNK_SKETCHES } from "../trunk-sketch/HUMAN_F1_TRUNK_SKETCHES";
import { buildHumanTrunkSketches } from "../trunk-sketch/buildHumanTrunkSketches";
import { editHumanTrunkSketches } from "../trunk-sketch/editHumanTrunkSketches";
import { AutoMovieHumanF1NativeLaw } from "./AutoMovieHumanF1NativeLaw";
import { AutoMovieHumanF1Placement } from "./AutoMovieHumanF1Placement";
import { AutoMovieHumanF1SegmentLengths } from "./AutoMovieHumanF1SegmentLengths";
import { buildHumanF1HandEdits } from "./buildHumanF1HandEdits";
import { rebaseHumanSketchCalipers } from "../native-scaling/rebaseHumanSketchCalipers";
import { buildHumanF1ToeEdits } from "./buildHumanF1ToeEdits";
import { HUMAN_F1_ARM_ROOT } from "./HUMAN_F1_ARM_ROOT";
import { HUMAN_F1_ASSEMBLY_PROVIDER as ASSEMBLY } from "./HUMAN_F1_ASSEMBLY_PROVIDER";
import { HUMAN_F1_CHORD_TABLE } from "./HUMAN_F1_CHORD_TABLE";
import { HUMAN_F1_MASTER_LOD } from "./HUMAN_F1_MASTER_LOD";
import { HUMAN_F1_NEUTRAL_SHOULDER_PARAMS } from "./HUMAN_F1_NEUTRAL_SHOULDER_PARAMS";
import { HUMAN_F1_NEUTRAL_THUMB_PARAMS } from "./HUMAN_F1_NEUTRAL_THUMB_PARAMS";

/**
 * The f1 figure in its reference pose, generated from its authored conic
 * families alone: no reference mesh, recovered curve or observation file is
 * read anywhere on this path.
 *
 * The body is one sewn skin, built by the engine's construction operators: the
 * trunk from the crotch to the crown, the nose's free end, and on each side an
 * arm that runs from the armpit's sagittal plane round the shoulder and through
 * the wrist to the finger webs, a leg that runs from below the crotch round the
 * ankle to the toe webs, an ear, five fingers and five toes. The trunk's open
 * lower end is split into the two legs along the midsagittal chord, and each
 * arm, each breast and the nose is attached at a port on the trunk; those bands
 * span from a curve on the trunk to a ring of the part and meet both G2 without
 * a traced intersection. Each finger and toe is a capsule merged onto its
 * limb's cap along the curve where it comes out, and each ear is one loft
 * of rings from the head's skin over its rim to the concha's floor, joined to the
 * head along the first of them. The crown, each hand, each foot, each ear,
 * the nose and each digit close in a pole.
 *
 * The hand's sections leave out the thumb past where it stands free, as the
 * trunk's leave out the arms, the ears and the nose. The face's eyes and mouth
 * are height fields over the trunk's wall. A hollow with a wall of its own is a
 * loft cut out: each nostril and each ear's bowl from the head.
 *
 * Every family is placed through f1's segment frames (`assemble`): its path,
 * its chart's `up` and its reliefs' directions are stored in the frames of the
 * segments they belong to (`NEUTRAL.table`) and mapped to the
 * figure's frame at a pose, the reference pose unless another is given.
 * Whatever reads the figure's frame here (the port loops, the fan seams, the
 * fills) reads it through those frames.
 */
export namespace AutoMovieHumanF1 {
  const PARAMS: IHumanBodyConstructionParams = ASSEMBLY.params;
  const TOPOLOGY: IHumanConstructionTopology = ASSEMBLY.topology;

  /** The same measured source feeds placement and pre-realization identity. */
  export const NEUTRAL: IHumanNeutralAssembly = ASSEMBLY.neutral;

  /** The stored host loops before skeletal displacement. */
  export const ROOT_CONTROLS: IAutoMovieHumanF1.IRootControls = NEUTRAL.roots;

  /** The families the sewn body is built from. */
  export const BODY: IAutoMovieHumanF1.IBody = NEUTRAL.body;

  /** Sewn digits in the same root and tip order as the reference builder. */
  export const DIGITS: readonly IAutoMovieHumanF1.IDigit[] = NEUTRAL.digits;

  /**
   * The families not sewn: none now. A loose family is emitted as a closed tube
   * of its own, carried by its reach under its neighbour's skin.
   */
  export const LOOSE: readonly IAutoMovieHumanF1.IMember[] = [];

  /** Every authored family of the figure. */
  export const FAMILIES: readonly IAutoMovieHumanF1.IMember[] = [
    { family: BODY.trunk, mirrored: false },
    { family: BODY.arm, mirrored: true },
    { family: BODY.hand, mirrored: true },
    { family: BODY.leg, mirrored: true },
    { family: BODY.ear, mirrored: true },
    { family: BODY.nose, mirrored: false },
    { family: BODY.breast, mirrored: true },
    ...DIGITS.map(
      (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanF1.IMember => ({
        family: digit.family,
        mirrored: true,
      }),
    ),
    ...LOOSE,
  ];

  /**
   * The reference cutter for empty-space probes. Apply the same rim
   * retraction and mouth spread as the construction before evaluating
   * each nostril in the figure frame.
   */
  export const CUTTERS: IAutoMovieHumanF1.Cutters = [
    {
      family: NEUTRAL.nostril,
      mirrored: true,
      cut: (
        family: IAutoMovieHumanConicLoft.IFamily,
      ): IAutoMovieHumanConicLoft.IFamily =>
        stretchHumanCutterMouth(
          retractHumanSectionExtremes(
            family,
            PARAMS.nostril.drawInMm,
            PARAMS.nostril.maxLeadShare,
          ),
          PARAMS.nostril.mouthStationMm,
          PARAMS.nostril.spreadMm,
        ),
    },
  ];

  /**
   * Place every family of the figure at a pose: each family's path, `up` and
   * relief directions are read from the re-based table through the chain of
   * segment frames (`AutoMovieHumanF1Placement.place`), and its section table
   * is carried untouched. Where the pose changes a path's joint angles its
   * turns keep their set-backs, its stations are mapped and its chart takes its
   * joints' twist (`AutoMovieHumanConicPose`). With neither pose nor chain
   * supplied, every family is its stored module number for number. A twin is
   * not placed: it is the reflection of its placed side in the median plane, as
   * before.
   *
   * Custom inputs preserve the fixed bilateral figure plane z=0 through the
   * central pelvis/thorax/head frames, their paths/datums and the pose. The
   * existing world reflection, fan and fill definitions do not support an
   * arbitrary global rigid transform. This is a producer premise, not a claim
   * established by checking only the root or the logical topology.
   *
   * @param pose One rotation per joint by segment name; a joint it leaves
   *   undefined keeps its reference rotation.
   * @param chain Complete, unique stored name/parent topology with changed
   *   offsets/reference rotations under the fixed-figure-frame premise; absent,
   *   the stored chain.
   * @param profile Instrumentation sink (#5146); absent, nothing is measured.
   * @param params Declared seam profile and posed port controls.
   */
  export function assemble(
    pose?: IAutoMovieHumanF1Placement.IPose,
    chain?: readonly IAutoMovieHumanSegmentJoint[],
    profile?: IHumanConstructionProfile,
    params: IHumanBodyConstructionParams = PARAMS,
  ): IAutoMovieHumanF1.IAssembly {
    return ASSEMBLY.assemble(params, pose, chain, profile);
  }

  /**
   * The bound joints' rotations at the neutral
   * (`AutoMovieHumanF1Placement.BOUND`): each at the identity, the Neutral-0 of
   * its ISB frames, but the toes, which keep their reference rotations, the
   * shoulder, abducted until the arm rests clear of the hip, and the thumb's
   * carpometacarpal adducted as near the index metacarpal as its skin
   * allows. Resolve both clearances on demand from the built skin. The skin
   * built at `AutoMovieHumanF1Placement.NEUTRAL` moves to them by
   * `AutoMovieHumanF1Bind`.
   *
   * @param built The assembly at `AutoMovieHumanF1Placement.NEUTRAL`.
   * @returns Each bound joint's rotation on its parent.
   */
  export function neutralTarget(
    built: IAutoMovieHumanF1.IAssembly,
  ): (name: string) => AutoMovieMatrix3Tuple {
    return createHumanSkinNeutralTarget(
      built,
      NEUTRAL.table,
      AutoMovieHumanF1Placement.BOUND,
      PARAMS.sampling.layerMm,
      HUMAN_F1_NEUTRAL_THUMB_PARAMS,
      HUMAN_F1_NEUTRAL_SHOULDER_PARAMS,
    );
  }

  let cachedNativeReferenceBank:
    | IAutoMovieHumanF1NativeLaw.IPrepared
    | undefined;

  /**
   * Assemble the supplied hip support through its one source chain. Registered
   * hand and foot observations drive only relative skeletal edits against
   * their own neutral observations. Missing domains preserve the bind.
   * Supplied breadth sets the femur's pelvis-local half-span.
   * AP/height, all reference rotations and other offsets stay independent.
   * Descendants follow that chain without a separate external ankle stance.
   * Central frames/datums and pose retain the fixed bilateral z=0 premise.
   */
  export function assembleBody(
    inputs: Required<
      Pick<IAutoMovieHumanBodyIdentity, "hipJointCentreBreadth">
    >,
    edit?: {
      reference: IAutoMovieHumanExtremityDimensions;
      target: IAutoMovieHumanExtremityDimensions;
    },
  ): IAutoMovieHumanF1.IAssembly {
    const prepared: IAutoMovieHumanF1NativeLaw.IPrepared =
      referenceNativeBank();
    return nativeFrom(
      {
        ...prepared.fields,
        lengths: edit === undefined
          ? prepared.fields.lengths
          : applyHumanExtremityEdit(
              prepared.fields.lengths,
              edit.reference,
              edit.target,
            ),
        hipJointCentreBreadth: inputs.hipJointCentreBreadth,
      },
      prepared,
    );
  }

  /**
   * Resolve independent directional tissue fields and the supplied support
   * through the real native figure path. Fixed accepted lengths/rotations and
   * qualified material proxies retain their stated scope; this is not a
   * complete clinical identity inverse.
   */
  export function assembleNative(
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ): IAutoMovieHumanF1.IAssembly {
    return nativeFrom(fields, referenceNativeBank());
  }

  /**
   * A person's complete native assembly from one prepared original bank: the
   * one owner that turns fields into a skeleton and then into sources. Every
   * native entry and every round tool goes through it, so no caller composes a
   * chain of its own and silently drops a field the owner reads (a tool that
   * placed only the hip support built every length case as f1).
   */
  export function nativeFrom(
    fields: IAutoMovieHumanF1NativeLaw.IFields,
    prepared: IAutoMovieHumanF1NativeLaw.IPrepared,
  ): IAutoMovieHumanF1.IAssembly {
    const bind: ReturnType<typeof AutoMovieHumanF1SegmentLengths.bind> =
      AutoMovieHumanF1SegmentLengths.bind(fields);
    let neutral = NEUTRAL;
    let bank = prepared;
    if (fields.trunkSections !== undefined) {
      const sections = editHumanTrunkSketches(HUMAN_F1_TRUNK_SKETCHES, fields.trunkSections);
      const trunk = {
        ...BODY.trunk,
        ...buildHumanTrunkSketches(sections, NEUTRAL.reference, BODY.trunk.centres[0]!),
      };
      neutral = { ...neutral, body: { ...neutral.body, trunk } };
    }
    if (fields.armSketches !== undefined) {
      const rows = editHumanArmSketches(HUMAN_F1_ARM_SKETCHES, fields.armSketches);
      const arm = AutoMovieHumanRootMerge.extend({
        ...HUMAN_F1_ARM,
        ...buildHumanArmSketches(rows, HUMAN_F1_ARM, HUMAN_F1_ARM_MATCH),
      }, HUMAN_F1_ARM_ROOT);
      neutral = { ...neutral, body: { ...neutral.body, arm } };
    }
    if (fields.legSketches !== undefined) {
      const rows = editHumanJointSketches(HUMAN_F1_LEG_SKETCHES, fields.legSketches, "hip");
      const leg = { ...BODY.leg, ...buildHumanLegSketches(rows, BODY.leg) };
      neutral = { ...neutral, body: { ...neutral.body, leg } };
    }
    if (fields.handSketches !== undefined) neutral = buildHumanF1HandEdits(neutral, fields.handSketches);
    if (fields.toeSketches !== undefined)
      neutral = { ...neutral, digits: buildHumanF1ToeEdits(neutral.digits, fields.toeSketches) };
    if (neutral !== NEUTRAL) {
      // The port calibrations and the source readers must see the same
      // outlines as the placed family. Never mutate the borrowed bank.
      bank = prepareBank(placeHumanAssembly(neutral));
    }
    const before = prepared.fields;
    const after = bank.fields;
    // An inherited wall caliper belongs to the edited contour. Scaling it
    // back to the old bank would cancel the new flank or sagittal contact.
    if (fields.trunkSections !== undefined)
      fields = { ...fields, wall: rebaseHumanSketchCalipers(
        fields.wall, before.wall, after.wall,
        HUMAN_F1_NATIVE_CALIBRATION_WALL.map(([name]) => name),
      ) };
    if (fields.legSketches !== undefined)
      fields = { ...fields, leg: rebaseHumanSketchCalipers(
        fields.leg, before.leg, after.leg, ["knee", "calf", "ankle"],
      ) };
    const keys: (keyof typeof fields.extremities)[] = [];
    if (fields.handSketches !== undefined) keys.push("hand", "finger");
    if (fields.legSketches !== undefined) keys.push("foot");
    if (fields.toeSketches !== undefined) keys.push("toe");
    if (keys.length)
      fields = { ...fields, extremities: rebaseHumanSketchCalipers(
        fields.extremities, before.extremities, after.extremities, keys,
      ) };
    return bank.apply(fields, placeHumanAssembly(neutral, undefined, bind.chain, bind.local));
  }

  /** Borrow the authored reference calipers for a parameter edit. */
  export function referenceNativeBank(): IAutoMovieHumanF1NativeLaw.IPrepared {
    cachedNativeReferenceBank ??= prepareBank(assemble());
    return cachedNativeReferenceBank;
  }

  function prepareBank(original: IAutoMovieHumanF1.IAssembly): IAutoMovieHumanF1NativeLaw.IPrepared {
    // `AutoMovieHumanF1NativeLaw.prepare` reads only the 34 body/digit/nostril
    // view parts in `sources`; skip unused `trunkLoft`, `mouth.cut` and `eye.cut`.
    const originals: ReadonlyMap<string, IAutoMovieViewPart> =
      ASSEMBLY.construct(
        TOPOLOGY,
        original,
        PARAMS.sampling.layerMm,
        undefined,
        PARAMS,
        undefined,
        undefined,
        false,
        undefined,
        false,
      ).sources;
    return AutoMovieHumanF1NativeLaw.prepare(original, originals);
  }

  /**
   * Where the arm's face ends, mm along its path, and the hand's family
   * (`HUMAN_F1_HAND`) takes over across the wrist continuation band.
   */
  export const ARM_TO_MM: number = TOPOLOGY.armEndMm;

  /**
   * Where each limb's band lands on it, mm from the limb's first station
   * (`HUMAN_F1_CONSTRUCTION_PARAMS.bands.railMm`).
   */
  export const RAIL_MM: IAutoMovieHumanF1.IRailMm = PARAMS.bands.railMm;

  /**
   * Where the nose's band lands on it, mm from its first station, at 32
   * periodic phases (`AutoMovieHumanF1RootRails.nose`).
   */
  export const NOSE_RAILS_MM: readonly number[] = TOPOLOGY.noseRailsMm;

  /**
   * The armscye's port on the trunk's chart.
   *
   * @param side +1 for the +Z side, -1 for its twin.
   * @param placed The figure's families at a pose; absent, the reference pose.
   */
  export function armscye(
    side: 1 | -1,
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): IAutoMovieConstructionPortLoop {
    return side > 0 ? placed.roots.arm[0] : placed.roots.arm[1];
  }

  /**
   * The nose's port on the trunk's chart.
   *
   * @param placed The figure's families at a pose; absent, the reference pose.
   */
  export function nostril(
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): IAutoMovieConstructionPortLoop {
    return placed.roots.nose;
  }

  /**
   * The breast's port on the trunk's chart.
   *
   * @param side +1 for the +Z side, -1 for its twin.
   * @param placed The figure's families at a pose; absent, the reference pose.
   */
  export function mammary(
    side: 1 | -1,
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): IAutoMovieConstructionPortLoop {
    return side > 0 ? placed.roots.breast[0] : placed.roots.breast[1];
  }

  /**
   * Where the plane between two neighbouring digits crosses a limb's open end:
   * the two host phases at which the end's ring crosses the plane through the
   * midpoints of the two digits' first joints and of their second joints that
   * holds `up`, increasing in `[0, 2 pi)`.
   *
   * @param family The limb's family, its end open.
   * @param station The end's station, mm.
   * @param joints The two digits' first and second joints: `[[first, second],
   *   [first, second]]`.
   * @param up The palm's or the sole's normal, or any direction the plane must
   *   hold.
   */
  export function valley(
    family: IAutoMovieHumanConicLoft.IFamily,
    station: number,
    joints: [[number[], number[]], [number[], number[]]],
    up: number[],
  ): [number, number] {
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      family,
      family.knots,
    );
    if (loft.chain === null) throw new Error("valley: the limb does not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const stationAt: (t: number) => number[] = humanCalibratedSection(
      AutoMovieGeometryLoftPoint.sampler(chain, station),
    );
    return findHumanDigitValley(
      stationAt,
      joints,
      up,
      HUMAN_DIGIT_FAN_SAMPLING,
    );
  }

  /**
   * A child's root section: its own family's skin, carried back along its
   * fields' end tangents where the plane lies before its first knot, cut by the
   * plane its parent declares for its end, the parent's path frame at its
   * last knot. A branch node's parent end is the composition of its children's
   * root sections in one declared plane, each published through the frame map
   * from the child's own frame to the parent's
   * (`packages/human/docs/techniques/joint-logic.md`, Metacarpophalangeal row
   * and finger webs, steps 1 and 2), so the section is a function of the two
   * families' paths and fields and follows a pose that moves either. Nothing
   * reads a mesh.
   *
   * Each point is the root of the child's station line at one phase against the
   * plane, bracketed about the station where the child's path pierces it. A
   * child whose path does not pierce the plane within its own length either
   * side of its first centre, or runs along it, publishes none.
   *
   * @param parent The parent family, ending open at its last knot.
   * @param child The child family, whose path leaves the parent's end.
   * @param phases Points round the loop.
   */
  export function rootSection(
    parent: IAutoMovieHumanConicLoft.IFamily,
    child: IAutoMovieHumanConicLoft.IFamily,
    phases: number = HUMAN_DIGIT_FAN_SAMPLING.rootPhases,
  ): IAutoMovieHumanF1.IRootSection {
    return measureHumanDigitRootSection(
      parent,
      child,
      HUMAN_DIGIT_FAN_SAMPLING,
      phases,
    );
  }

  /**
   * The root sections of a fanned limb's knuckled digits in the plane of the
   * limb's end, in the order they are merged: what each child of the end's
   * split publishes for a composed end and for an oblique child rail, once the
   * kernel offers them.
   *
   * @param which The limb.
   * @param placed The figure's families at a pose; absent, the reference pose.
   * @param digitRoots Registration order for this construction.
   */
  export function fanRoots(
    which: "arm" | "leg",
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
    digitRoots: IHumanBodyConstructionParams["digitRoots"] = PARAMS.digitRoots,
  ): { name: string; root: IAutoMovieHumanF1.IRootSection }[] {
    const parent: IAutoMovieHumanConicLoft.IFamily =
      which === "arm" ? placed.body.hand : placed.body.leg;
    return orderHumanDigitFan(placed.digits, which, digitRoots).map(
      (family: IAutoMovieHumanConicLoft.IFamily): {
        name: string;
        root: IAutoMovieHumanF1.IRootSection;
      } => ({
        name: family.name,
        root: rootSection(parent, family),
      }),
    );
  }

  /**
   * The seams a limb's open end is split along between its knuckled digits
   * (`IAutoMovieConstructionSplit.outer`), from the little finger's or the
   * little toe's valley inward, each a pair of host phases on the end's ring
   * enclosing the one before; each seam's heading, toward the middle of the gap
   * between the two digits' facing skins
   * (`IAutoMovieConstructionSplit.IProfile.heading`); and the end's station,
   * outward normal and palm or sole normal. The study tools and `FamilyConicScan.ts webs` read it.
   *
   * The joints are the datums at the pose. The palm's normal is the vector
   * product of the wrist's lines to the index and the pinky finger's first
   * joints; the sole's is the foot's stored direction `leg.fan.up`, the floor's
   * normal reversed in the reference pose.
   *
   * @param which The limb.
   * @param placed The figure's families at a pose; absent, the reference pose.
   * @param digitRoots Registration order for this construction.
   */
  export function fanSeams(
    which: "arm" | "leg",
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
    digitRoots: IHumanBodyConstructionParams["digitRoots"] = PARAMS.digitRoots,
  ): {
    station: number;
    seams: [number, number][];
    headings: [number, number, number][];
    normal: number[];
    up: number[];
  } {
    return measureHumanDigitFanSeams(
      which,
      placed,
      digitRoots,
      HUMAN_DIGIT_FAN_SAMPLING,
    );
  }

  /**
   * Declare the sewn body.
   *
   * @param layer Station spacing of each family's layers and derived outlines,
   *   mm.
   * @param pose The pose the families are placed at (`assemble`); absent, the
   *   reference pose.
   * @param params Construction parameter preset.
   * @param profile Instrumentation sink (#5146) forwarded to both stages;
   *   absent, nothing is measured.
   */
  export function construction(
    layer: number = PARAMS.sampling.layerMm,
    pose?: IAutoMovieHumanF1Placement.IPose,
    params: IHumanBodyConstructionParams = PARAMS,
    profile?: IHumanConstructionProfile,
  ): IAutoMovieHumanF1.IConstruction {
    return constructionFrom(
      assemble(pose, undefined, profile, params),
      layer,
      undefined,
      params,
      profile,
    );
  }

  /**
   * Exact production family cap/clock scope and kept wall interval, before
   * lofting.
   */
  export function sourceScope(
    placed: IAutoMovieHumanF1.IAssembly,
    name: keyof IAutoMovieHumanF1.IAssembly["body"],
    params: IHumanBodyConstructionParams = PARAMS,
  ): ReturnType<typeof resolveHumanBodyScope> {
    return resolveHumanBodyScope(placed, name, params, ARM_TO_MM);
  }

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
   * @param neutralShoulder Which shoulder rests abducted, if either.
   * @param params Construction parameter preset.
   * @param profile Instrumentation sink (#5146); absent, nothing is measured.
   * @param overriddenPhaseFaces Optional periodic face names whose display
   *   phases are replaced by realization's `grid` (`skin !== false`) and that
   *   are not `hostFace` of a band-less `continue` node. Skips unused
   *   `humanConicLoftSampled` turn scans on those faces while leaving full-res
   *   calls (`undefined`) untouched.
   */
  export function constructionFrom(
    placed: IAutoMovieHumanF1.IAssembly,
    layer?: number,
    neutralShoulder?: 1 | -1,
    params?: IHumanBodyConstructionParams,
    profile?: IHumanConstructionProfile,
    overriddenPhaseFaces?: ReadonlySet<string>,
    includeMouthAperture?: true,
    clusterCache?: IHumanConstructionClusterCache,
  ): IAutoMovieHumanF1.IConstruction;
  export function constructionFrom(
    placed: IAutoMovieHumanF1.IAssembly,
    layer: number | undefined,
    neutralShoulder: 1 | -1 | undefined,
    params: IHumanBodyConstructionParams | undefined,
    profile: IHumanConstructionProfile | undefined,
    overriddenPhaseFaces: ReadonlySet<string> | undefined,
    includeMouthAperture: false,
    clusterCache?: IHumanConstructionClusterCache,
  ): Omit<IAutoMovieHumanF1.IConstruction, "mouth"> & {
    readonly mouth?: { readonly mouth: IAutoMovieHumanOralAnatomy };
  };
  export function constructionFrom(
    placed: IAutoMovieHumanF1.IAssembly,
    layer: number = PARAMS.sampling.layerMm,
    neutralShoulder?: 1 | -1,
    params: IHumanBodyConstructionParams = PARAMS,
    profile?: IHumanConstructionProfile,
    overriddenPhaseFaces?: ReadonlySet<string>,
    includeMouthAperture: boolean = true,
    clusterCache?: IHumanConstructionClusterCache,
  ):
    | IAutoMovieHumanF1.IConstruction
    | (Omit<IAutoMovieHumanF1.IConstruction, "mouth"> & {
        readonly mouth?: { readonly mouth: IAutoMovieHumanOralAnatomy };
      }) {
    return ASSEMBLY.construct(
      TOPOLOGY,
      placed,
      layer,
      neutralShoulder,
      params,
      profile,
      overriddenPhaseFaces,
      includeMouthAperture,
      clusterCache,
      true,
    );
  }

  /**
   * F1's per-face chord override table (`#5146-C`, metres) for un-decimated
   * chord-adaptive realization.
   */
  export function chordTable(): ReadonlyMap<string, number> {
    return HUMAN_F1_CHORD_TABLE;
  }

  /**
   * F1's 40k–80k fixed-topology master LOD profile (`#5146`, `#5152`, `#5154`),
   * pairing right-sized operator bands, per-face chords and decoupled display
   * grids for body, eye globes and oral pieces.
   */
  export function masterLod(): IHumanMasterLodProfile {
    return HUMAN_F1_MASTER_LOD;
  }

  /**
   * Generate both dental arches with shared cervical seams, then separate
   * each material for skinning alongside the tongue.
   *
   * Positions are in rest metres in the construction frame. Both surfaces
   * of a jaw carry the same seam positions. Inspect the gum's diagnostics
   * for any rejected crown, seam or gum and the tongue's for its own loft.
   *
   * @param declared The skin's construction, whose mouth the parts follow.
   * @param profile Instrumentation sink (#5146); absent, nothing is measured.
   * @param lod Optional mouth realization LOD profile (chord, collar counts and
   *   per-face display grids).
   * @param oral Detached-part sampling used by this generation.
   * @returns The pieces `mouth.teeth.upper`, `mouth.teeth.lower`,
   *   `mouth.gum.upper`, `mouth.gum.lower` and `mouth.tongue`, or none
   *   without a mouth.
   */
  export function mouthPieces(
    declared: {
      readonly mouth?: { readonly mouth: IAutoMovieHumanOralAnatomy };
    },
    profile?: IHumanConstructionProfile,
    lod?: IHumanMasterLodMouthProfile,
    oral: IHumanMouthConstructionParams = PARAMS.head.mouth,
  ): IAutoMovieHumanF1.IPiece[] {
    if (declared.mouth === undefined) return [];
    return ASSEMBLY.mouthPieces(declared.mouth.mouth, oral, profile, lod);
  }

  /**
   * Register the face against the same placed landmarks as the cuts.
   *
   * @param placed Current generation after wall and orbital placement.
   * @param declared The skin's construction, whose mouth gives the menton.
   * @returns The landmarks, millimetres; bilateral ones on the right (+Z).
   */
  export function faceLandmarks(
    declared: {
      readonly mouth?: { readonly mouth: IAutoMovieHumanOralAnatomy };
    },
    placed: Pick<IAutoMovieHumanF1.IAssembly, "point">,
  ): IAutoMovieHumanFaceLandmarks {
    if (declared.mouth === undefined)
      throw new Error("F1's face landmarks need its mouth for the menton");
    return ASSEMBLY.faceLandmarks(declared.mouth.mouth, placed);
  }

  /**
   * Generate the detached globes for the orbital pockets that the skin
   * construction published in this assembly's pose: the positive side's is
   * realized, its twin reflected across the median plane.
   *
   * @param placed Assembly used to declare the skin.
   * @param faces Published faces of the skin construction. A realized eyelid
   *   band marks its pocket as admitted.
   * @param chord Mesh chord tolerance, metres.
   * @param profile Instrumentation sink (#5146); absent, nothing is measured.
   * @returns Closed globe pieces for the admitted pockets.
   */
  export function eyePieces(
    placed: IAutoMovieHumanF1.IAssembly,
    faces: readonly { name: string }[],
    chord: number = 0.001,
    profile?: IHumanConstructionProfile,
    grid?: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>,
  ): IAutoMovieHumanF1.IPiece[] {
    return realizeHumanEyePieces(
      placed,
      PARAMS.head.eye,
      faces,
      humanEyelidPortBand,
      chord,
      profile,
      grid,
    );
  }

  /**
   * Generate the sewn skin, independent eye globes, the mouth's parts and
   * loose families.
   *
   * @param step Station spacing of a loose family's layers, mm.
   * @param phases Vertices round every layer of a loose family.
   * @param chord Largest distance the sewn body's triangles may stand off its
   *   surfaces, metres. Most of the generation time is this tessellation.
   */
  export function create(
    step: number = 4,
    phases: number = 128,
    chord: number = 0.001,
  ): IAutoMovieHumanF1.IPiece[] {
    const placed: IAutoMovieHumanF1.IAssembly = assemble();
    const declared: Omit<IAutoMovieHumanF1.IConstruction, "mouth"> & {
      readonly mouth?: { readonly mouth: IAutoMovieHumanOralAnatomy };
    } = constructionFrom(
      placed,
      PARAMS.sampling.layerMm,
      undefined,
      PARAMS,
      undefined,
      undefined,
      false,
    );
    const real: IAutoMovieConstructionRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: "f1.body", root: declared.root, fills: declared.fills },
        {
          chord,
          sources: declared.sources,
          ...(declared.lofts === undefined ? {} : { lofts: declared.lofts }),
        },
      );
    const pieces: IAutoMovieHumanF1.IPiece[] = [
      {
        name: "body",
        positions: Array.from(real.mesh.positions),
        indices: Array.from(real.mesh.indices),
        diagnostics: real.diagnostics.map(
          (d: { node: string; contract: string; detail: string }): string =>
            d.node + " (" + d.contract + "): " + d.detail,
        ),
      },
      ...eyePieces(placed, real.chains, chord),
      ...mouthPieces(declared),
    ];
    for (const { family, mirrored, reach } of LOOSE) {
      // Layers from the first knot to the last, widened by the member's reach, evenly spaced at most `step` apart.
      const from: number = family.knots[0]! - (reach?.[0] ?? 0);
      const to: number = family.knots.at(-1)! + (reach?.[1] ?? 0);
      const count: number = Math.max(2, Math.ceil((to - from) / step) + 1);
      const stations: number[] = Array.from(
        { length: count },
        (_: unknown, i: number): number =>
          from + ((to - from) * i) / (count - 1),
      );
      const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
        family,
        stations,
      );
      const diagnostics: string[] = loft.diagnostics.map((d: unknown): string =>
        JSON.stringify(d),
      );
      if (loft.chain === null) {
        pieces.push({
          name: family.name,
          positions: [],
          indices: [],
          diagnostics,
        });
        continue;
      }
      const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
        loft.chain;

      // Past the last knot the loft's own cap layers follow, and the pole closes them by a fan.
      const layers: number[] = [
        ...stations,
        ...chain.layers
          .map((layer: { y: number }): number => layer.y)
          .filter((y: number): boolean => y > to),
      ];
      const rings: number[][][] = layers.map((s: number): number[][] => {
        const at: (phase: number) => number[] =
          humanCalibratedSection(AutoMovieGeometryLoftPoint.sampler(chain, s));
        return Array.from(
          { length: phases },
          (_: unknown, j: number): number[] => at((2 * Math.PI * j) / phases),
        );
      });
      for (const sign of mirrored ? [1, -1] : [1]) {
        const positions: number[] = [];
        const indices: number[] = [];
        for (const ring of rings)
          for (const p of ring)
            positions.push(p[0]! / 1000, p[1]! / 1000, (sign * p[2]!) / 1000);
        if (chain.pole?.end === "top") {
          const apex: number = positions.length / 3;
          const last: number = (rings.length - 1) * phases;
          positions.push(
            chain.pole.point[0] / 1000,
            chain.pole.point[1] / 1000,
            (sign * chain.pole.point[2]) / 1000,
          );
          for (let j: number = 0; j < phases; ++j)
            indices.push(
              ...(sign > 0
                ? [last + j, apex, last + ((j + 1) % phases)]
                : [last + j, last + ((j + 1) % phases), apex]),
            );
        }
        for (let i: number = 0; i + 1 < rings.length; ++i)
          for (let j: number = 0; j < phases; ++j) {
            const a: number = i * phases + j;
            const b: number = i * phases + ((j + 1) % phases);

            // The reflection reverses the winding, so the twin's triangles are listed the other way round.
            if (sign > 0)
              indices.push(a, a + phases, b, b, a + phases, b + phases);
            else indices.push(a, b, a + phases, b, b + phases, a + phases);
          }
        pieces.push({
          name: family.name + (sign > 0 ? "" : ".mirror"),
          positions,
          indices,
          diagnostics,
        });
      }
    }
    return pieces;
  }
}
