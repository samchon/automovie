import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import { humanF1NativeCalibrationRatio } from "../calibration/f1-native-calibration/humanF1NativeCalibrationRatio";
import { humanF1NativeCalibrationTranslated } from "../calibration/f1-native-calibration/humanF1NativeCalibrationTranslated";
import { humanNativeControlLawRoot } from "../calibration/native-control-law/humanNativeControlLawRoot";
import { humanConicLoftAxis } from "../conic/conic-loft/humanConicLoftAxis";
import type { IHumanEyeConstructionParams } from "../head/eye-construction/IHumanEyeConstructionParams";
import { humanPathRunsJoints } from "../kinematics/path-runs/humanPathRunsJoints";
import { humanF1NativePathCreate } from "../native-body/f1-native-path/humanF1NativePathCreate";
import { measureHumanShoulderReach } from "../native-body/native-scaling/measureHumanShoulderReach";
import { resolveHumanPlacementFrame } from "../native-body/placement/resolveHumanPlacementFrame";
import { carryHumanToeCalipers } from "../native-body/native-scaling/carryHumanToeCalipers";
import { humanHandScaleSites } from "../native-body/native-scaling/humanHandScaleSites";
import { validateHumanNativeCalipers } from "../native-body/native-scaling/validateHumanNativeCalipers";
import { reflectHumanViewAxis } from "../native-body/native-scaling/reflectHumanViewAxis";
import { humanNativeScaleProfileConstant } from "../shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import { humanNativeScaleProfileCreate } from "../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { humanNativeScaleProfileHandoff } from "../shape-curves/native-scale-profile/humanNativeScaleProfileHandoff";
import { humanPeriodicRailRangeOf } from "../shape-curves/periodic-rail-range/humanPeriodicRailRangeOf";
import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanModeAOwnerUpdate } from "./IHumanModeAOwnerUpdate";
import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";
import type { IHumanModeAUpdate } from "./IHumanModeAUpdate";
import type { IHumanNativeModeAAdaptResult } from "./IHumanNativeModeAAdaptResult";
import type { IHumanNativeModeAAdapter } from "./IHumanNativeModeAAdapter";
import type { IHumanNativeModeAConfig } from "./IHumanNativeModeAConfig";
import type { IHumanNativeShapeProvider } from "./IHumanNativeShapeProvider";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";

