import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanBreastConnection,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { AutoMovieHumanNativeFamily } from "../../../generation/body/surface/AutoMovieHumanNativeFamily";
import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanF1NativeCalibrationSame } from "../../calibration/f1-native-calibration/humanF1NativeCalibrationSame";
import { humanNativeCalipersRead } from "../../calibration/native-calipers/humanNativeCalipersRead";
import { humanNativeFeatureLawResolve } from "../../calibration/native-feature-law/humanNativeFeatureLawResolve";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftMirror } from "../../conic/conic-loft/humanConicLoftMirror";
import { humanConicLoftSource } from "../../conic/conic-loft/humanConicLoftSource";
import { humanNativeFamilyCreate } from "../../conic/native-family/humanNativeFamilyCreate";
import { humanNativeSourceLawCreate } from "../../conic/native-source-law/humanNativeSourceLawCreate";
import type { IHumanEyeConstructionParams } from "../../head/eye-construction/IHumanEyeConstructionParams";
import { humanMaterialPathCreate } from "../../kinematics/material-path/humanMaterialPathCreate";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { buildHumanF1NativeRoots } from "../../root-attachment/f1-native-roots/buildHumanF1NativeRoots";
import { humanNativeScaleProfileCreate } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import type { IHumanBreastProjectionParams } from "../../trunk-connections/breast-projection/IHumanBreastProjectionParams";
import type { IHumanBreastProjectionPrepared } from "../../trunk-connections/breast-projection/IHumanBreastProjectionPrepared";
import { buildHumanBreastProjectionReliefs } from "../../trunk-connections/breast-projection/buildHumanBreastProjectionReliefs";
import { placeHumanBreastMound } from "../../trunk-connections/breast-projection/placeHumanBreastMound";
import { planHumanBreastAttachment } from "../../trunk-connections/breast-projection/planHumanBreastAttachment";
import { scaleHumanCrotchProfile } from "../../trunk-connections/crotch-split/scaleHumanCrotchProfile";
import { buildHumanNeckLengthReliefs } from "../../trunk-connections/trunk-length/buildHumanNeckLengthReliefs";
import { buildHumanTrunkLengthMap } from "../../trunk-connections/trunk-length/buildHumanTrunkLengthMap";
import { invertHumanTrunkLengthMap } from "../../trunk-connections/trunk-length/invertHumanTrunkLengthMap";
import type { IHumanF1TrunkLengthReading } from "../../trunk/f1-trunk-length/IHumanF1TrunkLengthReading";
import { humanF1TrunkLengthReading } from "../../trunk/f1-trunk-length/humanF1TrunkLengthReading";
import { resolveHumanTrunkReliefs } from "../../trunk/trunk-relief-net/resolveHumanTrunkReliefs";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import type { IAutoMovieHumanF1NativeRoot } from "../f1-contracts/IAutoMovieHumanF1NativeRoot";
import type { IHumanNativeBuildParams } from "../native-scaling/IHumanNativeBuildParams";
import { buildHumanWallScaleProfile } from "../native-scaling/buildHumanWallScaleProfile";
import { carryHumanToeCalipers } from "../native-scaling/carryHumanToeCalipers";
import { humanCaliperRatios } from "../native-scaling/humanCaliperRatios";
import { humanHandScaleSites } from "../native-scaling/humanHandScaleSites";
import { humanHeadSections } from "../native-scaling/humanHeadSections";
import { mapHumanMaterialAxis } from "../native-scaling/mapHumanMaterialAxis";
import { measureHumanShoulderReach } from "../native-scaling/measureHumanShoulderReach";
import { placeHumanHeadAttachments } from "../native-scaling/placeHumanHeadAttachments";
import { prepareHumanWallPoint } from "../native-scaling/prepareHumanWallPoint";
import { reflectHumanViewAxis } from "../native-scaling/reflectHumanViewAxis";
import { resolveHumanArmSections } from "../native-scaling/resolveHumanArmSections";
import { resolveHumanLegSections } from "../native-scaling/resolveHumanLegSections";
import { translateHumanViewAxis } from "../native-scaling/translateHumanViewAxis";
import { validateHumanNativeCalipers } from "../native-scaling/validateHumanNativeCalipers";
import type { IHumanNostrilAdvanceParams } from "../nostril-advance/IHumanNostrilAdvanceParams";
import { humanNostrilAdvanceMm } from "../nostril-advance/humanNostrilAdvanceMm";
import { resolveHumanPlacementFrame } from "../placement/resolveHumanPlacementFrame";
import { readHumanExtremityAxes } from "../segment-lengths/readHumanExtremityAxes";
import type { HumanF1NativeBuildRequest } from "./HumanF1NativeBuildRequest";
import type { HumanF1NativeBuildResult } from "./HumanF1NativeBuildResult";

