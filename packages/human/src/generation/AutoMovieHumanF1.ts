import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyIdentity,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";
import type { AutoMovieHumanF1SourceScope } from "./AutoMovieHumanF1SourceScope";
import { HUMAN_F1_ARM_TO_MM } from "../internal/native-body/f1/HUMAN_F1_ARM_TO_MM";
import { HUMAN_F1_BODY } from "../internal/native-body/f1/HUMAN_F1_BODY";
import { HUMAN_F1_CUTTERS } from "../internal/native-body/f1/HUMAN_F1_CUTTERS";
import { HUMAN_F1_DIGITS } from "../internal/native-body/f1/HUMAN_F1_DIGITS";
import { HUMAN_F1_FAMILIES } from "../internal/native-body/f1/HUMAN_F1_FAMILIES";
import { HUMAN_F1_LOOSE } from "../internal/native-body/f1/HUMAN_F1_LOOSE";
import { HUMAN_F1_NOSE_RAILS_MM } from "../internal/native-body/f1/HUMAN_F1_NOSE_RAILS_MM";
import { HUMAN_F1_RAIL_MM } from "../internal/native-body/f1/HUMAN_F1_RAIL_MM";
import { HUMAN_F1_ROOT_CONTROLS } from "../internal/native-body/f1/HUMAN_F1_ROOT_CONTROLS";
import { humanF1Armscye } from "../internal/native-body/f1/humanF1Armscye";
import { humanF1Assemble } from "../internal/native-body/f1/humanF1Assemble";
import { humanF1AssembleBody } from "../internal/native-body/f1/humanF1AssembleBody";
import { humanF1AssembleNative } from "../internal/native-body/f1/humanF1AssembleNative";
import { humanF1Construction } from "../internal/native-body/f1/humanF1Construction";
import { humanF1ConstructionFrom } from "../internal/native-body/f1/humanF1ConstructionFrom";
import { humanF1Create } from "../internal/native-body/f1/humanF1Create";
import { humanF1EyePieces } from "../internal/native-body/f1/humanF1EyePieces";
import { humanF1FanRoots } from "../internal/native-body/f1/humanF1FanRoots";
import { humanF1FanSeams } from "../internal/native-body/f1/humanF1FanSeams";
import { humanF1Mammary } from "../internal/native-body/f1/humanF1Mammary";
import { humanF1NativeFrom } from "../internal/native-body/f1/humanF1NativeFrom";
import { humanF1NeutralTarget } from "../internal/native-body/f1/humanF1NeutralTarget";
import { humanF1Nostril } from "../internal/native-body/f1/humanF1Nostril";
import { humanF1RootSection } from "../internal/native-body/f1/humanF1RootSection";
import { humanF1SourceScope } from "../internal/native-body/f1/humanF1SourceScope";
import { humanF1Valley } from "../internal/native-body/f1/humanF1Valley";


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
 * segments they belong to (`AutoMovieHumanF1Placing`) and mapped to the
 * figure's frame at a pose, the reference pose unless another is given.
 * Whatever reads the figure's frame here (the port loops, the fan seams, the
 * fills) reads it through those frames.
 */
export namespace AutoMovieHumanF1 {
  /**
   * The stored root controls (`AutoMovieHumanF1RootControls`), as the
   * assembly's `roots`.
   */
  export const ROOT_CONTROLS = HUMAN_F1_ROOT_CONTROLS;

  /** The families the sewn body is built from. */
  export const BODY = HUMAN_F1_BODY;

  /**
   * The digits sewn to the body, each merged onto its limb's closed end
   * (`AutoMovieHumanF1DigitRoots`). A toe's end is a round dome (`rounded`).
   */
  export const DIGITS = HUMAN_F1_DIGITS;

  /**
   * The families not sewn: none now. A loose family is emitted as a closed tube
   * of its own, carried by its reach under its neighbour's skin.
   */
  export const LOOSE = HUMAN_F1_LOOSE;

