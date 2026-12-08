import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1NativeRoot,
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanConicLoft } from "../AutoMovieHumanConicLoft";
import { AutoMovieHumanF1BreastProjection } from "../AutoMovieHumanF1BreastProjection";
import { AutoMovieHumanF1NativeCalibration } from "../AutoMovieHumanF1NativeCalibration";
import { AutoMovieHumanF1NativePath } from "../AutoMovieHumanF1NativePath";
import { AutoMovieHumanF1Placement } from "../AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../AutoMovieHumanF1Placing";
import { AutoMovieHumanF1SegmentLengths } from "../AutoMovieHumanF1SegmentLengths";
import { AutoMovieHumanF1TrunkLength } from "../AutoMovieHumanF1TrunkLength";
import { AutoMovieHumanNativeFamily } from "../AutoMovieHumanNativeFamily";
import { AutoMovieHumanNativeFeatureLaw } from "../AutoMovieHumanNativeFeatureLaw";
import { AutoMovieHumanNativeScaleProfile } from "../AutoMovieHumanNativeScaleProfile";
import { AutoMovieHumanNativeSourceLaw } from "../AutoMovieHumanNativeSourceLaw";
import { AutoMovieHumanPathRuns } from "../AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "../AutoMovieHumanSegmentFrame";
import { AutoMovieHumanF1EyeConstruction } from "./AutoMovieHumanF1EyeConstruction";
import { AutoMovieHumanF1NativeRoots } from "./AutoMovieHumanF1NativeRoots";

/*
 * Qualified native field/source construction under one immutable original
 * invocation.
 */
