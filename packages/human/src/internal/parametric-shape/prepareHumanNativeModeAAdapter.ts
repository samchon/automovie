import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { AutoMovieHumanF1Centres } from "../../generation/f1/AutoMovieHumanF1Centres";
import { AutoMovieHumanF1Placement } from "../../generation/f1/AutoMovieHumanF1Placement";
import type { AutoMovieHumanNativeScaleProfile } from "../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import type { AutoMovieHumanPathRuns } from "../../generation/body/surface/AutoMovieHumanPathRuns";
import { HUMAN_F1_ARM_END_MM } from "../arm/f1-arm-end/HUMAN_F1_ARM_END_MM";
import { HUMAN_F1_NATIVE_CALIBRATION_ARM } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_ARM";
import { HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES";
import { HUMAN_F1_NATIVE_CALIBRATION_LEG } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_LEG";
import { HUMAN_F1_NATIVE_CALIBRATION_RAIL } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_RAIL";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import { humanF1NativeCalibrationRatio } from "../calibration/f1-native-calibration/humanF1NativeCalibrationRatio";
import { humanF1NativeCalibrationTranslated } from "../calibration/f1-native-calibration/humanF1NativeCalibrationTranslated";
import { humanF1SegmentLengthsAxes } from "../calibration/f1-segment-lengths/humanF1SegmentLengthsAxes";
import { humanNativeControlLawRoot } from "../calibration/native-control-law/humanNativeControlLawRoot";
import { humanConicLoftAxis } from "../conic/conic-loft/humanConicLoftAxis";
import { HUMAN_F1_EYE_PARAMS } from "../head/HUMAN_F1_EYE_PARAMS";
import type { IHumanEyeConstructionParams } from "../head/eye-construction/IHumanEyeConstructionParams";
import { readHumanEyeChamberLandmarks } from "../head/eye-construction/readHumanEyeChamberLandmarks";
import { humanPathRunsIdentity } from "../kinematics/path-runs/humanPathRunsIdentity";
import { humanPathRunsJoints } from "../kinematics/path-runs/humanPathRunsJoints";
import { humanSegmentFrameToLocal } from "../kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanSegmentFrameUnit } from "../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanF1NativePathCreate } from "../native-body/f1-native-path/humanF1NativePathCreate";
import { humanF1NativePathTrunk } from "../native-body/f1-native-path/humanF1NativePathTrunk";
import { humanF1PlacementFrame } from "../native-body/f1-placement/humanF1PlacementFrame";
import { buildHumanWallScaleProfile } from "../native-body/native-scaling/buildHumanWallScaleProfile";
import { computeHumanEyeChamberShift } from "../native-body/native-scaling/computeHumanEyeChamberShift";
import { reflectHumanViewAxis } from "../native-body/native-scaling/reflectHumanViewAxis";
import { stretchHumanFootDirection } from "../native-body/segment-lengths/stretchHumanFootDirection";
import { HUMAN_F1_ROOT_RAILS_ARM } from "../shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_ARM";
import { humanNativeScaleProfileConstant } from "../shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import { humanNativeScaleProfileCreate } from "../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { humanNativeScaleProfileHandoff } from "../shape-curves/native-scale-profile/humanNativeScaleProfileHandoff";
import { humanPeriodicRailRangeOf } from "../shape-curves/periodic-rail-range/humanPeriodicRailRangeOf";
import { humanF1TrunkLengthMap } from "../trunk/f1-trunk-length/humanF1TrunkLengthMap";
import { humanF1TrunkLengthPreimage } from "../trunk/f1-trunk-length/humanF1TrunkLengthPreimage";
import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanModeAOwnerUpdate } from "./IHumanModeAOwnerUpdate";
import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";
import type { IHumanModeAUpdate } from "./IHumanModeAUpdate";
import type { IHumanNativeModeAAdaptResult } from "./IHumanNativeModeAAdaptResult";
import type { IHumanNativeModeAAdapter } from "./IHumanNativeModeAAdapter";
import type { IHumanNativeModeAConfig } from "./IHumanNativeModeAConfig";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";
import { extractHumanNativeSkeleton } from "./extractHumanNativeSkeleton";

/** Analytic search bracket pad in millimetres around family knots/tips. */
const SEARCH_DOMAIN_PAD_MM: number = 2;