  /** Every authored family of the figure. */
  export const FAMILIES = HUMAN_F1_FAMILIES;

  /**
   * Every stored cutter of the figure: each nostril is a loft cut out of the
   * skin (`construction`), so `FAMILIES` does not hold it. Each is listed as
   * stored, with `cut`, the family the figure lofts from it: the nostril is
   * drawn in by its rim and spread past its mouth (`drawnIn`, `spreadOut`). A
   * reader that changes a cutter's stored fields reads through `cut` the wall
   * the figure would cut with them.
   */
  export const CUTTERS = HUMAN_F1_CUTTERS;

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
   * @evidence contracts/development/implementation.md#principled-implementation Composes one invocation chain and poses each stored source family through those same frames, retaining its original family and actual station map for every downstream consumer.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One place closure records original and resolved identities together; constructionFrom consumes the returned complete assembly without another placement.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Topology admission refuses missing, additional, duplicate or reparented joints before frame composition. It does not certify the fixed bilateral frame. Missing original identities and station maps are refused; anatomical tables and priors remain f1-specific.
   * @evidence contracts/development/common.md#meaningful-documentation States logical-chain premises, reference default, actual transport and the original versus resolved family distinction.
   * @evidence contracts/development/implementation.md#efficient-algorithms One frame composition and one placement per family retain the existing costs; two invocation maps have one entry per original family.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Every root, descendant datum and source consumer shares the same prepared frames and station maps; the unposed stored chain reuses its exact reference frames.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returned closures retain the invocation's bounded family maps and frames, released with the assembly and its readers; original source records are borrowed immutably.
   */
  export function assemble(
    pose?: IAutoMovieHumanF1Placement.IPose,
    chain?: readonly IAutoMovieHumanSegmentJoint[],
  ): IAutoMovieHumanF1.IAssembly {
    return humanF1Assemble(pose, chain);
  }

  /**
   * The bound joints' rotations at the neutral
   * (`AutoMovieHumanF1Placement.BOUND`): each at the identity, the Neutral-0 of
   * its ISB frames, but the toes, which keep their reference rotations, the
   * shoulder, abducted until the arm rests clear of the hip
   * (`AutoMovieHumanF1NeutralShoulder`), and the thumb's carpometacarpal adducted as near the index metacarpal as its skin
   * allows (`AutoMovieHumanF1NeutralThumb`, read on the built skins). The skin
   * built at `AutoMovieHumanF1Placement.NEUTRAL` moves to them by
   * `AutoMovieHumanF1Bind`.
   *
   * @param built The assembly at `AutoMovieHumanF1Placement.NEUTRAL`.
   * @returns Each bound joint's rotation on its parent.
   * @evidence contracts/development/implementation.md#principled-implementation The hinge's Neutral-0 identity and the rig's adduction rule on the skins this assembly emits.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One rotation per bound joint, prepared once.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No stored angle; an unbound joint is refused.
   * @evidence contracts/development/common.md#meaningful-documentation Names the pose premise and the consumer.
   * @evidence contracts/development/implementation.md#efficient-algorithms The thumb rule's two lofts, once.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The caller passes the assembly it realizes.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains one matrix.
   */
  export function neutralTarget(
    built: IAutoMovieHumanF1.IAssembly,
  ): (name: string) => AutoMovieMatrix3Tuple {
    return humanF1NeutralTarget(built);
  }

