import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieConstructionSeed,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1NativeRoot,
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieLoftRelief,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "../AutoMovieHumanConicLoft";
import { AutoMovieHumanPathRuns } from "../AutoMovieHumanPathRuns";
import { AutoMovieHumanF1BreastProjection } from "../AutoMovieHumanF1BreastProjection";
import { AutoMovieHumanF1NativeCalibration } from "../AutoMovieHumanF1NativeCalibration";
import { AutoMovieHumanF1NativePath } from "../AutoMovieHumanF1NativePath";
import { AutoMovieHumanF1NativeRootLaw } from "../AutoMovieHumanF1NativeRootLaw";
import { AutoMovieHumanF1RootRails } from "../AutoMovieHumanF1RootRails";
import { AutoMovieHumanF1TrunkLength } from "../AutoMovieHumanF1TrunkLength";
import { AutoMovieHumanNativeControlLaw } from "../AutoMovieHumanNativeControlLaw";
import { AutoMovieHumanNativeFamily } from "../AutoMovieHumanNativeFamily";
import { AutoMovieHumanNativeFeatureLaw } from "../AutoMovieHumanNativeFeatureLaw";
import { AutoMovieHumanNativeScaleProfile } from "../AutoMovieHumanNativeScaleProfile";
import { AutoMovieHumanPeriodicRailRange } from "../AutoMovieHumanPeriodicRailRange";
import { AutoMovieHumanSegmentFrame } from "../AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanF1NativeBuild } from "./AutoMovieHumanF1NativeBuild";
import { AutoMovieHumanF1NativeRootContact } from "./AutoMovieHumanF1NativeRootContact";
import { AutoMovieHumanF1 } from "../AutoMovieHumanF1";

/*
 * Create F1 native root sources.
 */
export namespace AutoMovieHumanF1NativeRoots {
  /*
   * Generate all requested native root sources from the shared original
   * definitions before dependent assembly.
   */
  export function create(context: IContext): IResult {
    const {
      request,
      original,
      bone,
      originals,
      zero,
      rootCalibrations,
      projectionOwner,
      family,
      maps,
      generated,
      skinPoint,
      rootMove,
      targets,
      measured,
    }: IContext = context;
    const fields: AutoMovieHumanF1NativeBuild.Request["fields"] =
      request.fields;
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
      return AutoMovieHumanNativeScaleProfile.create(
        AutoMovieHumanF1NativeCalibration.ARM.map(
          ([name, station]: readonly [keyof IFields["arm"], number]): readonly [
            number,
            AutoMovieVector2Tuple,
          ] => [
            name === "wrist" ? AutoMovieHumanF1.ARM_TO_MM : station,
            AutoMovieHumanF1NativeCalibration.ratio(
              complete().arm[name],
              zero.arm[name],
            ),
          ],
        ),
      );
    }