/**
 * Prepare a closed-form adapter mapping `IAutoMovieHumanF1NativeLaw.IFields`
 * into Mode-A wall owner updates and eye-chamber-synchronized skeleton rest
 * frames (#5154).
 *
 * Mathematical basis (`Derived`, matching `buildHumanF1Native.ts` and
 * `buildHumanF1NativeRoots.ts` call for call without generating conic source
 * laws or lofting B-rep geometry):
 * - Trunk wall: `humanF1NativePathTrunk` + shoulder-pinned `buildHumanWallScaleProfile`.
 * - Arm & `.mirror`: held shoulder turn `humanF1NativePathCreate` + root-to-limb
 *   `humanNativeScaleProfileHandoff` over upperArm/elbow/forearm/wrist sites.
 * - Leg & `.mirror`: pelvis-translated proximal skin root handed off to
 *   `humanF1NativePathCreate` via `humanNativeControlLawRoot` + root-to-limb
 *   `humanNativeScaleProfileHandoff` over knee/calf/ankle/foot sites.
 * - Hand & `.mirror`: `humanF1NativePathCreate` + wrist-to-hand scale profile.
 * - Digits & `.mirror`: `humanF1NativePathCreate` + finger/toe caliper scale,
 *   carrying toes with the foot sole-plane stretch (`stretchHumanFootDirection`).
 * - Eye frame: posterior-bound cranial-wall orbital chamber shift
 *   (`readHumanEyeChamberLandmarks` + `computeHumanEyeChamberShift`) so
 *   `leftEye`, `rightEye`, and the `head` OC-C2 pivot track `wall.headSkin`.
 *
 * At `fields === zero` (equal skeletal lengths, hip breadth, and calipers),
 * every owner returns its exact reference axis and constant unity scale so
 * Mode A copies master positions bit-identically with zero work.
 */