/**
 * Build the shared original source definitions and dependent complete
 * assembly without lofting.
 */
export function buildHumanF1Native(
  request: HumanF1NativeBuildRequest,
  original: IAutoMovieHumanF1.IAssembly,
  bone: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
  zero: IFields,
  rootCalibrations: Map<string, IAutoMovieHumanF1NativeRoot.ICalibration>,
  projectionOwner: IAutoMovieHumanNativeProjectionPath.IProjectionOwner,
  breastProjection: IHumanBreastProjectionPrepared,
  eyeParams: IHumanEyeConstructionParams,
  nostrilAdvance: IHumanNostrilAdvanceParams,
  projectionParams: IHumanBreastProjectionParams,
  preset: IHumanNativeBuildParams,
): HumanF1NativeBuildResult {
  const fields: HumanF1NativeBuildRequest["fields"] = request.fields;
  validateHumanNativeCalipers(fields, request.scope);
  // Lengths enter through each family's course in material stations (NativeCourse).
  const trunkAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(
    original.body.trunk,
  );
  // The person's trunk course in f1's material stations: the trunk's length stretches it between the hip centres and suprasternale.
  // How far the pelvis moved: a person's legs stand the figure on the floor (`AutoMovieHumanF1SegmentLengths.stand`).
  const rootMove: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    resolveHumanPlacementFrame("pelvis", bone.frames).origin,
    resolveHumanPlacementFrame("pelvis", original.frames).origin,
  );
  const lengths: IHumanF1TrunkLengthReading = humanF1TrunkLengthReading(
    bone.frames,
    bone.body.trunk.centres[1]! as AutoMovieVector3Tuple,
    preset.trunk,
    preset.placing,
  );
  const trunkMap: AutoMovieHumanPathRuns.IMap = buildHumanTrunkLengthMap(
    lengths,
    preset.trunk,
  );
  const trunkPath: IAutoMovieViewAxis.IAxis = humanMaterialPathCreate(
    humanConicLoftAxis(bone.body.trunk),
    trunkMap,
  );
  const trunkFrame: IAutoMovieLoftSectionFrame = trunkAxis.at(0);
  const tangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.cross(trunkFrame.v, trunkFrame.u),
  );
  function stationOf(point: AutoMovieVector3Tuple): number {
    return AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(point, trunkFrame.origin),
      tangent,
    );
  }
  const sites: (readonly [number, AutoMovieVector2Tuple])[] = preset.wall.map(
    ([name, station]: readonly [keyof IFields["wall"], number]): readonly [
      number,
      AutoMovieVector2Tuple,
    ] => [station, humanCaliperRatios(fields.wall[name], zero.wall[name])],
  );
  if (request.scope === "all" && request.fields.head !== undefined) {
    const sections = request.fields.head;
    humanHeadSections(sections);
    const source = originals.get(original.body.trunk.name)!;
    // Keep a vault-only edit above the globe. Without a superior support
    // the spline from the head caliper to the vault displaces the cornea.
    const superior = stationOf(original.frames.get("eye")!.origin) + eyeParams.globeDiameterMm / 2;
    if (superior > sites.at(-1)![0] &&
        preset.trunk.bitragionStationMm + sections[0]!.height > superior)
      sites.push([superior, sites.at(-1)![1]]);
    // Convert the signed local offsets once. The trunk path then carries
    // these material planes with the neck and cranial length edits.
    for (const section of sections) {
      const station = preset.trunk.bitragionStationMm + section.height;
      if (!(station > preset.trunk.neckTop.front && station < preset.trunk.endStationMm) ||
          sites.some(([s]) => s === station))
        throw new RangeError("Expected a distinct head station between menton and crown.");
      const rest = humanNativeCalipersRead(source, station);
      sites.push([station, humanCaliperRatios(section, rest)]);
    }
    sites.sort(([a], [b]) => a - b);
  }
  // At the shoulder's joint the trunk is as broad as the joints stand apart: its wall there is the girdle's, not the chest's tissue.
  // MakeHuman's weight targets hold it so: from the average to the greatest weight the trunk's side moves 4.5 to 6 % at the chest and
  // 0.3 to 0.8 % at the joint's height, and the joint not at all.
  const shoulder: number = stationOf(
    resolveHumanPlacementFrame("humerus", original.frames)
      .origin as AutoMovieVector3Tuple,
  );
  const wall: AutoMovieHumanNativeScaleProfile.IScale =
    buildHumanWallScaleProfile(
      sites,
      shoulder,
      measureHumanShoulderReach(bone.frames) /
        measureHumanShoulderReach(original.frames),
    );
  const personSkinPoint: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple =
    trunkMap === humanPathRunsIdentity && bone.body.trunk === original.body.trunk
      ? prepareHumanWallPoint(trunkAxis, wall, {
          type: "reference",
          origin: trunkFrame.origin,
          tangent,
        })
      : prepareHumanWallPoint(trunkPath, wall, {
          type: "placed",
          distanceAtZero: trunkMap(0),
          preimage: (distance: number): number =>
            invertHumanTrunkLengthMap(
              trunkMap,
              distance,
              preset.trunk.endStationMm,
            ),
        });
  const maps: Map<string, ICreateMapsEntry> = new Map();
  function identity(s: number): number {
    return s;
  }
  const generated: Map<
    keyof typeof bone.body,
    IAutoMovieHumanConicLoft.IFamily
  > = new Map();
  function family(
    name: keyof typeof bone.body,
  ): IAutoMovieHumanConicLoft.IFamily {
    const result: IAutoMovieHumanConicLoft.IFamily | undefined =
      generated.get(name);
    if (result === undefined)
      throw new Error("native requested source absent: " + name);
    return result;
  }
  // Bilateral reflection across z = 0 delegated to `reflectHumanViewAxis`.
  /**
   * Generate one family and register its original physical station map in
   * this invocation.
   */
  function make(
    prior: IAutoMovieHumanConicLoft.IFamily,
    placed: IAutoMovieHumanConicLoft.IFamily,
    scales: (s: number) => AutoMovieVector2Tuple,
    axis: IAutoMovieViewAxis.IAxis,
    protection: AutoMovieHumanNativeFamily.ISpec["protection"] = [],
    forward: (s: number) => number = identity,
    featureScale: (net: IAutoMovieLoftRelief) => AutoMovieVector2Tuple = (
      net: IAutoMovieLoftRelief,
    ): AutoMovieVector2Tuple =>
      scales((net.stations.start + net.stations.end) / 2),
    resolvedFeatures?: IAutoMovieLoftRelief[],
    digitSections?: AutoMovieHumanNativeFamily.ISpec["digitSections"],
  ): IAutoMovieHumanConicLoft.IFamily {
    maps.set(prior.name, { forward });
    const features: IAutoMovieLoftRelief[] =
      resolvedFeatures ??
      humanNativeFeatureLawResolve(
        prior.reliefs ?? [],
        placed.reliefs ?? [],
        featureScale,
        forward,
      );
    const result: IAutoMovieHumanConicLoft.IFamily =
      humanNativeFamilyCreate({
        original: prior,
        bone: placed,
        originals,
        axis,
        scale: scales,
        digitSections,
        station: forward,
        features,
        protection,
      });
    return result;
  }
  /**
   * Resolve actual complete original root targets with the same fixed feature
   * scope.
   */
  function targets(
    prior: IAutoMovieHumanConicLoft.IFamily,
    axis: IAutoMovieViewAxis.IAxis,
    scale: AutoMovieVector2Tuple | AutoMovieHumanNativeScaleProfile.IScale,
    features: IAutoMovieLoftRelief[],
  ): ReadonlyMap<string, IAutoMovieViewPart> {
    const source: IAutoMovieViewPart | undefined = originals.get(prior.name);
    if (source === undefined)
      throw new Error("actual native target source absent: " + prior.name);
    const sources: Map<string, IAutoMovieViewPart> = new Map([
      [prior.name, humanNativeSourceLawCreate(source, axis, scale, features)],
    ]);
    // Section symmetry is not tree replication: the central nose/trunk
    // have one source, while a symmetric limb can still own a figure twin.
    const mirror: IAutoMovieViewPart | undefined = originals.get(
      prior.name + ".mirror",
    );
    if (mirror !== undefined)
      sources.set(
        prior.name + ".mirror",
        humanNativeSourceLawCreate(
          mirror,
          reflectHumanViewAxis(axis),
          scale,
          humanConicLoftMirror(
            { ...prior, reliefs: features },
            prior.name + ".mirror",
          ).reliefs ?? [],
        ),
      );
    return sources;
  }
  function measured(
    prior: IAutoMovieHumanConicLoft.IFamily,
    axis: IAutoMovieViewAxis.IAxis,
    features: IAutoMovieLoftRelief[],
    sites: readonly (readonly [number, AutoMovieVector2Tuple])[],
  ): AutoMovieHumanNativeFamily.ISpec["protection"] {
    return sites.map(([station, scale]) => ({
      sources: targets(prior, axis, scale[0] === scale[1] ? scale :
        humanNativeScaleProfileCreate([[station, scale]]), features),
      requirement: { type: "junction", station },
    }));
  }
  const crown: IAutoMovieHumanConicLoft.ITip | null | undefined =
    original.body.trunk.tips?.[1];
  const crownStation: number =
    crown === undefined || crown === null
      ? original.body.trunk.knots[original.body.trunk.knots.length - 1]!
      : crown.tip;
  const trunkFeatures: IAutoMovieLoftRelief[] = resolveHumanTrunkReliefs(
    original.body.trunk.reliefs ?? [],
    bone.body.trunk.reliefs ?? [],
    wall,
  );
  // The neck's oblique top: two reliefs along the path carry the map's level ramp to the head's underside.
  trunkFeatures.push(
    ...buildHumanNeckLengthReliefs(
      lengths.neck,
      lengths.tangent,
      preset.trunk,
    ),
  );
  // The breast's projection: the trunk round the breast's loop takes the mound's axial scale about the chest wall.
  trunkFeatures.push(
    ...buildHumanBreastProjectionReliefs(
      breastProjection,
      fields.breastProjection / zero.breastProjection,
      AutoMovieGeometrySolidVector.sub(
        bone.body.breast.centres[1]! as AutoMovieVector3Tuple,
        bone.body.breast.centres[0]! as AutoMovieVector3Tuple,
      ),
    ),
  );
  const trunkProtection: AutoMovieHumanNativeFamily.ISpec["protection"] = [
    ...measured(original.body.trunk, trunkPath, trunkFeatures, sites),
    ...(sites.at(-1)![1].every((ratio) => ratio === 1)
      ? [
          {
            sources: originals,
            requirement: {
              type: "interval" as const,
              domain: [
                sites.at(-1)![0],
                crownStation,
              ] as const,
            },
          },
        ]
      : []),
  ];
  generated.set(
    "trunk",
    make(
      original.body.trunk,
      bone.body.trunk,
      wall,
      trunkPath,
      trunkProtection,
      identity,
      undefined,
      trunkFeatures,
    ),
  );
  const armSections = request.scope === "all" && request.fields.armSections !== undefined
    ? resolveHumanArmSections(request.fields.armSections, original, originals, preset.armEndMm)
    : new Map<string, (readonly [number, AutoMovieVector2Tuple])[]>();
  const legSections = request.scope === "all" && request.fields.legSections !== undefined
    ? resolveHumanLegSections(request.fields.legSections, original, originals)
    : new Map<string, (readonly [number, AutoMovieVector2Tuple])[]>();
  const {
    rootPorts,
    rootPrepared,
    rootLoop,
    nativeSeed,
    seedControls,
  }: ReturnType<typeof buildHumanF1NativeRoots> =
    buildHumanF1NativeRoots(
      {
        armSections,
        legSections,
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
      },
      preset,
    );
  if (request.scope === "tapes")
    return {
      scope: "tapes",
      trunk: family("trunk"),
      breast: family("breast"),
    };
  const mammary: ReturnType<typeof rootLoop> = rootLoop("breast", 1);
  let nativeAttachment: IAutoMovieHumanF1.IAssembly["nativeAttachment"];
  if (
    !humanF1NativeCalibrationSame(fields.wall.bustWall, zero.wall.bustWall) ||
    !humanF1NativeCalibrationSame(fields.wall.underbustWall, zero.wall.underbustWall) ||
    !humanF1NativeCalibrationSame(fields.roots.breast, zero.roots.breast)
  ) {
    const trunk: ReturnType<typeof family> = family("trunk");
    const breast: ReturnType<typeof family> = family("breast");
    const port: IAutoMovieHumanF1NativeRoot.IRootSpec = rootPorts.get(
      breast.name,
    )!;
    nativeAttachment = planHumanBreastAttachment(
      {
        trunk: originals.get(trunk.name)!,
        breast: originals.get(breast.name)!,
        loop: original.roots.breast[0],
        rail: preset.rail.breast,
      },
      {
        trunk: humanConicLoftSource(trunk),
        breast: humanConicLoftSource(breast),
        loop: mammary,
        rail: port.railDistances[0]!,
      },
      preset.wall.find(([name]) => name === "underbustWall")![1],
      projectionParams,
    );
    const { advance, wall }: IAutoMovieHumanBreastConnection.IAttachmentPlan =
      nativeAttachment.value;
    if (nativeAttachment.success && (wall.length !== 0 || advance !== 0)) {
      const host: IAutoMovieHumanConicLoft.IFamily = {
        ...trunk,
        reliefs: [...(trunk.reliefs ?? []), ...wall],
      };
      const mound = placeHumanBreastMound(
        breast,
        port.railDistances[0]!,
        advance,
        projectionParams.attachment,
      );
      generated.set("trunk", host);
      generated.set("breast", mound);
      const parent: IAutoMovieViewPart = humanConicLoftSource(host);
      for (const child of [
        mound,
        humanConicLoftMirror(mound, mound.name + ".mirror"),
      ]) {
        const previous = rootPorts.get(child.name)!;
        rootPorts.set(
          child.name,
          rootPrepared.get(child.name)!.resolve(humanConicLoftSource(child), {
            parent,
            loop: previous.loop,
            stationAdvance: Math.max(0, advance),
          }),
        );
      }
    }
  }
  const fullFields: IFields = request.fields;
  const handSites = [...humanHandScaleSites(
    fullFields,
    zero,
    preset.arm.find(([name]) => name === "wrist")![1],
    preset.extremities.hand,
  ), ...(armSections.get(original.body.hand.name) ?? [])].sort(([a], [b]) => a - b);
  const handProfile: AutoMovieHumanNativeScaleProfile.IScale =
    humanNativeScaleProfileCreate(handSites);
  const handFeatures: IAutoMovieLoftRelief[] =
    humanNativeFeatureLawResolve(
      original.body.hand.reliefs ?? [],
      bone.body.hand.reliefs ?? [],
      (net: IAutoMovieLoftRelief): AutoMovieVector2Tuple =>
        handProfile((net.stations.start + net.stations.end) / 2),
      identity,
    );
  const handPath: IAutoMovieViewAxis.IAxis =
    mapHumanMaterialAxis(original.body.hand, bone.body.hand);
  generated.set(
    "hand",
    make(
      original.body.hand,
      bone.body.hand,
      handProfile,
      handPath,
      measured(original.body.hand, handPath, handFeatures, handSites),
      identity,
      (net: IAutoMovieLoftRelief): AutoMovieVector2Tuple =>
        handProfile((net.stations.start + net.stations.end) / 2),
      handFeatures,
    ),
  );
  const { frames, eyeShift, earShift }: ReturnType<typeof placeHumanHeadAttachments> =
    placeHumanHeadAttachments(bone.frames, eyeParams, personSkinPoint);
  const headScale: AutoMovieVector2Tuple =
    humanCaliperRatios(fields.wall.headSkin, zero.wall.headSkin);
  generated.set(
    "ear",
    make(
      original.body.ear,
      bone.body.ear,
      (): AutoMovieVector2Tuple => headScale,
      translateHumanViewAxis(humanConicLoftAxis(bone.body.ear), earShift),
    ),
  );
  const nostrilScale: AutoMovieVector2Tuple =
    humanCaliperRatios(fullFields.roots.nose, zero.roots.nose);
  const [noseDepth, noseBreadth]: AutoMovieVector2Tuple = nostrilScale;
  const noseDepthExcess: number = Math.max(0, noseDepth - noseBreadth);
  const cutterAxis: IAutoMovieViewAxis.IAxis = rootPrepared
    .get(original.body.nose.name)!
    .cutterAxis(humanConicLoftAxis(original.nostril));
  // Provisional two-mode anterior translation (`humanNostrilAdvanceMm`): keeps
  // the nostril bore inside the projecting alar floor and clear of the
  // posterior nose-port band across nasal caliper sweeps.
  const advance: number = humanNostrilAdvanceMm(
    noseDepth,
    noseBreadth,
    nostrilAdvance,
  );
  const nostril: IAutoMovieHumanConicLoft.IFamily = make(
    original.nostril,
    bone.nostril,
    (): AutoMovieVector2Tuple => nostrilScale,
    translateHumanViewAxis(
      cutterAxis,
      AutoMovieGeometrySolidVector.scale(
        resolveHumanPlacementFrame("head", bone.frames).axes[0],
        advance,
      ),
    ),
  );
  const footSpread: boolean =
    fullFields.lengths.footLength !== zero.lengths.footLength ||
    fullFields.lengths.footBreadth !== zero.lengths.footBreadth;
  let fingerRatio: AutoMovieVector2Tuple | undefined;
  let toeRatio: AutoMovieVector2Tuple | undefined;
  let foot: IAutoMovieHumanSegmentFrame | undefined;
  let axes: ReturnType<typeof readHumanExtremityAxes> | undefined;
  const digits: IAutoMovieHumanF1.IDigit[] = bone.digits.map(
    (
      digit: IAutoMovieHumanF1.IDigit,
      k: number,
    ): IAutoMovieHumanF1.IDigit => {
      let size: AutoMovieVector2Tuple;
      if (digit.limb === "arm") {
        fingerRatio ??= humanCaliperRatios(
          fullFields.extremities.finger,
          zero.extremities.finger,
        );
        size = fingerRatio;
      } else {
        toeRatio ??= humanCaliperRatios(
          fullFields.extremities.toe,
          zero.extremities.toe,
        );
        size = toeRatio;
        if (footSpread) {
          foot ??= resolveHumanPlacementFrame("foot", bone.frames);
          axes ??= readHumanExtremityAxes(
            preset.placing.chain,
            preset.placing.points,
            preset.placing.directions,
          );
          size = carryHumanToeCalipers(
            toeRatio,
            fullFields.lengths,
            zero.lengths,
            axes.foot,
            foot,
            digit.family,
          );
        }
      }
      const prior = original.digits[k]!.family;
      const axis = mapHumanMaterialAxis(prior, digit.family);
      const extra = (digit.limb === "arm" ? armSections : legSections).get(prior.name);
      if (!extra)
        return { ...digit, family: make(prior, digit.family, () => size, axis) };
      // Keep the shared web at the base scale. A local phalanx edit must
      // not resize the knuckle rail or change the adjacent finger.
      const sites = [
        [prior.knots[0]!, size] as const,
        ...extra,
        [prior.knots.at(-1)!, size] as const,
      ].sort(([a], [b]) => a - b);
      const profile = humanNativeScaleProfileCreate(sites);
      const features = humanNativeFeatureLawResolve(
        prior.reliefs ?? [], digit.family.reliefs ?? [],
        (net) => profile((net.stations.start + net.stations.end) / 2), identity,
      );
      return {
        ...digit,
        family: make(prior, digit.family, profile, axis,
          [], identity, undefined, features, extra),
      };
    },
  );
  const body: typeof bone.body = {
    trunk: family("trunk"),
    arm: family("arm"),
    hand: family("hand"),
    leg: family("leg"),
    ear: family("ear"),
    nose: family("nose"),
    breast: family("breast"),
  };
  const roots: IAutoMovieHumanF1.IAssembly["roots"] = {
    arm: original.roots.arm,
    breast: [mammary, rootLoop("breast", -1)],
    nose: rootLoop("nose", 1),
    ear: original.roots.ear,
  };
  // The seam's along coordinate belongs to the AP chord, not the trunk's
  // station map. Its normalized original controls use that same root depth;
  // its new vertical rise is an explicit total-tissue geometric-mean prior.
  const hip: AutoMovieVector2Tuple = humanCaliperRatios(
    fields.wall.hipSkin,
    zero.wall.hipSkin,
  );
  const crotchProfile: IAutoMovieHumanF1.IAssembly["crotchProfile"] =
    scaleHumanCrotchProfile(original.crotchProfile, hip[0], hip[1]);
  return {
    scope: "all",
    assembly: {
      frames,
      reference: bone.reference,
      direction: bone.direction,
      body,
      digits,
      nostril,
      roots,
      nativePorts: rootPorts,
      ...(nativeAttachment === undefined ? {} : { nativeAttachment }),
      nativeNoseDepthExcess: noseDepthExcess,
      nativeSeed,
      nativeSeedControls: seedControls,
      crotchProfile,
      families: [
        ...Object.values(body),
        ...digits.map(
          (
            digit: IAutoMovieHumanF1.IDigit,
          ): IAutoMovieHumanConicLoft.IFamily => digit.family,
        ),
        nostril,
      ],
      station: (name: string, from: number, length?: number): number => {
        const map: ICreateMap | undefined = maps.get(name);
        if (map === undefined)
          throw new Error("native material map absent for " + name);
        return length === undefined
          ? map.forward(from)
          : map.forward(from + length) - map.forward(from);
      },
      point: (name: string): AutoMovieVector3Tuple => {
        const point: AutoMovieVector3Tuple = bone.point(name);
        const owner: string | undefined = preset.placing.points[name]?.frame;
        if (owner === "ear")
          return AutoMovieGeometrySolidVector.add(point, earShift);
        if (owner === "eye")
          return AutoMovieGeometrySolidVector.add(point, eyeShift);
        return name === "armpit" || name === "breastFan"
          ? personSkinPoint(point)
          : point;
      },
    },
  };
}

type IFields = IAutoMovieHumanF1NativeLaw.IFields;

interface ICreateMapsEntry {
  forward: (s: number) => number;
}

interface ICreateMap {
  forward: (s: number) => number;
}
