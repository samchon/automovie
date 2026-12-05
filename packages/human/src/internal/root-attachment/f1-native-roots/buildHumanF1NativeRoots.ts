import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple, IAutoMovieConstructionPortLoop, IAutoMovieConstructionSeed, IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw, IAutoMovieHumanF1NativeRoot, IAutoMovieHumanNativeProjectionPath, IAutoMovieLoftRelief, IAutoMovieViewAxis, IAutoMovieViewPart } from "@automovie/interface";
import type { HumanF1NativeBuildRequest } from "../../native-body/f1-native-build/HumanF1NativeBuildRequest";
import type { IHumanF1RootContact } from "../f1-native-root-contact/IHumanF1RootContact";
import { humanConicLoftSource } from "../../conic/conic-loft/humanConicLoftSource";
import type { AutoMovieHumanF1BreastProjection } from "../../../generation/AutoMovieHumanF1BreastProjection";
import type { AutoMovieHumanNativeControlLaw } from "../../../generation/AutoMovieHumanNativeControlLaw";
import type { AutoMovieHumanNativeFamily } from "../../../generation/AutoMovieHumanNativeFamily";
import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";
import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { HUMAN_F1_ARM_END_MM } from "../../arm/f1-arm-end/HUMAN_F1_ARM_END_MM";
import { HUMAN_F1_NATIVE_CALIBRATION_ARM } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_ARM";
import { HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES";
import { HUMAN_F1_NATIVE_CALIBRATION_LEG } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_LEG";
import { HUMAN_F1_NATIVE_CALIBRATION_RAIL } from "../../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_RAIL";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanF1BreastProjectionShift } from "../../chest/f1-breast-projection/humanF1BreastProjectionShift";
import { humanF1NativeCalibrationRatio } from "../../calibration/f1-native-calibration/humanF1NativeCalibrationRatio";
import { humanF1NativeCalibrationTranslated } from "../../calibration/f1-native-calibration/humanF1NativeCalibrationTranslated";
import { humanF1NativePathCreate } from "../../native-body/f1-native-path/humanF1NativePathCreate";
import { humanF1NativeRootLawCalibrate } from "../f1-native-root-law/humanF1NativeRootLawCalibrate";
import { humanF1NativeRootLawPrepare } from "../f1-native-root-law/humanF1NativeRootLawPrepare";
import { HUMAN_F1_ROOT_RAILS_ARM } from "../../shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_ARM";
import { HUMAN_F1_ROOT_RAILS_NOSE } from "../../shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_NOSE";
import { humanF1TrunkLengthMap } from "../../trunk/f1-trunk-length/humanF1TrunkLengthMap";
import { humanNativeControlLawRoot } from "../../calibration/native-control-law/humanNativeControlLawRoot";
import { humanNativeControlLawSkinPath } from "../../calibration/native-control-law/humanNativeControlLawSkinPath";
import { humanNativeFamilyCreate } from "../../conic/native-family/humanNativeFamilyCreate";
import { humanNativeFeatureLawResolve } from "../../calibration/native-feature-law/humanNativeFeatureLawResolve";
import { humanNativeScaleProfileConstant } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import { humanNativeScaleProfileCreate } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { humanNativeScaleProfileHandoff } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileHandoff";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import { humanPathRunsJoints } from "../../kinematics/path-runs/humanPathRunsJoints";
import { humanPeriodicRailRangeOf } from "../../shape-curves/periodic-rail-range/humanPeriodicRailRangeOf";
import { prepareHumanF1RootContact } from "../f1-native-root-contact/prepareHumanF1RootContact";

/*
 * Create F1 native root sources.
 */
/**
 * Generate all requested native root sources from the shared original
 * definitions before dependent assembly.
 */