export function prepareHumanNativeModeAAdapter(
  config: IHumanNativeModeAConfig,
): IHumanNativeModeAAdapter {
  const { original, zero }: IHumanNativeModeAConfig = config;
  const eyeParams: IHumanEyeConstructionParams =
    config.eyeParams ?? HUMAN_F1_EYE_PARAMS;
  const wallSites: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["wall"],
    number,
  ])[] = config.calibration?.wall ?? HUMAN_F1_NATIVE_CALIBRATION_WALL;
  const armSites: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["arm"],
    number,
  ])[] = config.calibration?.arm ?? HUMAN_F1_NATIVE_CALIBRATION_ARM;
  const armEndMm: number = config.calibration?.armEndMm ?? HUMAN_F1_ARM_END_MM;
  const armRootRails: readonly number[] =
    config.calibration?.armRootRails ?? HUMAN_F1_ROOT_RAILS_ARM;
  const legSites: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["leg"],
    number,
  ])[] = config.calibration?.leg ?? HUMAN_F1_NATIVE_CALIBRATION_LEG;
  const legRootRailMm: number =
    config.calibration?.legRootRailMm ?? HUMAN_F1_NATIVE_CALIBRATION_RAIL.leg;
  const extremitiesSites: Readonly<Record<"hand" | "foot", number>> =
    config.calibration?.extremities ?? HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES;
  const footAxes: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
    config.calibration?.footAxes ?? humanF1SegmentLengthsAxes().foot;

  const extractSkeletonFn: (
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ) => IHumanNativeSkeletonRest =
    config.extractSkeleton ??
    ((fields: IAutoMovieHumanF1NativeLaw.IFields): IHumanNativeSkeletonRest =>
      extractHumanNativeSkeleton(fields));

  const reposeFamilyFn: (
    prior: IAutoMovieHumanConicLoft.IFamily,
    frames: IAutoMovieHumanF1Placement.IFrames,
    fields: IAutoMovieHumanF1NativeLaw.IFields,
    chain: readonly IAutoMovieHumanSegmentJoint[],
  ) => IAutoMovieHumanConicLoft.IFamily =
    config.reposeFamily ??
    ((
      prior: IAutoMovieHumanConicLoft.IFamily,
      frames: IAutoMovieHumanF1Placement.IFrames,
      fields: IAutoMovieHumanF1NativeLaw.IFields,
      chain: readonly IAutoMovieHumanSegmentJoint[],
    ): IAutoMovieHumanConicLoft.IFamily =>
      AutoMovieHumanF1Placement.repose(
        prior,
        frames,
        (name: string): AutoMovieVector3Tuple =>
          AutoMovieHumanF1Centres.local(name, fields.lengths, chain),
      ).family);

  const servedFilter: ReadonlySet<string> | null =
    config.servedOwners !== undefined ? new Set(config.servedOwners) : null;
  function isServed(ownerName: string): boolean {
    return servedFilter === null || servedFilter.has(ownerName);
  }

  // Precompute reference axes and analytic search brackets once per master.
  const referenceAxes: Map<string, IAutoMovieViewAxis.IAxis> = new Map();
  const ownerSpecs: Map<string, IHumanModeAOwnerSpec> = new Map();
  const ownerNames: string[] = [];

  function registerOwner(
    ownerName: string,
    axis: IAutoMovieViewAxis.IAxis,
    family: IAutoMovieHumanConicLoft.IFamily,
  ): void {
    referenceAxes.set(ownerName, axis);
    if (!isServed(ownerName)) return;
    const explicitDomain: IHumanModeAStationDomain | undefined =
      config.domains?.get(ownerName);
    const exclusions = config.exclusions?.get(ownerName);
    const searchDomain: IHumanModeAStationDomain = familySearchDomain(family);
    ownerSpecs.set(ownerName, {
      reference: axis,
      ...(explicitDomain === undefined ? { searchDomain } : { domain: explicitDomain }),
      ...(exclusions === undefined ? {} : { exclusions }),
    });
    ownerNames.push(ownerName);
  }

  const trunkPrior: IAutoMovieHumanConicLoft.IFamily = original.body.trunk;
  const trunkRefAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(trunkPrior);
  registerOwner(trunkPrior.name, trunkRefAxis, trunkPrior);

  const armPrior: IAutoMovieHumanConicLoft.IFamily = original.body.arm;
  const armRefAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(armPrior);
  const armMirrorName: string = armPrior.name + ".mirror";
  const armMirrorRefAxis: IAutoMovieViewAxis.IAxis =
    reflectHumanViewAxis(armRefAxis);
  registerOwner(armPrior.name, armRefAxis, armPrior);
  registerOwner(armMirrorName, armMirrorRefAxis, armPrior);

  const handPrior: IAutoMovieHumanConicLoft.IFamily = original.body.hand;
  const handRefAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(handPrior);
  const handMirrorName: string = handPrior.name + ".mirror";
  const handMirrorRefAxis: IAutoMovieViewAxis.IAxis =
    reflectHumanViewAxis(handRefAxis);
  registerOwner(handPrior.name, handRefAxis, handPrior);
  registerOwner(handMirrorName, handMirrorRefAxis, handPrior);

  const legPrior: IAutoMovieHumanConicLoft.IFamily = original.body.leg;
  const legRefAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(legPrior);
  const legMirrorName: string = legPrior.name + ".mirror";
  const legMirrorRefAxis: IAutoMovieViewAxis.IAxis =
    reflectHumanViewAxis(legRefAxis);
  registerOwner(legPrior.name, legRefAxis, legPrior);
  registerOwner(legMirrorName, legMirrorRefAxis, legPrior);

  interface IDigitSpec {
    readonly digit: IAutoMovieHumanF1.IDigit;
    readonly name: string;
    readonly mirrorName: string;
    readonly refAxis: IAutoMovieViewAxis.IAxis;
    readonly mirrorRefAxis: IAutoMovieViewAxis.IAxis;
    readonly servePrimary: boolean;
    readonly serveMirror: boolean;
  }
  const digitSpecs: IDigitSpec[] = [];
  for (const digit of original.digits) {
    const prior: IAutoMovieHumanConicLoft.IFamily = digit.family;
    const refAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(prior);
    const mirrorName: string = prior.name + ".mirror";
    const mirrorRefAxis: IAutoMovieViewAxis.IAxis = reflectHumanViewAxis(refAxis);
    registerOwner(prior.name, refAxis, prior);
    registerOwner(mirrorName, mirrorRefAxis, prior);
    digitSpecs.push({
      digit,
      name: prior.name,
      mirrorName,
      refAxis,
      mirrorRefAxis,
      servePrimary: isServed(prior.name),
      serveMirror: isServed(mirrorName),
    });
  }

  // Precompute trunk wall geometry constants matching buildHumanF1Native.ts.
  const trunkRefFrame: IAutoMovieLoftSectionFrame = trunkRefAxis.at(0);
  const trunkRefTangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieCoreSolidVector.cross(trunkRefFrame.v, trunkRefFrame.u),
  );
  const originalPelvisOrigin: AutoMovieVector3Tuple = humanF1PlacementFrame(
    "pelvis",
    original.frames,
  ).origin;
  const originalHumerusOrigin: AutoMovieVector3Tuple = humanF1PlacementFrame(
    "humerus",
    original.frames,
  ).origin;
  const originalShoulderZ: number = originalHumerusOrigin[2];
  const shoulderStation: number = AutoMovieCoreSolidVector.dot(
    AutoMovieCoreSolidVector.sub(originalHumerusOrigin, trunkRefFrame.origin),
    trunkRefTangent,
  );

  // Precompute arm hold window and root rails matching buildHumanF1NativeRoots.ts.
  const armFirst: number =
    armPrior.knots.length > 1 ? armPrior.knots[1]! : armPrior.knots[0]!;
  const armRailRange: readonly [number, number] =
    humanPeriodicRailRangeOf(armRootRails);
  const armMaximumRail: number = armFirst + armRailRange[1];
  const armHold: { readonly station: number; readonly window: number } | undefined =
    // Only a shoulder turn preceding the elbow belongs to the held root.
    // A humerus-to-wrist chain has just the elbow, which moves with length.
    armPrior.centres.length >= 4 && armPrior.halves.length > 0
      ? ((): { readonly station: number; readonly window: number } => {
          const ends: number[] = humanPathRunsJoints(
            armPrior.centres,
            armPrior.halves,
          );
          const half: number = armPrior.halves[0]!;
          return { station: ends[1]! + half + half / 10, window: half / 10 };
        })()
      : undefined;

  const legMaximumRail: number = legPrior.knots[0]! + legRootRailMm;
  const wristSiteStation: number = armSites[armSites.length - 1]![1];

  const serveTrunk: boolean = isServed(trunkPrior.name);
  const serveArm: boolean = isServed(armPrior.name);
  const serveArmMirror: boolean = isServed(armMirrorName);
  const serveHand: boolean = isServed(handPrior.name);
  const serveHandMirror: boolean = isServed(handMirrorName);
  const serveLeg: boolean = isServed(legPrior.name);
  const serveLegMirror: boolean = isServed(legMirrorName);

  // Pre-build cached neutral identity result for zero-allocation neutral frames.
  const unityScale: AutoMovieHumanNativeScaleProfile.IScale =
    humanNativeScaleProfileConstant([1, 1]);
  const neutralOwnersMap: Map<string, IHumanModeAOwnerUpdate> = new Map();
  for (const ownerName of ownerNames) {
    neutralOwnersMap.set(ownerName, {
      axis: referenceAxes.get(ownerName)!,
      scale: unityScale,
    });
  }
  const neutralModeA: IHumanModeAUpdate = { owners: neutralOwnersMap };
  const zeroPhalangeKeys: readonly string[] = Object.keys(
    zero.lengths.phalanges,
  );
  const neutralSkeleton: IHumanNativeSkeletonRest = extractSkeletonFn(zero);
  const neutralResult: IHumanNativeModeAAdaptResult = {
    modeA: neutralModeA,
    chain: neutralSkeleton.chain,
    frames: original.frames,
    identity: true,
    skeletonIdentity: true,
  };

  function adapt(
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ): IHumanNativeModeAAdaptResult {
    validatePositiveNativeFields(fields);

    const skeletonSame: boolean = sameSkeletonFields(
      fields,
      zero,
      zeroPhalangeKeys,
    );
    const wallSame: boolean = sameWallFields(fields.wall, zero.wall);
    const armSame: boolean =
      sameSizePair(fields.roots.arm, zero.roots.arm) &&
      sameArmFields(fields.arm, zero.arm);
    const handSame: boolean =
      sameSizePair(fields.arm.wrist, zero.arm.wrist) &&
      sameSizePair(fields.extremities.hand, zero.extremities.hand);
    const legSame: boolean =
      sameSizePair(fields.roots.leg, zero.roots.leg) &&
      sameLegFields(fields.leg, zero.leg) &&
      sameSizePair(fields.extremities.foot, zero.extremities.foot);
    const fingerSame: boolean = sameSizePair(
      fields.extremities.finger,
      zero.extremities.finger,
    );
    const toeSame: boolean =
      sameSizePair(fields.extremities.toe, zero.extremities.toe) &&
      fields.lengths.footLength === zero.lengths.footLength &&
      fields.lengths.footBreadth === zero.lengths.footBreadth;

    if (
      skeletonSame &&
      wallSame &&
      armSame &&
      handSame &&
      legSame &&
      fingerSame &&
      toeSame
    ) {
      return neutralResult;
    }

    const extracted: IHumanNativeSkeletonRest = skeletonSame
      ? { chain: neutralSkeleton.chain, frames: original.frames }
      : extractSkeletonFn(fields);
    const boneFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> =
      extracted.frames;
    const chain: readonly IAutoMovieHumanSegmentJoint[] = extracted.chain;

    const placedTrunk: IAutoMovieHumanConicLoft.IFamily = skeletonSame
      ? trunkPrior
      : reposeFamilyFn(trunkPrior, boneFrames, fields, chain);
    const trunkAxis: IAutoMovieViewAxis.IAxis = skeletonSame
      ? trunkRefAxis
      : humanF1NativePathTrunk(placedTrunk, boneFrames);

    const shoulderRatio: number = skeletonSame
      ? 1
      : humanF1PlacementFrame("humerus", boneFrames).origin[2] /
        originalShoulderZ;
    const trunkScale: (station: number) => AutoMovieVector2Tuple =
      wallSame && shoulderRatio === 1
        ? unityScale
        : buildHumanWallScaleProfile(
            wallSites.map(
              ([name, station]): readonly [number, AutoMovieVector2Tuple] => [
                station,
                humanF1NativeCalibrationRatio(
                  fields.wall[name],
                  zero.wall[name],
                ),
              ],
            ),
            shoulderStation,
            shoulderRatio,
          );

    // Cranial-wall coupled eye chamber shift (`buildHumanF1Native.ts:709-730`).
    let frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> = boneFrames;
    let eyeShifted: boolean = false;
    if ((!wallSame || shoulderRatio !== 1) && boneFrames.has("eye") && boneFrames.has("head")) {
      const rootMove: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
        humanF1PlacementFrame("pelvis", boneFrames).origin,
        originalPelvisOrigin,
      );
      const unmoved: boolean =
        rootMove[0] === 0 && rootMove[1] === 0 && rootMove[2] === 0;
      const crown: AutoMovieVector3Tuple = placedTrunk.centres[1]! as AutoMovieVector3Tuple;
      const trunkMap: AutoMovieHumanPathRuns.IMap = skeletonSame
        ? humanPathRunsIdentity
        : humanF1TrunkLengthMap(boneFrames, crown);
      const skinPoint = (
        point: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple => {
        const station: number = AutoMovieCoreSolidVector.dot(
          AutoMovieCoreSolidVector.sub(point, trunkRefFrame.origin),
          trunkRefTangent,
        );
        const frame: IAutoMovieLoftSectionFrame = trunkRefAxis.at(station);
        const [a, b]: AutoMovieVector2Tuple = trunkScale(station);
        const local: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
          point,
          frame.origin,
        );
        return AutoMovieCoreSolidVector.add(
          point,
          AutoMovieCoreSolidVector.add(
            AutoMovieCoreSolidVector.scale(
              frame.u,
              (a - 1) * AutoMovieCoreSolidVector.dot(local, frame.u),
            ),
            AutoMovieCoreSolidVector.scale(
              frame.v,
              (b - 1) * AutoMovieCoreSolidVector.dot(local, frame.v),
            ),
          ),
        );
      };
      const personSkinPoint = (
        point: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple => {
        if (trunkMap === humanPathRunsIdentity && unmoved)
          return skinPoint(point);
        const origin: AutoMovieVector3Tuple = trunkAxis.at(0).origin;
        const along: AutoMovieVector3Tuple = humanSegmentFrameUnit(
          AutoMovieCoreSolidVector.sub(trunkAxis.at(1).origin, origin),
        );
        const station: number = humanF1TrunkLengthPreimage(
          trunkMap,
          AutoMovieCoreSolidVector.dot(
            AutoMovieCoreSolidVector.sub(point, origin),
            along,
          ),
        );
        const frame: IAutoMovieLoftSectionFrame = trunkAxis.at(station);
        const [a, b]: AutoMovieVector2Tuple = trunkScale(station);
        const local: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
          point,
          frame.origin,
        );
        return AutoMovieCoreSolidVector.add(
          point,
          AutoMovieCoreSolidVector.add(
            AutoMovieCoreSolidVector.scale(
              frame.u,
              (a - 1) * AutoMovieCoreSolidVector.dot(local, frame.u),
            ),
            AutoMovieCoreSolidVector.scale(
              frame.v,
              (b - 1) * AutoMovieCoreSolidVector.dot(local, frame.v),
            ),
          ),
        );
      };
      const [apex, lens]: readonly [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ] = readHumanEyeChamberLandmarks({ frames: boneFrames }, eyeParams);
      const headForward: AutoMovieVector3Tuple = humanF1PlacementFrame(
        "head",
        boneFrames,
      ).axes[0];
      const eyeShift: AutoMovieVector3Tuple = computeHumanEyeChamberShift(
        apex,
        lens,
        personSkinPoint,
        headForward,
      );
      if (eyeShift[0] !== 0 || eyeShift[1] !== 0 || eyeShift[2] !== 0) {
        const eye: IAutoMovieHumanSegmentFrame = humanF1PlacementFrame(
          "eye",
          boneFrames,
        );
        const shiftedFrames: Map<string, IAutoMovieHumanSegmentFrame> = new Map(
          boneFrames,
        );
        shiftedFrames.set("eye", {
          ...eye,
          origin: AutoMovieCoreSolidVector.add(eye.origin, eyeShift),
        });
        frames = shiftedFrames;
        eyeShifted = true;
      }
    }

    const owners: Map<string, IHumanModeAOwnerUpdate> = new Map();

    if (serveTrunk) {
      owners.set(trunkPrior.name, { axis: trunkAxis, scale: trunkScale });
    }

    if (serveArm || serveArmMirror) {
      const armAxis: IAutoMovieViewAxis.IAxis = skeletonSame
        ? armRefAxis
        : humanF1NativePathCreate(
            armPrior,
            reposeFamilyFn(armPrior, boneFrames, fields, chain),
            armHold,
          );
      const armScale: AutoMovieHumanNativeScaleProfile.IScale = armSame
        ? unityScale
        : ((): AutoMovieHumanNativeScaleProfile.IScale => {
            const rootRatio: AutoMovieVector2Tuple =
              humanF1NativeCalibrationRatio(fields.roots.arm, zero.roots.arm);
            const ownArm: AutoMovieHumanNativeScaleProfile.IScale =
              humanNativeScaleProfileCreate(
                armSites.map(
                  ([key, station]): readonly [number, AutoMovieVector2Tuple] => [
                    key === "wrist" ? armEndMm : station,
                    humanF1NativeCalibrationRatio(
                      fields.arm[key],
                      zero.arm[key],
                    ),
                  ],
                ),
              );
            const release: number =
              armMaximumRail +
              Math.sqrt(fields.roots.arm.depth * fields.roots.arm.breadth) / 2;
            return humanNativeScaleProfileHandoff(
              humanNativeScaleProfileConstant(rootRatio),
              ownArm,
              armMaximumRail,
              release,
            );
          })();
      if (serveArm) owners.set(armPrior.name, { axis: armAxis, scale: armScale });
      if (serveArmMirror) {
        owners.set(armMirrorName, {
          axis: skeletonSame ? armMirrorRefAxis : reflectHumanViewAxis(armAxis),
          scale: armScale,
        });
      }
    }

    if (serveHand || serveHandMirror) {
      const handAxis: IAutoMovieViewAxis.IAxis = skeletonSame
        ? handRefAxis
        : humanF1NativePathCreate(
            handPrior,
            reposeFamilyFn(handPrior, boneFrames, fields, chain),
          );
      const handScale: AutoMovieHumanNativeScaleProfile.IScale = handSame
        ? unityScale
        : humanNativeScaleProfileCreate([
            [
              wristSiteStation,
              humanF1NativeCalibrationRatio(fields.arm.wrist, zero.arm.wrist),
            ],
            [
              extremitiesSites.hand,
              humanF1NativeCalibrationRatio(
                fields.extremities.hand,
                zero.extremities.hand,
              ),
            ],
          ]);
      if (serveHand)
        owners.set(handPrior.name, { axis: handAxis, scale: handScale });
      if (serveHandMirror) {
        owners.set(handMirrorName, {
          axis: skeletonSame
            ? handMirrorRefAxis
            : reflectHumanViewAxis(handAxis),
          scale: handScale,
        });
      }
    }

    if (serveLeg || serveLegMirror) {
      const legRelease: number =
        legMaximumRail +
        Math.sqrt(fields.roots.leg.depth * fields.roots.leg.breadth) / 2;
      const legAxis: IAutoMovieViewAxis.IAxis = skeletonSame
        ? legRefAxis
        : ((): IAutoMovieViewAxis.IAxis => {
            const placedLeg: IAutoMovieHumanConicLoft.IFamily = reposeFamilyFn(
              legPrior,
              boneFrames,
              fields,
              chain,
            );
            const boneAxis: IAutoMovieViewAxis.IAxis = humanF1NativePathCreate(
              legPrior,
              placedLeg,
              {
                station: (legMaximumRail + legRelease) / 2,
                window: (legRelease - legMaximumRail) / 2,
              },
            );
            const rootMove: AutoMovieVector3Tuple =
              AutoMovieCoreSolidVector.sub(
                humanF1PlacementFrame("pelvis", boneFrames).origin,
                originalPelvisOrigin,
              );
            const skinAxis: IAutoMovieViewAxis.IAxis =
              humanF1NativeCalibrationTranslated(legRefAxis, rootMove);
            return humanNativeControlLawRoot(
              skinAxis,
              boneAxis,
              legMaximumRail,
              legRelease,
            );
          })();
      const legScale: AutoMovieHumanNativeScaleProfile.IScale = legSame
        ? unityScale
        : ((): AutoMovieHumanNativeScaleProfile.IScale => {
            const rootRatio: AutoMovieVector2Tuple =
              humanF1NativeCalibrationRatio(fields.roots.leg, zero.roots.leg);
            const ownLeg: AutoMovieHumanNativeScaleProfile.IScale =
              humanNativeScaleProfileCreate([
                ...legSites.map(
                  ([key, station]): readonly [number, AutoMovieVector2Tuple] => [
                    station,
                    humanF1NativeCalibrationRatio(
                      fields.leg[key],
                      zero.leg[key],
                    ),
                  ],
                ),
                [
                  extremitiesSites.foot,
                  humanF1NativeCalibrationRatio(
                    fields.extremities.foot,
                    zero.extremities.foot,
                  ),
                ],
              ]);
            return humanNativeScaleProfileHandoff(
              humanNativeScaleProfileConstant(rootRatio),
              ownLeg,
              legMaximumRail,
              legRelease,
            );
          })();
      if (serveLeg) owners.set(legPrior.name, { axis: legAxis, scale: legScale });
      if (serveLegMirror) {
        owners.set(legMirrorName, {
          axis: skeletonSame ? legMirrorRefAxis : reflectHumanViewAxis(legAxis),
          scale: legScale,
        });
      }
    }

    const fingerScale: AutoMovieHumanNativeScaleProfile.IScale = fingerSame
      ? unityScale
      : humanNativeScaleProfileConstant(
          humanF1NativeCalibrationRatio(
            fields.extremities.finger,
            zero.extremities.finger,
          ),
        );
    const toeBaseRatio: AutoMovieVector2Tuple = humanF1NativeCalibrationRatio(
      fields.extremities.toe,
      zero.extremities.toe,
    );
    const footFrame: IAutoMovieHumanSegmentFrame | undefined =
      boneFrames.get("foot");

    for (const spec of digitSpecs) {
      if (!spec.servePrimary && !spec.serveMirror) continue;
      const prior: IAutoMovieHumanConicLoft.IFamily = spec.digit.family;
      const placedDigit: IAutoMovieHumanConicLoft.IFamily = skeletonSame
        ? prior
        : reposeFamilyFn(prior, boneFrames, fields, chain);
      const digitAxis: IAutoMovieViewAxis.IAxis = skeletonSame
        ? spec.refAxis
        : humanF1NativePathCreate(prior, placedDigit);
      let digitScale: AutoMovieHumanNativeScaleProfile.IScale;
      if (spec.digit.limb === "arm") {
        digitScale = fingerScale;
      } else if (toeSame) {
        digitScale = unityScale;
      } else if (footFrame === undefined) {
        digitScale = humanNativeScaleProfileConstant(toeBaseRatio);
      } else {
        const station: number =
          placedDigit.knots.length > 1
            ? placedDigit.knots[1]!
            : placedDigit.knots[0]!;
        const section: IAutoMovieLoftSectionFrame = (
          skeletonSame ? spec.refAxis : humanConicLoftAxis(placedDigit)
        ).at(station);
        const carried = (direction: AutoMovieVector3Tuple): number =>
          stretchHumanFootDirection(
            fields.lengths,
            zero.lengths,
            footAxes,
            humanSegmentFrameToLocal(
              footFrame,
              AutoMovieCoreSolidVector.add(footFrame.origin, direction),
            ),
          );
        digitScale = humanNativeScaleProfileConstant([
          toeBaseRatio[0] * carried(section.u),
          toeBaseRatio[1] * carried(section.v),
        ]);
      }
      if (spec.servePrimary)
        owners.set(spec.name, { axis: digitAxis, scale: digitScale });
      if (spec.serveMirror) {
        owners.set(spec.mirrorName, {
          axis: skeletonSame
            ? spec.mirrorRefAxis
            : reflectHumanViewAxis(digitAxis),
          scale: digitScale,
        });
      }
    }

    const skeletonIdentity: boolean = skeletonSame && !eyeShifted;
    return {
      modeA: { owners },
      chain,
      frames,
      identity: false,
      skeletonIdentity,
    };
  }

  return {
    zero,
    ownerNames,
    ownerSpecs,
    adapt,
  };
}