  /**
   * Assemble the supplied body support field through its one source chain. The
   * only accepted body field is explicit hipJointCentreBreadth; no missing
   * clinical observation is filled from the accepted synthetic F1 calibration.
   * The supplied breadth sets only the stored femur's pelvis-local half-span;
   * AP/height, all reference rotations and other offsets stay independent.
   * Descendants follow that chain without a separate external ankle stance.
   * Central frames/datums and pose retain the fixed bilateral z=0 premise.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The support owner consumes the existing body field and changes its declared femur half-span, then the same assemble path places every family, datum and rail once from that complete chain.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure A narrow body-field entry delegates to the reusable support law and existing assembly; constructionFrom consumes the returned assembly without source replacement.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No unobserved clinical input is filled from F1's rig support calibration, no public body fields are silently consumed as a full identity, and no trunk/limb skin, margin, net or distal stance is compensated.
   * @evidence contracts/development/common.md#meaningful-documentation States the supplied-only field, synthetic F1 qualification, independent preserved inputs, descendant movement and fixed-frame premise.
   * @evidence contracts/development/implementation.md#efficient-algorithms One support-chain pass precedes the existing once-per-family assembly; unchanged F1 half-span reuses the stored chain and reference frames.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The entire returned assembly shares the same resolved chain, station maps and datum frames, including every root and descendant.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The assembly borrows its source records and one bounded chain/frame result for reader lifetime; no global cache or background work is created.
   */
  export function assembleBody(
    inputs: Required<
      Pick<IAutoMovieHumanBodyIdentity, "hipJointCentreBreadth">
    >,
  ): IAutoMovieHumanF1.IAssembly {
    return humanF1AssembleBody(inputs);
  }

  /**
   * Resolve independent directional tissue fields and the supplied support
   * through the real native figure path. Fixed accepted lengths/rotations and
   * qualified material proxies retain their stated scope; this is not a
   * complete clinical identity inverse.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The existing support law and frame composer resolve the skeleton, while NativeLaw generates every source/control/root from those fields and one original-control bank before construction consumes it.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure A distinct supplied-field entry returns the same IAssembly consumed by constructionFrom; no ignored pose or late source replacement is accepted.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No missing observation or regression covariate is filled. The original bank is generated from authored F1 source controls, not a person's mesh or reference file.
   * @evidence contracts/development/common.md#meaningful-documentation Names input qualifications, independent tissue/support and the fixed-length provisional scope.
   * @evidence contracts/development/implementation.md#efficient-algorithms One baseline source-bank generation precedes field calibration; every native field invocation uses the same builder and reuses that bank.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The original calibration/control bank is shared by every affected family, reflected source and connection in this invocation.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned assembly owns its bounded source readers and borrows the original immutable controls for reader lifetime; no global source cache or process is introduced.
   */
  export function assembleNative(
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ): IAutoMovieHumanF1.IAssembly {
    return humanF1AssembleNative(fields);
  }

  /**
   * A person's complete native assembly from one prepared original bank: the
   * one owner that turns fields into a skeleton and then into sources. Every
   * native entry and every round tool goes through it, so no caller composes a
   * chain of its own and silently drops a field the owner reads (a tool that
   * placed only the hip support built every length case as f1).
   *
   * @evidence contracts/development/implementation.md#principled-implementation Skeleton first: segment lengths move the joint centres, the hip support sets the femur's half-span on that chain, every stored datum is read at the person, and the prepared native law generates the sources on those frames.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One chain composition, one frame resolution and one application of the prepared law.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No field is defaulted from f1: the fields are complete by type, and a trunk length or a breast projection the law cannot generate is refused by the builder.
   * @evidence contracts/development/implementation.md#efficient-algorithms One pass over the chain and one placement per family before the builder's own work.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The caller's prepared bank and calibration serve every person; f1's own lengths return the stored chain and its reference frames.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned assembly borrows the prepared bank for its readers' lifetime; nothing global is retained.
   * @evidence contracts/development/common.md#meaningful-documentation States the order of skeleton, datums and sources, and why callers must not compose their own chain.
   */
  export function nativeFrom(
    fields: IAutoMovieHumanF1NativeLaw.IFields,
    prepared: IAutoMovieHumanF1NativeLaw.IPrepared,
  ): IAutoMovieHumanF1.IAssembly {
    return humanF1NativeFrom(fields, prepared);
  }

