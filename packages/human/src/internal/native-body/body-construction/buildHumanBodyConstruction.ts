import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  IAutoMovieConstructionBandProfile,
  IAutoMovieConstructionFill,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanRootMerge } from "../../../generation/anatomy/AutoMovieHumanRootMerge";
import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";
import { canShareHumanConicLoftResolver } from "../../conic/conic-loft/canShareHumanConicLoftResolver";
import type { IHumanConstructionClusterCache } from "../../construction-cache/IHumanConstructionClusterCache";
import type { IHumanConstructionPhaseTimer } from "../../construction-cache/IHumanConstructionPhaseTimer";
import { createHumanConstructionPhaseTimer } from "../../construction-cache/createHumanConstructionPhaseTimer";
import type { IHumanConstructionProfile } from "../../construction-profile/IHumanConstructionProfile";
import type { IHumanEyeConstructionParams } from "../../head/eye-construction/IHumanEyeConstructionParams";
import { cutHumanEyeOrbit } from "../../head/eye-construction/cutHumanEyeOrbit";
import type { IHumanMouthConstructionParams } from "../../head/mouth-construction/IHumanMouthConstructionParams";
import { cutHumanMouth } from "../../head/mouth-construction/cutHumanMouth";
import { prepareHumanArmJoin } from "../../limbs/arm-root-chords/prepareHumanArmJoin";
import { compileHumanDigitRegistrations } from "../../limbs/digit-roots/compileHumanDigitRegistrations";
import type { IHumanDigitNailResult } from "../../limbs/nails/IHumanDigitNailResult";
import type { IHumanResolvedDigitNailParams } from "../../limbs/nails/IHumanResolvedDigitNailParams";
import { applyHumanNailBed } from "../../limbs/nails/applyHumanNailBed";
import { buildHumanDigitNail } from "../../limbs/nails/buildHumanDigitNail";
import { resolveHumanDigitNailParams } from "../../limbs/nails/resolveHumanDigitNailParams";
import { buildHumanBreastFanFill } from "../../trunk-connections/breast-projection/buildHumanBreastFanFill";
import { buildHumanCrotchHostCut } from "../../trunk-connections/crotch-split/buildHumanCrotchHostCut";
import { separateHumanThighSections } from "../../trunk-connections/thigh-separation/separateHumanThighSections";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import { createHumanAssemblyChart } from "../placement/createHumanAssemblyChart";
import type { placeHumanAssembly } from "../placement/placeHumanAssembly";
import { resolveHumanPlacementFrame } from "../placement/resolveHumanPlacementFrame";
import { computeHumanNosePortRetreat } from "../port-loop/computeHumanNosePortRetreat";
import { retractHumanSectionExtremes } from "../section-offset/retractHumanSectionExtremes";
import { stretchHumanCutterMouth } from "../section-offset/stretchHumanCutterMouth";
import type { IHumanConstructionLeaves } from "./IHumanConstructionLeaves";
import type { IHumanConstructionTopology } from "./IHumanConstructionTopology";
import { prepareHumanConstructionLeaves } from "./prepareHumanConstructionLeaves";
import { resolveHumanBodyScope } from "./resolveHumanBodyScope";

/**
 * Sew a placed human figure from its segment topology and construction
 * parameters. Bilateral parts share canonical source sections and mirror
 * across z = 0. A neutral shoulder request stops before the distal joins.
 */