function familySearchDomain(
  family: IAutoMovieHumanConicLoft.IFamily,
): IHumanModeAStationDomain {
  let minimum: number = family.knots[0]!;
  let maximum: number = family.knots[family.knots.length - 1]!;
  if (family.tips !== undefined) {
    const startTip: IAutoMovieHumanConicLoft.ITip | null | undefined =
      family.tips[0];
    const endTip: IAutoMovieHumanConicLoft.ITip | null | undefined =
      family.tips[1];
    if (startTip !== null && startTip !== undefined)
      minimum = Math.min(minimum, startTip.tip);
    if (endTip !== null && endTip !== undefined)
      maximum = Math.max(maximum, endTip.tip);
  }
  return {
    minimum: minimum - SEARCH_DOMAIN_PAD_MM,
    maximum: maximum + SEARCH_DOMAIN_PAD_MM,
  };
}

function checkPositiveSize(
  value: IAutoMovieHumanF1NativeLaw.ISize,
  label: string,
): void {
  if (!(value.depth > 0 && value.breadth > 0))
    throw new Error("positive native calipers required at " + label);
}

function validatePositiveNativeFields(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
): void {
  checkPositiveSize(fields.wall.hipSkin, "wall.hipSkin");
  checkPositiveSize(fields.wall.omphalionWall, "wall.omphalionWall");
  checkPositiveSize(fields.wall.underbustWall, "wall.underbustWall");
  checkPositiveSize(fields.wall.bustWall, "wall.bustWall");
  checkPositiveSize(fields.wall.neckSkin, "wall.neckSkin");
  checkPositiveSize(fields.wall.headSkin, "wall.headSkin");
  checkPositiveSize(fields.roots.arm, "roots.arm");
  checkPositiveSize(fields.roots.leg, "roots.leg");
  checkPositiveSize(fields.roots.breast, "roots.breast");
  checkPositiveSize(fields.roots.nose, "roots.nose");
  checkPositiveSize(fields.arm.upperArm, "arm.upperArm");
  checkPositiveSize(fields.arm.elbow, "arm.elbow");
  checkPositiveSize(fields.arm.forearm, "arm.forearm");
  checkPositiveSize(fields.arm.wrist, "arm.wrist");
  checkPositiveSize(fields.leg.knee, "leg.knee");
  checkPositiveSize(fields.leg.calf, "leg.calf");
  checkPositiveSize(fields.leg.ankle, "leg.ankle");
  checkPositiveSize(fields.extremities.hand, "extremities.hand");
  checkPositiveSize(fields.extremities.foot, "extremities.foot");
  checkPositiveSize(fields.extremities.finger, "extremities.finger");
  checkPositiveSize(fields.extremities.toe, "extremities.toe");
  if (!(fields.breastProjection > 0))
    throw new Error("breastProjection must be positive");
  if (!(fields.hipJointCentreBreadth > 0))
    throw new Error("hipJointCentreBreadth must be positive");
}

