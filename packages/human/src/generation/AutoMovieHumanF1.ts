import {
  AutoMovieEngineConstruction,
  AutoMovieEngineLoftPoint,
  AutoMovieEngineNaturalSpline,
} from "@automovie/engine";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandProfile,
  IAutoMovieConstructionFill,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPortLoop,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyIdentity,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1NativeRoot,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "./AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "./AutoMovieHumanConicSection";
import { AutoMovieHumanF1Centres } from "./AutoMovieHumanF1Centres";
import { AutoMovieHumanF1Nails } from "./AutoMovieHumanF1Nails";
import { AutoMovieHumanF1NativeCalibration } from "./AutoMovieHumanF1NativeCalibration";
import { AutoMovieHumanF1NativeLaw } from "./AutoMovieHumanF1NativeLaw";
import { AutoMovieHumanF1NeutralShoulder } from "./AutoMovieHumanF1NeutralShoulder";
import { AutoMovieHumanF1NeutralThumb } from "./AutoMovieHumanF1NeutralThumb";
import { AutoMovieHumanF1Placement } from "./AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "./AutoMovieHumanF1Placing";
import { AutoMovieHumanF1RootRails } from "./AutoMovieHumanF1RootRails";
import { AutoMovieHumanF1SegmentLengths } from "./AutoMovieHumanF1SegmentLengths";
import { AutoMovieHumanF1SourceScope } from "./AutoMovieHumanF1SourceScope";
import { AutoMovieHumanRootMerge } from "./AutoMovieHumanRootMerge";
import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";
import { AutoMovieHumanTipDome } from "./AutoMovieHumanTipDome";
import { AutoMovieHumanF1Arm } from "./f1/AutoMovieHumanF1Arm";
import { AutoMovieHumanF1ArmEnd } from "./f1/AutoMovieHumanF1ArmEnd";
import { AutoMovieHumanF1ArmRoot } from "./f1/AutoMovieHumanF1ArmRoot";
import { AutoMovieHumanF1Auricle } from "./f1/AutoMovieHumanF1Auricle";
import { AutoMovieHumanF1Breast } from "./f1/AutoMovieHumanF1Breast";
import { AutoMovieHumanF1DigitRoots } from "./f1/AutoMovieHumanF1DigitRoots";
import { AutoMovieHumanF1EyeConstruction } from "./f1/AutoMovieHumanF1EyeConstruction";
import { AutoMovieHumanF1EyelidPort } from "./f1/AutoMovieHumanF1EyelidPort";
import { AutoMovieHumanF1FingerIndex } from "./f1/AutoMovieHumanF1FingerIndex";
import { AutoMovieHumanF1FingerMiddle } from "./f1/AutoMovieHumanF1FingerMiddle";
import { AutoMovieHumanF1FingerPinky } from "./f1/AutoMovieHumanF1FingerPinky";
import { AutoMovieHumanF1FingerRing } from "./f1/AutoMovieHumanF1FingerRing";
import { AutoMovieHumanF1FingerThumb } from "./f1/AutoMovieHumanF1FingerThumb";
import { AutoMovieHumanF1Hand } from "./f1/AutoMovieHumanF1Hand";
import { AutoMovieHumanF1Leg } from "./f1/AutoMovieHumanF1Leg";
import { AutoMovieHumanF1Nose } from "./f1/AutoMovieHumanF1Nose";
import { AutoMovieHumanF1Nostril } from "./f1/AutoMovieHumanF1Nostril";
import { AutoMovieHumanF1RootControls } from "./f1/AutoMovieHumanF1RootControls";
import { AutoMovieHumanF1ThighSeparation } from "./f1/AutoMovieHumanF1ThighSeparation";
import { AutoMovieHumanF1ToeBig } from "./f1/AutoMovieHumanF1ToeBig";
import { AutoMovieHumanF1ToeIndex } from "./f1/AutoMovieHumanF1ToeIndex";
import { AutoMovieHumanF1ToeLittle } from "./f1/AutoMovieHumanF1ToeLittle";
import { AutoMovieHumanF1ToeMiddle } from "./f1/AutoMovieHumanF1ToeMiddle";
import { AutoMovieHumanF1ToeRing } from "./f1/AutoMovieHumanF1ToeRing";
import { AutoMovieHumanF1Trunk } from "./f1/AutoMovieHumanF1Trunk";
import { AutoMovieHumanChainTopology } from "./internal/AutoMovieHumanChainTopology";
import { AutoMovieHumanHipSupportPlacement } from "./internal/AutoMovieHumanHipSupportPlacement";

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
  export const ROOT_CONTROLS: IAutoMovieHumanF1.IRootControls =
    AutoMovieHumanF1RootControls;

  /** The families the sewn body is built from. */
  export const BODY: IAutoMovieHumanF1.IBody = {
    trunk: AutoMovieHumanF1Trunk,
    arm: AutoMovieHumanRootMerge.extend(
      AutoMovieHumanF1Arm,
      AutoMovieHumanF1ArmRoot.root,
    ),
    hand: AutoMovieHumanF1Hand,
    leg: AutoMovieHumanF1Leg,
    ear: AutoMovieHumanF1Auricle,
    nose: AutoMovieHumanF1Nose,
    breast: AutoMovieHumanF1Breast,
  };

  /**
   * The least shoulder of a toe's arcs
   * (`AutoMovieHumanConicSection.ILayout.least`). The big toe's arc from its
   * top to its medial side held shoulders of 0.24 and 0.27 at its last two
   * knots, 43 and 53 mm: an arc that hugs its chord turns at its ends, and the
   * toe's medial side stood a corner that its short cap carried into a fan of
   * facets (`toes.front` px 640..790 x 440..540, folds of 33 degrees). The
   * bound is the knee's (`FamilyConicBody.ts --least=0.3`); every other toe's
   * arcs and every toe's first section already hold 0.34 or more, so the seams
   * read on the toes' first rings (`fanSeams`) do not move.
   */
  const TOE_LEAST: number = 0.3;

  /**
   * The length of a toe's dome as a share of its section's mean reach where the
   * dome starts (`rounded`). The big toe's reference section reaches 7.95 mm on
   * average 3.13 mm before its tip and 10.97 mm at 13.13 mm (its fitted fields
   * at 53 and 43 mm, within 0.6 mm of the skin): a half ellipse through the
   * first whose foot stands on the wall is 8 mm long on a reach of 10 mm. A
   * dome as long as its reach (share 1) drew the big toe's end as a tapered
   * ellipsoid on `toes.left`, where the reference's is blunt.
   */
  const TOE_DOME: number = 0.8;

  /**
   * A finger's and the thumb's dome over the mean reach of the section it
   * starts from, read on f1's reference as half ellipsoids: index, middle, ring
   * and little finger 1.78, 1.39, 1.36 and 1.45; thumb 1.09.
   */
  const FINGER_DOME: number = 1.5;
  const THUMB_DOME: number = 1.1;

  /**
   * The largest turn of a toe's ring between two neighbouring phases, radians
   * (`AutoMovieHumanConicLoft.IFamily.turn`), the arm's. On the uniform 48
   * phases a toe takes by its girth, the big toe's medial side, where its
   * section turns fastest, stood as flat strips along the toe that read as a
   * fan of facets from the front (`toes.front` px 640..790 x 440..540), as the
   * forefoot's edge did on the leg's uniform phases. Only a toe whose fit held
   * an arc under `TOE_LEAST` has such a corner, the big toe alone: spaced by
   * turn at 0.1 or 0.2 rad, the little toe's band folded at its plantar fork
   * (edges of 130 to 170 degrees over 32 to 53 edges at [132, 1, 198], against
   * none past 112 on its uniform phases), since its ring's phases moved under
   * the fork's fill.
   */
  const TOE_TURN: number = 0.1;

  /**
   * Rings a toe's dome is meshed in (`AutoMovieHumanConicLoft.ITip.rings`). The
   * dome turns its normal a quarter turn from the wall to the tip, and the
   * cap's twelve rings, at equal steps of the root of the distance to the tip,
   * turned it 6 to 9 degrees each: under flat shading every toe's tip stood as
   * a bullseye of bands (`toes.front` px 200..260 x 520..570 and 540..600 x
   * 440..500). Thirty turn it 3 degrees or less each.
   */
  const TOE_CAP_RINGS: number = 30;

  /**
   * A toe whose closed end is a round dome: its cap starts as far before its
   * tip as `TOE_DOME` of the mean reach of its section there (the mean of its
   * four extents), so the end is a half ellipsoid on that section.
   *
   * Each toe's fields were fitted up to the last station whose plane still cuts
   * a loop of the reference, 3.1 to 3.6 mm before its tip, and the cap closed
   * from there (`ITip.from` at the last knot). There the reference's section is
   * already the dome's (the big toe's 15 by 17 mm at 53 mm against 19 by 25 at
   * 43), but a natural cubic has no bend at its last knot, so the wall ran on
   * straight to 53 mm and the cap, 3.1 mm long, closed it as a flat disc ringed
   * where the cap starts (`toes.left` px 700..840 x 330..600); on the small
   * toes, whose walls still shrink fast there, the cap continued their taper to
   * a point. Started where the dome's length is its share of the reach (found
   * by fixed-point iteration from the last knot), the cap's law draws the dome
   * itself. A toe also holds its arcs at `TOE_LEAST`, and one whose fit held an
   * arc under it spaces its phases by `TOE_TURN`.
   *
   * @param family A toe as fitted, closing at its last knot.
   */
  function rounded(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IAutoMovieHumanConicLoft.IFamily {
    const layout: IAutoMovieHumanConicSection.ILayout = {
      ...family.layout,
      least: TOE_LEAST,
    };
    // Only a toe whose fit held an arc under the bound has a corner to space its phases about.
    const { shoulders }: { shoulders: number } =
      AutoMovieHumanConicSection.offsets(family.layout);
    const cornered: boolean = family.values
      .slice(shoulders)
      .some((field: number[]): boolean =>
        field.some((x: number): boolean => x < TOE_LEAST),
      );
    return {
      ...family,
      layout,
      ...(cornered ? { turn: TOE_TURN } : {}),
      tips: domed(family, TOE_DOME).tips,
    };
  }

  /**
   * A digit whose closed end is a half ellipsoid a share of its own reach long
   * (`AutoMovieHumanTipDome`), where the stored cap closed from the last
   * section the reference was cut at, as a flat lid.
   */
  function domed(
    family: IAutoMovieHumanConicLoft.IFamily,
    share: number,
  ): IAutoMovieHumanConicLoft.IFamily {
    const end: IAutoMovieHumanConicLoft.ITip = family.tips![1]!;
    const last: number = family.knots.at(-1)!;
    const read: (s: number) => number[] =
      AutoMovieHumanConicLoft.reader(family);
    const resolve = AutoMovieHumanConicSection.prepare(family.layout);
    const reach = (s: number): number => {
      const chain: IAutoMovieHumanConicSection.IChain = resolve(
        read(Math.min(s, last)),
      );
      return (
        chain.guides.reduce(
          (sum: number, g: number, q: number): number =>
            sum + Math.abs(chain.input.points[g]![q % 2]!),
          0,
        ) / 4
      );
    };
    const from: number = Math.min(
      AutoMovieHumanTipDome.start(reach, end.tip, share, family.knots[1]!).from,
      last,
    );
    return {
      ...family,
      tips: [family.tips![0], { ...end, from, rings: TOE_CAP_RINGS }],
    };
  }

  /** A digit carried back into its limb (`AutoMovieHumanF1DigitRoots`). */
  function rooted(
    family: IAutoMovieHumanConicLoft.IFamily,
  ): IAutoMovieHumanConicLoft.IFamily {
    return AutoMovieHumanRootMerge.extend(
      family,
      [
        ...AutoMovieHumanF1DigitRoots.arm,
        ...AutoMovieHumanF1DigitRoots.leg,
      ].find(({ digit }): boolean => digit === family.name)!.root,
    );
  }

  /**
   * The digits sewn to the body, each merged onto its limb's closed end
   * (`AutoMovieHumanF1DigitRoots`). A toe's end is a round dome (`rounded`).
   */
  export const DIGITS: readonly IAutoMovieHumanF1.IDigit[] = [
    {
      family: rooted(domed(AutoMovieHumanF1FingerMiddle, FINGER_DOME)),
      limb: "arm",
      knuckle: true,
    },
    {
      family: rooted(domed(AutoMovieHumanF1FingerRing, FINGER_DOME)),
      limb: "arm",
      knuckle: true,
    },
    {
      family: rooted(domed(AutoMovieHumanF1FingerIndex, FINGER_DOME)),
      limb: "arm",
      knuckle: true,
    },
    {
      family: rooted(domed(AutoMovieHumanF1FingerPinky, FINGER_DOME)),
      limb: "arm",
      knuckle: true,
    },
    {
      family: rooted(domed(AutoMovieHumanF1FingerThumb, THUMB_DOME)),
      limb: "arm",
      knuckle: false,
    },
    {
      family: rooted(rounded(AutoMovieHumanF1ToeBig)),
      limb: "leg",
      knuckle: true,
    },
    {
      family: rooted(rounded(AutoMovieHumanF1ToeIndex)),
      limb: "leg",
      knuckle: true,
    },
    {
      family: rooted(rounded(AutoMovieHumanF1ToeMiddle)),
      limb: "leg",
      knuckle: true,
    },
    {
      family: rooted(rounded(AutoMovieHumanF1ToeRing)),
      limb: "leg",
      knuckle: true,
    },
    {
      family: rooted(rounded(AutoMovieHumanF1ToeLittle)),
      limb: "leg",
      knuckle: true,
    },
  ];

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
   * Every stored cutter of the figure: each nostril is a loft cut out of the
   * skin (`construction`), so `FAMILIES` does not hold it. Each is listed as
   * stored, with `cut`, the family the figure lofts from it: the nostril is
   * drawn in by its rim and spread past its mouth (`drawnIn`, `spreadOut`). A
   * reader that changes a cutter's stored fields reads through `cut` the wall
   * the figure would cut with them.
   */
  export const CUTTERS: IAutoMovieHumanF1.Cutters = [
    {
      family: AutoMovieHumanF1Nostril,
      mirrored: true,
      cut: (
        family: IAutoMovieHumanConicLoft.IFamily,
      ): IAutoMovieHumanConicLoft.IFamily =>
        spreadOut(
          drawnIn(family, NOSTRIL_RIM_MM),
          NOSTRIL_MOUTH_MM,
          NOSTRIL_SPREAD_MM,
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
    return resolve(pose, chain, true);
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
    const thumb: AutoMovieMatrix3Tuple = AutoMovieHumanF1NeutralThumb.rotation(
      built,
      LAYER_MM,
    );
    const shoulder: AutoMovieMatrix3Tuple =
      AutoMovieHumanF1NeutralShoulder.rotation(
        built,
        AutoMovieHumanSegmentFrame.IDENTITY,
        LAYER_MM,
      );
    return (name: string): AutoMovieMatrix3Tuple => {
      if (name === "thumb.metacarpal") return thumb;
      if (name === "humerus") return shoulder;
      // The toes keep the standing reference's floor contact: their reference rotation.
      if (/toe\.(proximal|distal)$/.test(name))
        return AutoMovieHumanF1Placing.CHAIN.find(
          (segment: IAutoMovieHumanSegmentJoint): boolean =>
            segment.name === name,
        )!.rotation;
      if (AutoMovieHumanF1Placement.BOUND.includes(name))
        return AutoMovieHumanSegmentFrame.IDENTITY;
      throw new Error("f1 neutral: " + name + " is not a bound joint");
    };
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
    const original: IAutoMovieHumanF1.IAssembly = assemble();
    const originals: ReadonlyMap<string, IAutoMovieViewPart> =
      constructionFrom(original).sources;
    const prepared = AutoMovieHumanF1NativeLaw.prepare(original, originals);
    return nativeFrom(
      {
        ...prepared.fields,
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
    const original: IAutoMovieHumanF1.IAssembly = assemble();
    return nativeFrom(
      fields,
      AutoMovieHumanF1NativeLaw.prepare(
        original,
        constructionFrom(original).sources,
      ),
    );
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
    // The skeleton first: each segment length moves the joint centre at its far end (`AutoMovieHumanF1SegmentLengths.chain`), then the
    // hip support sets the femur's half-span on that chain. f1's own lengths return the stored chain itself.
    const chain: readonly IAutoMovieHumanSegmentJoint[] =
      AutoMovieHumanHipSupportPlacement.place(
        fields,
        AutoMovieHumanF1SegmentLengths.chain(fields.lengths),
        "femur",
      );

    // Every stored datum at the person: spread with its hand or foot, scaled with its digit's last bone, moved with its anchoring joint.
    return prepared.apply(
      fields,
      resolve(undefined, chain, false, (name: string): AutoMovieVector3Tuple =>
        AutoMovieHumanF1Centres.local(name, fields.lengths, chain),
      ),
    );
  }

  /**
   * Same frame/source composer; legacy compatibility and native prior stages
   * resolve roots separately.
   *
   * `locals` gives a person's coordinates of the stored datums in their
   * segments' frames (`AutoMovieHumanF1Centres.local`): with it every path
   * centre and datum is read at the person, and each family keeps its stations
   * as the reference's material coordinate (`AutoMovieHumanConicPose.repose`,
   * `"material"`). A posed person is refused: the pose map and the material map
   * are not composed yet.
   */
  function resolve(
    pose: IAutoMovieHumanF1Placement.IPose | undefined,
    chain: readonly IAutoMovieHumanSegmentJoint[] | undefined,
    legacy: boolean,
    locals?: IAutoMovieHumanF1Placement.ILocals,
  ): IAutoMovieHumanF1.IAssembly {
    if (pose !== undefined && locals !== undefined)
      throw new Error(
        "assemble: a person's segment lengths are not carried through a pose yet",
      );
    const frames: IAutoMovieHumanF1Placement.IFrames =
      AutoMovieHumanF1Placement.frames(
        pose,
        AutoMovieHumanChainTopology.admit(
          AutoMovieHumanF1Placing.CHAIN,
          chain ?? AutoMovieHumanF1Placing.CHAIN,
        ),
      );
    const maps: Map<string, ((station: number) => number) | null> = new Map();
    const references: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
    function place(
      family: IAutoMovieHumanConicLoft.IFamily,
    ): IAutoMovieHumanConicLoft.IFamily {
      const posed: {
        family: IAutoMovieHumanConicLoft.IFamily;
        station: ((station: number) => number) | null;
      } = AutoMovieHumanF1Placement.repose(family, frames, locals);
      references.set(family.name, family);
      maps.set(family.name, posed.station);
      return posed.family;
    }
    const body: typeof BODY = {
      trunk: place(BODY.trunk),
      arm: place(BODY.arm),
      hand: place(BODY.hand),
      leg: place(BODY.leg),
      ear: place(BODY.ear),
      nose: place(BODY.nose),
      breast: place(BODY.breast),
    };
    const digits: IAutoMovieHumanF1.IDigit[] = DIGITS.map(
      (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanF1.IDigit => ({
        ...digit,
        family: place(digit.family),
      }),
    );
    const nostril: IAutoMovieHumanConicLoft.IFamily = place(
      AutoMovieHumanF1Nostril,
    );
    const assembled: IAutoMovieHumanF1.IAssembly = {
      crotchProfile: CROTCH,
      frames,
      roots: AutoMovieHumanF1RootControls,
      body,
      digits,
      nostril,
      families: [
        ...Object.values(body),
        ...digits.map(
          (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanConicLoft.IFamily =>
            digit.family,
        ),
        nostril,
      ],
      reference: (name: string): IAutoMovieHumanConicLoft.IFamily => {
        const family: IAutoMovieHumanConicLoft.IFamily | undefined =
          references.get(name);
        if (family === undefined)
          throw new Error("assemble: no reference family " + name);
        return family;
      },
      station: (family: string, from: number, length?: number): number => {
        const map: ((station: number) => number) | null | undefined =
          maps.get(family);
        if (map === undefined) throw new Error("assemble: no family " + family);
        return length === undefined
          ? map === null
            ? from
            : map(from)
          : map === null
            ? length
            : map(from + length) - map(from);
      },
      point: (name: string): [number, number, number] =>
        AutoMovieHumanF1Placement.point(name, frames, locals),
      direction: (name: string): [number, number, number] =>
        AutoMovieHumanF1Placement.direction(name, frames),
    };
    if (legacy && (pose !== undefined || chain !== undefined)) {
      let roots: IAutoMovieHumanF1.IAssembly["roots"] | undefined;

      // Frame-only assembly consumers do not request or build root geometry.
      Object.defineProperty(assembled, "roots", {
        enumerable: true,
        configurable: true,
        get: (): IAutoMovieHumanF1.IAssembly["roots"] => {
          roots ??= {
            arm: [legacyArmscye(1, assembled), legacyArmscye(-1, assembled)],
            breast: [legacyMammary(1, assembled), legacyMammary(-1, assembled)],
            nose: legacyNostril(assembled),
            ear: auricular(assembled),
          };
          return roots;
        },
        set: (value: IAutoMovieHumanF1.IAssembly["roots"]): void => {
          roots = value;
        },
      });
    }
    return assembled;
  }
  /**
   * The crotch's seam: the curve both legs' bands start from, under the
   * perineum from the front fork to the back one, in place of the straight
   * chord across the trunk's end. On the chord the two bands met at each fork
   * in a corner, and their triangles folded through each other there (178
   * degrees), a slit seen from the front.
   *
   * The forks are the trunk's end ring on the median line, 808 mm high, 39 mm
   * forward and 17.7 mm back. Each knot is `[along, depth]` in metres: the
   * distance from the front fork and how far the seam lies under the ring. Three
   * knots carry one arch 4.5 mm deep, as the reference's midline stands (its
   * lowest point 804 mm high, 14 mm forward). `trunk.fork` brings the ring's
   * front to the reference's: without it the fork stood 14 mm farther forward
   * and the bands left it in two pale facets. The bands turn round each fork
   * over 1.2 rad of their clock: over 0.6 they drew a pointed facet from each
   * fork down the inside of each thigh.
   */
  const CROTCH: IAutoMovieHumanF1.ICrotchProfile = {
    knots: [
      { alongM: 0.013, depthM: 0.0035 },
      { alongM: 0.0265, depthM: 0.0045 },
      { alongM: 0.041, depthM: 0.0035 },
    ],
    corner: 1.2,
  };

  /**
   * The trunk's layers below this station, mm, and their spacing there: the
   * inguinal crease crosses the level rings aslant, and 3 mm apart they drew it
   * as a stair.
   */
  const GROIN_MM: number = 130;
  const GROIN_LAYER_MM: number = 1.5;

  /**
   * The largest turn of a limb's ring between two neighbouring phases, radians
   * (`AutoMovieHumanConicLoft.IFamily.turn`); a limb absent here keeps uniform
   * phases. The leg's 160 uniform phases, set by the thigh's girth, turned by
   * up to 0.83 rad each round the forefoot's outer edge and up to 0.94 at the
   * ankle (the lofted rings read every millimetre of station), and the outer
   * edge of the forefoot showed as level stripes, the phases' facets; they went
   * with phases 2 mm apart everywhere. Spaced so that no ring turns by more
   * than 0.2 rad between two phases, the leg takes 360 phases, most of them
   * round the foot's edges, and its rings, read every millimetre, turn by at
   * most 0.37 rad on the forefoot. The arm's 104 uniform phases, set by the
   * shoulder's girth, stood as flat strips 2.7 mm wide down the hand's ulnar
   * edge, a row of terraces on `hand.left` (px 440..520 x 480..600) that stayed
   * with every net of the hand taken off; at 0.2 rad (312 phases) faint ones
   * stayed, and at 0.1 (568) they are gone.
   */
  const PHASE_TURN: { arm?: number; leg?: number } = { arm: 0.1, leg: 0.2 };

  /**
   * Where the arm's face ends, mm along its path, and the hand's family
   * (`AutoMovieHumanF1Hand`, from 448) takes over across `WRIST`. The arm
   * family's one knuckle turn (half 10) drew the hand's back as two
   * flat-bottomed valleys and creased the palm; the hand's own turn (half 22)
   * is fitted from 448, past the forearm's last level that a single section
   * turn still follows, and the arm stops 3 mm before it so that the band
   * starts on the arm's own surface, not on a ring the hand's fit also claims.
   */
  export const ARM_TO_MM: number = AutoMovieHumanF1ArmEnd.TO_MM;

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

  /**
   * Station spacing of the layers and derived outlines of a sewn family, mm.
   * Each part adds stations of its own where its section turns fast, so 4 mm is
   * admitted whole; at 2 mm the engine read one toe's middle section as
   * degenerate, and at 8 mm it refuses the arm's face.
   */
  const LAYER_MM: number = 4;

  /**
   * Where each limb's band lands on it, mm from the limb's first station: the
   * limb keeps its stations beyond. The arm's first station is 2 mm past the
   * armscye's plane and its path is nearly square to that plane for its first
   * 25 mm, so its ring 10 mm on lies beside the plane. The nose's band lands on
   * a curve (`NOSE_RAILS_MM`).
   */
  export const RAIL_MM: IAutoMovieHumanF1.IRailMm = {
    arm: 10,
    leg: 6,
    breast: 1,
  };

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
  export const NOSE_RAILS_MM: readonly number[] =
    AutoMovieHumanF1RootRails.nose;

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
  // The lip roll crosses the trunk's level rings obliquely. At 1 mm it
  // breaks the contact line into steps in the matched face captures.
  const TRUNK_MOUTH_LAYERS: [number, number, number] = [723, 757, 0.32];
  // The lid margins cross the loft's level rings. Finer layers resolve the
  // outer skin's slope where it joins the narrow orbital rim.
  const TRUNK_LID_LAYERS: [number, number, number] = [785, 829, 0.36];
  const TRUNK_PHASE: number = 0.016;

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
   * The nose's largest phase step, radians (`IFamily.phase`): the column of its
   * finest net as it was last accepted, `nose.under` at 39 columns over its
   * window of 2.0416 to 4.2416 rad, which gave the nose 104 phases. That net is
   * stored at 21 columns now (issue #3197, stage B2), and the nose's phases
   * would have followed it down to 64. Tessellation, not shape.
   */
  const NOSE_PHASE: number = (4.2416 - 2.0416) / (39 - 3);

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
  const SHOULDER_COLUMNS: number = 192;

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
   * Columns round the nose's band. Its rail is a curve on the nose, which the
   * band's end meets exactly only at its columns; between them the band's own
   * interpolation stood 0.03 mm off the nose's rail at 96 columns, and a
   * nostril's cut, which crosses there, could not place its crossing from one
   * face to the next (`AutoMovieSolidClip.CROSSING`, 0.01 mm).
   */
  const NOSE_COLUMNS: number = 192;

  /**
   * The nostril's rim, mm: the width of its cut's blend on either side of the
   * curve, and how far its cutter is drawn in so the opening, widened by the
   * blend, keeps the hollow's own size. The reference's rim, the alar rim and
   * the sill, is a roll of about 1.5 to 2 mm radius (`FamilyConicFigure.ts
   * nose`, from below); with a blend of 0.15 mm the generated rim was a knife's
   * edge.
   */
  const NOSTRIL_RIM_MM: number = 1.5;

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
   * The nostril cutter's mouth, mm along its path: its first fitted knot
   * (`AutoMovieHumanF1Nostril`, sections read from 9 mm), whose section the
   * lead carries out of the nose; the cut meets the floor 8 to 10 mm along it.
   * And how far its later knots and its closed end are moved on (`spreadOut`),
   * mm: fitted, the section moves 7 mm between the knots at 9 and 11 mm, a
   * flare whose station line turns 72 degrees into the canal within 2.5 mm, and
   * that turn stood as a streak inside each nostril however finely it was
   * layered (folds of 32 to 50 degrees on layers half a millimetre apart).
   * Spread by this much the canal starts 2 mm higher and the flare is drawn
   * over 4 mm: the nostril's lateral wall reads as one shadow from the front
   * and from below, as the reference's does. Spread by 1 or 1.5 mm, one
   * nostril's face was refused by the triangulation ("interior point hits an
   * unshared boundary", "does not share one original diagonal").
   */
  const NOSTRIL_MOUTH_MM: number = 9;
  const NOSTRIL_SPREAD_MM: number = 2;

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
   * Native anatomy fields have a distinct fixed-reference entry. These original
   * producers preserve the existing non-native posed constructor.
   */
  /**
   * A point in the trunk's chart: its station along the trunk's path from the
   * path's foot, mm, and its coordinates across it, mm.
   */
  interface IChart {
    station: number;
    u: number;
    v: number;
  }

  /**
   * The trunk's chart of a point of the figure's frame at a pose: its station
   * along the trunk's path and its coordinates across it, `u` along the
   * chart's `up` and `v = u x t` as the engine charts a path, whose angle
   * `atan2(v, u)` is the chart's phase. The point is mapped into the pelvis's
   * frame, the trunk's own, and read there about the trunk's path, so a port
   * loop read through it follows a posed child and does not change when the
   * whole figure moves. The trunk's path is straight and its chart has no
   * roll.
   */
  function trunkChart(
    placed: IAutoMovieHumanF1.IAssembly,
  ): (p: readonly number[]) => IChart {
    const pelvis: IAutoMovieHumanSegmentFrame = AutoMovieHumanF1Placement.frame(
      "pelvis",
      placed.frames,
    );
    const floor: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toLocal(
      pelvis,
      placed.body.trunk.centres[0]!,
    );
    const t: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.sub(
        AutoMovieHumanSegmentFrame.toLocal(
          pelvis,
          placed.body.trunk.centres[1]!,
        ),
        floor,
      ),
    );
    const u: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.perpendicular(
      AutoMovieHumanSegmentFrame.toLocalDirection(pelvis, placed.body.trunk.up),
      t,
    );
    const v: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(u, t);
    return (p: readonly number[]): IChart => {
      const q: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
        AutoMovieHumanSegmentFrame.toLocal(pelvis, [p[0]!, p[1]!, p[2]!]),
        floor,
      );
      return {
        station: AutoMovieHumanSegmentFrame.dot(q, t),
        u: AutoMovieHumanSegmentFrame.dot(q, u),
        v: AutoMovieHumanSegmentFrame.dot(q, v),
      };
    };
  }

  /**
   * How far outside the arm's ring the port loop stands on the trunk's own
   * skin, mm. With the rail 10 mm in, at 6 mm every column of the band leaves
   * the trunk toward the ring and reaches it along the arm's own direction
   * (`FamilyConicArmscye.ts`), 6 to 19 mm long. At 3 mm with the rail 3 mm in
   * the same held, but a band 4 mm long turned from the trunk's skin to the
   * arm's so sharply that it showed as a line round the shoulder.
   */
  const ARMSCYE_MARGIN_MM: number = 6;
  /**
   * How far below the armpit's crease the arm's ring is still followed by the
   * loop, mm. The ring 10 mm into the arm dips 25 mm below the crease, since
   * the arm hangs down from it; a loop that follows it there cuts away the
   * trunk's side up to the crease, and the band is a web across the hollow.
   */
  const ARMPIT_DROP_MM: number = -6;
  /**
   * Width of the smooth maximum by which the loop meets that floor, mm: the
   * loop rounds onto the floor over about this much height.
   */
  const ARMPIT_ROUND_MM: number = 12;
  /**
   * How far the loop's floor sinks where the arm's rail is shortest, mm, by the
   * rail's share of its dip elsewhere. At 23 mm the floor is 4 mm under the
   * ring there, so the smooth maximum and the margin leave the loop 1 to 2 mm
   * under the ring, across the slit from it: sunk 18 mm the loop stood level
   * with the ring and 16 columns left the trunk against it; sunk 28 or 40 mm it
   * stood 3 to 6 mm under the ring and up to 17 columns reached the arm against
   * the arm's own direction, which falls 2 mm a millimetre there.
   */
  const ARMPIT_SINK_MM: number = 23;
  /**
   * How far from the breast's path the trunk's own skin starts round the
   * port, mm, at the clocks `2 pi j / 8` about the path: 0 up, a quarter turn
   * to the side, a half turn down, three quarters toward the median line. The
   * port's loop stands there. Under the breast it is the fold's lower edge,
   * where the chest begins (`FamilyConicBody.ts BREAST_CHEST_MM`, read off the
   * skin's profile in half-planes about the path: straight down the chest
   * stands level 24 to 26 mm behind the top from 52 mm out), so the band spans
   * the fold and the fold is its short side; elsewhere the skin runs on from
   * the breast with no crease, and the loop stands 5 to 6 mm outside the ring:
   * 2 to 3.5 mm out, the band joined the breast's flank to the trunk's in a
   * visible line on `fold.left`. Over the upper flank, a quarter and an eighth
   * of a turn from the top, the loop stands 4 mm farther out (58 and 52 mm were
   * read off the profile): there the band, 5 to 6 mm long, turned from the
   * trunk's side to the breast's within it and drew a ragged dark line along
   * the breast's outer edge on `shoulder.high-oblique` (px 600..700 x
   * 540..610), its facets 1.9 mm columns by 0.55 mm rows; at 9 to 10 mm the
   * turn is softer. Carried on 2 mm at three eighths of a turn (47 to 49 mm),
   * the fan of the band's columns at [99, 1246, 111] darkened (`fold.left`).
   * The trunk's sections leave out the breast's underside to 1.5 mm inside this
   * curve, and elsewhere the skin to 1 mm inside the ring (`FamilyConicBody.ts
   * BREAST_CLIP_MM`).
   */
  const BREAST_CHEST_MM: number[] = [62, 62, 56, 47, 52, 50, 54, 60];
  /**
   * How far outside the nose's rail curve its port loop stands on the face, mm:
   * the rail lies 2 mm in front of the alar groove on the wing's face
   * (`FamilyConicBody.ts nose`), so 2.5 mm puts the loop in the groove and
   * outside the box the face leaves to the nose.
   */
  const NOSE_MARGIN_MM: number = 2.5;
  /**
   * How much farther out the nose's loop stands under the columella, mm, at the
   * loop's lowest clock, falling off as `(-cos c)^6` (half of it about 10 mm to
   * either side of the median line, nothing at the wings). The reference's lip
   * turns forward into the subnasale over 6 mm of height (its front at 120.6,
   * 121.1, 122.2 and 124 mm forward at 1,538, 1,540, 1,542 and 1,544 mm,
   * `FamilyConicScan.ts alar`); a loop 2.5 mm below the floor stood on the
   * face's own skin just under the nose's cut, which its net leaves fair and 1
   * mm hollow there, and the profile showed a notch under the band (mouth.left
   * px 580..598 x 235..265). Landed 5 mm below, the band spans the whole turn.
   */
  const NOSE_SUBNASAL_MM: number = 2.5;

  /**
   * Original non-native pose producer; no supplied native field falls back
   * through this path.
   */
  function legacyArmscye(
    side: 1 | -1,
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): IAutoMovieConstructionPortLoop {
    const family: IAutoMovieHumanConicLoft.IFamily =
      side > 0
        ? placed.body.arm
        : AutoMovieHumanConicLoft.mirror(
            placed.body.arm,
            placed.body.arm.name + ".mirror",
          );
    // Stations past the arm's first knot as the stored arm dates them, carried to the pose: the first sections lie in the shoulder's turn.
    function past(mm: number): number {
      return placed.station(BODY.arm.name, AutoMovieHumanF1Arm.knots[0]! + mm);
    }
    const chart: (p: readonly number[]) => IChart = trunkChart(placed);
    const armpit: IChart = chart(placed.point("armpit"));

    // The arm's ring at its rail curve (`AutoMovieHumanF1RootRails.forArm`), read from a loft of its first stations alone.
    const along: (psi: number) => number =
      AutoMovieEngineNaturalSpline.periodic(
        AutoMovieHumanF1RootRails.forArm(side).map(past),
      );
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [
        past(0),
        past(Math.min(...AutoMovieHumanF1RootRails.arm) / 2),
        past(RAIL_MM.arm),
        past(2 * RAIL_MM.arm),
        past(4 * RAIL_MM.arm),
      ],
    );
    if (loft.chain === null)
      throw new Error("the arm's first stations do not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const behind: (psi: number) => number =
      AutoMovieEngineNaturalSpline.periodic(
        AutoMovieHumanF1RootRails.forArm(side).map(
          (mm: number): number =>
            (RAIL_MM.arm - mm) /
            (RAIL_MM.arm - Math.min(...AutoMovieHumanF1RootRails.arm)),
        ),
      );
    const outline: [number, number][] = Array.from(
      { length: 4 * SHOULDER_COLUMNS },
      (_: unknown, j: number): [number, number] => {
        const psi: number = (2 * Math.PI * j) / (4 * SHOULDER_COLUMNS);
        const p: IChart = chart(
          AutoMovieEngineLoftPoint.point(chain, along(psi), psi),
        );
        // The floor under the crease, met by a smooth maximum: held by a plain one, the loop ran level along the floor and turned up at a
        // corner at each end, and the band stood a box-shaped notch at the back of the armpit. Behind the crease, where the rail comes up to
        // the arm's first section, the floor sinks by the same share, so the loop follows the ring there.
        const floor: number =
          armpit.station -
          ARMPIT_DROP_MM -
          ARMPIT_SINK_MM * Math.max(0, Math.min(1, behind(psi)));
        return [
          (p.station + floor + Math.hypot(p.station - floor, ARMPIT_ROUND_MM)) /
            2,
          Math.atan2(p.v, p.u),
        ];
      },
    );
    // The margin's phase is taken at the armpit's side distance from the trunk's path.
    return around(outline, SHOULDER_COLUMNS, ARMSCYE_MARGIN_MM, armpit.v, side);
  }

  /**
   * Original non-native pose producer; no supplied native field falls back
   * through this path.
   */
  function legacyMammary(
    side: 1 | -1,
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): IAutoMovieConstructionPortLoop {
    const family: IAutoMovieHumanConicLoft.IFamily = placed.body.breast;
    const first: number = family.knots[0]!;
    const rail: number = first + RAIL_MM.breast;
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [first, rail, first + 2 * LAYER_MM, first + 4 * LAYER_MM],
    );
    if (loft.chain === null)
      throw new Error("the breast's first stations do not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;

    // The path's point and directions at the rail: along it, up squared to it, and to +Z square to both.
    const frame: IAutoMovieLoftSectionFrame =
      AutoMovieHumanConicLoft.axis(family).at(rail);
    const w: number[] = [0, 1, 2].map(
      (k: number): number => family.centres[1]![k]! - family.centres[0]![k]!,
    );
    const length: number = Math.hypot(w[0]!, w[1]!, w[2]!);
    const t: number[] = w.map((x: number): number => x / length);
    const y: AutoMovieVector3Tuple = AutoMovieHumanF1Placement.frame(
      "thorax",
      placed.frames,
    ).axes[1];
    const rise: number = t[0]! * y[0] + t[1]! * y[1] + t[2]! * y[2];
    const up: number[] = [
      y[0] - rise * t[0]!,
      y[1] - rise * t[1]!,
      y[2] - rise * t[2]!,
    ];
    const lateral: number[] = [
      t[1]! * up[2]! - t[2]! * up[1]!,
      t[2]! * up[0]! - t[0]! * up[2]!,
      t[0]! * up[1]! - t[1]! * up[0]!,
    ];
    const chest: (clock: number) => number =
      AutoMovieEngineNaturalSpline.periodic(BREAST_CHEST_MM);
    const railAt: (t: number) => number[] = AutoMovieEngineLoftPoint.sampler(
      chain,
      rail,
    );
    const ring: number[][] = Array.from(
      { length: 4 * SHOULDER_COLUMNS },
      (_: unknown, j: number): number[] => {
        const p: number[] = railAt((2 * Math.PI * j) / (4 * SHOULDER_COLUMNS));
        const off: number[] = [0, 1, 2].map(
          (k: number): number => p[k]! - frame.origin[k]!,
        );
        const r: number = Math.hypot(off[0]!, off[1]!, off[2]!);
        const clock: number = Math.atan2(
          off[0]! * lateral[0]! + off[1]! * lateral[1]! + off[2]! * lateral[2]!,
          off[0]! * up[0]! + off[1]! * up[1]! + off[2]! * up[2]!,
        );
        const out: number = chest(clock < 0 ? clock + 2 * Math.PI : clock) / r;
        return [0, 1, 2].map(
          (k: number): number => frame.origin[k]! + off[k]! * out,
        );
      },
    );
    const chart: (p: readonly number[]) => IChart = trunkChart(placed);
    const seen: IChart[] = ring.map(chart);
    const radius: number =
      seen.reduce(
        (sum: number, p: IChart): number => sum + Math.hypot(p.u, p.v),
        0,
      ) / seen.length;
    return around(
      seen.map((p: IChart): [number, number] => [
        p.station,
        side * Math.atan2(p.v, p.u),
      ]),
      SHOULDER_COLUMNS,
      0,
      radius,
      side,
    );
  }

  /**
   * Original non-native pose producer; no supplied native field falls back
   * through this path.
   */
  function legacyNostril(
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): IAutoMovieConstructionPortLoop {
    const family: IAutoMovieHumanConicLoft.IFamily = placed.body.nose;
    const first: number = family.knots[0]!;
    const along: (psi: number) => number =
      AutoMovieEngineNaturalSpline.periodic(
        NOSE_RAILS_MM.map((rail: number): number => first + rail),
      );
    const far: number = first + Math.max(...NOSE_RAILS_MM);
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [first, (first + far) / 2, far, far + LAYER_MM],
    );
    if (loft.chain === null)
      throw new Error("the nose's first stations do not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const chart: (p: readonly number[]) => IChart = trunkChart(placed);
    const ring: IChart[] = Array.from(
      { length: 4 * NOSE_COLUMNS },
      (_: unknown, j: number): IChart => {
        const psi: number = (2 * Math.PI * j) / (4 * NOSE_COLUMNS);
        return chart(AutoMovieEngineLoftPoint.point(chain, along(psi), psi));
      },
    );
    const radius: number =
      ring.reduce(
        (sum: number, p: IChart): number => sum + Math.hypot(p.u, p.v),
        0,
      ) / ring.length;
    return around(
      ring.map((p: IChart): [number, number] => [
        p.station,
        Math.atan2(p.v, p.u),
      ]),
      NOSE_COLUMNS,
      (clock: number): number =>
        NOSE_MARGIN_MM + NOSE_SUBNASAL_MM * Math.max(0, -Math.cos(clock)) ** 6,
      radius,
      1,
    );
  }

  /**
   * The ear's two ports at a pose: the stored loops at the stations the trunk
   * carries them to.
   */
  function auricular(
    placed: IAutoMovieHumanF1.IAssembly,
  ): IAutoMovieHumanF1.IRootControls["ear"] {
    function at(
      loop: IAutoMovieConstructionPortLoop,
    ): IAutoMovieConstructionPortLoop {
      const station: number = placed.station(
        placed.body.trunk.name,
        1000 * loop.centre.station,
      );
      return { ...loop, centre: { ...loop.centre, station: station / 1000 } };
    }
    const [left, right]: IAutoMovieHumanF1.IRootControls["ear"] =
      ROOT_CONTROLS.ear;
    return [at(left), at(right)];
  }

  /**
   * Original non-native pose producer; no supplied native field falls back
   * through this path.
   */
  function around(
    outline: [number, number][],
    columns: number,
    margin: number | ((clock: number) => number),
    radius: number,
    sense: 1 | -1,
  ): IAutoMovieConstructionPortLoop {
    function span(c: 0 | 1): [number, number] {
      return [
        Math.min(...outline.map((q: [number, number]): number => q[c])),
        Math.max(...outline.map((q: [number, number]): number => q[c])),
      ];
    }
    const [stations, phases]: [number, number][] = [span(0), span(1)];
    const centre: [number, number] = [
      (stations[0] + stations[1]) / 2,
      (phases[0] + phases[1]) / 2,
    ];
    const semi: [number, number] = [
      (stations[1] - stations[0]) / 2,
      (phases[1] - phases[0]) / 2,
    ];

    // Each outline point by its clock on that ellipse and its distance from the centre as a share of the ellipse's.
    const polar: [number, number][] = outline
      .map((q: [number, number]): [number, number] => {
        const x: number = (q[0] - centre[0]) / semi[0];
        const y: number = (sense * (q[1] - centre[1])) / semi[1];
        return [
          (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI),
          Math.hypot(x, y),
        ];
      })
      .sort((a: [number, number], b: [number, number]): number => a[0] - b[0]);
    const shape: number[] = Array.from(
      { length: columns },
      (_: unknown, k: number): number => {
        const clock: number = (2 * Math.PI * k) / columns;
        const after: number = polar.findIndex(
          (q: [number, number]): boolean => q[0] >= clock,
        );
        // The outline's two points on either side of the clock; round the turn's end, its last point and its first.
        const [a, b]: [number, number][] =
          after > 0
            ? [polar[after - 1]!, polar[after]!]
            : after === 0
              ? [[polar.at(-1)![0] - 2 * Math.PI, polar.at(-1)![1]], polar[0]!]
              : [polar.at(-1)!, [polar[0]![0] + 2 * Math.PI, polar[0]![1]]];
        const share: number =
          b[0] === a[0]
            ? a[1]
            : a[1] + ((b[1] - a[1]) * (clock - a[0])) / (b[0] - a[0]);

        // The margin as a share of the ellipse's own distance at this clock.
        return (
          share +
          (typeof margin === "number" ? margin : margin(clock)) /
            Math.hypot(
              semi[0] * Math.cos(clock),
              semi[1] * radius * Math.sin(clock),
            )
        );
      },
    );
    return {
      centre: { station: centre[0] / 1000, phase: centre[1] },
      semi: { stationMetres: semi[0] / 1000, phaseRadians: semi[1] },
      sense,
      shape,
    };
  }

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
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): IAutoMovieConstructionPortLoop {
    return side > 0 ? placed.roots.arm[0] : placed.roots.arm[1];
  }

  /**
   * The share of its lead an extreme may be drawn in by (`drawnIn`): at half,
   * the extreme keeps as much of its lead over its nearer neighbour as it gives
   * up, the same margin from the stored section as from the section whose
   * quarter has closed.
   */
  const DRAWN_SHARE: number = 0.5;

  /**
   * A family with every section drawn in by a distance: at each knot each of
   * the four extremes moves inward along its own normal, the front and back
   * ones along `u` and the side ones along `v`, and the shoulders, shares of
   * their arcs, stay. A curve's parallel at a distance has its extremes on the
   * normals through the curve's extremes, so the drawn-in extreme keeps its
   * other coordinate. A cutter whose cut is blended is drawn in by the blend's
   * width, which moves the opening's edge out again by about as much.
   *
   * An extreme stays the extreme only while it leads both its neighbours along
   * its own axis, so it moves by the distance or by `DRAWN_SHARE` of its lead
   * over the nearer of them, the smaller. Drawn toward the mean of the extremes
   * by 1.5 mm, the nostril's front extreme, which leads its lateral neighbour
   * by 1.05 mm, kept 0.63 mm of that lead while both moved in both coordinates,
   * and the four extremes left their normals by 0.42 to 1.02 mm. The same move
   * took a trial section from a 0.2 mm lead to a 0.25 mm deficit.
   *
   * @param family The family, whose layout's four extremes come in (u, v)
   *   pairs: front (+u), side (+v), back (-u), side (-v).
   * @param mm The distance, mm.
   */
  function drawnIn(
    family: IAutoMovieHumanConicLoft.IFamily,
    mm: number,
  ): IAutoMovieHumanConicLoft.IFamily {
    const units: string[] = AutoMovieHumanConicSection.units(family.layout);
    const pairs: number[] = units.flatMap(
      (unit: string, f: number): number[] =>
        unit === "mm" && units[f + 1] === "mm" && pairsBefore(units, f)
          ? [f]
          : [],
    );
    if (pairs.length !== 4)
      throw new Error(
        "drawnIn: " +
          family.name +
          " has " +
          pairs.length +
          " extremes, not the four of a limb layout without medians",
      );
    const values: number[][] = family.values.map((row: number[]): number[] => [
      ...row,
    ]);
    for (let k: number = 0; k < family.knots.length; ++k)
      for (let q: number = 0; q < 4; ++q) {
        // The first two extremes are maxima of their coordinate, `u` then `v`; the last two are minima of them.
        function field(extreme: number): number {
        return pairs[extreme]! + (q % 2);
      }
        const sign: number = q < 2 ? 1 : -1;
        const own: number = family.values[field(q)]![k]!;
        const lead: number = Math.min(
          ...[1, 3].map(
            (step: number): number =>
              sign * (own - family.values[field((q + step) % 4)]![k]!),
          ),
        );
        if (lead <= 0)
          throw new Error(
            "drawnIn: " +
              family.name +
              "'s extreme " +
              q +
              " at knot " +
              k +
              " does not lead its neighbours",
          );
        values[field(q)]![k] = own - sign * Math.min(mm, DRAWN_SHARE * lead);
      }
    return { ...family, values };
  }

  /**
   * A family whose knots past `mouth`, and its closed end, are moved on along
   * its path by a distance: the section at `mouth` and every section before
   * it stay, and the change from it to the next knot's section is drawn over
   * that much more station. A cutter whose wall turns from its flared mouth
   * into its canal within a few millimetres is spread so it turns more gently.
   *
   * @param family The family.
   * @param mouth The station of the last knot that stays, mm.
   * @param mm The distance, mm.
   */
  function spreadOut(
    family: IAutoMovieHumanConicLoft.IFamily,
    mouth: number,
    mm: number,
  ): IAutoMovieHumanConicLoft.IFamily {
    function moved(s: number): number {
      return s > mouth ? s + mm : s;
    }
    function end(
      tip: IAutoMovieHumanConicLoft.ITip | null,
    ): IAutoMovieHumanConicLoft.ITip | null {
      return tip === null
        ? null
        : { ...tip, from: moved(tip.from), tip: moved(tip.tip) };
    }
    return {
      ...family,
      knots: family.knots.map(moved),
      ...(family.tips === undefined
        ? {}
        : { tips: [end(family.tips[0]), end(family.tips[1])] }),
    };
  }

  /**
   * Whether the "mm" field at `f` starts a (u, v) pair: an even count of "mm"
   * fields runs up to it.
   */
  function pairsBefore(units: string[], f: number): boolean {
    let run: number = 0;
    for (let g: number = f - 1; g >= 0 && units[g] === "mm"; --g) ++run;
    return run % 2 === 0;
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
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): IAutoMovieConstructionPortLoop {
    return placed.roots.nose;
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
    function mid(a: number[], b: number[]): number[] {
      return [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2, (a[2]! + b[2]!) / 2];
    }
    const m1: number[] = mid(joints[0][0], joints[1][0]);
    const m2: number[] = mid(joints[0][1], joints[1][1]);
    const d: number[] = [m2[0]! - m1[0]!, m2[1]! - m1[1]!, m2[2]! - m1[2]!];
    const normal: number[] = [
      d[1]! * up[2]! - d[2]! * up[1]!,
      d[2]! * up[0]! - d[0]! * up[2]!,
      d[0]! * up[1]! - d[1]! * up[0]!,
    ];
    const stationAt: (t: number) => number[] = AutoMovieEngineLoftPoint.sampler(
      chain,
      station,
    );
    function side(t: number): number {
      const p: number[] = stationAt(t);
      return (
        (p[0]! - m1[0]!) * normal[0]! +
        (p[1]! - m1[1]!) * normal[1]! +
        (p[2]! - m1[2]!) * normal[2]!
      );
    }
    const count: number = 720;
    const crossings: number[] = [];
    for (let k: number = 0; k < count; ++k) {
      let [lo, hi]: number[] = [
        (2 * Math.PI * k) / count,
        (2 * Math.PI * (k + 1)) / count,
      ];
      if (side(lo!) <= 0 === side(hi!) <= 0) continue;
      for (let i: number = 0; i < 50; ++i) {
        const middle: number = (lo! + hi!) / 2;
        if (side(middle) <= 0 === side(lo!) <= 0) lo = middle;
        else hi = middle;
      }
      crossings.push((lo! + hi!) / 2);
    }
    if (crossings.length !== 2)
      throw new Error(
        "valley: the plane crosses the limb's end " +
          crossings.length +
          " times",
      );
    return [crossings[0]!, crossings[1]!];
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
    phases: number = 64,
  ): IAutoMovieHumanF1.IRootSection {
    const end = AutoMovieHumanConicLoft.axis(parent).at(parent.knots.at(-1)!);
    const origin: [number, number, number] = [
      end.origin[0],
      end.origin[1],
      end.origin[2],
    ];
    const u: [number, number, number] = [end.u[0], end.u[1], end.u[2]];
    const v: [number, number, number] = [end.v[0], end.v[1], end.v[2]];
    // The path's direction: `u` and `v` chart the plane square to it, counter-clockwise seen against it.
    const normal: [number, number, number] = [
      v[1] * u[2] - v[2] * u[1],
      v[2] * u[0] - v[0] * u[2],
      v[0] * u[1] - v[1] * u[0],
    ];
    function off(p: readonly number[]): number {
      return (
        (p[0]! - origin[0]) * normal[0] +
        (p[1]! - origin[1]) * normal[1] +
        (p[2]! - origin[2]) * normal[2]
      );
    }
    function charted(p: readonly number[]): [number, number] {
      return [
        (p[0]! - origin[0]) * u[0] +
          (p[1]! - origin[1]) * u[1] +
          (p[2]! - origin[2]) * u[2],
        (p[0]! - origin[0]) * v[0] +
          (p[1]! - origin[1]) * v[1] +
          (p[2]! - origin[2]) * v[2],
      ];
    }
    // The root of a function that changes sign once over a bracket, by bisection to a micrometre of station.
    function root(f: (s: number) => number, low: number, high: number): number {
      let [a, b]: [number, number] = [low, high];
      const rising: boolean = f(a) < 0;
      for (let k: number = 0; k < 60 && b - a > 1e-6; ++k) {
        const m: number = (a + b) / 2;
        if (f(m) < 0 === rising) a = m;
        else b = m;
      }
      return (a + b) / 2;
    }

    const path: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(child);
    const first: number = child.knots[0]!;
    const last: number = child.knots.at(-1)!;
    const back: number = -last;
    if (off(path.at(back).origin) * off(path.at(last).origin) >= 0)
      throw new Error(
        "rootSection: the path of " +
          child.name +
          " does not pierce the end plane of " +
          parent.name,
      );
    const pierced: number = root(
      (s: number): number => off(path.at(s).origin),
      back,
      last,
    );
    // The section's farthest reach at its first knot bounds how far along the station a station line can meet an oblique plane.
    const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(child);
    const reach: number = Math.max(
      ...AutoMovieHumanConicSection.resolve(
        read(first),
        child.layout,
      ).input.points.map((p: readonly number[]): number =>
        Math.hypot(p[0]!, p[1]!),
      ),
    );
    const [from, to]: [number, number] = [
      pierced - 2 * reach,
      pierced + 2 * reach,
    ];
    const stations: number[] = [
      ...new Set([
        ...Array.from(
          { length: 17 },
          (_: unknown, i: number): number => from + ((to - from) * i) / 16,
        ),
        ...child.knots.filter((s: number): boolean => s > to),
      ]),
    ].sort((a: number, b: number): number => a - b);
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...child, tips: undefined, reliefs: undefined },
      stations,
    );
    if (loft.chain === null)
      throw new Error(
        "rootSection: " + child.name + " does not loft at its root",
      );
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const loop: [number, number][] = Array.from(
      { length: phases },
      (_: unknown, k: number): [number, number] => {
        const phase: number = (2 * Math.PI * k) / phases;
        function line(s: number): number {
          return off(AutoMovieEngineLoftPoint.point(chain, s, phase));
        }
        if (line(from) * line(to) >= 0)
          throw new Error(
            "rootSection: the station line of " +
              child.name +
              " at phase " +
              phase.toFixed(3) +
              " does not cross the end plane of " +
              parent.name,
          );
        return charted(
          AutoMovieEngineLoftPoint.point(chain, root(line, from, to), phase),
        );
      },
    );
    return {
      plane: { origin, u, v, normal },
      centre: charted(path.at(pierced).origin),
      loop,
    };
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
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): { name: string; root: IAutoMovieHumanF1.IRootSection }[] {
    const parent: IAutoMovieHumanConicLoft.IFamily =
      which === "arm" ? placed.body.hand : placed.body.leg;
    return AutoMovieHumanF1DigitRoots[which].slice(which === "arm" ? 1 : 0).map(
      ({
        digit: name,
      }): { name: string; root: IAutoMovieHumanF1.IRootSection } => ({
        name,
        root: rootSection(
          parent,
          placed.digits.find(
            (d: IAutoMovieHumanF1.IDigit): boolean => d.family.name === name,
          )!.family,
          64,
        ),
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
   */
  export function fanSeams(
    which: "arm" | "leg",
    placed: IAutoMovieHumanF1.IAssembly = assemble(),
  ): {
    station: number;
    seams: [number, number][];
    headings: [number, number, number][];
    normal: number[];
    up: number[];
  } {
    const at: (name: string) => number[] = placed.point;
    const family: IAutoMovieHumanConicLoft.IFamily = {
      ...(which === "arm" ? placed.body.hand : placed.body.leg),
      tips: undefined,
    };
    const station: number = family.knots.at(-1)!;
    function sub(a: number[], b: number[]): number[] {
      return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
    }
    const [a, b]: number[][] = [
      sub(at("index1"), at("hand")),
      sub(at("pinky1"), at("hand")),
    ];
    const up: number[] =
      which === "arm"
        ? [
            a[1]! * b[2]! - a[2]! * b[1]!,
            a[2]! * b[0]! - a[0]! * b[2]!,
            a[0]! * b[1]! - a[1]! * b[0]!,
          ]
        : placed.direction("leg.fan.up");
    const rows: [number[], number[]][] = (
      which === "arm"
        ? ["pinky", "ring", "middle", "index"]
        : ["littletoe", "ringtoe", "middletoe", "indextoe", "bigtoe"]
    ).map((digit: string): [number[], number[]] => [
      at(digit + "1"),
      at(digit + "2"),
    ]);
    const seams: [number, number][] = [];
    for (let i: number = 0; i + 1 < rows.length; ++i) {
      const [p, q]: [number, number] = valley(
        family,
        station,
        [rows[i]!, rows[i + 1]!],
        up,
      );
      if (seams.length === 0) {
        seams.push([p, q]);
        continue;
      }
      // Of the three readings of the same two crossings, the one that encloses the seam before.
      const [ia, ib]: [number, number] = seams.at(-1)!;
      const enclosing: [number, number] | undefined = (
        [
          [p, q],
          [q, p + 2 * Math.PI],
          [q - 2 * Math.PI, p],
        ] as [number, number][]
      ).find(
        ([x, y]: [number, number]): boolean =>
          x < ia && y > ib && y < x + 2 * Math.PI,
      );
      if (enclosing === undefined)
        throw new Error(
          "fanSeams: the valleys of the " + which + " do not nest",
        );
      seams.push(enclosing);
    }
    const frame = AutoMovieHumanConicLoft.axis(family).at(station);
    const normal: number[] = [
      frame.v[1] * frame.u[2] - frame.v[2] * frame.u[1],
      frame.v[2] * frame.u[0] - frame.v[0] * frame.u[2],
      frame.v[0] * frame.u[1] - frame.v[1] * frame.u[0],
    ];
    // Each seam's plane holds its chord and the middle of the gap between the two digits' skins where they face each other, on each
    // digit's first section: the point of that ring farthest toward the other ring's centre. Held to the digits' mean direction instead
    // (the line from their first joints' midpoint to their second joints'), the plane between the index and the big toe stood midway
    // between their axes, 12.3 mm from each, but the big toe is the wider: its skin crossed the plane by 1.1 to 1.5 mm from 8 to 18 mm
    // along the seam, and the web scan's rays there ran on inside the big toe (31 to 47 mm) and were left out. The gap's middle stands
    // 3.1 mm toward the index toe there, and within 0.7 mm of the mean-direction plane at every other seam.
    const names: string[] =
      which === "arm"
        ? ["finger.pinky", "finger.ring", "finger.middle", "finger.index"]
        : ["toe.little", "toe.ring", "toe.middle", "toe.index", "toe.big"];
    const end: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      family,
      family.knots,
    );
    if (end.chain === null)
      throw new Error("fanSeams: the " + which + " does not loft");
    const firstRings: number[][][] = names.map((name: string): number[][] => {
      const digit: IAutoMovieHumanConicLoft.IFamily = placed.digits.find(
        (d: IAutoMovieHumanF1.IDigit): boolean => d.family.name === name,
      )!.family;
      const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
        { ...digit, tips: [null, digit.tips?.[1] ?? null] },
        digit.knots,
      );
      if (loft.chain === null)
        throw new Error("fanSeams: " + name + " does not loft");
      const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
        loft.chain;
      const knotAt: (t: number) => number[] = AutoMovieEngineLoftPoint.sampler(
        chain,
        digit.knots[0]!,
      );
      return Array.from({ length: 256 }, (_: unknown, k: number): number[] =>
        knotAt((2 * Math.PI * k) / 256),
      );
    });
    function centre(ring: number[][]): number[] {
      return [0, 1, 2].map(
        (c: number): number =>
          ring.reduce((sum: number, p: number[]): number => sum + p[c]!, 0) /
          ring.length,
      );
    }
    const headings: [number, number, number][] = seams.map(
      ([phase]: [number, number], i: number): [number, number, number] => {
        const [one, two]: number[][][] = [firstRings[i]!, firstRings[i + 1]!];
        const toward: number[] = sub(centre(two), centre(one));
        function reach(p: number[]): number {
          return p[0]! * toward[0]! + p[1]! * toward[1]! + p[2]! * toward[2]!;
        }
        const near: number[] = one.reduce(
          (best: number[], p: number[]): number[] =>
            reach(p) > reach(best) ? p : best,
        );
        const far: number[] = two.reduce(
          (best: number[], p: number[]): number[] =>
            reach(p) < reach(best) ? p : best,
        );
        const d: number[] = sub(
          [0, 1, 2].map((c: number): number => (near[c]! + far[c]!) / 2),
          AutoMovieEngineLoftPoint.point(end.chain!, station, phase),
        );
        const l: number = Math.hypot(d[0]!, d[1]!, d[2]!);
        return [
          Math.round((d[0]! / l) * 1e4) / 1e4,
          Math.round((d[1]! / l) * 1e4) / 1e4,
          Math.round((d[2]! / l) * 1e4) / 1e4,
        ];
      },
    );
    return { station, seams, headings, normal, up };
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
    layer: number = LAYER_MM,
    pose?: IAutoMovieHumanF1Placement.IPose,
  ): IAutoMovieHumanF1.IConstruction {
    return constructionFrom(assemble(pose), layer);
  }

  /**
   * Exact production family cap/clock scope and kept wall interval, before
   * lofting.
   */
  export function sourceScope(
    placed: IAutoMovieHumanF1.IAssembly,
    name: keyof IAutoMovieHumanF1.IAssembly["body"],
  ): AutoMovieHumanF1SourceScope.IResult {
    const family: IAutoMovieHumanConicLoft.IFamily = placed.body[name];
    if (name === "arm")
      return AutoMovieHumanF1SourceScope.resolve(family, {
        kind: "arm",
        until: placed.station(family.name, ARM_TO_MM),
        ...(PHASE_TURN.arm === undefined ? {} : { turn: PHASE_TURN.arm }),
      });
    if (name === "hand" || name === "leg")
      return AutoMovieHumanF1SourceScope.resolve(family, {
        kind: name,
        ...(PHASE_TURN[name === "hand" ? "arm" : "leg"] === undefined
          ? {}
          : { turn: PHASE_TURN[name === "hand" ? "arm" : "leg"] }),
      });
    if (name === "trunk" || name === "nose")
      return AutoMovieHumanF1SourceScope.resolve(family, {
        kind: name,
        phase: name === "trunk" ? TRUNK_PHASE : NOSE_PHASE,
      });
    return AutoMovieHumanF1SourceScope.resolve(family, { kind: name });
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
    layer: number = LAYER_MM,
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
        family = AutoMovieHumanF1Nails.bedded(
          skin,
          AutoMovieHumanF1Nails.create(skin, placed.frames),
        );
        digits.set(name, family);
      }
      return family;
    };
    const faceLayers: [number, number, number][] = [
      TRUNK_FACE_LAYERS,
      TRUNK_MOUTH_LAYERS,
      TRUNK_LID_LAYERS,
    ].map(([start, end, step]): [number, number, number] => [
      placed.station(placed.body.trunk.name, start),
      placed.station(placed.body.trunk.name, end),
      placed.station(placed.body.trunk.name, start, step),
    ]);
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
            ...(family.name === placed.body.trunk.name
              ? faceLayers
                  .filter(([start, end]): boolean => s > start && before < end)
                  .map(([, , step]): number => step)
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
        AutoMovieHumanConicLoft.part(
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
      const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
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
      const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
        { ...family, reliefs: undefined },
        stations,
      );
      if (loft.chain === null) return stations;
      const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> =
        loft.chain;
      const path: IAutoMovieViewAxis.IAxis =
        AutoMovieHumanConicLoft.axis(family);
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
      const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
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
      return AutoMovieHumanConicLoft.mirror(family, family.name + ".mirror");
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
        sourceScope(placed, "trunk").family,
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
      const scope = sourceScope(placed, "arm");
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
      const shoulder = AutoMovieHumanRootMerge.merge({
        name: "root." + arm.face,
        host,
        hostFace: trunk,
        part: arm.node,
        partFace: arm.face,
        chords: AutoMovieHumanF1ArmRoot.chords,
        hostChords: AutoMovieHumanF1ArmRoot.hostChords,
        scale:
          AutoMovieHumanRootMerge.size(placed.body.arm) /
          AutoMovieHumanRootMerge.size(stored(placed.body.arm.name)),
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

    function shoulderFill(
      face: string,
      side: 1 | -1,
    ): IAutoMovieConstructionFill {
      const { stationShare, phase, radiusMm } = AutoMovieHumanF1ArmRoot.foldFill;
      return {
        anchor: { face: "root." + face, stationShare, phase: side * phase },
        radius: radiusMm / 1000,
      };
    }

    if (neutralShoulder !== undefined) {
      const arm = armLeaf(neutralShoulder);
      return {
        root: attachArm(trunkLeaf(), arm, neutralShoulder),
        sources,
        fills: [shoulderFill(arm.face, neutralShoulder)],
      };
    }

    // A limb with its digits: the limb closes as a dome and each digit, carried back into it, is merged onto it
    // (`AutoMovieHumanRootMerge`, `AutoMovieHumanF1DigitRoots`) before the limb is attached to the trunk, so the engine traces each digit
    // against its limb alone.
    function limb(
      which: "arm" | "leg",
      side: 1 | -1,
    ): { node: IAutoMovieConstructionNode; face: string } {
      const scope = sourceScope(placed, which === "arm" ? "hand" : "leg");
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
          ...AutoMovieHumanRootMerge.register(
            bedded(digit),
            scope.family,
            places ?? [],
          ),
          turn: DIGIT_TURN,
          pitch: DIGIT_PITCH_MM,
        };
        const part: IAutoMovieHumanConicLoft.IFamily =
          side > 0 ? own : twin(own);
        node = AutoMovieHumanRootMerge.merge({
          name: "root." + part.name,
          host: node,
          hostFace: family.name,
          part: leaf(part, -Infinity, WEB_LAYER_MM, DIGIT_LAYER_MM),
          partFace: part.name,
          chords,
          scale:
            AutoMovieHumanRootMerge.size(own) /
            AutoMovieHumanRootMerge.size(stored(digit)),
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
      const knee: number = AutoMovieHumanF1NativeCalibration.LEG.find(
        ([name]): boolean => name === "knee",
      )![1];
      const [left, right]: [IAutoMovieViewPart, IAutoMovieViewPart] =
        AutoMovieHumanF1ThighSeparation.separate(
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
          rail: reach(placed.body.leg, RAIL_MM.leg) / 1000,
        },
        {
          band: "band." + legs[1]!.face,
          part: legs[1]!.node,
          partFace: legs[1]!.face,
          partEnd: "bottom",
          rail: reach(placed.body.leg, RAIL_MM.leg) / 1000,
        },
      ],
    };
    const shoulderFills: IAutoMovieConstructionFill[] = [];
    for (const side of [1, -1] as const) {
      const arm: { node: IAutoMovieConstructionNode; face: string } = limb(
        "arm",
        side,
      );
      root = attachArm(root, arm, side);
      shoulderFills.push(shoulderFill(arm.face, side));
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
        loop: mammary(side, placed),
        band: "band." + breast.name,
        part: leaf(breast, Infinity, BREAST_LAYER_MM),
        partFace: breast.name,
        partEnd: "bottom",
        rail:
          breastPort === undefined
            ? reach(placed.body.breast, RAIL_MM.breast) / 1000
            : breastPort.railDistances[0]! / 1000,
        count: SHOULDER_COLUMNS,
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
      AutoMovieHumanF1NativeCalibration.smooth(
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
      loop: nostril(placed),
      band: "band." + placed.body.nose.name,
      part: leaf(sourceScope(placed, "nose").family),
      partFace: placed.body.nose.name,
      partEnd: "bottom",
      rail:
        nosePort === undefined
          ? reach(placed.body.nose, Math.min(...NOSE_RAILS_MM)) / 1000
          : (Math.min(...nosePort.railDistances) - noseRailRetreat) / 1000,
      rails:
        nosePort === undefined
          ? NOSE_RAILS_MM.map(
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
      count: NOSE_COLUMNS,
      rows: BAND.rows,
    };
    // Each nostril is cut from the head: its loft comes up out of the nose's underside and closes inside it. The band lands behind it, so the
    // cut lies wholly on the nose's own face and its blend may be as wide as the rim's roll; while the cut crossed the band at the sill only
    // a blend 0.15 mm wide found its rails there.
    for (const side of [1, -1] as const) {
      const drawn: IAutoMovieHumanConicLoft.IFamily = spreadOut(
        drawnIn(placed.nostril, NOSTRIL_RIM_MM),
        placed.station(placed.nostril.name, NOSTRIL_MOUTH_MM),
        placed.station(
          placed.nostril.name,
          NOSTRIL_MOUTH_MM,
          NOSTRIL_SPREAD_MM,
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
        partWidth: { type: "chord", value: NOSTRIL_RIM_MM / 1000 },
        hostWidth: { type: "chord", value: NOSTRIL_RIM_MM / 1000 },
        continuity: "G2",
        count: NOSTRIL_BLEND.count,
        rows: NOSTRIL_BLEND.rows,
        tolerance: 1e-12,
        grazing: 0.05,
        clamp: true,
      };
    }
    root = AutoMovieHumanF1EyeConstruction.cut(placed, root, trunk, sources);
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
    return { root, sources, fills: [...fills, ...shoulderFills] };
  }

  /**
   * Generate the independent globes for the orbital pockets that the skin
   * construction published in this assembly's pose.
   *
   * @param placed Assembly used to declare the skin.
   * @param faces Published faces of the skin construction. A realized eyelid
   *   band marks its pocket as admitted.
   * @param chord Mesh chord tolerance, metres.
   * @returns Closed globe pieces for the admitted pockets.
   */
  export function eyePieces(
    placed: IAutoMovieHumanF1.IAssembly,
    faces: readonly { name: string }[],
    chord: number = 0.001,
  ): IAutoMovieHumanF1.IPiece[] {
    const published = new Set(faces.map(({ name }) => name));
    const admitted = ["eye.pocket", "eye.pocket.mirror"].filter(
      (pocket) =>
        published.has(AutoMovieHumanF1EyelidPort.band(pocket)) ||
        published.has("cut." + pocket),
    );
    if (admitted.length === 0) return [];
    const pieces: IAutoMovieHumanF1.IPiece[] = [];
    for (const globe of AutoMovieHumanF1EyeConstruction.globes(placed)) {
      if (!admitted.includes(globe.name.replace("eye.globe", "eye.pocket")))
        continue;
      const eye: IAutoMovieConstructionRealization.IRealization =
        AutoMovieEngineConstruction.realize(
          {
            name: globe.name,
            root: { type: "source", name: globe.name, source: globe.name },
          },
          { chord, sources: new Map([[globe.name, globe]]) },
        );
      pieces.push({
        name: globe.name,
        positions: Array.from(eye.mesh.positions),
        indices: Array.from(eye.mesh.indices),
        diagnostics: eye.diagnostics.map(
          ({ node, contract, detail }): string => `${node} (${contract}): ${detail}`,
        ),
      });
    }
    return pieces;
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
    step: number = 4,
    phases: number = 128,
    chord: number = 0.001,
  ): IAutoMovieHumanF1.IPiece[] {
    const placed: IAutoMovieHumanF1.IAssembly = assemble();
    const declared: IAutoMovieHumanF1.IConstruction = constructionFrom(placed);
    const real: IAutoMovieConstructionRealization.IRealization =
      AutoMovieEngineConstruction.realize(
        { name: "f1.body", root: declared.root, fills: declared.fills },
        { chord, sources: declared.sources },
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
          AutoMovieEngineLoftPoint.sampler(chain, s);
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