  /**
   * Where the arm's face ends, mm along its path, and the hand's family
   * (`AutoMovieHumanF1Hand`, from 448) takes over across `WRIST`. The arm
   * family's one knuckle turn (half 10) drew the hand's back as two
   * flat-bottomed valleys and creased the palm; the hand's own turn (half 22)
   * is fitted from 448, past the forearm's last level that a single section
   * turn still follows, and the arm stops 3 mm before it so that the band
   * starts on the arm's own surface, not on a ring the hand's fit also claims.
   */
  export const ARM_TO_MM = HUMAN_F1_ARM_TO_MM;

  /**
   * Where each limb's band lands on it, mm from the limb's first station: the
   * limb keeps its stations beyond. The arm's first station is 2 mm past the
   * armscye's plane and its path is nearly square to that plane for its first
   * 25 mm, so its ring 10 mm on lies beside the plane. The nose's band lands on
   * a curve (`NOSE_RAILS_MM`).
   */
  export const RAIL_MM = HUMAN_F1_RAIL_MM;

  /**
   * Where the nose's band lands on it, mm from its first station, at its phases
   * `2 pi j / 32` (0 up, a quarter turn toward -Z, a half turn down), joined by
   * the periodic cubic: a curve, not one station, because the nose's root lies
   * in no one plane. The nose's sections start half a millimetre in front of
   * the alar grooves, so from there its wall is the wings' outer face, but its
   * first sections are closed by its box's chords at the top, inside the
   * dorsum, and at the bottom, inside the lip behind the subnasale. Read off
   * the nose's own wall by its distance to the reference skin
   * (`FamilyConicScan.ts nose-rail`, the station from which it lies within 0.3
   * mm of the skin): the wings' faces from the first station, and the dorsum
   * from 10 mm in (x 123.5). Below, the wall leaves the lip's flesh for the
   * skin 7 to 10.5 mm in, but there the nostrils lie, back to 117.6 mm forward,
   * and a cut that crossed the band admitted only a knife-edged blend. Below,
   * from 135 to 225 degrees round, the band lands on the line where the lip's
   * front meets the nose's floor at 1,543 mm, read off level sections at 1,542
   * and 1,544 mm (`FamilyConicScan.ts alar`): x 123 on the median line (9 mm
   * in), 122.8 at 2.6 mm across (8.5), 122.2 at 5.4 mm (8), 120 at 8.7 mm (5.5,
   * just behind each nostril's blended rim at 120.2 to 120.9) and 116.5 at 13
   * mm (3), so the band rises from the lip straight into the floor. Landed 3 mm
   * in all along, behind the nostrils, the band ran 4 to 6 mm back under the
   * sill from the lip's front and turned on itself (folds of 110 to 161 degrees
   * along y 1,543); landed 10.5 mm in at the subnasale alone, between
   * neighbours at 3 mm, it stood as a notch. Where the wall is skin from the
   * first station the band still lands 2 mm in, so it rounds the alar groove;
   * under the back of each wing, where the alar groove is sharpest (110 to 125
   * and 235 to 250 degrees), only 1.5 mm in, so the crease there is crisp and
   * softer above. The floor's net (`AutoMovieHumanF1Nose`, `nose.floor`) lifts
   * the ring between the wings onto the underside's skin, which leaves it no
   * longer star-shaped about its centroid, so the port matches it to its loop
   * by length (`correspondence`); by angle it was refused. Above the wings the
   * face keeps the sidewalls (`FamilyConicBody.ts noseCut`), and the band lands
   * 5 to 8 mm in, the farther the higher, so its loop, 2.5 mm outside this
   * curve, stays on the face's own skin.
   */
  export const NOSE_RAILS_MM = HUMAN_F1_NOSE_RAILS_MM;