function sameSizePair(
  a: IAutoMovieHumanF1NativeLaw.ISize,
  b: IAutoMovieHumanF1NativeLaw.ISize,
): boolean {
  return a.depth === b.depth && a.breadth === b.breadth;
}

function sameWallFields(
  a: IAutoMovieHumanF1NativeLaw.IFields["wall"],
  b: IAutoMovieHumanF1NativeLaw.IFields["wall"],
): boolean {
  return (
    sameSizePair(a.hipSkin, b.hipSkin) &&
    sameSizePair(a.omphalionWall, b.omphalionWall) &&
    sameSizePair(a.underbustWall, b.underbustWall) &&
    sameSizePair(a.bustWall, b.bustWall) &&
    sameSizePair(a.neckSkin, b.neckSkin) &&
    sameSizePair(a.headSkin, b.headSkin)
  );
}

function sameArmFields(
  a: IAutoMovieHumanF1NativeLaw.IFields["arm"],
  b: IAutoMovieHumanF1NativeLaw.IFields["arm"],
): boolean {
  return (
    sameSizePair(a.upperArm, b.upperArm) &&
    sameSizePair(a.elbow, b.elbow) &&
    sameSizePair(a.forearm, b.forearm) &&
    sameSizePair(a.wrist, b.wrist)
  );
}