export function buildHumanF1NativeRoots(context: IContext): IResult {
  const {
    request,
    original,
    bone,
    originals,
    zero,
    rootCalibrations,
    projectionOwner,
    breastProjection,
    family,
    maps,
    generated,
    rootMove,
    targets,
    measured,
  }: IContext = context;
  const fields: HumanF1NativeBuildRequest["fields"] = request.fields;
  function identity(s: number): number {
    return s;
  }
  function complete(): IFields {
    if (request.scope !== "all")
      throw new Error("unrequested candidate family construction");
    return request.fields;
  }
  function rootField(name: keyof IFields["roots"]): ISize {
    return name === "arm" || name === "breast"
      ? fields.roots[name]
      : complete().roots[name];
  }
  function arm(): AutoMovieHumanNativeScaleProfile.IScale {
    return humanNativeScaleProfileCreate(
      HUMAN_F1_NATIVE_CALIBRATION_ARM.map(
        ([name, station]: readonly [keyof IFields["arm"], number]): readonly [
          number,
          AutoMovieVector2Tuple,
        ] => [
          name === "wrist" ? HUMAN_F1_ARM_END_MM : station,
          humanF1NativeCalibrationRatio(complete().arm[name], zero.arm[name]),
        ],
      ),
    );
  }

  // One jet-carrying profile down the leg and on to the foot's site: the ankle's ratio is held to its site,
  // then the endpoint-flat quintic reaches the foot's, as the former ankle switch read it.
  function leg(): AutoMovieHumanNativeScaleProfile.IScale {
    return humanNativeScaleProfileCreate([
      ...HUMAN_F1_NATIVE_CALIBRATION_LEG.map(
        ([name, station]: readonly [keyof IFields["leg"], number]): readonly [
          number,
          AutoMovieVector2Tuple,
        ] => [
          station,
          humanF1NativeCalibrationRatio(complete().leg[name], zero.leg[name]),
        ],
      ),
      [
        HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES.foot,
        humanF1NativeCalibrationRatio(complete().extremities.foot, zero.extremities.foot),
      ],
    ]);
  }
  const rootPorts: Map<string, IAutoMovieHumanF1NativeRoot.IRootSpec> =
    new Map();
  const rootPrepared: Map<string, IAutoMovieHumanF1NativeRoot.IPrepared> =
    new Map();
  const rootFailures: string[] = [];
  const parentSource: IAutoMovieViewPart = humanConicLoftSource(
    family("trunk"),
  );
  const trunkMap: AutoMovieHumanPathRuns.IMap = humanF1TrunkLengthMap(
    bone.frames,
    bone.point("axisCrown"),
  );
  /*
   * Reuse original calibration and resolve a current candidate from the same
   * wall/field invocation.
   */
  /**
   * The original root's calibration, read once per side from the original sources.
   */
  function calibrationOf(
    name: "breast" | "nose",
    side: 1 | -1,
  ): IAutoMovieHumanF1NativeRoot.ICalibration {
    const key: string =
      original.body[name].name + (side < 0 ? ".mirror" : "");
    const prior: IAutoMovieHumanConicLoft.IFamily = original.body[name];
    let calibration: IAutoMovieHumanF1NativeRoot.ICalibration | undefined =
      rootCalibrations.get(key);
    if (calibration === undefined) {
      const part: IAutoMovieViewPart | undefined = originals.get(key);
      if (part === undefined)
        throw new Error("original port source absent: " + key);
      const loop: IAutoMovieConstructionPortLoop =
        name === "nose"
          ? original.roots.nose
          : original.roots[name][side > 0 ? 0 : 1];
      const count: number | undefined = loop.shape?.length;
      if (count === undefined)
        throw new Error(
          "original root needs its explicit column controls: " + key,
        );
      const distances: readonly number[] =
        name === "nose"
          ? HUMAN_F1_ROOT_RAILS_NOSE
          : [HUMAN_F1_NATIVE_CALIBRATION_RAIL.breast];
      calibration = humanF1NativeRootLawCalibrate({
        name: key,
        parent: originals.get(original.body.trunk.name)!,
        child: part,
        loop,
        rails: distances.map(
          (distance: number): number => prior.knots[0]! + distance,
        ),
        count,
        correspondence: name === "nose" ? "length" : "angle",
        metric: {
          station: prior.knots[0]! + HUMAN_F1_NATIVE_CALIBRATION_RAIL[name],
          depth: zero.roots[name].depth,
          breadth: zero.roots[name].breadth,
        },
        basis: part.axis.at(prior.knots[0]! + HUMAN_F1_NATIVE_CALIBRATION_RAIL[name]),
      });
      rootCalibrations.set(key, calibration);
    }
    return calibration;
  }
  /**
   * How the trunk's map stretches the wall under a root along the trunk's path: the breast's root spans the chest from the inframammary
   * fold toward the axilla, where the map's ratio follows the chest point's and the axilla's covariation
   * (`AutoMovieHumanF1TrunkLength`), so the root and the mound on it stretch with the wall. The map's mean ratio over the root's
   * stations multiplies the root's caliper along the trunk (its chart's u, `breast.up`). Moved rigidly by the wall at its anchor
   * instead, the breast stood 8 mm off the wall under it at a tenth more trunk length, a rim round its foot.
   */
  function wallStretch(name: keyof IFields["roots"]): number {
    if (name !== "breast" || trunkMap === humanPathRunsIdentity) return 1;
    const stations: number[] = calibrationOf(name, 1).charts.map(
      ([station]: [number, number]): number => station,
    );
    const [low, high]: [number, number] = [
      Math.min(...stations),
      Math.max(...stations),
    ];
    return (trunkMap(high) - trunkMap(low)) / (high - low);
  }
  /**
   * The root's caliper ratio, with the wall's stretch along the trunk.
   */
  function rootScale(name: keyof IFields["roots"]): AutoMovieVector2Tuple {
    const r: AutoMovieVector2Tuple = humanF1NativeCalibrationRatio(
      rootField(name),
      zero.roots[name],
    );
    const k: number = wallStretch(name);
    return k === 1 ? r : [r[0] * k, r[1]];
  }
  /**
   * The arm's root, held through its shoulder turn: the armscye is levelled in the arm's caliper frame at station 42, inside the turn's
   * window (from its first run end less its half length to that end plus it), so a bone's length past the turn stretches the path
   * only beyond the window. Carried by the material map's blend across the turn, a shorter upper arm moved station 42's frame by
   * 0.9 mm and the armscye's level solve refused the arm on its fold arc under the arm. The hold's window is a tenth of the turn's half.
   */
  function armHold(prior: IAutoMovieHumanConicLoft.IFamily): {
    station: number;
    window: number;
  } {
    const ends: number[] = humanPathRunsJoints(
      prior.centres,
      prior.halves,
    );
    const half: number = prior.halves[0]!;
    return { station: ends[1]! + half + half / 10, window: half / 10 };
  }
  function prepareRoot(
    name: "breast" | "nose",
    side: 1 | -1,
  ): IAutoMovieHumanF1NativeRoot.IPrepared {
    const key: string =
      original.body[name].name + (side < 0 ? ".mirror" : "");
    const calibration: IAutoMovieHumanF1NativeRoot.ICalibration =
      calibrationOf(name, side);
    const prepared: IAutoMovieHumanF1NativeRoot.IPrepared = humanF1NativeRootLawPrepare(
      calibration,
      parentSource,
      rootScale(name),
    );
    rootPrepared.set(key, prepared);
    return prepared;
  }
  const requestedRoots: readonly (keyof IFields["roots"])[] =
    request.scope === "tapes"
      ? (["breast"] as const)
      : (["arm", "leg", "breast", "nose"] as const);
  for (const name of requestedRoots) {
    try {
      const prior: IAutoMovieHumanConicLoft.IFamily = original.body[name],
        placed: IAutoMovieHumanConicLoft.IFamily = bone.body[name];
      const rootRatio: AutoMovieVector2Tuple = rootScale(name);
      // The limb's first own section: the arm's is its second knot, past the section that carries it into the trunk.
      const first: number = prior.knots[name === "arm" ? 1 : 0]!;
      const rail: number = first + HUMAN_F1_NATIVE_CALIBRATION_RAIL[name];
      const originalRange: readonly [number, number] =
        name === "arm" || name === "nose"
          ? humanPeriodicRailRangeOf(
              name === "arm"
                ? HUMAN_F1_ROOT_RAILS_ARM
                : HUMAN_F1_ROOT_RAILS_NOSE,
            )
          : [
              HUMAN_F1_NATIVE_CALIBRATION_RAIL[name],
              HUMAN_F1_NATIVE_CALIBRATION_RAIL[name],
            ];
      const originalMinimum: number = first + originalRange[0],
        originalMaximum: number = first + originalRange[1];
      const prepared: IAutoMovieHumanF1NativeRoot.IPrepared | undefined =
        name === "breast" || name === "nose"
          ? prepareRoot(name, 1)
          : undefined;
      const priorAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(
        prior,
      );

      // The arm's course follows the skeleton through the shoulder and shaft.
      // Its calipers change around that course. Translating the course with
      // the chest wall moved the arm root up to 20.5 mm in a tissue-only case
      // and let its medial surface reenter the trunk below the shoulder.
      //
      // The leg's first ring stands 104 mm along its course at the trunk's
      // split. The leg's root follows the pelvis and holds its length through
      // the rail. Stretching from the hip centre with a 0.9 thigh ratio
      // lifted the ring 10.4 mm into the trunk and folded the split band.
      const legRelease: number =
        originalMaximum +
        Math.sqrt(rootField(name).depth * rootField(name).breadth) / 2;
      const boneAxis: IAutoMovieViewAxis.IAxis = humanF1NativePathCreate(
        prior,
        placed,
        name === "leg"
          ? {
              station: (originalMaximum + legRelease) / 2,
              window: (legRelease - originalMaximum) / 2,
            }
          : name === "arm"
            ? armHold(prior)
            : undefined,
      );
      const skin: IAutoMovieViewAxis.IAxis =
        name === "arm" || name === "breast"
          ? boneAxis
          : (prepared?.axis ?? humanF1NativeCalibrationTranslated(priorAxis, rootMove));

      // The part's own scale past its root, as a station function with its jet (the native source applies it
      // to the source function, not at knots): the limb's site profile, or the root ratio for a rigid part.
      const own: AutoMovieHumanNativeScaleProfile.IScale =
        name === "arm"
          ? arm()
          : name === "leg"
            ? leg()
            : humanNativeScaleProfileConstant(rootRatio);
      // The breast's projection scales its path about the chest wall's foot; at F1's own projection this is the identity path.
      const path: IAutoMovieHumanNativeProjectionPath.IPrepared | undefined =
        name === "breast"
          ? projectionOwner.project(
              originals.get(prior.name)!,
              skin,
              fields.breastProjection,
              // The mound scales about the chest wall's foot, as the trunk round its loop does (`AutoMovieHumanF1BreastProjection`).
              breastProjection.origin,
              humanF1BreastProjectionShift(
                breastProjection,
                fields.breastProjection / zero.breastProjection,
                AutoMovieEngineSolidVector.sub(
                  placed.centres[1]! as AutoMovieVector3Tuple,
                  placed.centres[0]! as AutoMovieVector3Tuple,
                ),
              ),
            )
          : undefined;
      const sourceAxis: IAutoMovieViewAxis.IAxis = path?.axis ?? skin;

      // Semantic feature ownership is fixed on the original material scope,
      // before the edited rail/range is computed.
      function featureScale(
        net: IAutoMovieLoftRelief,
      ): AutoMovieVector2Tuple {
        return net.name === name + ".hollow.0" ||
          (name === "nose" && net.name === "nose.side")
          ? rootRatio
          : own((net.stations.start + net.stations.end) / 2);
      }
      const features: IAutoMovieLoftRelief[] =
        humanNativeFeatureLawResolve(
          prior.reliefs ?? [],
          placed.reliefs ?? [],
          featureScale,
          identity,
        );
      const rootTargets: ReadonlyMap<string, IAutoMovieViewPart> = targets(
        prior,
        sourceAxis,
        rootRatio,
        features,
      );
      let minimumRail: number = originalMinimum,
        maximumRail: number = originalMaximum;
      // Tape candidates request these same native source controls, not a port.
      // Their original material junction/range is independent of the parent cut solve.
      if (prepared !== undefined && request.scope === "all") {
        const primary: IAutoMovieHumanF1NativeRoot.IRootSpec =
          prepared.resolve(rootTargets.get(prior.name)!);
        rootPorts.set(prior.name, primary);
        minimumRail = primary.range[0];
        maximumRail = primary.range[1];
        if (name === "breast") {
          const mirrored: IAutoMovieHumanF1NativeRoot.IPrepared = prepareRoot(
            name,
            -1,
          );
          const spec: IAutoMovieHumanF1NativeRoot.IRootSpec =
            mirrored.resolve(rootTargets.get(prior.name + ".mirror")!);
          rootPorts.set(prior.name + ".mirror", spec);
          minimumRail = Math.min(minimumRail, spec.range[0]);
          maximumRail = Math.max(maximumRail, spec.range[1]);
        }
      }
      const rootSize: ISize = rootField(name);
      const release: number =
        maximumRail + Math.sqrt(rootSize.depth * rootSize.breadth) / 2;
      const axis: IAutoMovieViewAxis.IAxis =
        name === "arm" || name === "leg"
          ? humanNativeControlLawRoot(
              skin,
              boneAxis,
              maximumRail,
              release,
            )
          : (path?.axis ?? humanNativeControlLawSkinPath(skin));
      // The root ratio is handed over to the limb's profile between the rail and the release; a rigid part
      // keeps the root ratio at every station.
      const scales: AutoMovieHumanNativeScaleProfile.IScale =
        name === "arm" || name === "leg"
          ? humanNativeScaleProfileHandoff(
              humanNativeScaleProfileConstant(rootRatio),
              own,
              maximumRail,
              release,
            )
          : humanNativeScaleProfileConstant(rootRatio);
      const requirements: AutoMovieHumanNativeControlLaw.IProtection[] =
        name === "arm" || name === "nose"
          ? [{ type: "interval", domain: [minimumRail, maximumRail] }]
          : [
              {
                type: "junction",
                station: rail,
              },
            ];
      const siteTargets: readonly (readonly [
        number,
        AutoMovieVector2Tuple,
      ])[] =
        name === "arm"
          ? HUMAN_F1_NATIVE_CALIBRATION_ARM.filter(([key]): boolean => key !== "wrist").map(
              ([key, s]): readonly [number, AutoMovieVector2Tuple] => [
                s,
                humanF1NativeCalibrationRatio(complete().arm[key], zero.arm[key]),
              ],
            )
          : name === "leg"
            ? [
                ...HUMAN_F1_NATIVE_CALIBRATION_LEG.map(
                  ([key, s]): readonly [number, AutoMovieVector2Tuple] => [
                    s,
                    humanF1NativeCalibrationRatio(complete().leg[key], zero.leg[key]),
                  ],
                ),
                [
                  HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES.foot,
                  humanF1NativeCalibrationRatio(
                    complete().extremities.foot,
                    zero.extremities.foot,
                  ),
                ],
              ]
            : [];
      for (const [s, scale] of siteTargets)
        if (
          s >= minimumRail &&
          s <= maximumRail &&
          (scale[0] !== rootRatio[0] || scale[1] !== rootRatio[1])
        )
          throw new Error(
            name +
              ": independent caliper site conflicts with the complete root interval at " +
              s,
          );
      maps.set(prior.name, { forward: identity });
      generated.set(
        name,
        humanNativeFamilyCreate({
          original: prior,
          bone: placed,
          originals,
          axis,
          scale: scales,
          station: identity,
          features,
          ...(path === undefined
            ? {}
            : {
                authority: {
                  sources: rootTargets,
                  ...(path.axis === skin
                    ? {}
                    : {
                        sampling: {
                          maximumSpeed: path.maximumSpeed,
                          materialBreaks: path.materialBreaks,
                        },
                      }),
                },
              }),
          protection: [
            ...requirements.map(
              (requirement): AutoMovieHumanNativeFamily.ISpec["protection"][number] => ({
                sources: rootTargets,
                requirement,
              }),
            ),
            ...measured(prior, axis, features, siteTargets),
          ],
        }),
      );
    } catch (error: unknown) {
      rootFailures.push(
        name +
          ": " +
          (error instanceof Error ? error.message : String(error)),
      );
    }
  }
  if (rootFailures.length > 0)
    throw new Error(
      "native shared-root source admission failed:\n" +
        rootFailures.join("\n"),
    );

  const seedControls: Map<
    string,
    IAutoMovieHumanF1NativeRoot.ISeedTransport
  > = new Map();
  /**
   * Issue the original search or named material point from this same
   * root/source owner.
   */
  function nativeSeed(
    family: IAutoMovieHumanConicLoft.IFamily,
    seed: IAutoMovieHumanF1NativeRoot.ISeed,
    hostFace: string,
  ): IAutoMovieConstructionSeed {
    const spec: IAutoMovieHumanF1NativeRoot.IRootSpec | undefined =
      family.name.startsWith(original.nostril.name)
        ? rootPorts.get(original.body.nose.name)
        : undefined;
    const before: IAutoMovieViewPart | undefined = originals.get(family.name);
    const host: IAutoMovieHumanConicLoft.IFamily | undefined =
      generated.get("nose");
    if (spec === undefined || before === undefined || host === undefined)
      throw new Error(
        "dependent cutter has no shared original root/source: " + family.name,
      );
    const result: IHumanF1RootContact = prepareHumanF1RootContact(
      spec,
      before,
      humanConicLoftSource(family),
      seed,
      hostFace,
      humanConicLoftSource(host),
    );
    seedControls.set(family.name, result.observation);
    return result.seed;
  }
  /**
   * Every native port reads the same resolved original-control root definition.
   */
  function rootLoop(
    name: "breast" | "nose",
    side: 1 | -1,
  ): IAutoMovieConstructionPortLoop {
    const key: string =
      original.body[name].name + (side < 0 ? ".mirror" : "");
    const spec: IAutoMovieHumanF1NativeRoot.IRootSpec | undefined =
      rootPorts.get(key);
    if (spec === undefined)
      throw new Error("shared root definition absent: " + key);
    return spec.loop;
  }
  return { rootPorts, rootPrepared, rootLoop, nativeSeed, seedControls };
}