import { prepareHumanNativeWall } from "./prepareHumanNativeWall";
import { prepareHumanNativeEdits } from "./prepareHumanNativeEdits";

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
  provider: IHumanNativeShapeProvider,
): IHumanNativeModeAAdapter {
  const { original, zero }: IHumanNativeModeAConfig = config;
  validateHumanNativeCalipers(zero);
  const eyeParams: IHumanEyeConstructionParams =
    config.eyeParams;
  const { calibration }: IHumanNativeShapeProvider = provider;
  const wallSites: typeof calibration.wall = config.calibration?.wall ?? calibration.wall;
  const armSites: typeof calibration.arm = config.calibration?.arm ?? calibration.arm;
  const armEndMm: number = config.calibration?.armEndMm ?? calibration.armEndMm;
  const armRootRails: readonly number[] =
    config.calibration?.armRootRails ?? calibration.armRootRails;
  const legSites: typeof calibration.leg = config.calibration?.leg ?? calibration.leg;
  const legRootRailMm: number =
    config.calibration?.legRootRailMm ?? calibration.legRootRailMm;
  const extremitiesSites: typeof calibration.extremities =
    config.calibration?.extremities ?? calibration.extremities;
  const extractSkeletonFn: IHumanNativeShapeProvider["extractSkeleton"] =
    config.extractSkeleton ?? provider.extractSkeleton.bind(provider);
  const customRepose: IHumanNativeModeAConfig["reposeFamily"] = config.reposeFamily;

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
  const wall: ReturnType<typeof prepareHumanNativeWall> =
    prepareHumanNativeWall({ original, zero, eyeParams }, provider, wallSites);
  const originalShoulderReach: number = measureHumanShoulderReach(original.frames);
  const trunkRefAxis: IAutoMovieViewAxis.IAxis = wall.axis;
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
    const mirrorName: string = prior.name + ".mirror";
    if (!isServed(prior.name) && !isServed(mirrorName)) continue;
    const refAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(prior);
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
  const serveFingers: boolean = digitSpecs.some(
    (spec: IDigitSpec): boolean => spec.digit.limb === "arm",
  );
  const serveToes: boolean = digitSpecs.some(
    (spec: IDigitSpec): boolean => spec.digit.limb === "leg",
  );
  const footAxes: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] | undefined =
    serveToes ? config.calibration?.footAxes ?? calibration.footAxes : undefined;

  const originalPelvisOrigin: AutoMovieVector3Tuple = resolveHumanPlacementFrame(
    "pelvis",
    original.frames,
  ).origin;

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
  const arm: boolean = serveArm || serveArmMirror;
  const leg: boolean = serveLeg || serveLegMirror;
  const hand: boolean = serveHand || serveHandMirror;
  function onWall(key: keyof typeof zero.wall): boolean {
    return serveTrunk && wallSites.some(([name]): boolean => name === key);
  }
  const { coverage, inspect }: ReturnType<typeof prepareHumanNativeEdits> =
    prepareHumanNativeEdits(zero, {
      wall: {
        hipSkin: onWall("hipSkin"),
        omphalionWall: onWall("omphalionWall"),
        underbustWall: onWall("underbustWall"),
        bustWall: onWall("bustWall"),
        neckSkin: onWall("neckSkin"),
        headSkin: onWall("headSkin"),
      },
      roots: { arm, leg, breast: false, nose: false },
      arm: {
        upperArm: arm && armSites.some(([key]): boolean => key === "upperArm"),
        elbow: arm && armSites.some(([key]): boolean => key === "elbow"),
        forearm: arm && armSites.some(([key]): boolean => key === "forearm"),
        wrist: hand || (arm && armSites.some(([key]): boolean => key === "wrist")),
      },
      leg: {
        knee: leg && legSites.some(([key]): boolean => key === "knee"),
        calf: leg && legSites.some(([key]): boolean => key === "calf"),
        ankle: leg && legSites.some(([key]): boolean => key === "ankle"),
      },
      extremities: { hand, foot: leg, finger: serveFingers, toe: serveToes },
    });
  const neutralSkeleton: IHumanNativeSkeletonRest = extractSkeletonFn(zero);
  const neutralResult: IHumanNativeModeAAdaptResult = {
    edits: new Map(),
    modeA: neutralModeA,
    chain: neutralSkeleton.chain,
    frames: original.frames,
    identity: true,
    skeletonIdentity: true,
  };

  function adapt(
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ): IHumanNativeModeAAdaptResult {
    if (fields === zero) return neutralResult;
    validateHumanNativeCalipers(fields);
    const edits: ReturnType<typeof inspect> = inspect(fields);
    if (edits.size === 0) return neutralResult;
    let skeletonSame: boolean = true;
    let wallSame: boolean = true;
    let armSame: boolean = true;
    let handSame: boolean = true;
    let legSame: boolean = true;
    let fingerSame: boolean = true;
    let toeSame: boolean = true;
    for (const path of edits.keys()) {
      if (path.startsWith("lengths.") || path === "hipJointCentreBreadth")
        skeletonSame = false;
      if (path.startsWith("wall.")) wallSame = false;
      if (path.startsWith("arm.") || path.startsWith("roots.arm.")) armSame = false;
      if (path.startsWith("arm.wrist.") || path.startsWith("extremities.hand."))
        handSame = false;
      if (path.startsWith("leg.") || path.startsWith("roots.leg.") ||
          path.startsWith("extremities.foot.")) legSame = false;
      if (path.startsWith("extremities.finger.")) fingerSame = false;
      if (path.startsWith("extremities.toe.") || path.startsWith("lengths.foot"))
        toeSame = false;
    }

    const extracted: ReturnType<IHumanNativeShapeProvider["extractSkeleton"]> =
      skeletonSame ? neutralSkeleton : extractSkeletonFn(fields);
    const boneFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> =
      skeletonSame ? original.frames : extracted.frames;
    const chain: readonly IAutoMovieHumanSegmentJoint[] = extracted.chain;

    function repose(prior: IAutoMovieHumanConicLoft.IFamily): IAutoMovieHumanConicLoft.IFamily {
      if (customRepose !== undefined)
        return customRepose(prior, boneFrames, fields, chain);
      return provider.reposeFamily(prior, extracted, fields);
    }

    const placedTrunk: IAutoMovieHumanConicLoft.IFamily = skeletonSame
      ? trunkPrior
      : repose(trunkPrior);
    const trunk: ReturnType<typeof wall.resolve> = wall.resolve(
      fields, boneFrames, placedTrunk, skeletonSame, wallSame,
      skeletonSame ? 1 : measureHumanShoulderReach(boneFrames) / originalShoulderReach,
    );
    const frames: IHumanNativeSkeletonRest["frames"] = trunk.frames;
    const owners: Map<string, IHumanModeAOwnerUpdate> = new Map();
    if (serveTrunk) owners.set(trunkPrior.name, trunk);

    if (serveArm || serveArmMirror) {
      const armAxis: IAutoMovieViewAxis.IAxis = skeletonSame
        ? armRefAxis
        : humanF1NativePathCreate(
            armPrior,
            repose(armPrior),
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
            repose(handPrior),
          );
      const handScale: AutoMovieHumanNativeScaleProfile.IScale = handSame
        ? unityScale
        : humanNativeScaleProfileCreate(
            humanHandScaleSites(fields, zero, wristSiteStation, extremitiesSites.hand),
          );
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
            const placedLeg: IAutoMovieHumanConicLoft.IFamily = repose(legPrior);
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
                resolveHumanPlacementFrame("pelvis", boneFrames).origin,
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

    const fingerScale: AutoMovieHumanNativeScaleProfile.IScale = !serveFingers || fingerSame
      ? unityScale
      : humanNativeScaleProfileConstant(
          humanF1NativeCalibrationRatio(
            fields.extremities.finger,
            zero.extremities.finger,
          ),
        );
    const toeBaseRatio: AutoMovieVector2Tuple | undefined =
      serveToes && !toeSame
        ? humanF1NativeCalibrationRatio(fields.extremities.toe, zero.extremities.toe)
        : undefined;
    const footFrame: IAutoMovieHumanSegmentFrame | undefined =
      toeBaseRatio !== undefined &&
      (fields.lengths.footLength !== zero.lengths.footLength ||
        fields.lengths.footBreadth !== zero.lengths.footBreadth)
        ? resolveHumanPlacementFrame("foot", boneFrames)
        : undefined;

    for (const spec of digitSpecs) {
      const prior: IAutoMovieHumanConicLoft.IFamily = spec.digit.family;
      const placedDigit: IAutoMovieHumanConicLoft.IFamily = skeletonSame
        ? prior
        : repose(prior);
      const digitAxis: IAutoMovieViewAxis.IAxis = skeletonSame
        ? spec.refAxis
        : humanF1NativePathCreate(prior, placedDigit);
      let digitScale: AutoMovieHumanNativeScaleProfile.IScale;
      if (spec.digit.limb === "arm") {
        digitScale = fingerScale;
      } else if (toeBaseRatio === undefined) {
        digitScale = unityScale;
      } else if (footFrame === undefined) {
        digitScale = humanNativeScaleProfileConstant(toeBaseRatio);
      } else {
        digitScale = humanNativeScaleProfileConstant(
          carryHumanToeCalipers(
            toeBaseRatio,
            fields.lengths,
            zero.lengths,
            footAxes!,
            footFrame,
            placedDigit,
          ),
        );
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

    const skeletonIdentity: boolean = skeletonSame && frames === boneFrames;
    return {
      edits,
      modeA: { owners },
      chain,
      frames,
      identity: false,
      skeletonIdentity,
    };
  }

  return {
    zero,
    coverage,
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