function sameLegFields(
  a: IAutoMovieHumanF1NativeLaw.IFields["leg"],
  b: IAutoMovieHumanF1NativeLaw.IFields["leg"],
): boolean {
  return (
    sameSizePair(a.knee, b.knee) &&
    sameSizePair(a.calf, b.calf) &&
    sameSizePair(a.ankle, b.ankle)
  );
}

function sameSkeletonFields(
  a: IAutoMovieHumanF1NativeLaw.IFields,
  b: IAutoMovieHumanF1NativeLaw.IFields,
  zeroPhalangeKeys: readonly string[],
): boolean {
  if (a.hipJointCentreBreadth !== b.hipJointCentreBreadth) return false;
  const la: IAutoMovieHumanF1SegmentLengths.IFields = a.lengths;
  const lb: IAutoMovieHumanF1SegmentLengths.IFields = b.lengths;
  if (
    la.upperArm !== lb.upperArm ||
    la.forearm !== lb.forearm ||
    la.thigh !== lb.thigh ||
    la.shank !== lb.shank ||
    la.pelvisToThorax !== lb.pelvisToThorax ||
    la.thoraxToHead !== lb.thoraxToHead ||
    la.headHeight !== lb.headHeight ||
    la.handLength !== lb.handLength ||
    la.handBreadth !== lb.handBreadth ||
    la.footLength !== lb.footLength ||
    la.footBreadth !== lb.footBreadth
  ) {
    return false;
  }
  if (la.phalanges === lb.phalanges) return true;
  let countA: number = 0;
  for (const key in la.phalanges) {
    if (Object.prototype.hasOwnProperty.call(la.phalanges, key)) countA += 1;
  }
  if (countA !== zeroPhalangeKeys.length) return false;
  for (let i: number = 0; i < zeroPhalangeKeys.length; ++i) {
    const key: string = zeroPhalangeKeys[i]!;
    const ba: IAutoMovieHumanF1SegmentLengths.IBones | undefined =
      la.phalanges[key];
    const bb: IAutoMovieHumanF1SegmentLengths.IBones | undefined =
      lb.phalanges[key];
    if (
      ba === undefined ||
      bb === undefined ||
      ba[0] !== bb[0] ||
      ba[1] !== bb[1] ||
      ba[2] !== bb[2]
    ) {
      return false;
    }
  }
  return true;
}