export function buildHumanBodyConstruction(
  topology: IHumanConstructionTopology,
  placed: ReturnType<typeof placeHumanAssembly>,
  layer: number,
  neutralShoulder: 1 | -1 | undefined,
  params: IHumanBodyConstructionParams,
  profile: IHumanConstructionProfile | undefined,
  overriddenPhaseFaces: ReadonlySet<string> | undefined,
  includeMouthAperture: boolean,
  clusterCache: IHumanConstructionClusterCache | undefined,
  includeHeadCuts: boolean,
): {
  root: IAutoMovieConstructionNode;
  sources: ReadonlyMap<string, IAutoMovieViewPart>;
  lofts?: ReadonlyMap<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>;
  fills: IAutoMovieConstructionFill[];
  mouth?: IAutoMovieHumanMouthConstruction.IOutput | { readonly mouth: IAutoMovieHumanOralAnatomy };
} {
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
  const { sampling, bands, nostril: nostrilParams, crotch }: IHumanBodyConstructionParams =
    params;
  const leaves: IHumanConstructionLeaves = prepareHumanConstructionLeaves(
    placed,
    sampling,
    layer,
    phaseTimer,
    profile,
    overriddenPhaseFaces,
    clusterCache,
  );
  const { sources, lofts, resolvers, resolverFor, leaf, twin }: IHumanConstructionLeaves = leaves;
  const digits: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
  const registered: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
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
  // A digit with its nail's bed, made once from its own skin; its twin's bed is the reflection's.
  function bedded(name: string): IAutoMovieHumanConicLoft.IFamily {
    let family: IAutoMovieHumanConicLoft.IFamily | undefined =
      digits.get(name);
    if (family !== undefined) {
      if (profile !== undefined) profile.digitNailsCacheHits += 1;
      return family;
    }
    const skin: IAutoMovieHumanConicLoft.IFamily = digitSkins.get(name)!;
    const nail: IHumanResolvedDigitNailParams = resolveHumanDigitNailParams(
      name,
      params.nails,
    );
    let nailCacheKey: string | undefined;
    if (clusterCache !== undefined) {
      const nailFrame: IAutoMovieHumanSegmentFrame | undefined =
        placed.frames.get(nail.rows[0].segment);
      nailCacheKey = clusterCache.keyOf(["nail", skin, nailFrame, nail]);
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
        const made: IHumanDigitNailResult = measureIf(
          "nails.bedded.build",
          (): IHumanDigitNailResult =>
            buildHumanDigitNail(
              skin,
              placed.frames,
              nail,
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
            applyHumanNailBed(skin, made.nail),
        );
      },
    );
    if (clusterCache !== undefined && nailCacheKey !== undefined)
      clusterCache.setNail(nailCacheKey, family);
    if (profile !== undefined) profile.digitNailsBuilt += 1;
    digits.set(name, family);
    return family;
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
      resolveHumanBodyScope(placed, "trunk", params, topology.armEndMm).family,
      placed.station(trunk, sampling.groinStationMm),
      sampling.groinLayerMm,
      layer,
      Infinity,
      placed.station(trunk, sampling.crownStationMm),
    );
  }
  // Both sides share one paired profile and dimensional scale.
  const armRoot: ReturnType<typeof prepareHumanArmJoin> =
    prepareHumanArmJoin(params.armRoot, bands.armRoot);
  const armScale: number = AutoMovieHumanRootMerge.size(placed.body.arm) /
    AutoMovieHumanRootMerge.size(stored(placed.body.arm.name));
  const armScope: ReturnType<typeof resolveHumanBodyScope> =
    resolveHumanBodyScope(placed, "arm", params, topology.armEndMm);
  function armLeaf(side: 1 | -1): {
    node: IAutoMovieConstructionNode;
    face: string;
  } {
    const family: IAutoMovieHumanConicLoft.IFamily =
      side > 0 ? armScope.family : twin(armScope.family);
    return {
      node: leaf(
        family,
        -Infinity,
        sampling.webLayerMm,
        armRoot.layer,
        armScope.wallDomain[1],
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
      chords: armRoot.chords,
      hostChords: armRoot.hostChords,
      scale: armScale,
      along: true,
      mirrored: side < 0,
      columns: armRoot.columns,
      rows: armRoot.rows,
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
    const { stationShare, phase, radiusMm } = armRoot.foldFill;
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

  // Shoulder-only construction ends above, before any digit registration.
  const digitSkins: ReadonlyMap<string, IAutoMovieHumanConicLoft.IFamily> =
    compileHumanDigitRegistrations(placed.digits, params.digitRoots);
  const legScope: ReturnType<typeof resolveHumanBodyScope> =
    resolveHumanBodyScope(placed, "leg", params, topology.armEndMm);
  const handScope: ReturnType<typeof resolveHumanBodyScope> =
    resolveHumanBodyScope(placed, "hand", params, topology.armEndMm);
  function limb(
    which: "arm" | "leg",
    side: 1 | -1,
  ): { node: IAutoMovieConstructionNode; face: string } {
    const scope: ReturnType<typeof resolveHumanBodyScope> = which === "arm"
      ? handScope
      : legScope;
    const family: IAutoMovieHumanConicLoft.IFamily =
      side > 0 ? scope.family : twin(scope.family);
    let node: IAutoMovieConstructionNode = leaf(
      family,
      -Infinity,
      sampling.webLayerMm,
      layer,
      scope.wallDomain[1],
    );
    for (const { digit, chords, places } of params.digitRoots[which]) {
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
          const loftsBefore: number =
            profile?.phases["rootMerge.register.loftCreate"]?.calls ?? 0;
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
            profile.viewLoftsBuilt +=
              (profile.phases["rootMerge.register.loftCreate"]?.calls ?? 0) -
              loftsBefore;
          }
        }
        registered.set(digit, own);
      }
      const part: IAutoMovieHumanConicLoft.IFamily =
        side > 0 ? own : twin(own);
      const digitBand:
        | { readonly columns: number; readonly rows: number }
        | undefined =
        which === "arm" ? bands.digitRoot?.finger : bands.digitRoot?.toe;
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
    const [left, right]: [IAutoMovieViewPart, IAutoMovieViewPart] =
      phaseTimer.measure(
        "thighSeparation",
        (): [IAutoMovieViewPart, IAutoMovieViewPart] =>
          separateHumanThighSections(
            sources.get(legs[0]!.face)!,
            sources.get(legs[1]!.face)!,
            placed.station(placed.body.leg.name, topology.kneeStationMm),
            params.thighSeparation,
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
    const breastPort = placed.nativePorts?.get(breast.name);
    root = {
      type: "port",
      name: "mammary." + breast.name,
      host: root,
      hostFace: trunk,
      loop: portLoopFor(placed.roots.breast[side > 0 ? 0 : 1], bands.shoulderColumns),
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
  const nosePort = placed.nativePorts?.get(placed.body.nose.name);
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
    loop: portLoopFor(placed.roots.nose, bands.noseColumns),
    band: "band." + placed.body.nose.name,
    part: leaf(resolveHumanBodyScope(placed, "nose", params, topology.armEndMm).family),
    partFace: placed.body.nose.name,
    partEnd: "bottom",
    rail:
      nosePort === undefined
        ? reach(placed.body.nose, Math.min(...topology.noseRailsMm)) / 1000
        : (Math.min(...nosePort.railDistances) - noseRailRetreat) / 1000,
    rails:
      nosePort === undefined
        ? topology.noseRailsMm.map(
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
  for (const side of [1, -1] as const) {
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
  const trunkLeafKey: string | undefined = leaves.trunkLeafKey;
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
              AutoMovieGeometryViewLoft.create(trunkPart),
          );
          if (profile !== undefined) profile.viewLoftsBuilt += 1;
          lofts.set(trunkPart, trunkLoft);
          clusterCache.setTrunkLoft(trunkLeafKey, trunkLoft);
        }
      } else {
        trunkLoft = phaseTimer.measure(
          "trunkLoft",
          (): IAutoMovieViewLoft.IResult =>
            AutoMovieGeometryViewLoft.create(trunkPart),
        );
        if (profile !== undefined) profile.viewLoftsBuilt += 1;
        lofts.set(trunkPart, trunkLoft);
      }
    }
    trunkSurface = trunkLoft.surface ?? undefined;
  }
  const mouthParams: IHumanMouthConstructionParams =
    bands.mouthPort === undefined
      ? params.head.mouth
      : {
          ...params.head.mouth,
          partStepMm: bands.mouthPort.rowStepMm,
          port: {
            ...params.head.mouth.port,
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
      resolveHumanPlacementFrame("pelvis", placed.frames);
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
      mouthParams.jawOffsetMm === undefined || mouthParams.gonionOffsetMm === undefined
        ? placed.point("globe")
        : null,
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
        cutHumanMouth(
          { point: placed.point, chart: createHumanAssemblyChart(placed) },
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
      ? params.head.eye
      : {
          ...params.head.eye,
          eyelidPort: {
            ...params.head.eye.eyelidPort,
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
        cutHumanEyeOrbit(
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