    // One jet-carrying profile down the leg and on to the foot's site: the ankle's ratio is held to its site,
    // then the endpoint-flat quintic reaches the foot's, as the former ankle switch read it.
    function leg(): AutoMovieHumanNativeScaleProfile.IScale {
      return AutoMovieHumanNativeScaleProfile.create([
        ...AutoMovieHumanF1NativeCalibration.LEG.map(
          ([name, station]: readonly [keyof IFields["leg"], number]): readonly [
            number,
            AutoMovieVector2Tuple,
          ] => [
            station,
            AutoMovieHumanF1NativeCalibration.ratio(
              complete().leg[name],
              zero.leg[name],
            ),
          ],
        ),
        [
          AutoMovieHumanF1NativeCalibration.EXTREMITIES.foot,
          AutoMovieHumanF1NativeCalibration.ratio(
            complete().extremities.foot,
            zero.extremities.foot,
          ),
        ],
      ]);
    }
    const rootPorts: Map<string, IAutoMovieHumanF1NativeRoot.IRootSpec> =
      new Map();
    const rootPrepared: Map<string, IAutoMovieHumanF1NativeRoot.IPrepared> =
      new Map();
    const rootFailures: string[] = [];
    const parentSource: IAutoMovieViewPart = AutoMovieHumanConicLoft.source(
      family("trunk"),
    );
    const trunkMap: AutoMovieHumanPathRuns.IMap =
      AutoMovieHumanF1TrunkLength.map(bone.frames, bone.point("axisCrown"));
    /*
     * Reuse original calibration and resolve a current candidate from the same
     * wall/field invocation.
     */
    /*
     * The original root's calibration, read once per side from the original sources.
     */
    function calibrationOf(
      name: "arm" | "breast" | "nose",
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
          name === "arm"
            ? AutoMovieHumanF1RootRails.forArm(side)
            : name === "nose"
              ? AutoMovieHumanF1.NOSE_RAILS_MM
              : [AutoMovieHumanF1NativeCalibration.RAIL.breast];
        calibration = AutoMovieHumanF1NativeRootLaw.calibrate({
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
            station:
              prior.knots[0]! + AutoMovieHumanF1NativeCalibration.RAIL[name],
            depth: zero.roots[name].depth,
            breadth: zero.roots[name].breadth,
          },
          basis: part.axis.at(
            prior.knots[0]! + AutoMovieHumanF1NativeCalibration.RAIL[name],
          ),
        });
        rootCalibrations.set(key, calibration);
      }
      return calibration;
    }
    /*
     * How the trunk's map stretches the wall under a root along the trunk's path: the breast's root spans the chest from the inframammary
     * fold toward the axilla, where the map's ratio follows the chest point's and the axilla's covariation
     * (`AutoMovieHumanF1TrunkLength`), so the root and the mound on it stretch with the wall. The map's mean ratio over the root's
     * stations multiplies the root's caliper along the trunk (its chart's u, `breast.up`). Moved rigidly by the wall at its anchor
     * instead, the breast stood 8 mm off the wall under it at a tenth more trunk length, a rim round its foot.
     */
    function wallStretch(name: keyof IFields["roots"]): number {
      if (name !== "breast" || trunkMap === AutoMovieHumanPathRuns.identity)
        return 1;
      const stations: number[] = calibrationOf(name, 1).charts.map(
        ([station]: [number, number]): number => station,
      );
      const [low, high]: [number, number] = [
        Math.min(...stations),
        Math.max(...stations),
      ];
      return (trunkMap(high) - trunkMap(low)) / (high - low);
    }
    /*
     * The root's caliper ratio, with the wall's stretch along the trunk.
     */
    function rootScale(name: keyof IFields["roots"]): AutoMovieVector2Tuple {
      const r: AutoMovieVector2Tuple = AutoMovieHumanF1NativeCalibration.ratio(
        rootField(name),
        zero.roots[name],
      );
      const k: number = wallStretch(name);
      return k === 1 ? r : [r[0] * k, r[1]];
    }
    /*
     * The arm's root, held through its shoulder turn: the armscye is levelled in the arm's caliper frame at station 42, inside the turn's
     * window (from its first run end less its half length to that end plus it), so a bone's length past the turn stretches the path
     * only beyond the window. Carried by the material map's blend across the turn, a shorter upper arm moved station 42's frame by
     * 0.9 mm and the armscye's level solve refused the arm on its fold arc under the arm. The hold's window is a tenth of the turn's half.
     */
    function armHold(prior: IAutoMovieHumanConicLoft.IFamily): {
      station: number;
      window: number;
    } {
      const ends: number[] = AutoMovieHumanPathRuns.joints(
        prior.centres,
        prior.halves,
      );
      const half: number = prior.halves[0]!;
      return { station: ends[1]! + half + half / 10, window: half / 10 };
    }
    function prepareRoot(
      name: "arm" | "breast" | "nose",
      side: 1 | -1,
    ): IAutoMovieHumanF1NativeRoot.IPrepared {
      const key: string =
        original.body[name].name + (side < 0 ? ".mirror" : "");
      const calibration: IAutoMovieHumanF1NativeRoot.ICalibration =
        calibrationOf(name, side);
      const prepared: IAutoMovieHumanF1NativeRoot.IPrepared =
        AutoMovieHumanF1NativeRootLaw.prepare(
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
        const rail: number =
          prior.knots[0]! + AutoMovieHumanF1NativeCalibration.RAIL[name];
        const originalRange: readonly [number, number] =
          name === "arm" || name === "nose"
            ? AutoMovieHumanPeriodicRailRange.of(
                name === "arm"
                  ? AutoMovieHumanF1RootRails.arm
                  : AutoMovieHumanF1.NOSE_RAILS_MM,
              )
            : [
                AutoMovieHumanF1NativeCalibration.RAIL[name],
                AutoMovieHumanF1NativeCalibration.RAIL[name],
              ];
        const originalMinimum: number = prior.knots[0]! + originalRange[0],
          originalMaximum: number = prior.knots[0]! + originalRange[1];
        const prepared: IAutoMovieHumanF1NativeRoot.IPrepared | undefined =
          name === "leg" ? undefined : prepareRoot(name, 1);
        const priorAxis: IAutoMovieViewAxis.IAxis =
          AutoMovieHumanConicLoft.axis(prior);

        // The bone-placed path in material stations, and whether a segment length moved the arm's runs. Unmoved, the arm's skin root
        // is the original path carried by the root law, as before; moved, it is the person's own path carried the same way, so
        // root and bone keep one set of section planes through the handoff below.
        //
        // The leg's root is the pelvis's: its first ring stands 104 mm down its path, on the trunk's end, so the stretch up to the
        // handoff's middle is held (`AutoMovieHumanMaterialPath.IHold`) and its skin root stays the original path on its skin
        // datum. Carried by the thigh's ratio from the hip centre instead, a thigh 0.9 times as long lifted that ring 10.4 mm into
        // the trunk's end and the split's band folded along the rail (a level light line across each thigh, round of 19:00).
        const legRelease: number =
          originalMaximum +
          Math.sqrt(rootField(name).depth * rootField(name).breadth) / 2;
        const boneAxis: IAutoMovieViewAxis.IAxis =
          AutoMovieHumanF1NativePath.create(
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
        const moved: boolean =
          name === "arm" &&
          !AutoMovieHumanF1NativePath.unchanged(prior, placed);
        // The bone's path already carries the chain's move of the root's first centre (a trunk length moves the thorax and
        // its children), and the root law adds the wall's own move at its anchor (`AutoMovieHumanF1NativeRootLaw.prepare`).
        // The chain's move is taken out of the bone's path before the law carries it, so the root follows the wall once:
        // carried twice, a tenth longer trunk lifted the arm's root 97 mm for the wall's 51 and the root's level solve refused it.
        const chainMove: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
          placed.centres[0]! as AutoMovieVector3Tuple,
          prior.centres[0]! as AutoMovieVector3Tuple,
        );
        const skin: IAutoMovieViewAxis.IAxis =
          prepared !== undefined
            ? moved
              ? prepared.cutterAxis(
                  chainMove.every((x: number): boolean => x === 0)
                    ? boneAxis
                    : AutoMovieHumanF1NativeCalibration.translated(
                        boneAxis,
                        AutoMovieHumanSegmentFrame.scale(chainMove, -1),
                      ),
                )
              : prepared.axis
            : AutoMovieHumanF1NativeCalibration.translated(
                priorAxis,
                // f1's skin datum moved with the pelvis: the leg's root is the pelvis's.
                AutoMovieHumanSegmentFrame.add(
                  AutoMovieHumanSegmentFrame.sub(
                    skinPoint(priorAxis.at(0).origin),
                    priorAxis.at(0).origin,
                  ),
                  rootMove,
                ),
              );

        // The part's own scale past its root, as a station function with its jet (the native source applies it
        // to the source function, not at knots): the limb's site profile, or the root ratio for a rigid part.
        const own: AutoMovieHumanNativeScaleProfile.IScale =
          name === "arm"
            ? arm()
            : name === "leg"
              ? leg()
              : AutoMovieHumanNativeScaleProfile.constant(rootRatio);
        // The breast's projection scales its path about the chest wall's foot; at F1's own projection this is the identity path.
        const path: IAutoMovieHumanNativeProjectionPath.IPrepared | undefined =
          name === "breast"
            ? projectionOwner.project(
                originals.get(prior.name)!,
                skin,
                fields.breastProjection,
                // The mound scales about the chest wall's foot, as the trunk round its loop does (`AutoMovieHumanF1BreastProjection`).
                AutoMovieHumanF1BreastProjection.prepare(original, originals)
                  .origin,
                AutoMovieHumanF1BreastProjection.shift(
                  AutoMovieHumanF1BreastProjection.prepare(original, originals),
                  fields.breastProjection / zero.breastProjection,
                  AutoMovieHumanSegmentFrame.sub(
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
          AutoMovieHumanNativeFeatureLaw.resolve(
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
          if (
            request.scope === "all" &&
            (name === "arm" || name === "breast")
          ) {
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
            ? AutoMovieHumanNativeControlLaw.root(
                skin,
                boneAxis,
                maximumRail,
                release,
              )
            : (path?.axis ?? AutoMovieHumanNativeControlLaw.skinPath(skin));
        // The root ratio is handed over to the limb's profile between the rail and the release; a rigid part
        // keeps the root ratio at every station.
        const scales: AutoMovieHumanNativeScaleProfile.IScale =
          name === "arm" || name === "leg"
            ? AutoMovieHumanNativeScaleProfile.handoff(
                AutoMovieHumanNativeScaleProfile.constant(rootRatio),
                own,
                maximumRail,
                release,
              )
            : AutoMovieHumanNativeScaleProfile.constant(rootRatio);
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
            ? AutoMovieHumanF1NativeCalibration.ARM.filter(
                ([key]): boolean => key !== "wrist",
              ).map(([key, s]): readonly [number, AutoMovieVector2Tuple] => [
                s,
                AutoMovieHumanF1NativeCalibration.ratio(
                  complete().arm[key],
                  zero.arm[key],
                ),
              ])
            : name === "leg"
              ? [
                  ...AutoMovieHumanF1NativeCalibration.LEG.map(
                    ([key, s]): readonly [number, AutoMovieVector2Tuple] => [
                      s,
                      AutoMovieHumanF1NativeCalibration.ratio(
                        complete().leg[key],
                        zero.leg[key],
                      ),
                    ],
                  ),
                  [
                    AutoMovieHumanF1NativeCalibration.EXTREMITIES.foot,
                    AutoMovieHumanF1NativeCalibration.ratio(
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
          AutoMovieHumanNativeFamily.create({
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
                (
                  requirement,
                ): AutoMovieHumanNativeFamily.ISpec["protection"][number] => ({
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
    /*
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
      const result: AutoMovieHumanF1NativeRootContact.IResult =
        AutoMovieHumanF1NativeRootContact.create(
          spec,
          before,
          AutoMovieHumanConicLoft.source(family),
          seed,
          hostFace,
          AutoMovieHumanConicLoft.source(host),
        );
      seedControls.set(family.name, result.observation);
      return result.seed;
    }
    /*
     * Every native port reads the same resolved original-control root definition.
     */
    function rootLoop(
      name: "arm" | "breast" | "nose",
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
}
type IFields = IAutoMovieHumanF1NativeLaw.IFields;

type ISize = IAutoMovieHumanF1NativeLaw.ISize;

/*
 * Actual source-stage inputs; this is not a partial assembled person.
 */
interface IContext {
  /*
   * Closed all/tape candidate field request.
   */
  request: AutoMovieHumanF1NativeBuild.Request;
  /*
   * Borrowed complete original assembly and placed bone assembly.
   */
  original: IAutoMovieHumanF1.IAssembly;
  bone: IAutoMovieHumanF1.IAssembly;
  /*
   * Same immutable original source controls and actual calibration.
   */
  originals: ReadonlyMap<string, IAutoMovieViewPart>;
  zero: IFields;
  /*
   * One prepared invocation's original port calibration cache.
   */
  rootCalibrations: Map<string, IAutoMovieHumanF1NativeRoot.ICalibration>;
  /*
   * Same immutable original endpoint datum for complete and tape construction.
   */
  projectionOwner: IAutoMovieHumanNativeProjectionPath.IProjectionOwner;
  /*
   * Already defined original trunk source, not a completed loft.
   */
  family: (
    name: keyof IAutoMovieHumanF1.IAssembly["body"],
  ) => IAutoMovieHumanConicLoft.IFamily;
  /*
   * Existing physical material station maps, filled by the same source
   * builders.
   */
  maps: Map<string, IContext.IMapsEntry>;
  /*
   * Actual current source definitions generated by this stage.
   */
  generated: Map<
    keyof IAutoMovieHumanF1.IAssembly["body"],
    IAutoMovieHumanConicLoft.IFamily
  >;
  /*
   * Existing qualified skin field used only by the retained leg/split owner.
   */
  skinPoint: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple;

  /**
   * How far the person's pelvis stands from f1's, mm: the leg's skin root moves
   * with it.
   */
  rootMove: AutoMovieVector3Tuple;
  /*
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

/** Named shapes of `IContext`. */
namespace IContext {
  export interface IMapsEntry {
    forward: (s: number) => number;
  }
}

/*
 * Complete root-stage result, returned only after all independent source
 * admission causes are collected.
 */
interface IResult {
  /*
   * Shared port definitions for actual source identities.
   */
  rootPorts: Map<string, IAutoMovieHumanF1NativeRoot.IRootSpec>;
  /*
   * Same range-independent path/seed candidates used by dependent cutters.
   */
  rootPrepared: Map<string, IAutoMovieHumanF1NativeRoot.IPrepared>;
  /*
   * Same root owner transports actual scoped cutter material controls before
   * search.
   */
  nativeSeed: (
    family: IAutoMovieHumanConicLoft.IFamily,
    seed: IAutoMovieHumanF1NativeRoot.ISeed,
    hostFace: string,
  ) => IAutoMovieConstructionSeed;
  /*
   * Strict loop lookup from this same invocation's completed root definitions.
   */
  rootLoop: (
    name: "arm" | "breast" | "nose",
    side: 1 | -1,
  ) => IAutoMovieConstructionPortLoop;
  /*
   * Invocation-local detached seed endpoint/mid observations, populated by
   * construction.
   */
  seedControls: Map<string, IAutoMovieHumanF1NativeRoot.ISeedTransport>;
}
