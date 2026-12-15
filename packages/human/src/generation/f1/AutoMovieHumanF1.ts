import {
  AutoMovieCoreConstruction,
  AutoMovieCoreLoftFrameSource,
  AutoMovieCoreLoftPoint,
  AutoMovieCoreLoftSectionSource,
  AutoMovieCoreLoftViewSource,
  AutoMovieCoreMath,
  AutoMovieCoreNaturalSpline,
  AutoMovieCoreViewLoft,
} from "@automovie/core";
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
  IAutoMovieHumanF1,
  IAutoMovieHumanF1Nails,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1NativeRoot,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewSource,
  IAutoMovieSolidSurface,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConicLoftResolver } from "../../internal/conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftResolver } from "../../internal/conic/conic-loft/humanConicLoftResolver";
import { HUMAN_F1_NAILS_ROWS } from "../../internal/digit/f1-nails/HUMAN_F1_NAILS_ROWS";
import { humanF1NailsCreate } from "../../internal/digit/f1-nails/humanF1NailsCreate";
import { HUMAN_F1_EYE_PARAMS } from "../../internal/head/HUMAN_F1_EYE_PARAMS";
import { HUMAN_F1_MOUTH_PARAMS } from "../../internal/head/HUMAN_F1_MOUTH_PARAMS";
import type { IHumanEyeConstructionParams } from "../../internal/head/eye-construction/IHumanEyeConstructionParams";
import { realizeHumanEyePieces } from "../../internal/head/eye-construction/realizeHumanEyePieces";
import type { IHumanMouthConstructionParams } from "../../internal/head/mouth-construction/IHumanMouthConstructionParams";
import type { IHumanMouthPreparationOptions } from "../../internal/head/mouth-construction/IHumanMouthPreparationOptions";
import { prepareHumanMouthParts } from "../../internal/head/mouth-construction/prepareHumanMouthParts";
import { applyHumanDigitTipDome } from "../../internal/limbs/tip-dome/applyHumanDigitTipDome";
import type { IHumanBodyConstructionParams } from "../../internal/native-body/construction-params/IHumanBodyConstructionParams";
import { HUMAN_F1_CHORD_TABLE } from "../../internal/native-body/f1/HUMAN_F1_CHORD_TABLE";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "../../internal/native-body/f1/HUMAN_F1_CONSTRUCTION_PARAMS";
import { HUMAN_F1_MASTER_LOD } from "../../internal/native-body/f1/HUMAN_F1_MASTER_LOD";
import type { IHumanMasterLodMouthProfile } from "../../internal/native-body/master-lod/IHumanMasterLodMouthProfile";
import type { IHumanMasterLodProfile } from "../../internal/native-body/master-lod/IHumanMasterLodProfile";
import { createHumanNeutralTarget } from "../../internal/native-body/placement/createHumanNeutralTarget";
import type { IHumanTrunkChartPoint } from "../../internal/native-body/port-loop/IHumanTrunkChartPoint";
import { buildHumanPortLoopFromOutline } from "../../internal/native-body/port-loop/buildHumanPortLoopFromOutline";
import { computeHumanNosePortRetreat } from "../../internal/native-body/port-loop/computeHumanNosePortRetreat";
import { createHumanStraightTrunkChart } from "../../internal/native-body/port-loop/createHumanStraightTrunkChart";
import { retractHumanSectionExtremes } from "../../internal/native-body/section-offset/retractHumanSectionExtremes";
import { stretchHumanCutterMouth } from "../../internal/native-body/section-offset/stretchHumanCutterMouth";
import { humanCalibratedSection } from "../../internal/result/humanCalibratedSection";
import { humanCalibratedValue } from "../../internal/result/humanCalibratedValue";
import { buildHumanBreastFanFill } from "../../internal/trunk-connections/breast-projection/buildHumanBreastFanFill";
import { buildHumanCrotchHostCut } from "../../internal/trunk-connections/crotch-split/buildHumanCrotchHostCut";
import { AutoMovieHumanConicLoft } from "../body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../body/surface/AutoMovieHumanConicSection";
import { AutoMovieHumanF1Centres } from "./AutoMovieHumanF1Centres";
import { AutoMovieHumanF1Landmarks } from "./AutoMovieHumanF1Landmarks";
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
import { AutoMovieHumanRootMerge } from "../anatomy/AutoMovieHumanRootMerge";
import { AutoMovieHumanSegmentFrame } from "../anatomy/AutoMovieHumanSegmentFrame";
import type { IHumanConstructionClusterCache } from "../anatomy/IHumanConstructionClusterCache";
import type { IHumanConstructionPhaseTimer } from "../anatomy/IHumanConstructionPhaseTimer";
import type { IHumanConstructionProfile } from "../body/surface/IHumanConstructionProfile";
import type { IHumanSplineRingSampler } from "../body/surface/IHumanSplineRingSampler";
import { canShareHumanConicLoftResolver } from "../body/surface/canShareHumanConicLoftResolver";
import { createHumanConstructionPhaseTimer } from "../anatomy/createHumanConstructionPhaseTimer";
import { prepareHumanSplineRingSampler } from "../body/surface/prepareHumanSplineRingSampler";
import { sampleHumanConicRing } from "../body/surface/sampleHumanConicRing";
import { sliceHumanDomedStations } from "../body/surface/sliceHumanDomedStations";
import { AutoMovieHumanF1Arm } from "./AutoMovieHumanF1Arm";
import { AutoMovieHumanF1ArmEnd } from "./AutoMovieHumanF1ArmEnd";
import { AutoMovieHumanF1ArmRoot } from "./AutoMovieHumanF1ArmRoot";
import { AutoMovieHumanF1Auricle } from "./AutoMovieHumanF1Auricle";
import { AutoMovieHumanF1Breast } from "./AutoMovieHumanF1Breast";
import { AutoMovieHumanF1DigitRoots } from "./AutoMovieHumanF1DigitRoots";
import { AutoMovieHumanF1DigitTipDomes } from "./AutoMovieHumanF1DigitTipDomes";
import { AutoMovieHumanF1EyeConstruction } from "./AutoMovieHumanF1EyeConstruction";
import { AutoMovieHumanF1EyelidPort } from "./AutoMovieHumanF1EyelidPort";
import { AutoMovieHumanF1FingerIndex } from "./AutoMovieHumanF1FingerIndex";
import { AutoMovieHumanF1FingerMiddle } from "./AutoMovieHumanF1FingerMiddle";
import { AutoMovieHumanF1FingerPinky } from "./AutoMovieHumanF1FingerPinky";
import { AutoMovieHumanF1FingerRing } from "./AutoMovieHumanF1FingerRing";
import { AutoMovieHumanF1FingerThumb } from "./AutoMovieHumanF1FingerThumb";
import { AutoMovieHumanF1Hand } from "./AutoMovieHumanF1Hand";
import { AutoMovieHumanF1Leg } from "./AutoMovieHumanF1Leg";
import { AutoMovieHumanF1MouthConstruction } from "./AutoMovieHumanF1MouthConstruction";
import { AutoMovieHumanF1Nose } from "./AutoMovieHumanF1Nose";
import { AutoMovieHumanF1Nostril } from "./AutoMovieHumanF1Nostril";
import { AutoMovieHumanF1RootControls } from "./AutoMovieHumanF1RootControls";
import { AutoMovieHumanF1ThighSeparation } from "./AutoMovieHumanF1ThighSeparation";
import { AutoMovieHumanF1ToeBig } from "./AutoMovieHumanF1ToeBig";
import { AutoMovieHumanF1ToeIndex } from "./AutoMovieHumanF1ToeIndex";
import { AutoMovieHumanF1ToeLittle } from "./AutoMovieHumanF1ToeLittle";
import { AutoMovieHumanF1ToeMiddle } from "./AutoMovieHumanF1ToeMiddle";
import { AutoMovieHumanF1ToeRing } from "./AutoMovieHumanF1ToeRing";
import { AutoMovieHumanF1Trunk } from "./AutoMovieHumanF1Trunk";
import { AutoMovieHumanChainTopology } from "../internal/AutoMovieHumanChainTopology";
import { AutoMovieHumanHipSupportPlacement } from "../internal/AutoMovieHumanHipSupportPlacement";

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

  const PARAMS: IHumanBodyConstructionParams = HUMAN_F1_CONSTRUCTION_PARAMS;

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
   * (`AutoMovieHumanF1DigitRoots`) with its half-ellipsoid distal tip dome
   * (`applyHumanDigitTipDome`, preset `AutoMovieHumanF1DigitTipDomes`).
   */
  export const DIGITS: readonly IAutoMovieHumanF1.IDigit[] = [
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1FingerMiddle,
          AutoMovieHumanF1DigitTipDomes.finger,
        ),
      ),
      limb: "arm",
      knuckle: true,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1FingerRing,
          AutoMovieHumanF1DigitTipDomes.finger,
        ),
      ),
      limb: "arm",
      knuckle: true,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1FingerIndex,
          AutoMovieHumanF1DigitTipDomes.finger,
        ),
      ),
      limb: "arm",
      knuckle: true,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1FingerPinky,
          AutoMovieHumanF1DigitTipDomes.finger,
        ),
      ),
      limb: "arm",
      knuckle: true,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1FingerThumb,
          AutoMovieHumanF1DigitTipDomes.thumb,
        ),
      ),
      limb: "arm",
      knuckle: false,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1ToeBig,
          AutoMovieHumanF1DigitTipDomes.toe,
        ),
      ),
      limb: "leg",
      knuckle: true,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1ToeIndex,
          AutoMovieHumanF1DigitTipDomes.toe,
        ),
      ),
      limb: "leg",
      knuckle: true,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1ToeMiddle,
          AutoMovieHumanF1DigitTipDomes.toe,
        ),
      ),
      limb: "leg",
      knuckle: true,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1ToeRing,
          AutoMovieHumanF1DigitTipDomes.toe,
        ),
      ),
      limb: "leg",
      knuckle: true,
    },
    {
      family: rooted(
        applyHumanDigitTipDome(
          AutoMovieHumanF1ToeLittle,
          AutoMovieHumanF1DigitTipDomes.toe,
        ),
      ),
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
   */
  export function assemble(
    pose?: IAutoMovieHumanF1Placement.IPose,
    chain?: readonly IAutoMovieHumanSegmentJoint[],
    profile?: IHumanConstructionProfile,
  ): IAutoMovieHumanF1.IAssembly {
    if (profile === undefined) return resolve(pose, chain, true);
    const start: number = performance.now();
    try {
      return resolve(pose, chain, true);
    } finally {
      profile.stages.push({
        stage: "assemble",
        milliseconds: performance.now() - start,
      });
    }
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
   */
  export function neutralTarget(
    built: IAutoMovieHumanF1.IAssembly,
  ): (name: string) => AutoMovieMatrix3Tuple {
    const thumb: AutoMovieMatrix3Tuple = AutoMovieHumanF1NeutralThumb.rotation(
      built,
      PARAMS.sampling.layerMm,
    );
    const shoulder: AutoMovieMatrix3Tuple =
      AutoMovieHumanF1NeutralShoulder.rotation(
        built,
        AutoMovieHumanSegmentFrame.IDENTITY,
        PARAMS.sampling.layerMm,
      );
    return createHumanNeutralTarget(
      AutoMovieHumanF1Placing.CHAIN,
      AutoMovieHumanF1Placement.BOUND,
      new Map<string, AutoMovieMatrix3Tuple>([
        ["thumb.metacarpal", thumb],
        ["humerus", shoulder],
      ]),
    );
  }

  let cachedNativeReferenceBank:
    | IAutoMovieHumanF1NativeLaw.IPrepared
    | undefined;

  function referenceNativeBank(): IAutoMovieHumanF1NativeLaw.IPrepared {
    if (cachedNativeReferenceBank === undefined) {
      const original: IAutoMovieHumanF1.IAssembly = assemble();
      // `AutoMovieHumanF1NativeLaw.prepare` reads only the 34 body/digit/nostril
      // view parts in `sources`; skip unused `trunkLoft`, `mouth.cut` and `eye.cut`.
      const originals: ReadonlyMap<string, IAutoMovieViewPart> =
        buildConstruction(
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
      cachedNativeReferenceBank = AutoMovieHumanF1NativeLaw.prepare(
        original,
        originals,
      );
    }
    return cachedNativeReferenceBank;
  }

  /**
   * Assemble the supplied body support field through its one source chain. The
   * only accepted body field is explicit hipJointCentreBreadth; no missing
   * clinical observation is filled from the accepted synthetic F1 calibration.
   * The supplied breadth sets only the stored femur's pelvis-local half-span;
   * AP/height, all reference rotations and other offsets stay independent.
   * Descendants follow that chain without a separate external ankle stance.
   * Central frames/datums and pose retain the fixed bilateral z=0 premise.
   */
  export function assembleBody(
    inputs: Required<
      Pick<IAutoMovieHumanBodyIdentity, "hipJointCentreBreadth">
    >,
  ): IAutoMovieHumanF1.IAssembly {
    const prepared: IAutoMovieHumanF1NativeLaw.IPrepared =
      referenceNativeBank();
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
      crotchProfile: PARAMS.crotch.profile,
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
   * Where the arm's face ends, mm along its path, and the hand's family
   * (`AutoMovieHumanF1Hand`) takes over across the wrist continuation band.
   */
  export const ARM_TO_MM: number = AutoMovieHumanF1ArmEnd.TO_MM;

  /**
   * Where each limb's band lands on it, mm from the limb's first station
   * (`HUMAN_F1_CONSTRUCTION_PARAMS.bands.railMm`).
   */
  export const RAIL_MM: IAutoMovieHumanF1.IRailMm = PARAMS.bands.railMm;

  /**
   * Where the nose's band lands on it, mm from its first station, at 32
   * periodic phases (`AutoMovieHumanF1RootRails.nose`).
   */
  export const NOSE_RAILS_MM: readonly number[] =
    AutoMovieHumanF1RootRails.nose;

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
    const stationAt: (t: number) => number[] = humanCalibratedSection(
      AutoMovieCoreLoftPoint.sampler(chain, station),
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
          return off(humanCalibratedValue(AutoMovieCoreLoftPoint.point(chain, s, phase)));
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
          humanCalibratedValue(AutoMovieCoreLoftPoint.point(chain, root(line, from, to), phase)),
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
      const knotAt: (t: number) => number[] = humanCalibratedSection(AutoMovieCoreLoftPoint.sampler(
        chain,
        digit.knots[0]!,
      ));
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
          humanCalibratedValue(AutoMovieCoreLoftPoint.point(end.chain!, station, phase)),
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
      assemble(pose, undefined, profile),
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
  ): AutoMovieHumanF1SourceScope.IResult {
    const family: IAutoMovieHumanConicLoft.IFamily = placed.body[name];
    const phaseTurn: IHumanBodyConstructionParams["sampling"]["phaseTurnRad"] =
      params.sampling.phaseTurnRad;
    if (name === "arm")
      return AutoMovieHumanF1SourceScope.resolve(family, {
        kind: "arm",
        until: placed.station(family.name, ARM_TO_MM),
        ...(phaseTurn.arm === undefined ? {} : { turn: phaseTurn.arm }),
      });
    if (name === "hand" || name === "leg")
      return AutoMovieHumanF1SourceScope.resolve(family, {
        kind: name,
        ...(phaseTurn[name === "hand" ? "arm" : "leg"] === undefined
          ? {}
          : { turn: phaseTurn[name === "hand" ? "arm" : "leg"] }),
      });
    if (name === "trunk" || name === "nose")
      return AutoMovieHumanF1SourceScope.resolve(family, {
        kind: name,
        phase:
          name === "trunk"
            ? params.sampling.trunkPhaseRad
            : params.sampling.nosePhaseRad,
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
    return buildConstruction(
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

  function buildConstruction(
    placed: IAutoMovieHumanF1.IAssembly,
    layer: number,
    neutralShoulder: 1 | -1 | undefined,
    params: IHumanBodyConstructionParams,
    profile: IHumanConstructionProfile | undefined,
    overriddenPhaseFaces: ReadonlySet<string> | undefined,
    includeMouthAperture: boolean,
    clusterCache: IHumanConstructionClusterCache | undefined,
    includeHeadCuts: boolean,
  ):
    | IAutoMovieHumanF1.IConstruction
    | (Omit<IAutoMovieHumanF1.IConstruction, "mouth"> & {
        readonly mouth?: { readonly mouth: IAutoMovieHumanOralAnatomy };
      }) {
    const stageStart: number =
      profile === undefined ? 0 : performance.now();
    const phaseTimer: IHumanConstructionPhaseTimer =
      createHumanConstructionPhaseTimer(profile);
    const activeTimer: IHumanConstructionPhaseTimer | undefined =
      profile === undefined ? undefined : phaseTimer;
    function measureIf<T>(name: string, fn: () => T): T {
      return activeTimer === undefined ? fn() : activeTimer.measure(name, fn);
    }
    const cacheCounters:
      | NonNullable<IHumanConstructionProfile["clusterCache"]>
      | undefined =
      profile !== undefined && clusterCache !== undefined
        ? (profile.clusterCache ??= {
            leafHits: 0,
            leafMisses: 0,
            nailHits: 0,
            nailMisses: 0,
            rootRegisterHits: 0,
            rootRegisterMisses: 0,
            trunkLoftHits: 0,
            trunkLoftMisses: 0,
            mouthCutHits: 0,
            mouthCutMisses: 0,
            eyeCutHits: 0,
            eyeCutMisses: 0,
          })
        : undefined;
    let trunkLeafKey: string | undefined;
    const { sampling, bands, nostril: nostrilParams, crotch }: IHumanBodyConstructionParams =
      params;
    const sources: Map<string, IAutoMovieViewPart> = new Map();
    const lofts: Map<IAutoMovieViewPart, IAutoMovieViewLoft.IResult> = new Map();
    const digits: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
    const registered: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
    // Exact bilateral twins created by `twin()` share the positive side's
    // z=0-reflected sagitta geometry; record origin names and positive folded
    // station results so mirrored families without asymmetric creases avoid
    // rebuilding throwaway probe lofts.
    const twinOrigins: Map<IAutoMovieHumanConicLoft.IFamily, string> =
      new Map();
    const foldedByPositiveFamily: Map<
      string,
      {
        readonly input: readonly number[];
        readonly output: readonly number[];
        readonly unchanged: boolean;
      }
    > = new Map();
    // Preserve full-res (`shape.length === count`) loop objects verbatim while
    // opting into source periodic-curve sampling when LOD changes column count.
    function portLoopFor(
      loop: IAutoMovieConstructionPortLoop,
      count: number,
    ): IAutoMovieConstructionPortLoop {
      return loop.shape !== undefined && loop.shape.length !== count
        ? { ...loop, shapeSampling: "source" }
        : loop;
    }
    // One memoized section resolver per family object, call-scoped: a leaf's probe lofts and final part resolve each shared station once, and the cache dies with this construction. Resolution never reads reliefs, so the reliefs-stripped probe builds use the same resolver.
    const resolvers: Map<IAutoMovieHumanConicLoft.IFamily, IHumanConicLoftResolver> =
      new Map();
    function resolverFor(
      family: IAutoMovieHumanConicLoft.IFamily,
    ): IHumanConicLoftResolver {
      let resolver: IHumanConicLoftResolver | undefined = resolvers.get(family);
      if (resolver === undefined) {
        resolver = humanConicLoftResolver(family);
        resolvers.set(family, resolver);
      }
      return resolver;
    }
    const digitSkins: Map<string, IAutoMovieHumanConicLoft.IFamily> =
      new Map();
    // A digit with its nail's bed, made once from its own skin; its twin's bed is the reflection's.
    function bedded(name: string): IAutoMovieHumanConicLoft.IFamily {
      let family: IAutoMovieHumanConicLoft.IFamily | undefined =
        digits.get(name);
      if (family !== undefined) {
        if (profile !== undefined) profile.digitNailsCacheHits += 1;
        return family;
      }
      const skin: IAutoMovieHumanConicLoft.IFamily = placed.digits.find(
        (d: IAutoMovieHumanF1.IDigit): boolean => d.family.name === name,
      )!.family;
      digitSkins.set(name, skin);
      let nailCacheKey: string | undefined;
      if (clusterCache !== undefined) {
        const nailRow: IAutoMovieHumanF1Nails.IRow | undefined =
          HUMAN_F1_NAILS_ROWS.find(
            (row: IAutoMovieHumanF1Nails.IRow): boolean => row.digit === name,
          );
        const nailFrame: IAutoMovieHumanSegmentFrame | undefined =
          nailRow === undefined
            ? undefined
            : placed.frames.get(nailRow.segment);
        nailCacheKey = clusterCache.keyOf(["nail", skin, nailFrame]);
        const cachedNail: IAutoMovieHumanConicLoft.IFamily | undefined =
          clusterCache.getNail(nailCacheKey);
        if (cachedNail !== undefined) {
          if (cacheCounters !== undefined) cacheCounters.nailHits += 1;
          if (profile !== undefined) profile.digitNailsCacheHits += 1;
          digits.set(name, cachedNail);
          return cachedNail;
        }
        if (cacheCounters !== undefined) cacheCounters.nailMisses += 1;
      }
      family = phaseTimer.measure(
        "nails.bedded",
        (): IAutoMovieHumanConicLoft.IFamily => {
          const skinResolver: IHumanConicLoftResolver = resolverFor(skin);
          const made: IAutoMovieHumanF1Nails.IMade = measureIf(
            "nails.bedded.build",
            (): IAutoMovieHumanF1Nails.IMade =>
              humanF1NailsCreate(
                skin,
                placed.frames,
                undefined,
                skinResolver,
                profile === undefined
                  ? undefined
                  : (): void => {
                      profile.viewLoftsBuilt += 1;
                    },
              ),
          );
          return measureIf(
            "nails.bedded.apply",
            (): IAutoMovieHumanConicLoft.IFamily =>
              AutoMovieHumanF1Nails.bedded(skin, made),
          );
        },
      );
      if (clusterCache !== undefined && nailCacheKey !== undefined)
        clusterCache.setNail(nailCacheKey, family);
      if (profile !== undefined) profile.digitNailsBuilt += 1;
      digits.set(name, family);
      return family;
    }
    const faceLayers: [number, number, number][] = sampling.trunkFaceLayers.map(
      ([start, end, step]): [number, number, number] => [
        placed.station(placed.body.trunk.name, start),
        placed.station(placed.body.trunk.name, end),
        placed.station(placed.body.trunk.name, start, step),
      ],
    );
    function leaf(
      family: IAutoMovieHumanConicLoft.IFamily,
      fine: number = -Infinity,
      close: number = sampling.webLayerMm,
      pitch: number = layer,
      until: number = Infinity,
      dome: number = Infinity,
    ): IAutoMovieConstructionNode {
      const leafStart: number =
        profile === undefined ? 0 : performance.now();
      const skippedTurnScan: boolean =
        family.turn !== undefined &&
        overriddenPhaseFaces?.has(family.name) === true;
      let leafCacheKey: string | undefined;
      if (clusterCache !== undefined) {
        const reliefNetRows: number[] = (family.reliefs ?? []).map(
          (relief): number =>
            sampling.netLayerRows[
              relief.name.replace(/(\.twin)?(\.mirror)?$/, "")
            ] ?? relief.rows,
        );
        const creaseWindows: [number, number][] = sampling.fold.creases
          .filter(
            (crease: {
              readonly family: string;
              readonly stations: readonly [number, number];
            }): boolean => crease.family === family.name,
          )
          .map(
            (crease: {
              readonly family: string;
              readonly stations: readonly [number, number];
            }): [number, number] => [
              placed.station(family.name, crease.stations[0]),
              placed.station(family.name, crease.stations[1]),
            ],
          );
        leafCacheKey = clusterCache.keyOf([
          "leaf",
          family,
          fine,
          close,
          pitch,
          until,
          dome,
          layer,
          skippedTurnScan,
          sampling.fold.phases,
          sampling.fold.fine,
          sampling.fold.least,
          sampling.fold.sagitta,
          sampling.fold.turn,
          family.name === placed.body.trunk.name ? faceLayers : null,
          reliefNetRows,
          creaseWindows,
        ]);
        if (family.name === placed.body.trunk.name) trunkLeafKey = leafCacheKey;
        const cachedLeaf: IHumanConstructionClusterCache.ILeafEntry | undefined =
          clusterCache.getLeaf(leafCacheKey);
        if (cachedLeaf !== undefined) {
          if (cacheCounters !== undefined) cacheCounters.leafHits += 1;
          measureIf("leaf.cacheHit", (): void => {
            if (cachedLeaf.loft !== null)
              lofts.set(cachedLeaf.part, cachedLeaf.loft);
            sources.set(family.name, cachedLeaf.part);
          });
          if (profile !== undefined) {
            profile.families.push({
              family: family.name,
              milliseconds: performance.now() - leafStart,
              sweptMs: 0,
              domedMs: 0,
              foldedMs: 0,
              partMs: 0,
              stationsIn: cachedLeaf.stationsIn,
              stationsSwept: cachedLeaf.stationsSwept,
              stationsDomed: cachedLeaf.stationsDomed,
              stationsOut: cachedLeaf.stationsOut,
              loftsBuilt: 0,
              reusedProbePart: cachedLeaf.reusedProbePart,
              reusedProbeLoft: cachedLeaf.reusedProbeLoft,
              skippedTurnScan,
              reusedCluster: true,
            });
          }
          return { type: "source", name: family.name, source: family.name };
        }
        if (cacheCounters !== undefined) cacheCounters.leafMisses += 1;
      }
      const from: number = family.knots[0]!;
      const to: number = Math.min(family.knots.at(-1)!, until);
      const count: number = Math.ceil((to - from) / pitch) + 1;
      const even: number[] = Array.from(
        { length: count },
        (_: unknown, i: number): number =>
          i === count - 1 ? to : from + ((to - from) * i) / (count - 1),
      );

      // Inside a relief whose net is finer along the station than the layers, each layer interval is cut until it is as fine.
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
                  ((sampling.netLayerRows[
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
      const resolver: IHumanConicLoftResolver = resolverFor(family);
      let leafLoftsBuilt: number = 0;
      const sweptStart: number =
        profile === undefined ? 0 : performance.now();
      const sweptResult: {
        readonly stations: number[];
        readonly chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null;
        readonly unchanged: boolean;
        readonly loftBuilt: boolean;
      } = phaseTimer.measure(
        "leaf.swept",
        (): {
          readonly stations: number[];
          readonly chain:
            | NonNullable<IAutoMovieViewLoft.IResult["chain"]>
            | null;
          readonly unchanged: boolean;
          readonly loftBuilt: boolean;
        } => swept(family, stations, resolver),
      );
      const sweptMs: number =
        profile === undefined ? 0 : performance.now() - sweptStart;
      if (sweptResult.loftBuilt) leafLoftsBuilt += 1;
      const partFamily: IAutoMovieHumanConicLoft.IFamily = skippedTurnScan
        ? { ...family, turn: undefined }
        : family;
      const reusedSweptForDome: NonNullable<
        IAutoMovieViewLoft.IResult["chain"]
      > | null = sweptResult.unchanged ? sweptResult.chain : null;
      const domedStart: number =
        profile === undefined ? 0 : performance.now();
      const domedResult: {
        readonly stations: number[];
        readonly loftBuilt: boolean;
      } = phaseTimer.measure(
        "leaf.domed",
        (): { readonly stations: number[]; readonly loftBuilt: boolean } =>
          domed(
            family,
            sweptResult.stations,
            dome,
            resolver,
            reusedSweptForDome,
          ),
      );
      const domedStations: number[] = domedResult.stations;
      const domedMs: number =
        profile === undefined ? 0 : performance.now() - domedStart;
      if (domedResult.loftBuilt) leafLoftsBuilt += 1;
      const foldedStart: number =
        profile === undefined ? 0 : performance.now();
      const foldedResult: {
        readonly stations: number[];
        readonly probePart: IAutoMovieViewPart | null;
        readonly probeLoft: IAutoMovieViewLoft.IResult | null;
        readonly unchanged: boolean;
        readonly loftBuilt: boolean;
      } = phaseTimer.measure(
        "leaf.folded",
        (): {
          readonly stations: number[];
          readonly probePart: IAutoMovieViewPart | null;
          readonly probeLoft: IAutoMovieViewLoft.IResult | null;
          readonly unchanged: boolean;
          readonly loftBuilt: boolean;
        } => folded(family, domedStations, resolver),
      );
      const foldedMs: number =
        profile === undefined ? 0 : performance.now() - foldedStart;
      if (foldedResult.loftBuilt) leafLoftsBuilt += 1;
      const reusedProbePart: boolean =
        foldedResult.unchanged &&
        partFamily.turn === undefined &&
        foldedResult.probePart !== null;
      const reusedProbeLoft: boolean =
        reusedProbePart && foldedResult.probeLoft !== null;
      const partStart: number =
        profile === undefined ? 0 : performance.now();
      const builtPart: IAutoMovieViewPart = reusedProbePart
        ? foldedResult.probePart!
        : phaseTimer.measure(
            "leaf.partBuild",
            (): IAutoMovieViewPart =>
              AutoMovieHumanConicLoft.part(
                partFamily,
                foldedResult.stations,
                resolver,
              ),
          );
      const partMs: number =
        profile === undefined ? 0 : performance.now() - partStart;
      if (
        !reusedProbePart &&
        partFamily.turn !== undefined &&
        partFamily.native === undefined
      )
        leafLoftsBuilt += 1;
      if (reusedProbeLoft) lofts.set(builtPart, foldedResult.probeLoft!);
      sources.set(family.name, builtPart);
      if (clusterCache !== undefined && leafCacheKey !== undefined) {
        clusterCache.setLeaf(leafCacheKey, {
          part: builtPart,
          loft: reusedProbeLoft ? foldedResult.probeLoft! : null,
          stationsIn: stations.length,
          stationsSwept: sweptResult.stations.length,
          stationsDomed: domedStations.length,
          stationsOut: foldedResult.stations.length,
          reusedProbePart,
          reusedProbeLoft,
        });
      }
      if (profile !== undefined) {
        profile.viewLoftsBuilt += leafLoftsBuilt;
        profile.families.push({
          family: family.name,
          milliseconds: performance.now() - leafStart,
          sweptMs,
          domedMs,
          foldedMs,
          partMs,
          stationsIn: stations.length,
          stationsSwept: sweptResult.stations.length,
          stationsDomed: domedStations.length,
          stationsOut: foldedResult.stations.length,
          loftsBuilt: leafLoftsBuilt,
          reusedProbePart,
          reusedProbeLoft,
          skippedTurnScan,
          ...(clusterCache === undefined ? {} : { reusedCluster: false }),
        });
      }
      return { type: "source", name: family.name, source: family.name };
    }

    function sampleFlatRing(
      chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]>,
      station: number,
      phaseCount: number,
    ): Float64Array {
      const at: (phase: number) => number[] = humanCalibratedSection(
        AutoMovieCoreLoftPoint.sampler(chain, station),
      );
      const out: Float64Array = new Float64Array(3 * phaseCount);
      for (let j: number = 0; j < phaseCount; ++j) {
        const p: number[] = at((2 * Math.PI * j) / phaseCount);
        const off: number = 3 * j;
        out[off] = p[0]!;
        out[off + 1] = p[1]!;
        out[off + 2] = p[2]!;
      }
      return out;
    }

    function domed(
      family: IAutoMovieHumanConicLoft.IFamily,
      stations: number[],
      from: number,
      resolver: IHumanConicLoftResolver,
      reusedChain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null,
    ): { readonly stations: number[]; readonly loftBuilt: boolean } {
      if (from === Infinity) return { stations, loftBuilt: false };
      const phaseCount: number = sampling.fold.phases;
      const [bottom, top]: [
        IAutoMovieHumanConicLoft.ITip | null,
        IAutoMovieHumanConicLoft.ITip | null,
      ] = family.tips ?? [null, null];
      let activeChain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null =
        reusedChain;
      let loftBuilt: boolean = false;
      const directPath: IAutoMovieViewAxis.IAxis | null =
        family.native === undefined ? AutoMovieHumanConicLoft.axis(family) : null;
      const rings: (Float64Array | undefined)[] = new Array<
        Float64Array | undefined
      >(stations.length);
      function ensureChain(): NonNullable<
        IAutoMovieViewLoft.IResult["chain"]
      > | null {
        if (activeChain === null && !loftBuilt) {
          loftBuilt = true;
          // Slice unused lower wall stations only when the proven non-uniform
          // natural-cubic decay bound certifies <= 1e-18 boundary influence at
          // and above `from` in both linear and closing root coordinates; else
          // keep the full station list unchanged.
          const loftStations: number[] =
            family.native === undefined && bottom === null
              ? sliceHumanDomedStations(stations, from, top)
              : stations;
          const probePart: IAutoMovieViewPart = measureIf(
            "leaf.domed.partBuild",
            (): IAutoMovieViewPart =>
              AutoMovieHumanConicLoft.part(
                { ...family, reliefs: undefined, turn: undefined },
                loftStations,
                resolver,
              ),
          );
          activeChain = measureIf(
            "leaf.domed.loftCreate",
            (): IAutoMovieViewLoft.IResult =>
              AutoMovieCoreViewLoft.create(probePart),
          ).chain;
        }
        return activeChain;
      }
      function ringAt(index: number): Float64Array | null {
        let cached: Float64Array | undefined = rings[index];
        if (cached !== undefined) return cached;
        const station: number = stations[index]!;
        const inWall: boolean =
          (bottom === null || station >= bottom.from) &&
          (top === null || station <= top.from);
        if (directPath !== null && inWall) {
          const direct: Float64Array | null = measureIf(
            "leaf.domed.directRing",
            (): Float64Array | null =>
              sampleHumanConicRing(
                resolver.resolve(station).input,
                directPath.at(station),
                phaseCount,
              ),
          );
          if (direct !== null) {
            rings[index] = direct;
            return direct;
          }
        }
        const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null =
          ensureChain();
        if (chain === null) return null;
        cached = measureIf(
          "leaf.domed.loftSample",
          (): Float64Array => sampleFlatRing(chain, station, phaseCount),
        );
        rings[index] = cached;
        return cached;
      }
      function moved(aIndex: number, bIndex: number): number | null {
        const low: Float64Array | null = ringAt(aIndex);
        const high: Float64Array | null = ringAt(bIndex);
        if (low === null || high === null) return null;
        let maxDist: number = -Infinity;
        for (let j: number = 0; j < phaseCount; ++j) {
          const off: number = 3 * j;
          const dist: number = Math.hypot(
            low[off]! - high[off]!,
            low[off + 1]! - high[off + 1]!,
            low[off + 2]! - high[off + 2]!,
          );
          if (dist > maxDist) maxDist = dist;
        }
        return maxDist;
      }
      const out: number[] = [];
      for (let i: number = 0; i < stations.length; ++i) {
        const s: number = stations[i]!;
        if (i === 0) {
          out.push(s);
          continue;
        }
        const before: number = stations[i - 1]!;
        let cuts: number = 1;
        if (before >= from) {
          const spanDist: number | null = moved(i - 1, i);
          if (spanDist === null) return { stations, loftBuilt };
          cuts = Math.max(1, Math.ceil(spanDist / layer - 1e-9));
        }
        for (let k: number = 0; k < cuts; ++k)
          out.push(before + ((s - before) * (k + 1)) / cuts);
      }
      return { stations: out, loftBuilt };
    }

    function sameFrameOrientation(
      a: IAutoMovieLoftSectionFrame,
      b: IAutoMovieLoftSectionFrame,
    ): boolean {
      return (
        a.u[0] === b.u[0] &&
        a.u[1] === b.u[1] &&
        a.u[2] === b.u[2] &&
        a.v[0] === b.v[0] &&
        a.v[1] === b.v[1] &&
        a.v[2] === b.v[2]
      );
    }

    function swept(
      family: IAutoMovieHumanConicLoft.IFamily,
      stations: number[],
      resolver: IHumanConicLoftResolver,
    ): {
      readonly stations: number[];
      readonly chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null;
      readonly unchanged: boolean;
      readonly loftBuilt: boolean;
    } {
      if (family.centres.length < 3)
        return { stations, chain: null, unchanged: true, loftBuilt: false };
      const path: IAutoMovieViewAxis.IAxis =
        AutoMovieHumanConicLoft.axis(family);
      const phaseCount: number = sampling.fold.phases;
      const frames: IAutoMovieLoftSectionFrame[] = stations.map(
        (s: number): IAutoMovieLoftSectionFrame => path.at(s),
      );
      // On any interval where adjacent frames share identical orientation
      // (fU === tU and fV === tV, including straight distal tip-dome spans),
      // every ring point translates uniformly by |tO - fO|, so reach() equals
      // Math.hypot(tO - fO) exactly without sampling any ring.
      const intervalRotated: Uint8Array = new Uint8Array(stations.length);
      const needsRing: Uint8Array = new Uint8Array(stations.length);
      let anyRotated: boolean = false;
      for (let i: number = 1; i < stations.length; ++i) {
        if (!sameFrameOrientation(frames[i - 1]!, frames[i]!)) {
          intervalRotated[i] = 1;
          needsRing[i - 1] = 1;
          needsRing[i] = 1;
          anyRotated = true;
        }
      }
      let rings: (Float64Array | undefined)[] | null = null;
      let chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> | null = null;
      let loftBuilt: boolean = false;
      if (anyRotated) {
        const [bottom, top]: [
          IAutoMovieHumanConicLoft.ITip | null,
          IAutoMovieHumanConicLoft.ITip | null,
        ] = family.tips ?? [null, null];
        let canSampleDirectly: boolean = family.native === undefined;
        if (canSampleDirectly) {
          for (let i: number = 0; i < stations.length; ++i) {
            if (needsRing[i] === 0) continue;
            const s: number = stations[i]!;
            if (
              (bottom !== null && s < bottom.from) ||
              (top !== null && s > top.from)
            ) {
              canSampleDirectly = false;
              break;
            }
          }
        }
        if (canSampleDirectly) {
          const directRings: (Float64Array | undefined)[] | null = measureIf(
            "leaf.swept.directRing",
            (): (Float64Array | undefined)[] | null => {
              const outRings: (Float64Array | undefined)[] = new Array<
                Float64Array | undefined
              >(stations.length);
              for (let i: number = 0; i < stations.length; ++i) {
                if (needsRing[i] === 0) continue;
                const ring: Float64Array | null = sampleHumanConicRing(
                  resolver.resolve(stations[i]!).input,
                  frames[i]!,
                  phaseCount,
                );
                if (ring === null) return null;
                outRings[i] = ring;
              }
              return outRings;
            },
          );
          if (directRings !== null) rings = directRings;
        }
        if (rings === null) {
          loftBuilt = true;
          const probePart: IAutoMovieViewPart = measureIf(
            "leaf.swept.partBuild",
            (): IAutoMovieViewPart =>
              AutoMovieHumanConicLoft.part(
                { ...family, reliefs: undefined, turn: undefined },
                stations,
                resolver,
              ),
          );
          const loft: IAutoMovieViewLoft.IResult = measureIf(
            "leaf.swept.loftCreate",
            (): IAutoMovieViewLoft.IResult =>
              AutoMovieCoreViewLoft.create(probePart),
          );
          if (loft.chain === null)
            return { stations, chain: null, unchanged: true, loftBuilt: true };
          chain = loft.chain;
          const fallbackChain: NonNullable<
            IAutoMovieViewLoft.IResult["chain"]
          > = chain;
          rings = measureIf(
            "leaf.swept.loftSample",
            (): (Float64Array | undefined)[] => {
              const sweptSampler: IHumanSplineRingSampler =
                prepareHumanSplineRingSampler(fallbackChain, phaseCount);
              const outRings: (Float64Array | undefined)[] = new Array<
                Float64Array | undefined
              >(stations.length);
              for (let i: number = 0; i < stations.length; ++i) {
                if (needsRing[i] === 0) continue;
                outRings[i] = sweptSampler.sample(stations[i]!);
              }
              return outRings;
            },
          );
        }
      }
      const activeRings: (Float64Array | undefined)[] | null = rings;
      function reach(fromIndex: number, toIndex: number): number {
        const from: IAutoMovieLoftSectionFrame = frames[fromIndex]!;
        const to: IAutoMovieLoftSectionFrame = frames[toIndex]!;
        const ring: Float64Array = activeRings![fromIndex]!;
        const fOx: number = from.origin[0]!;
        const fOy: number = from.origin[1]!;
        const fOz: number = from.origin[2]!;
        const fUx: number = from.u[0]!;
        const fUy: number = from.u[1]!;
        const fUz: number = from.u[2]!;
        const fVx: number = from.v[0]!;
        const fVy: number = from.v[1]!;
        const fVz: number = from.v[2]!;
        const tOx: number = to.origin[0]!;
        const tOy: number = to.origin[1]!;
        const tOz: number = to.origin[2]!;
        const tUx: number = to.u[0]!;
        const tUy: number = to.u[1]!;
        const tUz: number = to.u[2]!;
        const tVx: number = to.v[0]!;
        const tVy: number = to.v[1]!;
        const tVz: number = to.v[2]!;
        let maxDist: number = -Infinity;
        for (let j: number = 0; j < phaseCount; ++j) {
          const off: number = 3 * j;
          const px: number = ring[off]!;
          const py: number = ring[off + 1]!;
          const pz: number = ring[off + 2]!;
          const rx: number = px - fOx;
          const ry: number = py - fOy;
          const rz: number = pz - fOz;
          const x: number = rx * fUx + ry * fUy + rz * fUz;
          const y: number = rx * fVx + ry * fVy + rz * fVz;
          const dist: number = Math.hypot(
            tOx + x * tUx + y * tVx - px,
            tOy + x * tUy + y * tVy - py,
            tOz + x * tUz + y * tVz - pz,
          );
          if (dist > maxDist) maxDist = dist;
        }
        return maxDist;
      }
      const out: number[] = [];
      let unchanged: boolean = true;
      for (let i: number = 0; i < stations.length; ++i) {
        const s: number = stations[i]!;
        if (i === 0) {
          out.push(s);
          continue;
        }
        const before: number = stations[i - 1]!;
        let spanDist: number;
        if (intervalRotated[i] === 0) {
          const from: IAutoMovieLoftSectionFrame = frames[i - 1]!;
          const to: IAutoMovieLoftSectionFrame = frames[i]!;
          spanDist = Math.hypot(
            to.origin[0]! - from.origin[0]!,
            to.origin[1]! - from.origin[1]!,
            to.origin[2]! - from.origin[2]!,
          );
        } else {
          spanDist = Math.max(reach(i - 1, i), reach(i, i - 1));
        }
        const cuts: number = Math.max(1, Math.ceil(spanDist / layer - 1e-9));
        if (cuts > 1) unchanged = false;
        for (let k: number = 0; k < cuts; ++k)
          out.push(before + ((s - before) * (k + 1)) / cuts);
      }
      return {
        stations: unchanged ? stations : out,
        chain,
        unchanged,
        loftBuilt,
      };
    }

    function sameStationList(
      a: readonly number[],
      b: readonly number[],
    ): boolean {
      if (a.length !== b.length) return false;
      for (let i: number = 0; i < a.length; ++i) {
        if (a[i] !== b[i]) return false;
      }
      return true;
    }

    function folded(
      family: IAutoMovieHumanConicLoft.IFamily,
      stations: number[],
      resolver: IHumanConicLoftResolver,
    ): {
      readonly stations: number[];
      readonly probePart: IAutoMovieViewPart | null;
      readonly probeLoft: IAutoMovieViewLoft.IResult | null;
      readonly unchanged: boolean;
      readonly loftBuilt: boolean;
    } {
      if ((family.reliefs ?? []).length === 0)
        return {
          stations,
          probePart: null,
          probeLoft: null,
          unchanged: true,
          loftBuilt: false,
        };
      const fold: IHumanBodyConstructionParams["sampling"]["fold"] =
        sampling.fold;
      const minSplitSpan: number = 2 * fold.least;
      let hasSplittableSpan: boolean = false;
      for (let i: number = 1; i < stations.length; ++i) {
        if (stations[i]! - stations[i - 1]! > minSplitSpan) {
          hasSplittableSpan = true;
          break;
        }
      }
      if (!hasSplittableSpan)
        return {
          stations,
          probePart: null,
          probeLoft: null,
          unchanged: true,
          loftBuilt: false,
        };
      const hasCreaseWindow: boolean = fold.creases.some(
        (crease: {
          readonly family: string;
          readonly stations: readonly [number, number];
        }): boolean => crease.family === family.name,
      );
      const originFamilyName: string | undefined = twinOrigins.get(family);
      if (!hasCreaseWindow && originFamilyName !== undefined) {
        const mirroredCache:
          | {
              readonly input: readonly number[];
              readonly output: readonly number[];
              readonly unchanged: boolean;
            }
          | undefined = foldedByPositiveFamily.get(originFamilyName);
        if (
          mirroredCache !== undefined &&
          sameStationList(mirroredCache.input, stations)
        ) {
          return {
            stations: [...mirroredCache.output],
            probePart: null,
            probeLoft: null,
            unchanged: mirroredCache.unchanged,
            loftBuilt: false,
          };
        }
      }
      const probePart: IAutoMovieViewPart = measureIf(
        "leaf.folded.partBuild",
        (): IAutoMovieViewPart =>
          AutoMovieHumanConicLoft.part(
            family.turn === undefined ? family : { ...family, turn: undefined },
            stations,
            resolver,
          ),
      );
      // When every probed station lies strictly inside the wall (outside caps),
      // retain the direct view-source chain directly instead of fitting full
      // spline layers + surface via AutoMovieCoreViewLoft.create (~230 ms saved).
      const [foldBottom, foldTop]: [
        IAutoMovieHumanConicLoft.ITip | null,
        IAutoMovieHumanConicLoft.ITip | null,
      ] = family.tips ?? [null, null];
      const allInWall: boolean =
        stations.length >= 2 &&
        (foldBottom === null || stations[0]! >= foldBottom.from) &&
        (foldTop === null || stations[stations.length - 1]! <= foldTop.from);
      const directProbe: IAutoMovieLoftViewSource.IResult | null = allInWall
        ? AutoMovieCoreLoftViewSource.create(probePart)
        : null;
      let chain: IAutoMovieLoftChain | null = null;
      let loft: IAutoMovieViewLoft.IResult | null = null;
      let directSource: IAutoMovieLoftViewSource.ISource | undefined;
      let loftBuilt: boolean = false;
      if (directProbe !== null && directProbe.success) {
        directSource = directProbe.value;
        const firstS: number = stations[0]!;
        const lastS: number = stations[stations.length - 1]!;
        const zeroCoef: number[] = new Array<number>(2 * probePart.order).fill(
          0,
        );
        let lightChain: IAutoMovieLoftChain = {
          name: probePart.name,
          basis: "spline",
          order: probePart.order,
          rule: "polar",
          samples: probePart.samples,
          layers: [
            {
              y: firstS,
              frame: probePart.axis.at(firstS),
              coefficients: zeroCoef,
              slopes: zeroCoef,
            },
            {
              y: lastS,
              frame: probePart.axis.at(lastS),
              coefficients: zeroCoef,
              slopes: zeroCoef,
            },
          ],
          ...(probePart.reliefs === undefined
            ? {}
            : { reliefs: probePart.reliefs }),
        };
        lightChain = AutoMovieCoreLoftFrameSource.retain(
          lightChain,
          probePart.axis,
        );
        lightChain = AutoMovieCoreLoftSectionSource.retain(
          lightChain,
          directSource,
        );
        chain = lightChain;
      } else {
        loftBuilt = true;
        loft = measureIf(
          "leaf.folded.loftCreate",
          (): IAutoMovieViewLoft.IResult =>
            AutoMovieCoreViewLoft.create(probePart),
        );
        chain = loft.chain;
      }
      if (chain === null)
        return {
          stations,
          probePart: null,
          probeLoft: null,
          unchanged: true,
          loftBuilt,
        };
      const coarseCount: number = fold.phases;
      const fineCount: number = fold.fine;
      const windows: [number, number][] = fold.creases
        .filter(
          (crease: {
            readonly family: string;
            readonly stations: readonly [number, number];
          }): boolean => crease.family === family.name,
        )
        .map(
          (crease: {
            readonly family: string;
            readonly stations: readonly [number, number];
          }): [number, number] => [
            placed.station(family.name, crease.stations[0]),
            placed.station(family.name, crease.stations[1]),
          ],
        );
      // When fineCount is a power-of-two multiple of coarseCount (e.g., 192 =
      // 2 * 96), every stride-th fine phase equals the coarse phase bit-for-bit
      // in IEEE 754, so crease windows reuse already-sampled coarse rings.
      const fineStride: number =
        windows.length > 0 &&
        fineCount > coarseCount &&
        fineCount % coarseCount === 0
          ? fineCount / coarseCount
          : 0;
      const canReuseCoarseInFine: boolean =
        fineStride > 1 && (fineStride & (fineStride - 1)) === 0;
      const coarseInWindows: Map<number, Float64Array> | null =
        canReuseCoarseInFine ? new Map<number, Float64Array>() : null;
      function inAnyWindow(station: number): boolean {
        for (let w: number = 0; w < windows.length; ++w) {
          const win: [number, number] = windows[w]!;
          if (station >= win[0] && station <= win[1]) return true;
        }
        return false;
      }
      const coarseSampler: IHumanSplineRingSampler =
        prepareHumanSplineRingSampler(
          chain,
          coarseCount,
          directSource,
          directSource === undefined ? undefined : probePart.axis,
        );
      const fineSampler: IHumanSplineRingSampler | null =
        windows.length > 0
          ? prepareHumanSplineRingSampler(
              chain,
              fineCount,
              directSource,
              directSource === undefined ? undefined : probePart.axis,
            )
          : null;
      function sampleFineRing(station: number): Float64Array {
        const coarse: Float64Array | undefined =
          coarseInWindows?.get(station);
        return fineSampler!.sample(station, coarse, fineStride);
      }
      function between(
        a: number,
        low: Float64Array,
        b: number,
        high: Float64Array,
        out: number[],
      ): void {
        if (b - a <= minSplitSpan) return;
        const middle: number = (a + b) / 2;
        const mid: Float64Array = coarseSampler.sample(middle);
        if (coarseInWindows !== null && inAnyWindow(middle))
          coarseInWindows.set(middle, mid);
        let off: boolean = false;
        for (let j: number = 0; j < coarseCount; ++j) {
          const idx: number = 3 * j;
          if (
            Math.hypot(
              mid[idx]! - (low[idx]! + high[idx]!) / 2,
              mid[idx + 1]! - (low[idx + 1]! + high[idx + 1]!) / 2,
              mid[idx + 2]! - (low[idx + 2]! + high[idx + 2]!) / 2,
            ) > fold.sagitta
          ) {
            off = true;
            break;
          }
        }
        if (!off) return;
        between(a, low, middle, mid, out);
        out.push(middle);
        between(middle, mid, b, high, out);
      }
      const rings: (Float64Array | undefined)[] = new Array<
        Float64Array | undefined
      >(stations.length);
      function ringAt(index: number): Float64Array {
        let cached: Float64Array | undefined = rings[index];
        if (cached === undefined) {
          const s: number = stations[index]!;
          cached = coarseSampler.sample(s);
          rings[index] = cached;
          if (coarseInWindows !== null && inAnyWindow(s))
            coarseInWindows.set(s, cached);
        }
        return cached;
      }
      const cut: number[] = measureIf("leaf.folded.coarseSample", (): number[] => {
        const coarseStations: number[] = [];
        for (let i: number = 0; i < stations.length; ++i) {
          if (i > 0 && stations[i]! - stations[i - 1]! > minSplitSpan)
            between(
              stations[i - 1]!,
              ringAt(i - 1),
              stations[i]!,
              ringAt(i),
              coarseStations,
            );
          coarseStations.push(stations[i]!);
        }
        return coarseStations;
      });
      if (windows.length === 0) {
        const unchanged: boolean = cut.length === stations.length;
        if (originFamilyName === undefined) {
          foldedByPositiveFamily.set(family.name, {
            input: stations,
            output: cut,
            unchanged,
          });
        }
        return {
          stations: cut,
          probePart: unchanged ? probePart : null,
          probeLoft: unchanged ? loft : null,
          unchanged,
          loftBuilt,
        };
      }
      function turned(
        low: Float64Array,
        mid: Float64Array,
        high: Float64Array,
        idx: number,
      ): number {
        const ux: number = mid[idx]! - low[idx]!;
        const uy: number = mid[idx + 1]! - low[idx + 1]!;
        const uz: number = mid[idx + 2]! - low[idx + 2]!;
        const wx: number = high[idx]! - mid[idx]!;
        const wy: number = high[idx + 1]! - mid[idx + 1]!;
        const wz: number = high[idx + 2]! - mid[idx + 2]!;
        const cosine: number =
          (ux * wx + uy * wy + uz * wz) /
          (Math.hypot(ux, uy, uz) * Math.hypot(wx, wy, wz));
        return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
      }
      function bend(
        a: number,
        low: Float64Array,
        b: number,
        high: Float64Array,
        out: number[],
      ): void {
        if (b - a <= minSplitSpan) return;
        const middle: number = (a + b) / 2;
        const mid: Float64Array = sampleFineRing(middle);
        let off: boolean = false;
        for (let j: number = 0; j < fineCount; ++j) {
          if (turned(low, mid, high, 3 * j) > fold.turn) {
            off = true;
            break;
          }
        }
        if (!off) return;
        bend(a, low, middle, mid, out);
        out.push(middle);
        bend(middle, mid, b, high, out);
      }
      function inside(a: number, b: number): boolean {
        for (let w: number = 0; w < windows.length; ++w) {
          const win: [number, number] = windows[w]!;
          if (a >= win[0] && b <= win[1]) return true;
        }
        return false;
      }
      const sharp: (Float64Array | undefined)[] = new Array<
        Float64Array | undefined
      >(cut.length);
      function sharpAt(index: number): Float64Array {
        let cached: Float64Array | undefined = sharp[index];
        if (cached === undefined) {
          cached = sampleFineRing(cut[index]!);
          sharp[index] = cached;
        }
        return cached;
      }
      const out: number[] = measureIf("leaf.folded.fineSample", (): number[] => {
        const fineStations: number[] = [];
        for (let i: number = 0; i < cut.length; ++i) {
          const s: number = cut[i]!;
          if (i > 0 && s - cut[i - 1]! > minSplitSpan && inside(cut[i - 1]!, s))
            bend(cut[i - 1]!, sharpAt(i - 1), s, sharpAt(i), fineStations);
          fineStations.push(s);
        }
        return fineStations;
      });
      const unchanged: boolean = out.length === stations.length;
      return {
        stations: out,
        probePart: unchanged ? probePart : null,
        probeLoft: unchanged ? loft : null,
        unchanged,
        loftBuilt,
      };
    }
    function twin(
      family: IAutoMovieHumanConicLoft.IFamily,
    ): IAutoMovieHumanConicLoft.IFamily {
      let twinCacheKey: string | undefined;
      if (clusterCache !== undefined) {
        twinCacheKey = clusterCache.keyOf([
          "twin",
          family,
          family.name + ".mirror",
        ]);
        const cachedTwin: IAutoMovieHumanConicLoft.IFamily | undefined =
          clusterCache.getTwin(twinCacheKey);
        if (cachedTwin !== undefined) {
          twinOrigins.set(cachedTwin, family.name);
          return cachedTwin;
        }
      }
      const mirrored: IAutoMovieHumanConicLoft.IFamily =
        AutoMovieHumanConicLoft.mirror(family, family.name + ".mirror");
      if (clusterCache !== undefined && twinCacheKey !== undefined)
        clusterCache.setTwin(twinCacheKey, mirrored);
      twinOrigins.set(mirrored, family.name);
      return mirrored;
    }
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
        sourceScope(placed, "trunk", params).family,
        placed.station(trunk, sampling.groinStationMm),
        sampling.groinLayerMm,
        layer,
        Infinity,
        placed.station(trunk, sampling.crownStationMm),
      );
    }
    function armLeaf(side: 1 | -1): {
      node: IAutoMovieConstructionNode;
      face: string;
    } {
      const scope: AutoMovieHumanF1SourceScope.IResult = sourceScope(
        placed,
        "arm",
        params,
      );
      const family: IAutoMovieHumanConicLoft.IFamily =
        side > 0 ? scope.family : twin(scope.family);
      return {
        node: leaf(
          family,
          -Infinity,
          sampling.webLayerMm,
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
        columns: bands.armRoot?.columns ?? AutoMovieHumanF1ArmRoot.columns,
        rows: bands.armRoot?.rows ?? AutoMovieHumanF1ArmRoot.rows,
      });
      return {
        ...shoulder,
        // Injectable shoulder contact-port margin around a traced contact that doubles back in the arm chart.
        ...(placed.nativePorts === undefined
          ? {}
          : { contactPort: bands.shoulderContactPortMarginMm / 1000 }),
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

    function limb(
      which: "arm" | "leg",
      side: 1 | -1,
    ): { node: IAutoMovieConstructionNode; face: string } {
      const scope: AutoMovieHumanF1SourceScope.IResult = sourceScope(
        placed,
        which === "arm" ? "hand" : "leg",
        params,
      );
      const family: IAutoMovieHumanConicLoft.IFamily =
        side > 0 ? scope.family : twin(scope.family);
      let node: IAutoMovieConstructionNode = leaf(
        family,
        -Infinity,
        sampling.webLayerMm,
        layer,
        scope.wallDomain[1],
      );
      for (const { digit, chords, places } of AutoMovieHumanF1DigitRoots[which]) {
        let own: IAutoMovieHumanConicLoft.IFamily | undefined =
          registered.get(digit);
        if (own !== undefined) {
          if (profile !== undefined) profile.rootRegisterCacheHits += 1;
        } else {
          const digitSkin: IAutoMovieHumanConicLoft.IFamily = bedded(digit);
          let registerCacheKey: string | undefined;
          let cachedRegister: IAutoMovieHumanConicLoft.IFamily | undefined;
          if (clusterCache !== undefined) {
            registerCacheKey = clusterCache.keyOf([
              "rootRegister",
              digitSkin,
              scope.family,
              places ?? [],
              sampling.digitTurnRad,
              sampling.digitPitchMm,
            ]);
            cachedRegister = clusterCache.getRootRegister(registerCacheKey);
          }
          if (cachedRegister !== undefined) {
            own = cachedRegister;
            if (cacheCounters !== undefined) cacheCounters.rootRegisterHits += 1;
            if (profile !== undefined) profile.rootRegisterCacheHits += 1;
          } else {
            if (cacheCounters !== undefined)
              cacheCounters.rootRegisterMisses += 1;
            own = {
              ...phaseTimer.measure(
                "rootMerge.register",
                (): IAutoMovieHumanConicLoft.IFamily =>
                  AutoMovieHumanRootMerge.register(
                    digitSkin,
                    scope.family,
                    places ?? [],
                    resolverFor(scope.family),
                    activeTimer,
                  ),
              ),
              turn: sampling.digitTurnRad,
              pitch: sampling.digitPitchMm,
            };
            if (
              clusterCache !== undefined &&
              registerCacheKey !== undefined
            )
              clusterCache.setRootRegister(registerCacheKey, own);
            const sourceSkin: IAutoMovieHumanConicLoft.IFamily | undefined =
              digitSkins.get(digit);
            if (
              sourceSkin !== undefined &&
              canShareHumanConicLoftResolver(sourceSkin, own)
            ) {
              const sharedResolver: IHumanConicLoftResolver | undefined =
                resolvers.get(sourceSkin);
              if (sharedResolver !== undefined)
                resolvers.set(own, sharedResolver);
            }
            if (profile !== undefined) {
              profile.rootRegisterCalls += 1;
              if ((places ?? []).length > 0) profile.viewLoftsBuilt += 1;
            }
          }
          registered.set(digit, own);
        }
        const part: IAutoMovieHumanConicLoft.IFamily =
          side > 0 ? own : twin(own);
        const digitBand:
          | { readonly columns: number; readonly rows: number }
          | undefined =
          which === "arm"
            ? bands.digitRoot?.finger
            : bands.digitRoot?.toe;
        node = AutoMovieHumanRootMerge.merge({
          name: "root." + part.name,
          host: node,
          hostFace: family.name,
          part: leaf(part, -Infinity, sampling.webLayerMm, sampling.digitLayerMm),
          partFace: part.name,
          chords,
          scale:
            AutoMovieHumanRootMerge.size(own) /
            AutoMovieHumanRootMerge.size(stored(digit)),
          ...(which === "arm" ? { share: sampling.fingerBlendShare } : {}),
          along: places !== undefined,
          mirrored: side < 0,
          ...(digitBand === undefined
            ? {}
            : { columns: digitBand.columns, rows: digitBand.rows }),
        });
      }
      if (which === "leg") return { node, face: family.name };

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
            rail: reach(placed.body.hand, bands.wrist.railMm) / 1000,
            count: bands.wrist.count,
            rows: bands.wrist.rows,
            correspondence: "length",
          },
        },
        face: arm.face,
      };
    }

    const legs: { node: IAutoMovieConstructionNode; face: string }[] = [
      limb("leg", 1),
      limb("leg", -1),
    ];
    if (placed.nativePorts !== undefined) {
      const knee: number = AutoMovieHumanF1NativeCalibration.LEG.find(
        ([name]): boolean => name === "knee",
      )![1];
      const [left, right]: [IAutoMovieViewPart, IAutoMovieViewPart] =
        phaseTimer.measure(
          "thighSeparation",
          (): [IAutoMovieViewPart, IAutoMovieViewPart] =>
            AutoMovieHumanF1ThighSeparation.separate(
              sources.get(legs[0]!.face)!,
              sources.get(legs[1]!.face)!,
              placed.station(placed.body.leg.name, knee),
            ),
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
      hostCut: buildHumanCrotchHostCut(crotch),
      seam: { startPhaseRad: 0, endPhaseRad: Math.PI },
      profile: placed.crotchProfile,
      count: bands.thighColumns,
      rows: crotch.bandRows,
      children: [
        {
          band: "band." + legs[0]!.face,
          part: legs[0]!.node,
          partFace: legs[0]!.face,
          partEnd: "bottom",
          rail: reach(placed.body.leg, bands.railMm.leg) / 1000,
        },
        {
          band: "band." + legs[1]!.face,
          part: legs[1]!.node,
          partFace: legs[1]!.face,
          partEnd: "bottom",
          rail: reach(placed.body.leg, bands.railMm.leg) / 1000,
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
      const ear: IAutoMovieHumanConicLoft.IFamily =
        side > 0 ? placed.body.ear : twin(placed.body.ear);
      root = {
        type: "port",
        name: "auricular." + ear.name,
        host: root,
        hostFace: trunk,
        loop: portLoopFor(
          placed.roots.ear[side > 0 ? 0 : 1],
          bands.earPort.columns,
        ),
        band: "band." + ear.name,
        part: leaf(ear),
        partFace: ear.name,
        partEnd: "bottom",
        rail: bands.earPort.rail / 1000,
        correspondence: "length",
        ribbons: "common",
        count: bands.earPort.columns,
        rows: bands.earPort.rows,
      };

      const breast: IAutoMovieHumanConicLoft.IFamily =
        side > 0
          ? { ...placed.body.breast, pitch: sampling.breastPitchMm }
          : twin({ ...placed.body.breast, pitch: sampling.breastPitchMm });
      const breastPort: IAutoMovieHumanF1NativeRoot.IRootSpec | undefined =
        placed.nativePorts?.get(breast.name);
      root = {
        type: "port",
        name: "mammary." + breast.name,
        host: root,
        hostFace: trunk,
        loop: portLoopFor(mammary(side, placed), bands.shoulderColumns),
        band: "band." + breast.name,
        part: leaf(breast, Infinity, sampling.breastLayerMm),
        partFace: breast.name,
        partEnd: "bottom",
        rail:
          breastPort === undefined
            ? reach(placed.body.breast, bands.railMm.breast) / 1000
            : breastPort.railDistances[0]! / 1000,
        count: bands.shoulderColumns,
        rows: bands.defaultBand.rows,
      };
    }
    const nosePort: IAutoMovieHumanF1NativeRoot.IRootSpec | undefined =
      placed.nativePorts?.get(placed.body.nose.name);
    const noseDepthExcess: number = placed.nativeNoseDepthExcess ?? 0;
    const noseRailRoom: number =
      nosePort === undefined
        ? 0
        : nosePort.range[0] -
          (nosePort.railStations[0]! - nosePort.railDistances[0]!);
    const {
      sillScale: noseSillScale,
      railRetreatMm: noseRailRetreat,
    }: { readonly sillScale: number; readonly railRetreatMm: number } =
      computeHumanNosePortRetreat(
        noseDepthExcess,
        noseRailRoom,
        bands.nosePortRetreat,
      );
    root = {
      type: "port",
      name: "nostril." + placed.body.nose.name,
      host: root,
      hostFace: trunk,
      loop: portLoopFor(nostril(placed), bands.noseColumns),
      band: "band." + placed.body.nose.name,
      part: leaf(sourceScope(placed, "nose", params).family),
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
          ? [...bands.noseProfiles]
          : bands.noseProfiles.map(
              (profile): IAutoMovieConstructionBandProfile => ({
                ...profile,
                knots: profile.knots.map(([share, depth]) => [
                  share,
                  depth < 0 ? depth * noseSillScale : depth,
                ]),
              }),
            ),
      count: bands.noseColumns,
      rows: bands.defaultBand.rows,
    };
    for (const side of [1, -1] as const) {
      const drawn: IAutoMovieHumanConicLoft.IFamily = stretchHumanCutterMouth(
        retractHumanSectionExtremes(
          placed.nostril,
          nostrilParams.drawInMm,
          nostrilParams.maxLeadShare,
        ),
        placed.station(placed.nostril.name, nostrilParams.mouthStationMm),
        placed.station(
          placed.nostril.name,
          nostrilParams.mouthStationMm,
          nostrilParams.spreadMm,
        ),
      );
      const hollow: IAutoMovieHumanConicLoft.IFamily =
        side > 0 ? drawn : twin(drawn);
      root = {
        type: "join",
        kind: "diff",
        name: "cut." + hollow.name,
        host: root,
        part: leaf(hollow, Infinity, nostrilParams.layerMm),
        seed: placed.nativeSeed?.(
          hollow,
          nostrilParams.searchSeed,
          placed.body.nose.name,
        ) ?? {
          type: "search",
          partFace: hollow.name,
          hostFace: placed.body.nose.name,
          ...nostrilParams.searchSeed,
        },
        parameter: { type: "phase" },
        partWidth: { type: "chord", value: nostrilParams.rimMm / 1000 },
        hostWidth: { type: "chord", value: nostrilParams.rimMm / 1000 },
        continuity: "G2",
        count: nostrilParams.blend.count,
        rows: nostrilParams.blend.rows,
        tolerance: nostrilParams.tolerance,
        grazing: nostrilParams.grazing,
        clamp: true,
      };
    }
    if (!includeHeadCuts) {
      return {
        root,
        sources,
        lofts,
        fills: shoulderFills,
      };
    }
    // Loft the finalized trunk once and share its immutable surface across mouth,
    // eyelids, and realization (`lofts` keyed by exact part identity).
    const trunkPart: IAutoMovieViewPart | undefined = sources.get(trunk);
    let trunkSurface: IAutoMovieSolidSurface | undefined;
    if (trunkPart !== undefined) {
      let trunkLoft: IAutoMovieViewLoft.IResult | undefined =
        lofts.get(trunkPart);
      if (trunkLoft === undefined) {
        if (clusterCache !== undefined && trunkLeafKey !== undefined) {
          trunkLoft = clusterCache.getTrunkLoft(trunkLeafKey);
          if (trunkLoft !== undefined) {
            if (cacheCounters !== undefined) cacheCounters.trunkLoftHits += 1;
            lofts.set(trunkPart, trunkLoft);
          } else {
            if (cacheCounters !== undefined) cacheCounters.trunkLoftMisses += 1;
            trunkLoft = phaseTimer.measure(
              "trunkLoft",
              (): IAutoMovieViewLoft.IResult =>
                AutoMovieCoreViewLoft.create(trunkPart),
            );
            if (profile !== undefined) profile.viewLoftsBuilt += 1;
            lofts.set(trunkPart, trunkLoft);
            clusterCache.setTrunkLoft(trunkLeafKey, trunkLoft);
          }
        } else {
          trunkLoft = phaseTimer.measure(
            "trunkLoft",
            (): IAutoMovieViewLoft.IResult =>
              AutoMovieCoreViewLoft.create(trunkPart),
          );
          if (profile !== undefined) profile.viewLoftsBuilt += 1;
          lofts.set(trunkPart, trunkLoft);
        }
      }
      trunkSurface = trunkLoft.surface ?? undefined;
    }
    const mouthParams: IHumanMouthConstructionParams =
      bands.mouthPort === undefined
        ? HUMAN_F1_MOUTH_PARAMS
        : {
            ...HUMAN_F1_MOUTH_PARAMS,
            partStepMm: bands.mouthPort.rowStepMm,
            port: {
              ...HUMAN_F1_MOUTH_PARAMS.port,
              columns: bands.mouthPort.columns,
              collarMm: bands.mouthPort.collarMm,
            },
          };
    const mouthHost: IAutoMovieConstructionNode = root;
    let mouth: {
      node: IAutoMovieConstructionNode;
      mouth:
        | IAutoMovieHumanMouthConstruction.IOutput
        | { readonly mouth: IAutoMovieHumanOralAnatomy };
    };
    let mouthCacheKey: string | undefined;
    let cachedMouth: IHumanConstructionClusterCache.IMouthCutHit | undefined;
    if (clusterCache !== undefined && trunkLeafKey !== undefined) {
      const pelvisFrame: IAutoMovieHumanSegmentFrame =
        AutoMovieHumanF1Placement.frame("pelvis", placed.frames);
      mouthCacheKey = clusterCache.keyOf([
        "mouthCut",
        trunkLeafKey,
        trunk,
        pelvisFrame,
        placed.body.trunk.centres[0]!,
        placed.body.trunk.centres[1]!,
        placed.body.trunk.up,
        placed.point("stomion"),
        placed.point("cheilion"),
        placed.point("subnasale"),
        placed.point("cervical"),
        placed.point("globe"),
        placed.point("labraleInferius"),
        mouthParams,
        includeMouthAperture,
      ]);
      cachedMouth = clusterCache.getMouthCut(mouthCacheKey, mouthHost);
    }
    if (cachedMouth !== undefined) {
      if (cacheCounters !== undefined) cacheCounters.mouthCutHits += 1;
      sources.set(cachedMouth.sacPart.name, cachedMouth.sacPart);
      if (cachedMouth.sacLoft !== undefined)
        lofts.set(cachedMouth.sacPart, cachedMouth.sacLoft);
      mouth = { node: cachedMouth.node, mouth: cachedMouth.mouth };
    } else {
      if (cacheCounters !== undefined) cacheCounters.mouthCutMisses += 1;
      const mouthLoftsBefore: number = lofts.size;
      mouth = phaseTimer.measure(
        "mouth.cut",
        (): {
          node: IAutoMovieConstructionNode;
          mouth:
            | IAutoMovieHumanMouthConstruction.IOutput
            | { readonly mouth: IAutoMovieHumanOralAnatomy };
        } =>
          AutoMovieHumanF1MouthConstruction.cut(
            placed,
            trunkChart(placed),
            mouthHost,
            trunk,
            sources,
            mouthParams,
            trunkSurface,
            lofts,
            includeMouthAperture,
            activeTimer,
          ),
      );
      if (profile !== undefined)
        profile.viewLoftsBuilt += lofts.size - mouthLoftsBefore;
      if (clusterCache !== undefined && mouthCacheKey !== undefined) {
        const sacPart: IAutoMovieViewPart | undefined =
          sources.get("mouth.sac");
        if (sacPart !== undefined) {
          clusterCache.setMouthCut(
            mouthCacheKey,
            mouth.node,
            mouthHost,
            sacPart,
            lofts.get(sacPart),
            mouth.mouth,
          );
        }
      }
    }
    const eyeParams: IHumanEyeConstructionParams =
      bands.eyelidPort === undefined
        ? HUMAN_F1_EYE_PARAMS
        : {
            ...HUMAN_F1_EYE_PARAMS,
            eyelidPort: {
              ...HUMAN_F1_EYE_PARAMS.eyelidPort,
              columns: bands.eyelidPort.columns,
              rows: bands.eyelidPort.rows,
            },
          };
    const eyeHost: IAutoMovieConstructionNode = mouth.node;
    let eyeCacheKey: string | undefined;
    let cachedEye: IHumanConstructionClusterCache.IEyeCutHit | undefined;
    if (clusterCache !== undefined && trunkLeafKey !== undefined) {
      eyeCacheKey = clusterCache.keyOf([
        "eyeCut",
        trunkLeafKey,
        trunk,
        placed.frames.get("head"),
        placed.frames.get("eye"),
        placed.point("endocanthion"),
        placed.point("exocanthion"),
        eyeParams,
      ]);
      cachedEye = clusterCache.getEyeCut(eyeCacheKey, eyeHost);
    }
    if (cachedEye !== undefined) {
      if (cacheCounters !== undefined) cacheCounters.eyeCutHits += 1;
      sources.set(cachedEye.positivePart.name, cachedEye.positivePart);
      sources.set(cachedEye.negativePart.name, cachedEye.negativePart);
      if (cachedEye.positiveLoft !== undefined)
        lofts.set(cachedEye.positivePart, cachedEye.positiveLoft);
      if (cachedEye.negativeLoft !== undefined)
        lofts.set(cachedEye.negativePart, cachedEye.negativeLoft);
      root = cachedEye.node;
    } else {
      if (cacheCounters !== undefined) cacheCounters.eyeCutMisses += 1;
      const eyeLoftsBefore: number = lofts.size;
      root = phaseTimer.measure(
        "eye.cut",
        (): IAutoMovieConstructionNode =>
          AutoMovieHumanF1EyeConstruction.cut(
            placed,
            eyeHost,
            trunk,
            sources,
            eyeParams,
            trunkSurface,
            lofts,
            activeTimer,
          ),
      );
      if (profile !== undefined)
        profile.viewLoftsBuilt += lofts.size - eyeLoftsBefore;
      if (clusterCache !== undefined && eyeCacheKey !== undefined) {
        const posPart: IAutoMovieViewPart | undefined =
          sources.get("eye.pocket");
        const negPart: IAutoMovieViewPart | undefined =
          sources.get("eye.pocket.mirror");
        if (posPart !== undefined && negPart !== undefined) {
          clusterCache.setEyeCut(
            eyeCacheKey,
            root,
            eyeHost,
            posPart,
            lofts.get(posPart),
            negPart,
            lofts.get(negPart),
          );
        }
      }
    }
    const breastFan: [number, number, number] = placed.point("breastFan");
    const fills: IAutoMovieConstructionFill[] = buildHumanBreastFanFill(
      bands.breastFanFill,
      placed.nativePorts !== undefined,
      breastFan,
    );
    if (profile !== undefined) {
      const uniqueResolvers: Set<IHumanConicLoftResolver> = new Set(
        resolvers.values(),
      );
      profile.uniqueResolvers += uniqueResolvers.size;
      profile.viewLoftsCached += lofts.size;
      for (const resolver of uniqueResolvers) {
        profile.resolverReads += resolver.reads;
        profile.resolverHits += resolver.hits;
      }
      profile.stages.push({
        stage: "constructionFrom",
        milliseconds: performance.now() - stageStart,
      });
    }
    return {
      root,
      sources,
      lofts,
      fills: [...fills, ...shoulderFills],
      mouth: mouth.mouth,
    };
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
  ): IAutoMovieHumanF1.IPiece[] {
    if (declared.mouth === undefined) return [];
    const start: number = profile === undefined ? 0 : performance.now();
    const mouthRealizations:
      | Record<string, AutoMovieCoreConstruction.IRealizationProfile>
      | undefined = profile === undefined ? undefined : {};
    const mouthOptions: IHumanMouthPreparationOptions | undefined =
      mouthRealizations === undefined
        ? lod
        : {
            ...(lod ?? {}),
            onRealizeProfile: (
              name: string,
              realizeProfile: AutoMovieCoreConstruction.IRealizationProfile,
            ): void => {
              mouthRealizations[name] = realizeProfile;
            },
          };
    const pieces: IAutoMovieHumanF1.IPiece[] = prepareHumanMouthParts(
      declared.mouth.mouth,
      AutoMovieHumanF1MouthConstruction.parts(declared.mouth.mouth),
      lod?.chord ?? AutoMovieHumanF1MouthConstruction.chord(),
      mouthOptions,
    ).assemble();
    if (profile !== undefined) {
      if (mouthRealizations !== undefined)
        profile.mouthRealizations = mouthRealizations;
      for (const piece of pieces)
        profile.pieces.push({
          owner: piece.name,
          vertices: piece.positions.length / 3,
          triangles: piece.indices.length / 3,
        });
      profile.stages.push({
        stage: "mouthPieces",
        milliseconds: performance.now() - start,
      });
    }
    return pieces;
  }

  /**
   * F1's face landmarks, which register MakeHuman's HM08 face targets onto
   * the skin (#5089): the placing points read on the reference's skin by
   * rule (`AutoMovieHumanF1Landmarks`) and the oral anatomy's menton.
   *
   * @param declared The skin's construction, whose mouth gives the menton.
   * @returns The landmarks, millimetres; bilateral ones on the right (+Z).
   */
  export function faceLandmarks(
    declared: {
      readonly mouth?: { readonly mouth: IAutoMovieHumanOralAnatomy };
    },
  ): IAutoMovieHumanFaceLandmarks {
    if (declared.mouth === undefined)
      throw new Error("F1's face landmarks need its mouth for the menton");
    const [mentonX, mentonY] = declared.mouth.mouth.menton;
    return {
      nasion: AutoMovieHumanF1Landmarks.nasion,
      pronasale: AutoMovieHumanF1Landmarks.pronasale,
      subnasale: AutoMovieHumanF1Landmarks.subnasale,
      stomion: AutoMovieHumanF1Landmarks.stomion,
      labraleInferius: AutoMovieHumanF1Landmarks.labraleInferius,
      sublabiale: AutoMovieHumanF1Landmarks.sublabiale,
      pogonion: AutoMovieHumanF1Landmarks.pogonion,
      menton: [mentonX, mentonY, 0],
      globe: AutoMovieHumanF1Landmarks.globe,
      endocanthion: AutoMovieHumanF1Landmarks.endocanthion,
      exocanthion: AutoMovieHumanF1Landmarks.exocanthion,
      cheilion: AutoMovieHumanF1Landmarks.cheilion,
      tragion: AutoMovieHumanF1Landmarks.tragion,
    };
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
      HUMAN_F1_EYE_PARAMS,
      faces,
      AutoMovieHumanF1EyelidPort.band,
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
      AutoMovieCoreConstruction.realize(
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
          humanCalibratedSection(AutoMovieCoreLoftPoint.sampler(chain, s));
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

  /**
   * Pelvis-anchored straight trunk chart reader (`createHumanStraightTrunkChart`).
   */
  function trunkChart(
    placed: IAutoMovieHumanF1.IAssembly,
  ): (p: readonly number[]) => IHumanTrunkChartPoint {
    const pelvis: IAutoMovieHumanSegmentFrame = AutoMovieHumanF1Placement.frame(
      "pelvis",
      placed.frames,
    );
    return createHumanStraightTrunkChart(
      pelvis,
      placed.body.trunk.centres[0]!,
      placed.body.trunk.centres[1]!,
      placed.body.trunk.up,
    );
  }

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
    function past(mm: number): number {
      return placed.station(BODY.arm.name, AutoMovieHumanF1Arm.knots[0]! + mm);
    }
    const chart: (p: readonly number[]) => IHumanTrunkChartPoint =
      trunkChart(placed);
    const armpit: IHumanTrunkChartPoint = chart(placed.point("armpit"));
    const along: (psi: number) => number =
      AutoMovieCoreNaturalSpline.periodic(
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
      AutoMovieCoreNaturalSpline.periodic(
        AutoMovieHumanF1RootRails.forArm(side).map(
          (mm: number): number =>
            (RAIL_MM.arm - mm) /
            (RAIL_MM.arm - Math.min(...AutoMovieHumanF1RootRails.arm)),
        ),
      );
    const columns: number = PARAMS.bands.shoulderColumns;
    const {
      armscyeMarginMm,
      armpitDropMm,
      armpitRoundMm,
      armpitSinkMm,
    }: IHumanBodyConstructionParams["legacyPorts"] = PARAMS.legacyPorts;
    const outline: [number, number][] = Array.from(
      { length: 4 * columns },
      (_: unknown, j: number): [number, number] => {
        const psi: number = (2 * Math.PI * j) / (4 * columns);
        const p: IHumanTrunkChartPoint = chart(
          humanCalibratedValue(AutoMovieCoreLoftPoint.point(chain, along(psi), psi)),
        );
        const floor: number =
          armpit.station -
          armpitDropMm -
          armpitSinkMm * Math.max(0, Math.min(1, behind(psi)));
        return [
          (p.station + floor + Math.hypot(p.station - floor, armpitRoundMm)) /
            2,
          Math.atan2(p.v, p.u),
        ];
      },
    );
    return buildHumanPortLoopFromOutline(
      outline,
      columns,
      armscyeMarginMm,
      armpit.v,
      side,
    );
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
    const layerMm: number = PARAMS.sampling.layerMm;
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [first, rail, first + 2 * layerMm, first + 4 * layerMm],
    );
    if (loft.chain === null)
      throw new Error("the breast's first stations do not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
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
      AutoMovieCoreNaturalSpline.periodic([
        ...PARAMS.legacyPorts.breastChestMm,
      ]);
    const railAt: (t: number) => number[] = humanCalibratedSection(
      AutoMovieCoreLoftPoint.sampler(chain, rail),
    );
    const columns: number = PARAMS.bands.shoulderColumns;
    const ring: number[][] = Array.from(
      { length: 4 * columns },
      (_: unknown, j: number): number[] => {
        const p: number[] = railAt((2 * Math.PI * j) / (4 * columns));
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
    const chart: (p: readonly number[]) => IHumanTrunkChartPoint =
      trunkChart(placed);
    const seen: IHumanTrunkChartPoint[] = ring.map(chart);
    const radius: number =
      seen.reduce(
        (sum: number, p: IHumanTrunkChartPoint): number =>
          sum + Math.hypot(p.u, p.v),
        0,
      ) / seen.length;
    return buildHumanPortLoopFromOutline(
      seen.map((p: IHumanTrunkChartPoint): [number, number] => [
        p.station,
        side * Math.atan2(p.v, p.u),
      ]),
      columns,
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
      AutoMovieCoreNaturalSpline.periodic(
        NOSE_RAILS_MM.map((rail: number): number => first + rail),
      );
    const far: number = first + Math.max(...NOSE_RAILS_MM);
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      { ...family, tips: undefined, reliefs: undefined },
      [first, (first + far) / 2, far, far + PARAMS.sampling.layerMm],
    );
    if (loft.chain === null)
      throw new Error("the nose's first stations do not loft");
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const chart: (p: readonly number[]) => IHumanTrunkChartPoint =
      trunkChart(placed);
    const columns: number = PARAMS.bands.noseColumns;
    const ring: IHumanTrunkChartPoint[] = Array.from(
      { length: 4 * columns },
      (_: unknown, j: number): IHumanTrunkChartPoint => {
        const psi: number = (2 * Math.PI * j) / (4 * columns);
        return chart(
          humanCalibratedValue(
            AutoMovieCoreLoftPoint.point(chain, along(psi), psi),
          ),
        );
      },
    );
    const radius: number =
      ring.reduce(
        (sum: number, p: IHumanTrunkChartPoint): number =>
          sum + Math.hypot(p.u, p.v),
        0,
      ) / ring.length;
    const {
      noseMarginMm,
      noseSubnasalMm,
    }: IHumanBodyConstructionParams["legacyPorts"] = PARAMS.legacyPorts;
    return buildHumanPortLoopFromOutline(
      ring.map((p: IHumanTrunkChartPoint): [number, number] => [
        p.station,
        Math.atan2(p.v, p.u),
      ]),
      columns,
      (clock: number): number =>
        noseMarginMm + noseSubnasalMm * AutoMovieCoreMath.pow(Math.max(0, -Math.cos(clock)), 6),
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
}