  /**
   * The armscye's port on the trunk's chart.
   *
   * The armscye is the armpit's sagittal plane: the trunk owns the skin medial
   * of it and the arm the skin lateral of it, the shoulder's cap included. The
   * arm's path leaves the trunk square to that plane, so the ring the band
   * lands on lies beside the plane. The port is that ring's own outline as the
   * trunk's chart sees it, each point's height above the axis's foot and its
   * phase about the axis, pushed out from the outline's centre by the margin so
   * the loop stands on the trunk's own skin round the ring. The loop is written
   * as the ellipse on the outline's half extents with a share per column. An
   * ellipse alone stood up to 29 mm from the ring under the armpit, where the
   * ring's lower edge runs aslant, and the band there reached the arm against
   * the arm's own direction.
   *
   * The ring, the armpit's crease and the axis's foot are read in the trunk's
   * chart at the pose (`trunkChart`), heights as stations along the trunk's
   * path, so the loop follows a posed arm.
   *
   * @param side +1 for the +Z side, -1 for its twin.
   * @param placed The figure's families at a pose; absent, the reference pose.
   */
  export function armscye(
    side: 1 | -1,
    placed: IAutoMovieHumanF1.IAssembly | undefined = undefined,
  ): IAutoMovieConstructionPortLoop {
    return humanF1Armscye(side, placed);
  }

  /**
   * The nose's port on the trunk's chart: the nose's own rail curve as the
   * trunk's chart sees it, each point's height above the axis's foot and its
   * phase about the axis, pushed out by the margin, as the armscye's loop is
   * the arm's ring. Its phase is read as millimetres at the ring's mean
   * distance from the trunk's axis.
   *
   * @param placed The figure's families at a pose; absent, the reference pose.
   */
  export function nostril(
    placed: IAutoMovieHumanF1.IAssembly | undefined = undefined,
  ): IAutoMovieConstructionPortLoop {
    return humanF1Nostril(placed);
  }

  /**
   * The breast's port on the trunk's chart: each point of the breast's ring at
   * its rail carried out from the breast's path, square to it, to the
   * distance `BREAST_CHEST_MM` gives at its clock, as the trunk's chart sees
   * it; written as the armscye's loop is. Its phase is read as millimetres at
   * the ring's mean distance from the trunk's axis.
   *
   * The clocks' zero, up, is the thorax's Y made square to the path, and the
   * ring is read in the trunk's chart at the pose (`trunkChart`).
   *
   * @param side +1 for the +Z side, -1 for its twin.
   * @param placed The figure's families at a pose; absent, the reference pose.
   */
  export function mammary(
    side: 1 | -1,
    placed: IAutoMovieHumanF1.IAssembly | undefined = undefined,
  ): IAutoMovieConstructionPortLoop {
    return humanF1Mammary(side, placed);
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
    return humanF1Valley(family, station, joints, up);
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
    phases: number | undefined = undefined,
  ): IAutoMovieHumanF1.IRootSection {
    return humanF1RootSection(parent, child, phases);
  }

