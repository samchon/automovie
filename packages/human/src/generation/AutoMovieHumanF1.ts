import {
  AutoMovieEngineConstruction,
  AutoMovieEngineLoftChain,
  AutoMovieEngineNaturalSpline,
} from "@automovie/engine";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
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
import { AutoMovieHumanF1NativeLaw } from "./AutoMovieHumanF1NativeLaw";
import { AutoMovieHumanF1NeutralShoulder } from "./AutoMovieHumanF1NeutralShoulder";
import { AutoMovieHumanF1NeutralThumb } from "./AutoMovieHumanF1NeutralThumb";
import { AutoMovieHumanF1Placement } from "./AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "./AutoMovieHumanF1Placing";
import { AutoMovieHumanF1RootRails } from "./AutoMovieHumanF1RootRails";
import { AutoMovieHumanF1SegmentLengths } from "./AutoMovieHumanF1SegmentLengths";
import { AutoMovieHumanF1SourceScope } from "./AutoMovieHumanF1SourceScope";
import { AutoMovieHumanRootMerge } from "./AutoMovieHumanRootMerge";
import { AutoMovieHumanSegmentFrame as F } from "./AutoMovieHumanSegmentFrame";
import { AutoMovieHumanF1Auricle } from "./f1/AutoMovieHumanF1Auricle";
import { AutoMovieHumanF1Arm } from "./f1/AutoMovieHumanF1Arm";
import { AutoMovieHumanF1ArmRoot } from "./f1/AutoMovieHumanF1ArmRoot";
import { AutoMovieHumanF1ArmEnd } from "./f1/AutoMovieHumanF1ArmEnd";
import { AutoMovieHumanF1Breast } from "./f1/AutoMovieHumanF1Breast";
import { AutoMovieHumanF1DigitRoots } from "./f1/AutoMovieHumanF1DigitRoots";
import { AutoMovieHumanF1FingerIndex } from "./f1/AutoMovieHumanF1FingerIndex";
import { AutoMovieHumanF1FingerMiddle } from "./f1/AutoMovieHumanF1FingerMiddle";
import { AutoMovieHumanF1FingerPinky } from "./f1/AutoMovieHumanF1FingerPinky";
import { AutoMovieHumanF1FingerRing } from "./f1/AutoMovieHumanF1FingerRing";
import { AutoMovieHumanF1FingerThumb } from "./f1/AutoMovieHumanF1FingerThumb";
import { AutoMovieHumanF1Hand } from "./f1/AutoMovieHumanF1Hand";
import { AutoMovieHumanF1Leg } from "./f1/AutoMovieHumanF1Leg";
import { AutoMovieHumanTipDome } from "./AutoMovieHumanTipDome";
import { AutoMovieHumanF1Eye } from "./f1/AutoMovieHumanF1Eye";
import { AutoMovieHumanF1RootControls } from "./f1/AutoMovieHumanF1RootControls";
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
 * trunk from the crotch to the crown, and on each side an arm that runs from the armpit's sagittal plane round the shoulder and through
 * the wrist to the finger webs, a leg that runs from below the crotch round the
 * ankle to the toe webs, an ear, five fingers and five toes. The trunk's open
 * lower end is split into the two legs along the midsagittal chord, and each
 * arm and each breast is attached at a port on the trunk; those bands
 * span from a curve on the trunk to a ring of the part and meet both G2 without
 * a traced intersection. Each finger and toe is a capsule merged onto its
 * limb's cap along the curve where it comes out, and each ear is one loft
 * of rings from the head's skin over its rim to the concha's floor, joined to the
 * head along the first of them. Each eye is an opening cut out of the head with
 * a globe merged into it. The crown, each hand, each foot, each ear and each
 * digit close in a pole.
 *
 * The hand's sections leave out the thumb past where it stands free, as the
 * trunk's leave out the arms and the ears. The face's lids, nose and mouth are
 * height fields over the trunk's wall. A hollow with a wall of its own is a loft
 * cut out: each eye's fissure from the head.
 *
 * Every family is placed through f1's segment frames (`assemble`): its course,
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
    { family: rooted(domed(AutoMovieHumanF1FingerMiddle, FINGER_DOME)), limb: "arm", knuckle: true },
    { family: rooted(domed(AutoMovieHumanF1FingerRing, FINGER_DOME)), limb: "arm", knuckle: true },
    { family: rooted(domed(AutoMovieHumanF1FingerIndex, FINGER_DOME)), limb: "arm", knuckle: true },
    { family: rooted(domed(AutoMovieHumanF1FingerPinky, FINGER_DOME)), limb: "arm", knuckle: true },
    { family: rooted(domed(AutoMovieHumanF1FingerThumb, THUMB_DOME)), limb: "arm", knuckle: false },
    { family: rooted(rounded(AutoMovieHumanF1ToeBig)), limb: "leg", knuckle: true },
    { family: rooted(rounded(AutoMovieHumanF1ToeIndex)), limb: "leg", knuckle: true },
    { family: rooted(rounded(AutoMovieHumanF1ToeMiddle)), limb: "leg", knuckle: true },
    { family: rooted(rounded(AutoMovieHumanF1ToeRing)), limb: "leg", knuckle: true },
    { family: rooted(rounded(AutoMovieHumanF1ToeLittle)), limb: "leg", knuckle: true },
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
    { family: AutoMovieHumanF1Eye.GLOBE, mirrored: true },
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
   * Every stored cutter of the figure: each eye's fissure is a loft cut out of
   * the skin (`construction`), so `FAMILIES` does not hold it. `cut` is the
   * family the figure lofts from it. A reader that changes a cutter's stored
   * fields reads through `cut` the wall the figure would cut with them.
   */
  export const CUTTERS: IAutoMovieHumanF1.Cutters = [
    {
      family: AutoMovieHumanF1Eye.FISSURE,
      mirrored: true,
      cut: (
        family: IAutoMovieHumanConicLoft.IFamily,
      ): IAutoMovieHumanConicLoft.IFamily => family,
    },
  ];

  /**
   * Place every family of the figure at a pose: each family's course, `up` and
   * relief directions are read from the re-based table through the chain of
   * segment frames (`AutoMovieHumanF1Placement.place`), and its section table
   * is carried untouched. Where the pose changes a course's joint angles its
   * turns keep their set-backs, its stations are mapped and its chart takes its
   * joints' twist (`AutoMovieHumanConicPose`). With neither pose nor chain
   * supplied, every family is its stored module number for number. A twin is
   * not placed: it is the reflection of its placed side in the median plane, as
   * before.
   *
   * Custom inputs preserve the fixed bilateral figure plane z=0 through the
   * central pelvis/thorax/head frames, their courses/datums and the pose. The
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
      AutoMovieHumanF1NeutralShoulder.rotation(built, F.IDENTITY, LAYER_MM);
    return (name: string): AutoMovieMatrix3Tuple => {
      if (name === "thumb.metacarpal") return thumb;
      if (name === "humerus") return shoulder;
      // The toes keep the standing reference's floor contact: their reference rotation.
      if (/toe\.(proximal|distal)$/.test(name))
        return AutoMovieHumanF1Placing.CHAIN.find(
          (segment: IAutoMovieHumanSegmentJoint): boolean =>
            segment.name === name,
        )!.rotation;
      if (AutoMovieHumanF1Placement.BOUND.includes(name)) return F.IDENTITY;
      throw new Error("f1 neutral: " + name + " is not a bound joint");
    };
  }

  /**
   * Same frame/source composer; legacy compatibility and native prior stages
   * resolve roots separately.
   *
   * `locals` gives a person's coordinates of the stored datums in their
   * segments' frames (`AutoMovieHumanF1Centres.local`): with it every course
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
      breast: place(BODY.breast),
    };
    const digits: IAutoMovieHumanF1.IDigit[] = DIGITS.map(
      (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanF1.IDigit => ({
        ...digit,
        family: place(digit.family),
      }),
    );
    const eye: IAutoMovieHumanF1.IAssembly["eye"] = {
      fissure: place(AutoMovieHumanF1Eye.FISSURE),
      globe: place(AutoMovieHumanF1Eye.GLOBE),
    };
    const assembled: IAutoMovieHumanF1.IAssembly = {
      crotchProfile: CROTCH,
      frames,
      roots: AutoMovieHumanF1RootControls,
      body,
      digits,
      eye,
      families: [
        ...Object.values(body),
        ...digits.map(
          (digit: IAutoMovieHumanF1.IDigit): IAutoMovieHumanConicLoft.IFamily =>
            digit.family,
        ),
        eye.fissure,
        eye.globe,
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
      resolve(
        undefined,
        chain,
        false,
        (name: string): AutoMovieVector3Tuple =>
          AutoMovieHumanF1Centres.local(name, fields.lengths, chain),
      ),
    );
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
   * Where the arm's face ends, mm along its course, and the hand's family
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

  /**
   * The band between the head and the ear: its rail on the ear, mm of the ear's
   * course (about a millimetre of its wall), and its columns and rows.
   */
  const EAR_PORT: { rail: number; columns: number; rows: number } = {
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
   * Where the arm's band lands on it, mm from its first station, at the +Z
   * arm's phases `2 pi j / 24`, joined by the periodic cubic. Behind the
   * armpit's crease the trunk's side and the arm's inner side meet in a slit,
   * its top at 1,272 to 1,274 mm 25 to 35 mm behind the crease's datum, and the
   * arm's side falls 2 to 4 mm for each millimetre outward from it (`vault`, a
   * scratch survey of the skin in planes x = const); the ring 10 mm in hangs 22
   * mm below the slit's top at the arm's phases 96 to 136 degrees, and the band
   * there left the trunk upward and folded back over it (108 to 139 degrees, a
   * speck on `shoulder.high-oblique`; `FamilyConicArmscye.ts --table`: host
   * cosines down to -0.82 over 24 columns). There, from 75 to 135 degrees, the
   * rail comes up to 1.5 mm, to the first section's foot at 1,263 mm, and the
   * loop follows the ring under the slit (`ARMPIT_SINK_MM`): the band crosses
   * the slit near its foot and the slit above it is closed. Read by
   * `FamilyConicArmscye.ts --table`, 3 columns point back, at -0.17 at worst,
   * where the dip meets the front fold.
   */
  const ARM_RAILS_MM: number[] = AutoMovieHumanF1RootRails.arm;

  /**
   * `ARM_RAILS_MM` for one side: the twin's chart runs the other way round, so
   * its phase `psi` is the +Z arm's `-psi`.
   */
  export function armRails(side: 1 | -1): number[] {
    return AutoMovieHumanF1RootRails.forArm(side);
  }

  /**
   * Where each limb's band lands on it, mm from the limb's first station: the
   * limb keeps its stations beyond. The arm's first station is 2 mm past the
   * armscye's plane and its course is nearly square to that plane for its first
   * 25 mm, so its ring 10 mm on lies beside the plane.
   */
  export const RAIL_MM: IAutoMovieHumanF1.IRailMm = {
    arm: 10,
    leg: 6,
    breast: 1,
  };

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
  const TRUNK_PHASE: number = 0.016;

  /**
   * The rows by which a net cuts its family's layers (`leaf`), where they are
   * not the net's own: a layer interval inside a net's window is cut as fine as
   * `(stations[1] - stations[0]) / (rows - 3)`, and these nets were stored at
   * coarser grids for their numbers' sake (issue #3197, stage B2), which would
   * have thinned the layers with them. Each entry is
   * the row count the net had when its family's layers were last accepted, so
   * the mesh stays as it was; a twin and a mirrored family's net read their
   * original's entry. Tessellation, not shape.
   */
  const NET_LAYER_ROWS: Record<string, number> = {
    "leg.hollow.1": 18,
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
   * The eye's blends, mm: the lid margin's edge either side of its curve and
   * the fornix's, where the lid's wall meets the globe; the columns round each
   * and the spacing of the cutter's and the globe's layers. ESTIMATE: the two
   * widths are set on close views, the lid's a quarter of the 2 mm a margin is
   * thick, so its two edges stay edges.
   */
  const EYE: { lid: number; fornix: number; count: number; layer: number } = {
    lid: 0.5,
    fornix: 0.2,
    count: 96,
    layer: 0.5,
  };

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
   * A point in the trunk's chart: its station along the trunk's course from the
   * course's foot, mm, and its coordinates across it, mm.
   */
  interface IChart {
    station: number;
    u: number;
    v: number;
  }

  /**
   * The trunk's chart of a point of the figure's frame at a pose: its station
   * along the trunk's course and its coordinates across it, `u` along the
   * chart's `up` and `v = u x t` as the engine charts a course, whose angle
   * `atan2(v, u)` is the chart's phase. The point is mapped into the pelvis's
   * frame, the trunk's own, and read there about the trunk's course, so a port
   * loop read through it follows a posed child and does not change when the
   * whole figure moves. The trunk's course is straight and its chart has no
   * roll.
   */
  function trunkChart(
    placed: IAutoMovieHumanF1.IAssembly,
  ): (p: readonly number[]) => IChart {
    const pelvis: IAutoMovieHumanSegmentFrame = AutoMovieHumanF1Placement.frame(
      "pelvis",
      placed.frames,
    );
    const floor: AutoMovieVector3Tuple = F.toLocal(
      pelvis,
      placed.body.trunk.centres[0]!,
    );
    const t: AutoMovieVector3Tuple = F.unit(
      F.sub(F.toLocal(pelvis, placed.body.trunk.centres[1]!), floor),
    );
    const u: AutoMovieVector3Tuple = F.perpendicular(
      F.toLocalDirection(pelvis, placed.body.trunk.up),
      t,
    );
    const v: AutoMovieVector3Tuple = F.cross(u, t);
    return (p: readonly number[]): IChart => {
      const q: AutoMovieVector3Tuple = F.sub(
        F.toLocal(pelvis, [p[0]!, p[1]!, p[2]!]),
        floor,
      );
      return { station: F.dot(q, t), u: F.dot(q, u), v: F.dot(q, v) };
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
   * How far from the breast's course the trunk's own skin starts round the
   * port, mm, at the clocks `2 pi j / 8` about the course: 0 up, a quarter turn
   * to the side, a half turn down, three quarters toward the median line. The
   * port's loop stands there. Under the breast it is the fold's lower edge,
   * where the chest begins (`FamilyConicBody.ts BREAST_CHEST_MM`, read off the
   * skin's profile in half-planes about the course: straight down the chest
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

    // The arm's ring at its rail curve (`armRails`), read from a loft of its first stations alone.
    const along: (psi: number) => number =
      AutoMovieEngineNaturalSpline.periodic(armRails(side).map(past));
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [
        past(0),
        past(Math.min(...ARM_RAILS_MM) / 2),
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
        armRails(side).map(
          (mm: number): number =>
            (RAIL_MM.arm - mm) / (RAIL_MM.arm - Math.min(...ARM_RAILS_MM)),
        ),
      );
    const outline: [number, number][] = Array.from(
      { length: 4 * SHOULDER_COLUMNS },
      (_: unknown, j: number): [number, number] => {
        const psi: number = (2 * Math.PI * j) / (4 * SHOULDER_COLUMNS);
        const p: IChart = chart(
          AutoMovieEngineLoftChain.point(chain, along(psi), psi),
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
    // The margin's phase is taken at the armpit's side distance from the trunk's course.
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

    // The course's point and directions at the rail: along it, up squared to it, and to +Z square to both.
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
    const railAt: (t: number) => number[] = AutoMovieEngineLoftChain.sampler(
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
    const [left, right] = ROOT_CONTROLS.ear;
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
   * arm's course leaves the trunk square to that plane, so the ring the band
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
   * course, so the loop follows a posed arm.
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
   * The breast's port on the trunk's chart: each point of the breast's ring at
   * its rail carried out from the breast's course, square to it, to the
   * distance `BREAST_CHEST_MM` gives at its clock, as the trunk's chart sees
   * it; written as the armscye's loop is. Its phase is read as millimetres at
   * the ring's mean distance from the trunk's axis.
   *
   * The clocks' zero, up, is the thorax's Y made square to the course, and the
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
    const stationAt: (t: number) => number[] = AutoMovieEngineLoftChain.sampler(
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
   * plane its parent declares for its end, the parent's course frame at its
   * last knot. A branch node's parent end is the composition of its children's
   * root sections in one declared plane, each published through the frame map
   * from the child's own frame to the parent's
   * (`packages/human/docs/techniques/joint-logic.md`, Metacarpophalangeal row
   * and finger webs, steps 1 and 2), so the section is a function of the two
   * families' courses and fields and follows a pose that moves either. Nothing
   * reads a mesh.
   *
   * Each point is the root of the child's station line at one phase against the
   * plane, bracketed about the station where the child's course pierces it. A
   * child whose course does not pierce the plane within its own length either
   * side of its first centre, or runs along it, publishes none.
   *
   * @param parent The parent family, ending open at its last knot.
   * @param child The child family, whose course leaves the parent's end.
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
    // The course's direction: `u` and `v` chart the plane square to it, counter-clockwise seen against it.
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

    const course: IAutoMovieViewAxis.IAxis =
      AutoMovieHumanConicLoft.axis(child);
    const first: number = child.knots[0]!;
    const last: number = child.knots.at(-1)!;
    const back: number = -last;
    if (off(course.at(back).origin) * off(course.at(last).origin) >= 0)
      throw new Error(
        "rootSection: the course of " +
          child.name +
          " does not pierce the end plane of " +
          parent.name,
      );
    const pierced: number = root(
      (s: number): number => off(course.at(s).origin),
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
          return off(AutoMovieEngineLoftChain.point(chain, s, phase));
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
          AutoMovieEngineLoftChain.point(chain, root(line, from, to), phase),
        );
      },
    );
    return {
      plane: { origin, u, v, normal },
      centre: charted(course.at(pierced).origin),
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
      const knotAt: (t: number) => number[] = AutoMovieEngineLoftChain.sampler(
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
          AutoMovieEngineLoftChain.point(end.chain!, station, phase),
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
    if (name === "trunk")
      return AutoMovieHumanF1SourceScope.resolve(family, {
        kind: name,
        phase: TRUNK_PHASE,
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
   * central pelvis/thorax/head frames, courses/datums and pose preserve the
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
            AutoMovieEngineLoftChain.sampler(chain, x),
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

    // The same stations with each interval cut until no ring point moves farther than a layer by the course frame's own sweep. Round a
    // turn a point off the course moves by `1 + kappa d` times the station, `d` its distance toward the turn's outside: round the shoulder
    // the deltoid's cap moved 7 to 10 mm between layers 4 mm apart, round the heel 8 to 10, and every ring showed as a stripe. Measured by
    // the frame alone, not by the rings' whole change, so a section that changes shape on a straight course keeps its layers.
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
      const course: IAutoMovieViewAxis.IAxis =
        AutoMovieHumanConicLoft.axis(family);
      function reach(s: number, t: number): number {
        const [from, to]: IAutoMovieLoftSectionFrame[] = [
          course.at(s),
          course.at(t),
        ];
        const at: (phase: number) => number[] =
          AutoMovieEngineLoftChain.sampler(chain, s);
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
          AutoMovieEngineLoftChain.sampler(chain, s);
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
      const cut: number[] = stations.flatMap(
        (s: number, i: number): number[] =>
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
          AutoMovieEngineLoftChain.sampler(chain, s);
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
    // The arm's loft is carried into the trunk along its own course and closes there, and the trunk ends at the shoulder without it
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
      return AutoMovieHumanRootMerge.merge({
        name: "root." + arm.face,
        host,
        hostFace: trunk,
        part: arm.node,
        partFace: arm.face,
        chords: AutoMovieHumanF1ArmRoot.chords,
        scale:
          AutoMovieHumanRootMerge.size(placed.body.arm) /
          AutoMovieHumanRootMerge.size(stored(placed.body.arm.name)),
        along: true,
        mirrored: side < 0,
        columns: AutoMovieHumanF1ArmRoot.columns,
        rows: AutoMovieHumanF1ArmRoot.rows,
      });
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
    let root: IAutoMovieConstructionNode = {
      type: "split",
      name: "crotch",
      host: trunkLeaf(),
      hostFace: trunk,
      hostEnd: "bottom",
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
    // Each eye: the lids' opening is cut out of the head, and the globe is merged into the bowl the cut leaves.
    for (const side of [1, -1] as const) {
      const [fissure, globe]: IAutoMovieHumanConicLoft.IFamily[] = [
        placed.eye.fissure,
        placed.eye.globe,
      ].map(
        (
          family: IAutoMovieHumanConicLoft.IFamily,
        ): IAutoMovieHumanConicLoft.IFamily =>
          side > 0 ? family : twin(family),
      );
      for (const [kind, part, hostFace, rim] of [
        ["diff", fissure!, trunk, EYE.lid],
        ["merge", globe!, fissure!.name, EYE.fornix],
      ] as const)
        root = {
          type: "join",
          kind,
          name: "cut." + part.name,
          host: root,
          part: leaf(part, Infinity, EYE.layer),
          seed: {
            type: "search",
            partFace: part.name,
            hostFace,
            phase: 0,
            from: 0,
            to: 1,
          },
          parameter: { type: "phase" },
          partWidth: { type: "chord", value: rim / 1000 },
          hostWidth: { type: "chord", value: rim / 1000 },
          continuity: "G2",
          count: EYE.count,
          rows: 4,
          tolerance: 1e-12,
          grazing: 0.05,
        };
    }
    const breastFan: [number, number, number] = placed.point("breastFan");
    const fills: IAutoMovieConstructionFill[] = [1, -1].map(
      (side: number): IAutoMovieConstructionFill => ({
        point: [
          breastFan[0] / 1000,
          breastFan[1] / 1000,
          (side * breastFan[2]) / 1000,
        ],
        radius: BREAST_FAN_FILL_MM / 1000,
      }),
    );
    return { root, sources, fills };
  }

  /**
   * Generate the figure's pieces: the sewn body, then every loose family and
   * its twin.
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
    const declared: IAutoMovieHumanF1.IConstruction = construction();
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
          AutoMovieEngineLoftChain.sampler(chain, s);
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