export namespace AutoMovieHumanF1NativeBuild {
  /*
   * The actual complete-source or two-family tape request, never a padded
   * partial figure.
   */
  export type Request = IRequestAll | IRequestTapes;
  /*
   * Complete assembly or the two exact tape-family definitions from that same
   * builder.
   */
  export type Result = IResultAll | IResultTapes;
  /*
   * Build the shared original source definitions and dependent complete
   * assembly without lofting.
   */
  export function create(
    request: Request,
    original: IAutoMovieHumanF1.IAssembly,
    bone: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
    zero: IFields,
    rootCalibrations: Map<string, IAutoMovieHumanF1NativeRoot.ICalibration>,
    projectionOwner: IAutoMovieHumanNativeProjectionPath.IProjectionOwner,
    breastProjection: AutoMovieHumanF1BreastProjection.IPrepared,
  ): Result {
    const fields: Request["fields"] = request.fields;
    const groups: Record<string, Record<string, ISize>> = request.scope ===
    "all"
      ? {
          wall: request.fields.wall,
          roots: request.fields.roots,
          arm: request.fields.arm,
          leg: request.fields.leg,
          extremities: request.fields.extremities,
        }
      : { wall: fields.wall, roots: fields.roots };
    for (const [group, entries] of Object.entries(groups))
      for (const [name, value] of Object.entries(entries))
        if (value.depth <= 0 || value.breadth <= 0)
          throw new Error(
            "positive native calipers required at " + group + "." + name,
          );
    if (fields.breastProjection <= 0)
      throw new Error("breastProjection must be positive");
    // Lengths enter through each family's course in material stations (NativeCourse).
    const trunkAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(
      original.body.trunk,
    );
    // The person's trunk course in f1's material stations: the trunk's length stretches it between the hip centres and suprasternale.
    // How far the pelvis moved: a person's legs stand the figure on the floor (`AutoMovieHumanF1SegmentLengths.stand`).
    const rootMove: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      AutoMovieHumanF1Placement.frame("pelvis", bone.frames).origin,
      AutoMovieHumanF1Placement.frame("pelvis").origin,
    );
    const unmoved: boolean = rootMove.every((x: number): boolean => x === 0);
    const trunkMap: AutoMovieHumanPathRuns.IMap =
      AutoMovieHumanF1TrunkLength.map(bone.frames, bone.point("axisCrown"));
    const trunkPath: IAutoMovieViewAxis.IAxis =
      AutoMovieHumanF1NativePath.trunk(bone.body.trunk, bone.frames);
    const trunkFrame: IAutoMovieLoftSectionFrame = trunkAxis.at(0);
    const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
      AutoMovieHumanSegmentFrame.cross(trunkFrame.v, trunkFrame.u),
    );
    function stationOf(point: AutoMovieVector3Tuple): number {
      return AutoMovieHumanSegmentFrame.dot(
        AutoMovieHumanSegmentFrame.sub(point, trunkFrame.origin),
        tangent,
      );
    }
    const sites: (readonly [number, AutoMovieVector2Tuple])[] = AutoMovieHumanF1NativeCalibration.WALL.map(
      ([name, station]: readonly [keyof IFields["wall"], number]): readonly [
        number,
        AutoMovieVector2Tuple,
      ] => [station, AutoMovieHumanF1NativeCalibration.ratio(fields.wall[name], zero.wall[name])],
    );
    // At the shoulder's joint the trunk is as broad as the joints stand apart: its wall there is the girdle's, not the chest's tissue.
    // MakeHuman's weight targets hold it so: from the average to the greatest weight the trunk's side moves 4.5 to 6 % at the chest and
    // 0.3 to 0.8 % at the joint's height, and the joint not at all.
    const joint = (frames: IAutoMovieHumanF1.IAssembly["frames"]): number =>
      AutoMovieHumanF1Placement.frame("humerus", frames).origin[2];
    const shoulder: number = stationOf(
      AutoMovieHumanF1Placement.frame("humerus", original.frames)
        .origin as AutoMovieVector3Tuple,
    );
    const wall: (station: number) => AutoMovieVector2Tuple = AutoMovieHumanNativeScaleProfile.create(
      [
        ...sites,
        [
          shoulder,
          [
            AutoMovieHumanNativeScaleProfile.create(sites)(shoulder)[0],
            joint(bone.frames) / joint(original.frames),
          ],
        ] satisfies [number, AutoMovieVector2Tuple],
      ].sort(
        (
          p: readonly [number, AutoMovieVector2Tuple],
          q: readonly [number, AutoMovieVector2Tuple],
        ): number => p[0] - q[0],
      ),
    );
    /*
     * Retained wall-only datum prior for the ear and original fill datums.
     */
    function skinPoint(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      const station: number = stationOf(point);
      const frame: IAutoMovieLoftSectionFrame = trunkAxis.at(station);
      const [a, b]: AutoMovieVector2Tuple = wall(station);
      const local: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
        point,
        frame.origin,
      );
      return AutoMovieHumanSegmentFrame.add(
        point,
        AutoMovieHumanSegmentFrame.add(
          AutoMovieHumanSegmentFrame.scale(
            frame.u,
            (a - 1) * AutoMovieHumanSegmentFrame.dot(local, frame.u),
          ),
          AutoMovieHumanSegmentFrame.scale(
            frame.v,
            (b - 1) * AutoMovieHumanSegmentFrame.dot(local, frame.v),
          ),
        ),
      );
    }
    /*
     * The same wall-only prior for a datum placed at the person: its material station is the trunk map's preimage of its station on the
     * person's path, and the wall's ratio there scales it in the person's section.
     */
    function personSkinPoint(
      point: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple {
      if (trunkMap === AutoMovieHumanPathRuns.identity && unmoved)
        return skinPoint(point);
      const origin: AutoMovieVector3Tuple = trunkPath.at(0).origin;
      const along: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
        AutoMovieHumanSegmentFrame.sub(trunkPath.at(1).origin, origin),
      );
      const station: number = AutoMovieHumanF1TrunkLength.preimage(
        trunkMap,
        AutoMovieHumanSegmentFrame.dot(
          AutoMovieHumanSegmentFrame.sub(point, origin),
          along,
        ),
      );
      const frame: IAutoMovieLoftSectionFrame = trunkPath.at(station);
      const [a, b]: AutoMovieVector2Tuple = wall(station);
      const local: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
        point,
        frame.origin,
      );
      return AutoMovieHumanSegmentFrame.add(
        point,
        AutoMovieHumanSegmentFrame.add(
          AutoMovieHumanSegmentFrame.scale(
            frame.u,
            (a - 1) * AutoMovieHumanSegmentFrame.dot(local, frame.u),
          ),
          AutoMovieHumanSegmentFrame.scale(
            frame.v,
            (b - 1) * AutoMovieHumanSegmentFrame.dot(local, frame.v),
          ),
        ),
      );
    }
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
    /*
     * The declared bilateral chart map carries source axes and physical2
     * together.
     */
    function reflectedAxis(
      axis: IAutoMovieViewAxis.IAxis,
    ): IAutoMovieViewAxis.IAxis {
      function flip(
        p: AutoMovieVector3Tuple,
        sign: number,
      ): AutoMovieVector3Tuple {
        return [sign * p[0], sign * p[1], -sign * p[2]];
      }
      function frame(
        p: IAutoMovieLoftSectionFrame,
      ): IAutoMovieLoftSectionFrame {
        return {
          origin: flip(p.origin, 1),
          u: flip(p.u, 1),
          v: flip(p.v, -1),
        };
      }
      return {
        at: (s: number): IAutoMovieLoftSectionFrame => frame(axis.at(s)),
        jet: (
          s: number,
          p: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
        ): IAutoMovieViewAxisJet.IJet | null => {
          const j: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(s, p) ?? null;
          return j === null
            ? null
            : {
                value: frame(j.value),
                first: frame(j.first),
                second: frame(j.second),
              };
        },
      };
    }
    /*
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
    ): IAutoMovieHumanConicLoft.IFamily {
      maps.set(prior.name, { forward });
      const features: IAutoMovieLoftRelief[] =
        resolvedFeatures ??
        AutoMovieHumanNativeFeatureLaw.resolve(
          prior.reliefs ?? [],
          placed.reliefs ?? [],
          featureScale,
          forward,
        );
      const result: IAutoMovieHumanConicLoft.IFamily =
        AutoMovieHumanNativeFamily.create({
          original: prior,
          bone: placed,
          originals,
          axis,
          scale: scales,
          station: forward,
          features,
          protection,
        });
      return result;
    }
    /*
     * Resolve actual complete original root targets with the same fixed feature
     * scope.
     */
    function targets(
      prior: IAutoMovieHumanConicLoft.IFamily,
      axis: IAutoMovieViewAxis.IAxis,
      scale: AutoMovieVector2Tuple,
      features: IAutoMovieLoftRelief[],
    ): ReadonlyMap<string, IAutoMovieViewPart> {
      const source: IAutoMovieViewPart | undefined = originals.get(prior.name);
      if (source === undefined)
        throw new Error("actual native target source absent: " + prior.name);
      const sources: Map<string, IAutoMovieViewPart> = new Map([
        [
          prior.name,
          AutoMovieHumanNativeSourceLaw.create(source, axis, scale, features),
        ],
      ]);
      // Section symmetry is not tree replication: the central nose/trunk
      // have one source, while a symmetric limb can still own a figure twin.
      const mirror: IAutoMovieViewPart | undefined = originals.get(
        prior.name + ".mirror",
      );
      if (mirror !== undefined)
        sources.set(
          prior.name + ".mirror",
          AutoMovieHumanNativeSourceLaw.create(
            mirror,
            reflectedAxis(axis),
            scale,
            AutoMovieHumanConicLoft.mirror(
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
        sources: targets(prior, axis, scale, features),
        requirement: { type: "junction", station },
      }));
    }
    const crown: IAutoMovieHumanConicLoft.ITip | null | undefined =
      original.body.trunk.tips?.[1];
    const crownStation: number =
      crown === undefined || crown === null
        ? original.body.trunk.knots[original.body.trunk.knots.length - 1]!
        : crown.tip;
    const headNets: readonly string[] = [
      "trunk.head",
      "trunk.crown",
      "trunk.face",
      "trunk.nasal-sidewalls",
      "trunk.mouth",
      "trunk.eyes",
      "trunk.chin",
    ];
    /*
     * Each named trunk feature keeps its declared anatomical field owner.
     */
    function trunkFeature(net: IAutoMovieLoftRelief): AutoMovieVector2Tuple {
      if (headNets.includes(net.name))
        return AutoMovieHumanF1NativeCalibration.ratio(
          fields.wall.headSkin,
          zero.wall.headSkin,
        );
      if (
        net.name.startsWith("trunk.crotch") ||
        net.name === "trunk.fork" ||
        net.name === "trunk.low"
      )
        return AutoMovieHumanF1NativeCalibration.ratio(
          fields.wall.hipSkin,
          zero.wall.hipSkin,
        );
      if (net.name === "trunk.collar")
        return AutoMovieHumanF1NativeCalibration.ratio(
          fields.wall.neckSkin,
          zero.wall.neckSkin,
        );
      if (net.name.startsWith("trunk.fold"))
        return AutoMovieHumanF1NativeCalibration.ratio(
          fields.wall.underbustWall,
          zero.wall.underbustWall,
        );
      if (net.name.startsWith("trunk.chest"))
        return AutoMovieHumanF1NativeCalibration.ratio(
          fields.wall.bustWall,
          zero.wall.bustWall,
        );
      if (net.name.startsWith("trunk.shoulder"))
        return AutoMovieHumanF1NativeCalibration.ratio(
          fields.roots.arm,
          zero.roots.arm,
        );
      if (net.name === "trunk.navel")
        return AutoMovieHumanF1NativeCalibration.ratio(
          fields.wall.omphalionWall,
          zero.wall.omphalionWall,
        );
      throw new Error(
        "native trunk feature has no anatomical field owner: " + net.name,
      );
    }
    const trunkFeatures: IAutoMovieLoftRelief[] =
      AutoMovieHumanNativeFeatureLaw.resolve(
        original.body.trunk.reliefs ?? [],
        bone.body.trunk.reliefs ?? [],
        trunkFeature,
        identity,
      );
    // The neck's oblique top: two reliefs along the path carry the map's level ramp to the head's underside.
    trunkFeatures.push(...AutoMovieHumanF1TrunkLength.reliefs(bone.frames));
    // The breast's projection: the trunk round the breast's loop takes the mound's axial scale about the chest wall.
    trunkFeatures.push(
      ...AutoMovieHumanF1BreastProjection.reliefs(
        breastProjection,
        fields.breastProjection / zero.breastProjection,
        AutoMovieHumanSegmentFrame.sub(
          bone.body.breast.centres[1]! as AutoMovieVector3Tuple,
          bone.body.breast.centres[0]! as AutoMovieVector3Tuple,
        ),
      ),
    );
    const trunkProtection: AutoMovieHumanNativeFamily.ISpec["protection"] = [
      ...measured(
        original.body.trunk,
        trunkPath,
        trunkFeatures,
        AutoMovieHumanF1NativeCalibration.WALL.map(
          ([name, s]: readonly [keyof IFields["wall"], number]): readonly [
            number,
            AutoMovieVector2Tuple,
          ] => [
            s,
            AutoMovieHumanF1NativeCalibration.ratio(
              fields.wall[name],
              zero.wall[name],
            ),
          ],
        ),
      ),
      ...(AutoMovieHumanF1NativeCalibration.same(
        fields.wall.headSkin,
        zero.wall.headSkin,
      )
        ? [
            {
              sources: originals,
              requirement: {
                type: "interval" as const,
                domain: [
                  AutoMovieHumanF1NativeCalibration.WALL.at(-1)![1],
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
        trunkFeature,
        trunkFeatures,
      ),
    );
    const {
      rootPorts,
      rootPrepared,
      rootLoop,
      nativeSeed,
      seedControls,
    }: ReturnType<typeof AutoMovieHumanF1NativeRoots.create> =
      AutoMovieHumanF1NativeRoots.create({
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
      });
    if (request.scope === "tapes")
      return {
        scope: "tapes",
        trunk: family("trunk"),
        breast: family("breast"),
      };
    const mammary = rootLoop("breast", 1);
    if (
      !AutoMovieHumanF1NativeCalibration.same(fields.wall.bustWall, zero.wall.bustWall) ||
      !AutoMovieHumanF1NativeCalibration.same(fields.wall.underbustWall, zero.wall.underbustWall) ||
      !AutoMovieHumanF1NativeCalibration.same(fields.roots.breast, zero.roots.breast)
    ) {
      const trunk = family("trunk");
      const breast = family("breast");
      const port = rootPorts.get(breast.name)!;
      const { advance, wall } = AutoMovieHumanF1BreastProjection.attachment(
        {
          trunk: originals.get(trunk.name)!,
          breast: originals.get(breast.name)!,
          loop: original.roots.breast[0],
          rail: AutoMovieHumanF1NativeCalibration.RAIL.breast,
        },
        {
          trunk: AutoMovieHumanConicLoft.source(trunk),
          breast: AutoMovieHumanConicLoft.source(breast),
          loop: mammary,
          rail: port.railDistances[0]!,
        },
        AutoMovieHumanF1NativeCalibration.WALL.find(([name]) => name === "underbustWall")![1],
      );
      if (wall.length !== 0 || advance !== 0) {
        const host: IAutoMovieHumanConicLoft.IFamily = {
          ...trunk,
          reliefs: [...(trunk.reliefs ?? []), ...wall],
        };
        const mound = AutoMovieHumanF1BreastProjection.place(
          breast,
          port.railDistances[0]!,
          advance,
        );
        generated.set("trunk", host);
        generated.set("breast", mound);
        const parent: IAutoMovieViewPart = AutoMovieHumanConicLoft.source(host);
        for (const child of [
          mound,
          AutoMovieHumanConicLoft.mirror(mound, mound.name + ".mirror"),
        ]) {
          const previous = rootPorts.get(child.name)!;
          rootPorts.set(
            child.name,
            rootPrepared.get(child.name)!.resolve(
              AutoMovieHumanConicLoft.source(child),
              {
                parent,
                loop: previous.loop,
                stationAdvance: Math.max(0, advance),
              },
            ),
          );
        }
      }
    }
    const fullFields: IFields = request.fields;
    const handScale: AutoMovieVector2Tuple =
      AutoMovieHumanF1NativeCalibration.ratio(
        fullFields.extremities.hand,
        zero.extremities.hand,
      );
    const handProfile: (station: number) => AutoMovieVector2Tuple =
      AutoMovieHumanNativeScaleProfile.create([
        [
          AutoMovieHumanF1NativeCalibration.ARM.at(-1)![1],
          AutoMovieHumanF1NativeCalibration.ratio(
            fullFields.arm.wrist,
            zero.arm.wrist,
          ),
        ],
        [AutoMovieHumanF1NativeCalibration.EXTREMITIES.hand, handScale],
      ]);
    const handFeatures: IAutoMovieLoftRelief[] =
      AutoMovieHumanNativeFeatureLaw.resolve(
        original.body.hand.reliefs ?? [],
        bone.body.hand.reliefs ?? [],
        (net: IAutoMovieLoftRelief): AutoMovieVector2Tuple =>
          handProfile((net.stations.start + net.stations.end) / 2),
        identity,
      );
    const handPath: IAutoMovieViewAxis.IAxis =
      AutoMovieHumanF1NativePath.create(original.body.hand, bone.body.hand);
    generated.set(
      "hand",
      make(
        original.body.hand,
        bone.body.hand,
        handProfile,
        handPath,
        measured(original.body.hand, handPath, handFeatures, [
          [
            AutoMovieHumanF1NativeCalibration.ARM.at(-1)![1],
            AutoMovieHumanF1NativeCalibration.ratio(
              fullFields.arm.wrist,
              zero.arm.wrist,
            ),
          ],
          [AutoMovieHumanF1NativeCalibration.EXTREMITIES.hand, handScale],
        ]),
        identity,
        (net: IAutoMovieLoftRelief): AutoMovieVector2Tuple =>
          handProfile((net.stations.start + net.stations.end) / 2),
        handFeatures,
      ),
    );
    const headScale: AutoMovieVector2Tuple =
      AutoMovieHumanF1NativeCalibration.ratio(
        fields.wall.headSkin,
        zero.wall.headSkin,
      );
    function headGroup(
      prior: IAutoMovieHumanConicLoft.IFamily,
      placed: IAutoMovieHumanConicLoft.IFamily,
    ): IAutoMovieHumanConicLoft.IFamily {
      return make(
        prior,
        placed,
        (): AutoMovieVector2Tuple => headScale,
        AutoMovieHumanF1NativeCalibration.translated(
          AutoMovieHumanConicLoft.axis(placed),
          AutoMovieHumanSegmentFrame.sub(
            skinPoint(original.body.ear.centres[0]!),
            original.body.ear.centres[0]!,
          ),
        ),
      );
    }
    generated.set("ear", headGroup(original.body.ear, bone.body.ear));
    const nostrilScale: AutoMovieVector2Tuple =
      AutoMovieHumanF1NativeCalibration.ratio(
        fullFields.roots.nose,
        zero.roots.nose,
      );
    const [noseDepth, noseBreadth]: AutoMovieVector2Tuple = nostrilScale;
    const noseDepthExcess: number = Math.max(0, noseDepth - noseBreadth);
    const cutterAxis: IAutoMovieViewAxis.IAxis = rootPrepared
      .get(original.body.nose.name)!
      .cutterAxis(AutoMovieHumanConicLoft.axis(original.nostril));
    const coupled: number = Math.max(
      0,
      Math.min(noseDepth, noseBreadth) - 1,
    );
    const advance: number =
      NOSTRIL_ADVANCE_MM * coupled +
      NOSTRIL_EXCESS_ADVANCE_MM * noseDepthExcess;
    const nostril: IAutoMovieHumanConicLoft.IFamily = make(
      original.nostril,
      bone.nostril,
      (): AutoMovieVector2Tuple => nostrilScale,
      AutoMovieHumanF1NativeCalibration.translated(
        cutterAxis,
        AutoMovieHumanSegmentFrame.scale(
          AutoMovieHumanF1Placement.frame("head", bone.frames).axes[0],
          advance,
        ),
      ),
    );
    const digits: IAutoMovieHumanF1.IDigit[] = bone.digits.map(
      (
        digit: IAutoMovieHumanF1.IDigit,
        k: number,
      ): IAutoMovieHumanF1.IDigit => {
        const scale: AutoMovieVector2Tuple =
          digit.limb === "arm"
            ? AutoMovieHumanF1NativeCalibration.ratio(
                fullFields.extremities.finger,
                zero.extremities.finger,
              )
            : AutoMovieHumanF1NativeCalibration.ratio(
                fullFields.extremities.toe,
                zero.extremities.toe,
              );
        // The foot's own spread carries a toe's sections with its joint (`AutoMovieHumanF1SegmentLengths.stretch`).
        const section: IAutoMovieLoftSectionFrame =
          AutoMovieHumanConicLoft.axis(digit.family).at(
            digit.family.knots[1]!,
          );
        const foot: IAutoMovieHumanSegmentFrame =
          AutoMovieHumanF1Placement.frame("foot", bone.frames);
        function carried(direction: readonly number[]): number {
          return digit.limb === "arm"
            ? 1
            : AutoMovieHumanF1SegmentLengths.stretch(
                fullFields.lengths,
                AutoMovieHumanSegmentFrame.toLocal(
                  foot,
                  AutoMovieHumanSegmentFrame.add(
                    foot.origin,
                    direction as AutoMovieVector3Tuple,
                  ),
                ),
              );
        }
        const size: AutoMovieVector2Tuple = [
          scale[0] * carried(section.u),
          scale[1] * carried(section.v),
        ];
        return {
          ...digit,
          family: make(
            original.digits[k]!.family,
            digit.family,
            (): AutoMovieVector2Tuple => size,
            AutoMovieHumanF1NativePath.create(
              original.digits[k]!.family,
              digit.family,
            ),
          ),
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
    const hip: AutoMovieVector2Tuple = AutoMovieHumanF1NativeCalibration.ratio(
      fields.wall.hipSkin,
      zero.wall.hipSkin,
    );
    const crotchProfile: IAutoMovieHumanF1.IAssembly["crotchProfile"] =
      hip[0] === 1 && hip[1] === 1
        ? original.crotchProfile
        : {
            ...original.crotchProfile,
            knots: original.crotchProfile.knots.map(
              ({
                alongM,
                depthM,
              }: IAutoMovieHumanF1.ICrotchProfile["knots"][number]): IAutoMovieHumanF1.ICrotchProfile["knots"][number] => ({
                alongM: alongM * hip[0],
                depthM: depthM * Math.sqrt(hip[0] * hip[1]),
              }),
            ),
          };
    // Carry the rigid orbit by the more posterior of the two tissue
    // displacements. This leaves room for the lid when head depth changes.
    const [apex, lens] =
      AutoMovieHumanF1EyeConstruction.chamberLandmarks(bone);
    const apexShift = AutoMovieHumanSegmentFrame.sub(
      personSkinPoint(apex),
      apex,
    );
    const lensShift = AutoMovieHumanSegmentFrame.sub(
      personSkinPoint(lens),
      lens,
    );
    const forward = AutoMovieHumanF1Placement.frame(
      "head",
      bone.frames,
    ).axes[0];
    const eyeShift =
      AutoMovieHumanSegmentFrame.dot(apexShift, forward) <=
      AutoMovieHumanSegmentFrame.dot(lensShift, forward)
        ? apexShift
        : lensShift;
    const eye = AutoMovieHumanF1Placement.frame("eye", bone.frames);
    const frames = new Map(bone.frames).set("eye", {
      ...eye,
      origin: AutoMovieHumanSegmentFrame.add(eye.origin, eyeShift),
    });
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
          if (AutoMovieHumanF1Placing.POINTS[name]?.frame === "eye")
            return AutoMovieHumanSegmentFrame.add(point, eyeShift);
          return name === "armpit" || name === "breastFan"
            ? personSkinPoint(point)
            : point;
        },
      },
    };
  }

  /** The `scope: "all"` variant of `Request`. */
  export interface IRequestAll {
    scope: "all";
    fields: IAutoMovieHumanF1NativeLaw.IFields;
  }

  /** The `scope: "tapes"` variant of `Request`. */
  export interface IRequestTapes {
    scope: "tapes";
    fields: IAutoMovieHumanF1NativeLaw.ITapeFields;
  }

  /** The `scope: "all"` variant of `Result`. */
  export interface IResultAll {
    scope: "all";
    assembly: IAutoMovieHumanF1.IAssembly;
  }

  /** The `scope: "tapes"` variant of `Result`. */
  export interface IResultTapes {
    scope: "tapes";
    trunk: IAutoMovieHumanConicLoft.IFamily;
    breast: IAutoMovieHumanConicLoft.IFamily;
  }
  // F1 estimates for forward placement: 6.5 mm on coupled caliper growth
  // (1.30 mm at +20% / +20%) and 8 mm on depth-over-breadth excess (0.80 mm
  // at breadth -10%, 1.60 mm at depth +20%, 2.40 mm at depth +20% / breadth -10%).
  const NOSTRIL_ADVANCE_MM: number = 6.5;
  const NOSTRIL_EXCESS_ADVANCE_MM: number = 8;

  type IFields = IAutoMovieHumanF1NativeLaw.IFields;

  type ISize = IAutoMovieHumanF1NativeLaw.ISize;

  interface ICreateMapsEntry {
    forward: (s: number) => number;
  }

  interface ICreateMap {
    forward: (s: number) => number;
  }
}