  /**
   * The root sections of a fanned limb's knuckled digits in the plane of the
   * limb's end, in the order they are merged: what each child of the end's
   * split publishes for a composed end and for an oblique child rail, once the
   * kernel offers them.
   *
   * @param which The limb.
   * @param placed The figure's families at a pose; absent, the reference pose.
   */
  export function fanRoots(
    which: "arm" | "leg",
    placed: IAutoMovieHumanF1.IAssembly | undefined = undefined,
  ): { name: string; root: IAutoMovieHumanF1.IRootSection }[] {
    return humanF1FanRoots(which, placed);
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
   */
  export function fanSeams(
    which: "arm" | "leg",
    placed: IAutoMovieHumanF1.IAssembly | undefined = undefined,
  ): {
    station: number;
    seams: [number, number][];
    headings: [number, number, number][];
    normal: number[];
    up: number[];
  } {
    return humanF1FanSeams(which, placed);
  }

  /**
   * Declare the sewn body.
   *
   * @param layer Station spacing of each family's layers and derived outlines,
   *   mm.
   * @param pose The pose the families are placed at (`assemble`); absent, the
   *   reference pose.
   * @evidence contracts/development/implementation.md#principled-implementation Resolves the requested pose once and delegates all coupled consumers to constructionFrom with that assembly.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Retains the existing public layer/pose call shape as one delegation.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A supplied pose is always passed to assemble; resolved input has its own entry point rather than an ignored-pose combination.
   * @evidence contracts/development/common.md#meaningful-documentation States physical layer spacing and pose default.
   * @evidence contracts/development/implementation.md#efficient-algorithms Adds constant delegation to assemble and constructionFrom's documented work.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work One assembly serves the complete tree and returned source map.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returned records borrow that assembly's immutable source inputs for reader lifetime; the wrapper retains no additional cache or handle.
   */
  export function construction(
    layer: number | undefined = undefined,
    pose?: IAutoMovieHumanF1Placement.IPose,
  ): IAutoMovieHumanF1.IConstruction {
    return humanF1Construction(layer, pose);
  }

  /**
   * Exact production family cap/clock scope and kept wall interval, before
   * lofting.
   */
  export function sourceScope(
    placed: IAutoMovieHumanF1.IAssembly,
    name: keyof IAutoMovieHumanF1.IAssembly["body"],
  ): AutoMovieHumanF1SourceScope.IResult {
    return humanF1SourceScope(placed, name);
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
   * @evidence contracts/development/implementation.md#principled-implementation All construction consumers borrow the same resolved families, reference-station lookup, station transport, frames and datums; the existing operators and root helpers own their geometry.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure The old public constructor resolves one assembly and delegates here; this distinct entry point accepts no pose or replacement source map.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No template tree is paired with later replacement leaves, no ambient deformation is applied, and no unavailable derivative is filled. Existing loft-derived bare root loops remain a separate boundary-law limitation.
   * @evidence contracts/development/common.md#meaningful-documentation States figure-world mm, resolved-input lifetime, once-only placement, bare-root scope and lack of anatomical acceptance.
   * @evidence contracts/development/implementation.md#efficient-algorithms Retains the existing per-family refinement, root-loop sampling and tree construction costs; the reference and station lookups add constant map work at each existing consumer.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Each source leaf is built once from its invocation's family and shared by the returned source map; all roots use the same assembly instead of another default assembly.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned tree and source map own their generated records and borrow the assembly's transitive immutable inputs for reader lifetime; no module cache or background process is added.
   */
  export function constructionFrom(
    placed: IAutoMovieHumanF1.IAssembly,
    layer: number | undefined = undefined,
    neutralShoulder?: 1 | -1,
  ): IAutoMovieHumanF1.IConstruction {
    return humanF1ConstructionFrom(placed, layer, neutralShoulder);
  }

  /**
   * Generate the independent globes for the orbital pockets that the skin
   * construction published in this assembly's pose.
   *
   * @param placed Assembly used to declare the skin.
   * @param joins The skin construction's published joins.
   * @param chord Mesh chord tolerance, metres.
   * @returns Closed globe pieces for the admitted pockets.
   */
  export function eyePieces(
    placed: IAutoMovieHumanF1.IAssembly,
    joins: IAutoMovieConstructionRealization.IRealization["joins"],
    chord: number | undefined = undefined,
  ): IAutoMovieHumanF1.IPiece[] {
    return humanF1EyePieces(placed, joins, chord);
  }

  /**
   * Generate the sewn skin, independent eye globes and loose families.
   *
   * @param step Station spacing of a loose family's layers, mm.
   * @param phases Vertices round every layer of a loose family.
   * @param chord Largest distance the sewn body's triangles may stand off its
   *   surfaces, metres. Most of the generation time is this tessellation.
   */
  export function create(
    step: number | undefined = undefined,
    phases?: number,
    chord?: number,
  ): IAutoMovieHumanF1.IPiece[] {
    return humanF1Create(step, phases, chord);
  }
}