type IFields = IAutoMovieHumanF1NativeLaw.IFields;

type ISize = IAutoMovieHumanF1NativeLaw.ISize;

/**
 * Actual source-stage inputs; this is not a partial assembled person.
 */
interface IContext {
  /**
   * Closed all/tape candidate field request.
   */
  request: HumanF1NativeBuildRequest;
  /**
   * Borrowed complete original assembly and placed bone assembly.
   */
  original: IAutoMovieHumanF1.IAssembly;
  bone: IAutoMovieHumanF1.IAssembly;
  /**
   * Same immutable original source controls and actual calibration.
   */
  originals: ReadonlyMap<string, IAutoMovieViewPart>;
  zero: IFields;
  /**
   * One prepared invocation's original port calibration cache.
   */
  rootCalibrations: Map<string, IAutoMovieHumanF1NativeRoot.ICalibration>;
  /**
   * Same immutable original endpoint datum for complete and tape construction.
   */
  projectionOwner: IAutoMovieHumanNativeProjectionPath.IProjectionOwner;
  breastProjection: AutoMovieHumanF1BreastProjection.IPrepared;
  /**
   * Already defined original trunk source, not a completed loft.
   */
  family: (
    name: keyof IAutoMovieHumanF1.IAssembly["body"],
  ) => IAutoMovieHumanConicLoft.IFamily;
  /**
   * Existing physical material station maps, filled by the same source
   * builders.
   */
  maps: Map<string, IHumanF1NativeRootMapEntry>;
  /**
   * Actual current source definitions generated by this stage.
   */
  generated: Map<
    keyof IAutoMovieHumanF1.IAssembly["body"],
    IAutoMovieHumanConicLoft.IFamily
  >;
  /**
   * How far the person's pelvis stands from f1's, mm: the leg's skin root moves
   * with it.
   */
  rootMove: AutoMovieVector3Tuple;
  /**
   * Sole native source-target and exact site-protection constructors.
   */
  targets: (
    prior: IAutoMovieHumanConicLoft.IFamily,
    axis: IAutoMovieViewAxis.IAxis,
    scale: AutoMovieVector2Tuple,
    features: IAutoMovieLoftRelief[],
  ) => ReadonlyMap<string, IAutoMovieViewPart>;
  measured: (
    prior: IAutoMovieHumanConicLoft.IFamily,
    axis: IAutoMovieViewAxis.IAxis,
    features: IAutoMovieLoftRelief[],
    sites: readonly (readonly [number, AutoMovieVector2Tuple])[],
  ) => AutoMovieHumanNativeFamily.ISpec["protection"];
}

interface IHumanF1NativeRootMapEntry {
  forward: (s: number) => number;
}

/**
 * Complete root-stage result, returned only after all independent source
 * admission causes are collected.
 */
interface IResult {
  /**
   * Shared port definitions for actual source identities.
   */
  rootPorts: Map<string, IAutoMovieHumanF1NativeRoot.IRootSpec>;
  /**
   * Same range-independent path/seed candidates used by dependent cutters.
   */
  rootPrepared: Map<string, IAutoMovieHumanF1NativeRoot.IPrepared>;
  /**
   * Same root owner transports actual scoped cutter material controls before
   * search.
   */
  nativeSeed: (
    family: IAutoMovieHumanConicLoft.IFamily,
    seed: IAutoMovieHumanF1NativeRoot.ISeed,
    hostFace: string,
  ) => IAutoMovieConstructionSeed;
  /**
   * Strict loop lookup from this same invocation's completed root definitions.
   */
  rootLoop: (
    name: "breast" | "nose",
    side: 1 | -1,
  ) => IAutoMovieConstructionPortLoop;
  /**
   * Invocation-local detached seed endpoint/mid observations, populated by
   * construction.
   */
  seedControls: Map<string, IAutoMovieHumanF1NativeRoot.ISeedTransport>;
}
