import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom as Range,
} from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieSolverTermination,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareArmPath } from "../human-action/prepareArmPath";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { digitChains } from "../human-hand/digitChains";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import { motionFailure } from "../motion/motionFailure";
import type { IBodyGeometry } from "../performance/IBodyGeometry";
import type { IRig } from "../performance/retainedRigs";
import type { IArmSwivelKey } from "./IArmSwivelKey";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { MeetingFrames } from "./MeetingFrames";
import { goalFrame } from "./goalFrame";
import { meetingPalm } from "./meetingPalm";
import { prepareReach } from "./prepareReach";
import { rotateSwivelPole } from "./rotateSwivelPole";
import { solveArmSwivelConstraint } from "./solveArmSwivelConstraint";

const up: Vector = { x: 0, y: 1, z: 0 };
const forward: Vector = { x: 0, y: 0, z: 1 };
const CONTACT_ROTATION = { x: 0, y: 0, z: 1, w: 0 } as const;
/** Across an arm the fingers follow its circumference. A mutual palm clasp
 * meets at a coupled shared trajectory between both shoulders throughout the
 * shared window, solving drop, roll, minimum clavicle, trunk twist, and swivel
 * jointly with interval certification.
 */
export function preparePartnerGrip(
  context: IGoalContext, meetings: MeetingFrames, row: Reader.IAction,
  grip: Extract<IHumanAction.Part, { type: "gripOn" }>["props"],
  actions: readonly IHumanAction[],
): IAutoMovieResult<{ arm: IGoalTrack; contact: Reader.IContact }, IAutoMovieCompilerFinding, null> {
  const { side, target, start, time, release, back } = grip;
  const partner = target.entity;
  const palm = side === "left" ? "palmLeft" as const : "palmRight" as const;
  if (!partner || partner === row.performer || target.type !== "site" ||
      grip.take || grip.stages?.length || grip.along !== undefined || target.along || grip.offset ||
      grip.elbow || grip.digits || grip.beneath || grip.recourse?.length || grip.carrierRecourse?.length ||
      grip.arrive === "moving" || grip.place || (target.site === palm &&
        grip.freedom) || grip.grip || grip.use)
    return motionFailure("motion.grip", "service", partner ?? null,
      "a direct grip on a declared partner site or a same-side palm clasp",
      "This grip requires another contact or transfer law.");
  const targetSite = target;
  const clasp = targetSite.site === palm;
  const otherRig = context.rigs.get(partner);
  const partnerSite = otherRig?.sites.get(targetSite.site);
  if (!otherRig || !partnerSite)
    return motionFailure("motion.grip", "reference", targetSite.site, "a measured partner target site",
      "The partner target site is missing.");
  const begin = start === undefined
    ? row.entry
    : row.instants.find((item) => item.name === start)?.filmSecond;
  const arrivalRaw = row.instants.find(
    (item) => item.name === time,
  )?.filmSecond;
  const departureRaw = row.instants.find(
    (item) => item.name === release,
  )?.filmSecond;
  const endRaw = row.instants.find((item) => item.name === back)?.filmSecond;
  if (begin === undefined || arrivalRaw === undefined || departureRaw === undefined || endRaw === undefined ||
      begin >= arrivalRaw || arrivalRaw >= departureRaw || departureRaw >= endRaw)
    return motionFailure("motion.grip", "timing", time, "one approach, grip and withdrawal",
      "The partner grip requires a complete contact window.");
  const arrival: number = arrivalRaw;
  const departure: number = departureRaw;
  const end: number = endRaw;
  const rig = context.rigs.get(row.performer);
  const rest = Sampling.prepareMinimumJerk();
  const handIdx = Index[`${side}Hand`];
  const elbowIdx = Index[`${side}LowerArm`];
  const upperIdx = Index[`${side}UpperArm`];
  const collar = `${side}Shoulder` as const;
  const clearanceLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;

  if (clasp) {
    const thumb = `${side}ThumbMetacarpal` as const;
    const bone = rig?.skeleton?.bones.find((item) => item.bone === thumb);
    const extension = (bone?.constraint ?? Range[thumb])?.flexion?.min;
    if (!bone || extension === undefined || extension >= 0)
      return motionFailure("motion.grip", "reference", side, "an opposable thumb",
        "The partner grip needs a measured thumb base.");
    const joint = rig?.skeleton?.bones.find((item) => item.bone === collar);
    const flexion = (joint?.constraint ?? Range[collar])?.flexion;
    const resolve = rig?.resolve;
    if (!joint || !flexion || !resolve || !rig?.skeleton)
      return motionFailure("motion.grip", "reference", side, "a measured shoulder and palm",
        "The gripping arm has no clavicle.");
    const skeleton = rig.skeleton.id;
    const spread = { bone: thumb, flexion: extension, abduction: 0, twist: 0 };
    const site = rig.sites.get(palm);
    const otherSite = otherRig.sites.get(palm);
    if (
      !site ||
      site.bone !== `${side}Hand` ||
      !otherSite ||
      otherSite.bone !== `${side}Hand`
    )
      return motionFailure("motion.grip", "reference", palm, "two measured same-side palms",
        "The mutual clasp needs both palm sites.");
    const first = row.performer < partner ? row.performer : partner;
    const second = row.performer < partner ? partner : row.performer;
    const isFirst = row.performer === first;
    const firstRig = context.rigs.get(first);
    const secondRig = context.rigs.get(second);
    const firstSite = firstRig?.sites.get(palm);
    const secondSite = secondRig?.sites.get(palm);
    const firstTurn = meetingPalm(Q.identity(), false, side, firstRig);
    const secondTurn = meetingPalm(Q.identity(), false, side, secondRig);
    const firstFit = firstRig ? prepareLimbFit(firstRig, `${side}Arm`) : null;
    const secondFit = secondRig
      ? prepareLimbFit(secondRig, `${side}Arm`)
      : null;
    const firstWristOf = firstSite
      ? Rigid.prepareParent(firstSite.frame)
      : undefined;
    const secondWristOf = secondSite
      ? Rigid.prepareParent(secondSite.frame)
      : undefined;

    function spanOf(id: string, instant: Reader.IInstant) {
      const actor = context.base(id, instant);
      const pSite = context.rigs.get(id)?.sites.get(palm);
      const u = actor?.bones?.[upperIdx], e = actor?.bones?.[elbowIdx], w = actor?.bones?.[handIdx];
      if (!actor || !pSite || !u || !e || !w) return undefined;
      const world = Rigid.preparePoint(actor.root);
      const upper: number = V.distance(u.worldPosition, e.worldPosition);
      const lower: number = V.distance(e.worldPosition, w.worldPosition);
      const span: number = upper + lower + V.length(pSite.frame.position);
      return { origin: world(u.worldPosition), span, upper };
    }

    function meetAtParams(
      instant: Reader.IInstant,
      dropShare: number,
      sideShare: number,
      alongShare: number,
      palmSpinDeg: number,
      forFirst: boolean,
    ): Frame | undefined {
      const a = spanOf(first, instant), b = spanOf(second, instant);
      if (!a || !b || a.span <= 0 || b.span <= 0) return undefined;
      const line = V.subtract(b.origin, a.origin);
      const dist = V.length(line);
      const total = a.span + b.span;
      // Detect overflow in shoulder separation sum.
      if (dist <= 0 || dist > total || Math3.overflowsBinary64(dist + total))
        return undefined;
      const unit = V.scale(line, 1 / dist);
      const baseT = dist * (a.span / total);
      const alongMin = Math.max(0, dist - b.span);
      const alongMax = Math.min(dist, a.span);
      const tAlong = alongShare >= 0
        ? baseT + alongShare * (alongMax - baseT)
        : baseT + alongShare * (baseT - alongMin);
      const capA = Math.sqrt(Math.max(0, a.span * a.span - tAlong * tAlong));
      const dB = dist - tAlong;
      const capB = Math.sqrt(Math.max(0, b.span * b.span - dB * dB));
      const cap: number = Math.min(capA, capB);
      let position = V.addScaled(a.origin, unit, tAlong);
      const perp = V.addScaled({ x: 0, y: -1, z: 0 }, unit, unit.y);
      const perpLen = V.length(perp);
      if (perpLen <= 0) return undefined;
      const perpDown = V.scale(perp, 1 / perpLen);
      const perpSide = V.cross(unit, perpDown);
      position =
        V.addScaled(V.addScaled(position, perpDown, dropShare * cap), perpSide, sideShare * cap);
      const normalAxis = V.cross(up, unit);
      const palmNormal = side === "right"
        ? normalAxis
        : V.scale(normalAxis, -1);
      const baseRot = Rotation.aimPlane(up, forward, palmNormal, unit, 0);
      const firstRot = palmSpinDeg !== 0
        ? Q.multiply(Q.prepareAxisAngle(palmNormal)(palmSpinDeg), baseRot)
        : baseRot;
      const aligned = forFirst
        ? firstRot
        : Q.multiply(firstRot, { x: 1, y: 0, z: 0, w: 0 });
      const toWrist = forFirst ? firstWristOf : secondWristOf;
      return toWrist?.({
        position,
        rotation: Q.multiply(aligned, forFirst ? firstTurn : secondTurn),
      });
    }

    const clearedThumb = openPalmThumb(rig, side);
    const thumbJoints = clearedThumb ?? [spread];
    const checkInstants = collectDecisiveInstants(
      actions,
      [first, second],
      arrival,
      departure,
    );

    // Coupled shared-trajectory solve over [dropShare, palmSpinDeg, collarA, collarB, trunkA, trunkB, swivelA, swivelB].
    interface IClaspActorData {
      readonly id: string;
      readonly forFirst: boolean;
      readonly rig: IRig;
      readonly fit: NonNullable<ReturnType<typeof prepareLimbFit>>;
      readonly sitePos: Vector;
      readonly skelId: string;
      readonly resolve: NonNullable<IRig["resolve"]>;
      readonly collarMin: number;
      readonly collarMax: number;
      readonly collarAbdMin: number;
      readonly collarAbdMax: number;
      readonly spineMin: number;
      readonly spineMax: number;
      readonly chestMin: number;
      readonly chestMax: number;
      readonly thumbJoints: readonly IAutoMovieJointPose[];
      readonly managed: ReadonlySet<Bone>;
      readonly selfPairs?: ReturnType<typeof preparePairs>;
      readonly slots: readonly { readonly bone: string; readonly index: number }[];
      readonly geometry?: IBodyGeometry;
    }

    function buildClaspActor(
      id: string,
      forFirst: boolean,
      r: IRig | undefined,
      f: ReturnType<typeof prepareLimbFit>,
      s: { readonly bone: string; readonly frame: Frame } | undefined,
    ): IClaspActorData | undefined {
      if (!r?.skeleton || !r.resolve || !f || !s) return undefined;
      const clavicle = r.skeleton.bones.find((item) => item.bone === collar);
      const cFlex = (clavicle?.constraint ?? Range[collar])?.flexion;
      const cAbd = (clavicle?.constraint ?? Range[collar])?.abduction;
      const cMin = cFlex?.min ?? 0;
      const cMax = cFlex?.max ?? 0;
      const cAbdMin = cAbd?.min ?? 0;
      const cAbdMax = cAbd?.max ?? 0;
      const spRange = (r.skeleton.bones.find((b) => b.bone === "spine")?.constraint ??
        Range.spine)?.twist;
      const chRange = (r.skeleton.bones.find((b) => b.bone === "chest")?.constraint ??
        Range.chest)?.twist;
      const baseThumb = r.skeleton.bones.find((item) => item.bone === thumb);
      const opening = (baseThumb?.constraint ?? Range[thumb])?.flexion?.min;
      const tJoints = openPalmThumb(r, side) ??
        (opening !== undefined ? [{ ...spread, flexion: opening }] : []);
      const managed = new Set<Bone>([
        collar,
        ...tJoints.map((j) => j.bone),
        "spine",
        "chest",
      ]);
      const geo = r.geometry ?? r.segments ?? r.profile;
      const slots = geo ? geo.segments.filter((seg) => seg.shapes.length)
        .map(({ bone: b }) => ({ bone: b, index: Index[b as Bone] })) : [];
      const armBones = new Set<string>([
        `${side}UpperArm`,
        `${side}LowerArm`,
        `${side}Hand`,
      ]);
      for (const chain of Object.values(digitChains(side))) {
        for (const b of chain) armBones.add(b);
      }
      return {
        id,
        forFirst,
        rig: r,
        fit: f,
        sitePos: s.frame.position,
        skelId: r.skeleton.id,
        resolve: r.resolve,
        collarMin: Math.min(0, cMin),
        collarMax: Math.max(0, cMax),
        collarAbdMin: Math.min(0, cAbdMin),
        collarAbdMax: Math.max(0, cAbdMax),
        spineMin: spRange?.min ?? 0,
        spineMax: spRange?.max ?? 0,
        chestMin: chRange?.min ?? 0,
        chestMax: chRange?.max ?? 0,
        thumbJoints: tJoints,
        managed,
        selfPairs: geo ? preparePairs(geo, null, armBones, true) : undefined,
        slots,
        geometry: geo,
      };
    }

    interface ITrunkKey {
      readonly time: number;
      readonly spine: number;
      readonly chest: number;
    }

    let selectedDropStart = 0;
    let selectedSideStart = 0;
    let selectedDropEnd = 0;
    let selectedSideEnd = 0;
    let selectedAlongStart = 0;
    let selectedAlongEnd = 0;
    let selectedSpinStart = 0;
    let selectedSpinEnd = 0;
    let selectedCollar = 0;
    let selectedCollarAbd = 0;
    let selectedSwivel = 0;
    let selectedTrunkCurve: readonly ITrunkKey[] = [];

    if (
      firstRig?.parents.has("spine") &&
      secondRig?.parents.has("spine") &&
      firstFit &&
      secondFit &&
      firstSite &&
      secondSite
    ) {
      const dataA = buildClaspActor(first, true, firstRig, firstFit, firstSite);
      const dataB = buildClaspActor(
        second,
        false,
        secondRig,
        secondFit,
        secondSite,
      );
      const a0 = spanOf(first, checkInstants[0]!);
      const b0 = spanOf(second, checkInstants[0]!);
      if (!dataA || !dataB || !a0 || !b0)
        return motionFailure("motion.grip", "reference", palm,
          "two measured arms", "The clasp needs a shoulder, elbow and wrist on each participant.",
          [row.action, palm], { termination: "missingEvidence", witness: { filmSecond: arrival, task: `partnerClasp:${side}` } });
      const separation: number = V.distance(a0.origin, b0.origin);
      const cap: number = Math.min(a0.span, b0.span) *
        Math.sqrt(Math.max(0, 1 - (separation / (a0.span + b0.span)) ** 2));
      const preferred: number = cap > 0
        ? Math.min(1, (a0.upper + b0.upper) / (2 * cap))
        : 0;

      // Check each clasping arm against the partner's body (excluding the
      // intentional palm-to-palm hand/digit contact between the two clasping hands).
      const claspingHandBones = new Set<string>([`${side}Hand`]);
      for (const chain of Object.values(digitChains(side))) {
        for (const b of chain) claspingHandBones.add(b);
      }
      const armBones = new Set<string>([
        `${side}UpperArm`,
        `${side}LowerArm`,
        ...claspingHandBones,
      ]);
      const filterGeo = (
        geo: IBodyGeometry | undefined,
        keep: (bone: string) => boolean,
      ): IBodyGeometry | undefined =>
        geo
          ? { ...geo, segments: geo.segments.filter((s) => keep(s.bone)) }
          : undefined;
      const armGeoA = filterGeo(dataA.geometry, (b) => armBones.has(b));
      const armGeoB = filterGeo(dataB.geometry, (b) => armBones.has(b));
      const bodyGeoA = filterGeo(
        dataA.geometry,
        (b) => !claspingHandBones.has(b),
      );
      const bodyGeoB = filterGeo(
        dataB.geometry,
        (b) => !claspingHandBones.has(b),
      );
      const pairCheckAB = armGeoA && bodyGeoB
        ? preparePairs(armGeoA, bodyGeoB)
        : undefined;
      const pairCheckBA = armGeoB && bodyGeoA
        ? preparePairs(armGeoB, bodyGeoA)
        : undefined;

      interface IClaspActorInstant {
        readonly actor: Reader.ISubject;
        readonly basePose: IAutoMoviePose;
        readonly unmanagedJoints: readonly IAutoMovieJointPose[];
        readonly prevSpine?: IAutoMovieJointPose;
        readonly prevChest?: IAutoMovieJointPose;
        readonly worldCompose: (local: Frame) => Frame;
      }

      interface IClaspMeetGeometry {
        readonly originA: Vector;
        readonly unit: Vector;
        readonly dist: number;
        readonly spanA: number;
        readonly spanB: number;
        readonly baseT: number;
        readonly alongBack: number;
        readonly alongForward: number;
        readonly perpDown: Vector;
        readonly perpSide: Vector;
        readonly palmNormal: Vector;
        readonly baseRot: Frame["rotation"];
      }

      interface IClaspInstantCache {
        readonly instant: Reader.IInstant;
        readonly spanU: number;
        readonly meet?: IClaspMeetGeometry;
        readonly actorA?: IClaspActorInstant;
        readonly actorB?: IClaspActorInstant;
      }

      function buildActorInstant(
        data: IClaspActorData,
        instant: Reader.IInstant,
      ): IClaspActorInstant | undefined {
        const actor = context.base(data.id, instant);
        if (!actor?.bones) return undefined;
        const basePose: IAutoMoviePose = actor.motion?.pose ??
          { skeleton: data.skelId, root: null, joints: [] };
        const prevSpine = basePose.joints.find((b) => b.bone === "spine");
        const prevChest = basePose.joints.find((b) => b.bone === "chest");
        const unmanagedJoints = basePose.joints.filter(
          (j) => !data.managed.has(j.bone),
        );
        return {
          actor,
          basePose,
          unmanagedJoints,
          prevSpine,
          prevChest,
          worldCompose: Rigid.prepareCompose(actor.root),
        };
      }

      function buildMeetGeometry(
        actorA: Reader.ISubject | undefined,
        actorB: Reader.ISubject | undefined,
      ): IClaspMeetGeometry | undefined {
        const uA = actorA?.bones?.[upperIdx], eA = actorA?.bones?.[elbowIdx], wA = actorA?.bones?.[handIdx];
        const uB = actorB?.bones?.[upperIdx], eB = actorB?.bones?.[elbowIdx], wB = actorB?.bones?.[handIdx];
        if (!actorA || !actorB || !uA || !eA || !wA || !uB || !eB || !wB)
          return undefined;
        const originA = Rigid.preparePoint(actorA.root)(uA.worldPosition);
        const spanA: number = V.distance(uA.worldPosition, eA.worldPosition) +
          V.distance(eA.worldPosition, wA.worldPosition) + V.length(firstSite!.frame.position);
        const originB = Rigid.preparePoint(actorB.root)(uB.worldPosition);
        const spanB: number = V.distance(uB.worldPosition, eB.worldPosition) +
          V.distance(eB.worldPosition, wB.worldPosition) + V.length(secondSite!.frame.position);
        if (spanA <= 0 || spanB <= 0) return undefined;
        const line = V.subtract(originB, originA);
        const dist = V.length(line);
        const total = spanA + spanB;
        if (dist <= 0 || dist > total || Math3.overflowsBinary64(dist + total))
          return undefined;
        const unit = V.scale(line, 1 / dist);
        const baseT = dist * (spanA / total);
        const alongMin = Math.max(0, dist - spanB);
        const alongMax = Math.min(dist, spanA);
        const alongBack = baseT - alongMin;
        const alongForward = alongMax - baseT;
        const perp = V.addScaled({ x: 0, y: -1, z: 0 }, unit, unit.y);
        const perpLen = V.length(perp);
        if (perpLen <= 0) return undefined;
        const perpDown = V.scale(perp, 1 / perpLen);
        const perpSide = V.cross(unit, perpDown);
        const normalAxis = V.cross(up, unit);
        const palmNormal = side === "right"
          ? normalAxis
          : V.scale(normalAxis, -1);
        const baseRot = Rotation.aimPlane(up, forward, palmNormal, unit, 0);
        return {
          originA,
          unit,
          dist,
          spanA,
          spanB,
          baseT,
          alongBack,
          alongForward,
          perpDown,
          perpSide,
          palmNormal,
          baseRot,
        };
      }

      const instantCache = new Map<Reader.IInstant, IClaspInstantCache>();
      function cachedInstantOf(instant: Reader.IInstant): IClaspInstantCache {
        let entry = instantCache.get(instant);
        if (entry) return entry;
        const actorA = buildActorInstant(dataA!, instant);
        const actorB = buildActorInstant(dataB!, instant);
        const spanU = departure > arrival
          ? rest.share(
              clamp(
                (instant.filmSecond - arrival) / (departure - arrival),
                0,
                1,
              ),
            )
          : 0;
        entry = {
          instant,
          spanU,
          meet: buildMeetGeometry(actorA?.actor, actorB?.actor),
          actorA,
          actorB,
        };
        instantCache.set(instant, entry);
        return entry;
      }

      const selfFrames = new Map<string, Frame>();
      const pairFramesA = new Map<string, Frame>();
      const pairFramesB = new Map<string, Frame>();

      function applyClaspActor(
        data: IClaspActorData,
        cached: IClaspActorInstant,
        collarShare: number,
        collarAbdShare: number,
        spineVal: number,
        chestVal: number,
      ): { readonly pose: IAutoMoviePose; readonly bones: Bones } {
        const { basePose, unmanagedJoints, prevSpine, prevChest } = cached;
        const collarFlex = collarShare >= 0
          ? data.collarMax * collarShare
          : data.collarMin * (-collarShare);
        const collarAbd = collarAbdShare >= 0
          ? data.collarAbdMax * collarAbdShare
          : data.collarAbdMin * (-collarAbdShare);
        const nextJoints: IAutoMovieJointPose[] = [
          ...unmanagedJoints,
          ...(collarFlex !== 0 || collarAbd !== 0
            ? [{ bone: collar, flexion: collarFlex, abduction: collarAbd, twist: 0 }] : []),
          ...data.thumbJoints,
          ...(spineVal !== 0 || prevSpine ? [{
            bone: "spine" as const,
            flexion: prevSpine?.flexion ?? 0,
            abduction: prevSpine?.abduction ?? 0,
            twist: spineVal,
          }] : []),
          ...(chestVal !== 0 || prevChest ? [{
            bone: "chest" as const,
            flexion: prevChest?.flexion ?? 0,
            abduction: prevChest?.abduction ?? 0,
            twist: chestVal,
          }] : []),
        ];
        const pose: IAutoMoviePose = { ...basePose, joints: nextJoints };
        return { pose, bones: data.resolve(pose) };
      }

      // Evaluate one participant at one instant for given clasp parameters and
      // explicit trunk twist share (zero nested inner LM loop).
      function evalClaspActorAt(
        data: IClaspActorData,
        cached: IClaspInstantCache,
        actorCache: IClaspActorInstant | undefined,
        dropShare: number,
        sideShare: number,
        alongShare: number,
        palmSpinDeg: number,
        collarShare: number,
        collarAbdShare: number,
        swivelDeg: number,
        trunkShare: number,
      ): {
        readonly ok: boolean;
        readonly posViol: number;
        readonly romViol: number;
        readonly selfPen: number;
        readonly violation: number;
        readonly key: ITrunkKey;
        readonly bones?: Bones;
      } {
        const meet = cached.meet;
        if (!actorCache || !meet) {
          return {
            ok: false,
            posViol: 1,
            romViol: 1,
            selfPen: 0,
            violation: 1,
            key: { time: cached.instant.filmSecond, spine: 0, chest: 0 },
          };
        }
        const tAlong = alongShare >= 0
          ? meet.baseT + alongShare * meet.alongForward
          : meet.baseT + alongShare * meet.alongBack;
        const capA = Math.sqrt(
          Math.max(0, meet.spanA * meet.spanA - tAlong * tAlong),
        );
        const dB = meet.dist - tAlong;
        const capB = Math.sqrt(Math.max(0, meet.spanB * meet.spanB - dB * dB));
        const cap = Math.min(capA, capB);
        const basePos = V.addScaled(meet.originA, meet.unit, tAlong);
        const position = V.addScaled(
          V.addScaled(basePos, meet.perpDown, dropShare * cap),
          meet.perpSide,
          sideShare * cap,
        );
        const firstRot = palmSpinDeg !== 0
          ? Q.multiply(
              Q.prepareAxisAngle(meet.palmNormal)(palmSpinDeg),
              meet.baseRot,
            )
          : meet.baseRot;
        const aligned = data.forFirst
          ? firstRot
          : Q.multiply(firstRot, { x: 1, y: 0, z: 0, w: 0 });
        const toWrist = data.forFirst ? firstWristOf : secondWristOf;
        const targetFrame = toWrist?.({
          position,
          rotation: Q.multiply(aligned, data.forFirst ? firstTurn : secondTurn),
        });
        if (!targetFrame) {
          return {
            ok: false,
            posViol: 1,
            romViol: 1,
            selfPen: 0,
            violation: 1,
            key: { time: cached.instant.filmSecond, spine: 0, chest: 0 },
          };
        }
        const sBase = actorCache.prevSpine?.twist ?? 0;
        const cBase = actorCache.prevChest?.twist ?? 0;
        const sTwist = trunkShare >= 0
          ? sBase + (data.spineMax - sBase) * trunkShare
          : sBase + (sBase - data.spineMin) * trunkShare;
        const cTwist = trunkShare >= 0
          ? cBase + (data.chestMax - cBase) * trunkShare
          : cBase + (cBase - data.chestMin) * trunkShare;
        const posed = applyClaspActor(
          data,
          actorCache,
          collarShare,
          collarAbdShare,
          sTwist,
          cTwist,
        );
        const bend = rotateSwivelPole(
          { root: actorCache.actor.root, bones: posed.bones },
          side,
          targetFrame.position,
          swivelDeg,
        );
        if (!bend) {
          return {
            ok: false,
            posViol: 1,
            romViol: 1,
            selfPen: 0,
            violation: 1,
            key: {
              time: cached.instant.filmSecond,
              spine: sTwist,
              chest: cTwist,
            },
          };
        }
        const res = data.fit(
          actorCache.actor.root,
          posed.pose,
          posed.bones,
          {
            point: targetFrame.position,
            rotation: targetFrame.rotation,
            bend,
            contact: data.sitePos,
            reach: "exact",
          },
          row.action,
        );
        if (!res.value) {
          return {
            ok: false,
            posViol: 1,
            romViol: 1,
            selfPen: 0,
            violation: 1,
            key: {
              time: cached.instant.filmSecond,
              spine: sTwist,
              chest: cTwist,
            },
          };
        }
        const posErr = res.value.observation.positionErrorMetres;
        const romDeg = res.value.observation.limits.reduce(
          (w, l) => Math.max(w, l.excessDegrees),
          0,
        );
        let selfPen = 0;
        if (data.selfPairs) {
          selfFrames.clear();
          const slots = data.slots;
          for (let i = 0; i < slots.length; ++i) {
            const slot = slots[i]!;
            const r = res.value.bones[slot.index];
            if (r) selfFrames.set(slot.bone, Rigid.bone(r));
          }
          selfPen =
            Math.max(0, (data.selfPairs(selfFrames, selfFrames)?.depth ?? 0) - clearanceLimit);
        }
        const posViol = Math.max(0, posErr - Film.FILM_REFINEMENT);
        const romViol = Math.max(0, romDeg - Rom.ROM_TOLERANCE) *
          Q.DEG2RAD *
          0.6;
        const viol = Math.max(posViol, romViol, selfPen);
        const ok = res.success &&
          posErr <= Film.FILM_REFINEMENT &&
          romDeg <= Rom.ROM_TOLERANCE &&
          selfPen <= 0;
        return {
          ok,
          posViol,
          romViol,
          selfPen,
          violation: viol,
          key: { time: cached.instant.filmSecond, spine: sTwist, chest: cTwist },
          bones: res.value.bones,
        };
      }

      function evaluateClasp(
        x: readonly number[],
        instants: readonly Reader.IInstant[],
      ): {
        readonly ok: boolean;
        readonly inequalities: number[];
        readonly worstTime: number;
        readonly worstExcess: number;
        readonly worstDetail: string;
        readonly curveA: readonly ITrunkKey[];
        readonly curveB: readonly ITrunkKey[];
      } {
        const dropStart = x[0]!;
        const sideStart = x[1]!;
        const dropEnd = x[2]!;
        const sideEnd = x[3]!;
        const palmSpinStartDeg = x[4]! / Q.DEG2RAD;
        const collarA = x[5]!;
        const collarB = x[6]!;
        const swivelADeg = x[7]! / Q.DEG2RAD;
        const swivelBDeg = x[8]! / Q.DEG2RAD;
        const withTrunk = x.length >= 13;
        const trunkStartA = withTrunk ? x[9]! : 0;
        const trunkEndA = withTrunk ? x[10]! : 0;
        const trunkStartB = withTrunk ? x[11]! : 0;
        const trunkEndB = withTrunk ? x[12]! : 0;
        const withAlong = x.length >= 15;
        const alongStart = withAlong ? x[13]! : 0;
        const alongEnd = withAlong ? x[14]! : 0;
        const palmSpinEndDeg = x.length >= 16
          ? x[15]! / Q.DEG2RAD
          : palmSpinStartDeg;
        const collarAbdA = x.length >= 18 ? x[16]! : 0;
        const collarAbdB = x.length >= 18 ? x[17]! : 0;
        const nKeys = instants.length;
        const inequalities: number[] = [];
        const curveA: ITrunkKey[] = [];
        const curveB: ITrunkKey[] = [];
        let ok = true;
        let worstTime: number = arrival;
        let worstExcess = 0;
        let worstDetail = "";

        for (let idx = 0; idx < nKeys; ++idx) {
          const cached = cachedInstantOf(instants[idx]!);
          const instant = cached.instant;
          const spanU = cached.spanU;
          const dropShare = dropStart + (dropEnd - dropStart) * spanU;
          const sideShare = sideStart + (sideEnd - sideStart) * spanU;
          const alongShare = alongStart + (alongEnd - alongStart) * spanU;
          const palmSpinDeg = palmSpinStartDeg +
            (palmSpinEndDeg -
            palmSpinStartDeg) * spanU;
          const shA = trunkStartA + (trunkEndA - trunkStartA) * spanU;
          const shB = trunkStartB + (trunkEndB - trunkStartB) * spanU;
          const keyA = evalClaspActorAt(
            dataA!,
            cached,
            cached.actorA,
            dropShare,
            sideShare,
            alongShare,
            palmSpinDeg,
            collarA,
            collarAbdA,
            swivelADeg,
            shA,
          );
          const keyB = evalClaspActorAt(
            dataB!,
            cached,
            cached.actorB,
            dropShare,
            sideShare,
            alongShare,
            palmSpinDeg,
            collarB,
            collarAbdB,
            swivelBDeg,
            shB,
          );
          curveA.push(keyA.key);
          curveB.push(keyB.key);
          inequalities.push(
            keyA.posViol,
            keyA.romViol,
            keyA.selfPen,
            keyB.posViol,
            keyB.romViol,
            keyB.selfPen,
          );
          if (!keyA.ok || !keyB.ok) {
            ok = false;
            const v = Math.max(keyA.violation, keyB.violation);
            if (v > worstExcess) {
              worstExcess = v;
              worstTime = instant.filmSecond;
              const bad = keyA.violation >= keyB.violation
                ? { id: dataA!.id, k: keyA }
                : { id: dataB!.id, k: keyB };
              worstDetail =
                `${bad.id}@${instant.filmSecond.toFixed(3)}s(pos=${bad.k.posViol.toFixed(4)},rom=${bad.k.romViol.toFixed(4)},self=${bad.k.selfPen.toFixed(4)})`;
            }
          }
          if (pairCheckAB || pairCheckBA) {
            if (keyA.bones && keyB.bones && cached.actorA && cached.actorB) {
              const worldA = cached.actorA.worldCompose;
              const worldB = cached.actorB.worldCompose;
              pairFramesA.clear();
              pairFramesB.clear();
              const slotsA = dataA!.slots;
              for (let i = 0; i < slotsA.length; ++i) {
                const slot = slotsA[i]!;
                const r = keyA.bones[slot.index];
                if (r) pairFramesA.set(slot.bone, worldA(Rigid.bone(r)));
              }
              const slotsB = dataB!.slots;
              for (let i = 0; i < slotsB.length; ++i) {
                const slot = slotsB[i]!;
                const r = keyB.bones[slot.index];
                if (r) pairFramesB.set(slot.bone, worldB(Rigid.bone(r)));
              }
              const resAB = pairCheckAB
                ? pairCheckAB(pairFramesA, pairFramesB)
                : null;
              const resBA = pairCheckBA
                ? pairCheckBA(pairFramesB, pairFramesA)
                : null;
              const depthAB = resAB?.depth ?? 0;
              const depthBA = resBA?.depth ?? 0;
              const depth = Math.max(depthAB, depthBA);
              const pairViol = depth - clearanceLimit;
              inequalities.push(pairViol);
              if (depth > clearanceLimit) {
                ok = false;
                if (pairViol > worstExcess) {
                  worstExcess = pairViol;
                  worstTime = instant.filmSecond;
                  const where = depthAB >= depthBA
                    ? (resAB?.where ?? "pairAB")
                    : (resBA?.where ?? "pairBA");
                  worstDetail =
                    `pair@${instant.filmSecond.toFixed(3)}s(${where}=${depth.toFixed(4)})`;
                }
              }
            } else {
              inequalities.push(1);
            }
          }
        }
        return {
          ok,
          inequalities,
          worstTime,
          worstExcess,
          worstDetail,
          curveA,
          curveB,
        };
      }

      // Compact two-stage coupled solve: Stage 1 solves 9 shared arm/clasp DOFs
      // [dropStart, sideStart, dropEnd, sideEnd, palmSpinRad, collarA, collarB,
      // swivelARad, swivelBRad]; Stage 2 recruits 4 smooth trunk endpoints only
      // when arm/clasp freedoms alone cannot satisfy both participants.
      function solveClaspOn(
        instants: readonly Reader.IInstant[],
        starts: readonly (readonly number[])[],
        maxIterations: number,
      ): {
        readonly x?: readonly number[];
        readonly ev?: ReturnType<typeof evaluateClasp>;
        readonly bestX: readonly number[];
        readonly bestFail: ReturnType<typeof evaluateClasp>;
        readonly termination: AutoMovieSolverTermination;
        readonly iterations: number;
      } {
        const dim = starts[0]!.length;
        const project = (v: readonly number[]): number[] => {
          const out = new Array<number>(dim);
          let d0 = clamp(v[0]!, -1, 1);
          let s0 = clamp(v[1]!, -1, 1);
          const r0 = Math.hypot(d0, s0);
          if (r0 > 1) {
            d0 /= r0;
            s0 /= r0;
          }
          let d1 = clamp(v[2]!, -1, 1);
          let s1 = clamp(v[3]!, -1, 1);
          const r1 = Math.hypot(d1, s1);
          if (r1 > 1) {
            d1 /= r1;
            s1 /= r1;
          }
          out[0] = d0;
          out[1] = s0;
          out[2] = d1;
          out[3] = s1;
          out[4] = clamp(v[4]!, -Math.PI / 2, Math.PI / 2);
          out[5] = clamp(v[5]!, -1, 1);
          out[6] = clamp(v[6]!, -1, 1);
          out[7] = clamp(v[7]!, -Math.PI, Math.PI);
          out[8] = clamp(v[8]!, -Math.PI, Math.PI);
          for (let i = 9; i < Math.min(dim, 15); ++i)
            out[i] = clamp(v[i]!, -1, 1);
          if (dim >= 16) out[15] = clamp(v[15]!, -Math.PI / 2, Math.PI / 2);
          for (let i = 16; i < dim; ++i) out[i] = clamp(v[i]!, -1, 1);
          return out;
        };
        const descend = K.prepareDescendDigitTasks(dim, project);
        let termination: AutoMovieSolverTermination = "stalled";
        let iterations = 0;
        let bestX = starts[0]!;
        let bestFail = evaluateClasp(bestX, instants);
        if (bestFail.ok)
          return { x: bestX, ev: bestFail, bestX, bestFail, termination: "stalled", iterations: 0 };
        for (const start of starts) {
          let lastOk = false;
          const solved = descend({
            start,
            maxIterations,
            secondaryAfterPrimary: true,
            stopAtTolerance: true,
            skipFinalJacobian: true,
            admitted: () => lastOk,
            relativeStepSize: 1e-3,
            tolerance: () => Film.FILM_REFINEMENT,
            read(at) {
              const ev = evaluateClasp(at, instants);
              lastOk = ev.ok;
              const secondary: number[] = [
                (at[0]! - preferred) * 0.05,
                at[1]! * 0.1,
                (at[2]! - preferred) * 0.05,
                at[3]! * 0.1,
                at[4]! * 0.1,
                at[5]! * 0.2,
                at[6]! * 0.2,
                at[7]! * 0.1,
                at[8]! * 0.1,
              ];
              for (let i = 9; i < dim; ++i) secondary.push(at[i]! * 0.15);
              return { primary: [], secondary, inequalities: ev.inequalities };
            },
          });
          termination = mapTermination(solved.termination);
          iterations += solved.metrics.iterations;
          const verified = evaluateClasp(solved.values, instants);
          if (verified.ok) {
            return {
              x: solved.values,
              ev: verified,
              bestX: solved.values,
              bestFail: verified,
              termination,
              iterations,
            };
          }
          if (verified.worstExcess < bestFail.worstExcess) {
            bestFail = verified;
            bestX = solved.values;
          }
        }
        return { bestX, bestFail, termination, iterations };
      }

      const outSign = side === "right" ? -1 : 1;
      const seedZero = [preferred, 0, preferred, 0, 0, 0, 0, 0, 0];
      const seedNatural = [preferred, 0, preferred, 0, 0, 0.5, 0.5, 0, 0];
      const seedLiftPos = [
        -0.5,
        0.5,
        -0.35,
        0.5,
        0,
        0.5,
        0.5,
        outSign * Math.PI / 4,
        outSign * Math.PI / 4,
      ];
      const seedLiftNeg = [
        -0.5,
        -0.5,
        -0.35,
        -0.5,
        0,
        0.5,
        0.5,
        outSign * Math.PI / 4,
        outSign * Math.PI / 4,
      ];
      let solvedX: readonly number[] | undefined;
      let solvedEval: ReturnType<typeof evaluateClasp> | undefined;
      let lastTermination: AutoMovieSolverTermination = "stalled";
      let lastIterations = 0;
      let bestFail: ReturnType<typeof evaluateClasp>;

      const fast = evaluateClasp(seedZero, checkInstants);
      bestFail = fast;
      if (fast.ok) {
        solvedX = seedZero;
        solvedEval = fast;
      } else {
        const stage1 = solveClaspOn(
          checkInstants,
          [seedNatural, seedLiftPos, seedLiftNeg],
          16,
        );
        lastTermination = stage1.termination;
        lastIterations = stage1.iterations;
        solvedX = stage1.x;
        solvedEval = stage1.ev;
        bestFail = stage1.bestFail;
        if (!solvedX) {
          const stage2Start = [
            ...stage1.bestX,
            0,
            0,
            0,
            0,
            0,
            0,
            stage1.bestX[4]!,
            0,
            0,
          ];
          const stage2 = solveClaspOn(checkInstants, [stage2Start], 40);
          lastTermination = stage2.termination;
          lastIterations += stage2.iterations;
          if (stage2.x && stage2.ev) {
            solvedX = stage2.x;
            solvedEval = stage2.ev;
          } else if (stage2.bestFail.worstExcess < bestFail.worstExcess) {
            bestFail = stage2.bestFail;
          }
        }
      }

      // Interval certification across [t_k, t_{k+1}] spans between decisive keys.
      if (solvedX && solvedEval) {
        const extraCheck: Reader.IInstant[] = [];
        for (let i = 0; i + 1 < checkInstants.length; ++i) {
          const mid = (checkInstants[i]!.filmSecond +
            checkInstants[i +
            1]!.filmSecond) /
            2;
          extraCheck.push({ filmSecond: mid });
        }
        const cert = evaluateClasp(solvedX, extraCheck);
        if (!cert.ok) {
          const augmented = [...checkInstants, { filmSecond: cert.worstTime }]
            .sort((a, b) => a.filmSecond - b.filmSecond);
          const augStart = solvedX.length >= 18
            ? [...solvedX]
            : [...solvedX.slice(0, 9), 0, 0, 0, 0, 0, 0, solvedX[4]!, 0, 0];
          const re = solveClaspOn(augmented, [augStart], 24);
          lastTermination = re.termination;
          lastIterations += re.iterations;
          if (re.x && re.ev) {
            solvedX = re.x;
            solvedEval = re.ev;
          } else {
            bestFail = re.bestFail;
            solvedX = undefined;
            solvedEval = undefined;
          }
        }
      }

      if (!solvedX || !solvedEval) {
        return motionFailure(
          "motion.grip",
          "reach",
          palm,
          "a common clasp within both joint ranges and clearance bounds",
          `No coupled clasp trajectory satisfies both participants (${bestFail.worstDetail}).`,
          [row.action, palm],
          {
            termination: lastTermination,
            witness: {
              filmSecond: bestFail.worstTime,
              task: `partnerClasp:${side}`,
              measured: bestFail.worstExcess,
              bound: 0,
              unit: "m",
              signedSlack: -bestFail.worstExcess,
              iterations: lastIterations,
            },
          },
        );
      }

      selectedDropStart = solvedX[0]!;
      selectedSideStart = solvedX[1]!;
      selectedDropEnd = solvedX[2]!;
      selectedSideEnd = solvedX[3]!;
      selectedAlongStart = solvedX.length >= 15 ? solvedX[13]! : 0;
      selectedAlongEnd = solvedX.length >= 15 ? solvedX[14]! : 0;
      selectedSpinStart = solvedX[4]! / Q.DEG2RAD;
      selectedSpinEnd =
        solvedX.length >= 16 ? solvedX[15]! / Q.DEG2RAD : selectedSpinStart;
      selectedCollar = isFirst ? solvedX[5]! : solvedX[6]!;
      selectedCollarAbd =
        solvedX.length >= 18 ? (isFirst ? solvedX[16]! : solvedX[17]!) : 0;
      selectedSwivel = (isFirst ? solvedX[7]! : solvedX[8]!) / Q.DEG2RAD;
      selectedTrunkCurve = isFirst ? solvedEval.curveA : solvedEval.curveB;
    }

    const collarAbdRange = (rig?.skeleton?.bones.find((item) => item.bone === collar)?.constraint ??
      Range[collar])?.abduction;
    const collarAngle = selectedCollar >= 0
      ? flexion.max * selectedCollar
      : Math.min(0, flexion.min) * (-selectedCollar);
    const collarAbdAngle = selectedCollarAbd >= 0
      ? Math.max(0, collarAbdRange?.max ?? 0) * selectedCollarAbd
      : Math.min(0, collarAbdRange?.min ?? 0) * (-selectedCollarAbd);
    const usesCollar = collarAngle !== 0 || collarAbdAngle !== 0;
    const usesTrunk = selectedTrunkCurve.some(
      (k) => k.spine !== 0 || k.chest !== 0,
    );

    function sampleTrunkCurve(
      t: number,
    ): { readonly spine: number; readonly chest: number } {
      if (!usesTrunk || !selectedTrunkCurve.length)
        return { spine: 0, chest: 0 };
      const firstKey = selectedTrunkCurve[0]!;
      const lastKey = selectedTrunkCurve[selectedTrunkCurve.length - 1]!;
      if (t <= arrival) {
        const s = rest.share(clamp((t - begin!) / (arrival - begin!), 0, 1));
        return { spine: firstKey.spine * s, chest: firstKey.chest * s };
      }
      if (t >= departure) {
        const s = 1 -
          rest.share(clamp((t - departure) / (end - departure), 0, 1));
        return { spine: lastKey.spine * s, chest: lastKey.chest * s };
      }
      for (let i = 0; i + 1 < selectedTrunkCurve.length; ++i) {
        const a = selectedTrunkCurve[i]!, b = selectedTrunkCurve[i + 1]!;
        if (t <= b.time) {
          const u = b.time > a.time
            ? rest.share(clamp((t - a.time) / (b.time - a.time), 0, 1))
            : 0;
          return {
            spine: a.spine + (b.spine - a.spine) * u,
            chest: a.chest + (b.chest - a.chest) * u,
          };
        }
      }
      return { spine: lastKey.spine, chest: lastKey.chest };
    }

    function meetFrame(instant: Reader.IInstant): Frame | undefined {
      const spanU = departure > arrival
        ? rest.share(
            clamp((instant.filmSecond - arrival) / (departure - arrival), 0, 1),
          )
        : 0;
      const dropShare = selectedDropStart +
        (selectedDropEnd -
        selectedDropStart) * spanU;
      const sideShare = selectedSideStart +
        (selectedSideEnd -
        selectedSideStart) * spanU;
      const alongShare = selectedAlongStart +
        (selectedAlongEnd -
        selectedAlongStart) * spanU;
      const palmSpinDeg = selectedSpinStart +
        (selectedSpinEnd -
        selectedSpinStart) * spanU;
      return meetAtParams(
        instant,
        dropShare,
        sideShare,
        alongShare,
        palmSpinDeg,
        isFirst,
      );
    }
    function restWrist(instant: Reader.IInstant): Frame | undefined {
      const actor = context.base(row.performer, instant);
      const w = actor?.bones?.[handIdx];
      return actor && w
        ? Rigid.prepareCompose(actor.root)(Rigid.bone(w))
        : undefined;
    }
    const extraBones = new Set<Bone>([
      ...thumbJoints.map((j) => j.bone),
      ...(usesTrunk ? (["spine", "chest"] as const) : []),
    ]);
    return { success: true, value: {
      arm: {
        performer: row.performer, action: row.action, limb: `${side}Arm`,
        start: begin, end: Math.min(end, row.interval.end), bearing: true,
        freeArm: {
          collar: usesCollar, digits: extraBones, arrival, release: departure,
          base: (instant) => context.base(row.performer, instant),
        },
        at(instant, owner) {
          const t = instant.filmSecond;
          let targetFrame: Frame | undefined;
          let touch = false;
          if (t >= arrival && t <= departure) {
            targetFrame = meetFrame(instant);
            touch = true;
          } else if (t < arrival) {
            const from = restWrist({ filmSecond: begin });
            const to = meetFrame({ filmSecond: arrival });
            if (from && to) {
              const s = rest.share(clamp((t - begin) / (arrival - begin), 0, 1));
              targetFrame = {
                position: V.prepareLerp(from.position, to.position)(s),
                rotation: Q.prepareSlerp(from.rotation, to.rotation)(s),
              };
            }
          } else {
            const from = meetFrame({ filmSecond: departure, side: "left" });
            const to = restWrist({ filmSecond: end, side: "left" });
            if (from && to) {
              const s = rest.share(clamp((t - departure) / (end - departure), 0, 1));
              targetFrame = {
                position: V.prepareLerp(from.position, to.position)(s),
                rotation: Q.prepareSlerp(from.rotation, to.rotation)(s),
              };
            }
          }
          if (!targetFrame) return motionFailure("motion.grip", "reach", row.performer,
            "two reachable shoulders on the clasp window", "The partners are out of mutual arm reach.");
          const weight = t < arrival
            ? rest.share(clamp((t - begin) / (arrival - begin), 0, 1))
            : t > departure
              ? 1 - rest.share(clamp((t - departure) / (end - departure), 0, 1))
              : 1;
          const base = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
          const prevSpine = base.joints.find((b) => b.bone === "spine");
          const prevChest = base.joints.find((b) => b.bone === "chest");
          const trunk = sampleTrunkCurve(t);
          const pose: IAutoMoviePose = {
            ...base,
            joints: [
              ...base.joints.filter((item) => item.bone !== collar && !extraBones.has(item.bone)),
              ...(usesCollar ? [{ bone: collar, flexion: collarAngle * weight, abduction: collarAbdAngle * weight, twist: 0 }] : []),
              ...thumbJoints,
              ...(usesTrunk ? [
                {
                  bone: "spine" as const,
                  flexion: prevSpine?.flexion ?? 0,
                  abduction: prevSpine?.abduction ?? 0,
                  twist: trunk.spine,
                },
                {
                  bone: "chest" as const,
                  flexion: prevChest?.flexion ?? 0,
                  abduction: prevChest?.abduction ?? 0,
                  twist: trunk.chest,
                },
              ] : []),
            ],
          };
          const resolved = resolve(pose);
          const bend = rotateSwivelPole({ root: owner.root, bones: resolved }, side, targetFrame.position, selectedSwivel);
          if (!bend) return motionFailure("motion.grip", "reference", palm,
            "a posed elbow", "The clasp has no measured bend plane.");
          return { success: true, value: {
            point: targetFrame.position, rotation: targetFrame.rotation,
            bend,
            contact: site.frame.position, reach: "exact",
            ...(touch ? { touch: true as const } : {}),
            fitted: { pose, bones: resolved },
          } };
        },
      },
      contact: {
        performer: row.performer, action: row.action, part: `${side}Hand`,
        start: arrival, end: departure, kind: "grip", counterpart: partner,
        region: palm,
        support: { kind: "person", subject: partner, type: "region", region: palm },
      },
    } };
  }

  // Direct partner contact: solve swivel, declared contact spin, open-palm digit
  // clearance, minimum clavicle and trunk twist jointly across both participants'
  // decisive events with counterpart clearance and normal-aligned separation.
  const site = rig?.sites.get(palm);
  const freeSpin = grip.freedom && ((grip.freedom.type === "sphere" && !grip.freedom.round) ||
    (grip.freedom.type === "slab" && !grip.freedom.of)) ? grip.freedom : undefined;
  if (rig?.skeleton && rig.resolve && rig.human && site && site.bone === `${side}Hand` &&
      (!grip.freedom || grip.freedom.type === "fixed" || freeSpin)) {
    const skeletonId = rig.skeleton.id;
    const resolve = rig.resolve;
    const wristOf = Rigid.prepareParent(site.frame);
    const digits = clearPalmDigits(rig, side);

    let spinAxis: Vector | undefined;
    let spinFrom = -180;
    let spinTo = 180;
    let spinBias = 0;
    if (freeSpin) {
      const len = V.length(freeSpin.normal);
      if (len <= 0 || Math3.overflowsBinary64(len))
        return motionFailure("motion.grip", "range", row.action, "a finite nonzero contact normal",
          "The contact freedom normal is invalid.", [row.action, time, "freedom"]);
      spinAxis = V.scale(freeSpin.normal, 1 / len);
      if (freeSpin.type === "slab") {
        if (freeSpin.turn) {
          spinFrom = freeSpin.turn.from;
          spinTo = freeSpin.turn.to;
          if (spinFrom > spinTo)
            return motionFailure("motion.grip", "range", row.action, "an ordered spin turn",
              "The slab freedom turn bounds are invalid.", [row.action, time, "freedom"]);
        }
        if (freeSpin.bias !== undefined) {
          if (freeSpin.bias < spinFrom || freeSpin.bias > spinTo)
            return motionFailure("motion.grip", "range", row.action, "a spin bias within bounds",
              "The slab freedom bias lies outside its turn bounds.", [row.action, time, "freedom"]);
          spinBias = freeSpin.bias;
        } else spinBias = clamp(0, spinFrom, spinTo);
      }
    }

    const collarRec = rig.skeleton.bones.find((item) => item.bone === collar);
    const collarFlexRange = (collarRec?.constraint ?? Range[collar])?.flexion;
    const collarAbdRange = (collarRec?.constraint ?? Range[collar])?.abduction;
    const spineTwist = (rig.skeleton.bones.find((b) => b.bone === "spine")?.constraint ??
      Range.spine)?.twist;
    const chestTwist = (rig.skeleton.bones.find((b) => b.bone === "chest")?.constraint ??
      Range.chest)?.twist;
    const hasCollar = !!(collarRec && collarFlexRange && collarAbdRange);
    const hasTrunk = !!(rig.parents.has("spine") && spineTwist && chestTwist);

    const spinTurnOf = spinAxis ? Q.prepareAxisAngle(spinAxis) : undefined;
    const maxNormalClearance = Film.FILM_SITE - Film.FILM_REFINEMENT;
    const wristFromSite = (
      siteFrame: Frame,
      spinDeg: number,
      normalOffset: number = 0,
    ): Frame => {
      const turned = spinTurnOf
        ? Q.multiply(CONTACT_ROTATION, spinTurnOf(-spinDeg))
        : CONTACT_ROTATION;
      const position = normalOffset !== 0
        ? V.addScaled(
            siteFrame.position,
            Q.rotateVector(siteFrame.rotation, up),
            normalOffset,
          )
        : siteFrame.position;
      return wristOf({
        position,
        rotation: Q.multiply(siteFrame.rotation, turned),
      });
    };

    const managedBones = new Set<Bone>([
      ...digits.bones,
      ...(hasCollar ? [collar] : []),
      ...(hasTrunk ? (["spine", "chest"] as const) : []),
    ]);

    function applyDirectPose(
      owner: Reader.ISubject,
      collarFlex: number,
      collarAbd: number,
      trunkShare: number,
      weight: number = 1,
    ): { readonly pose: IAutoMoviePose; readonly bones: Bones } {
      const base = owner.motion?.pose ??
        { skeleton: skeletonId, root: null, joints: [] };
      const prevSpine = base.joints.find((b) => b.bone === "spine");
      const prevChest = base.joints.find((b) => b.bone === "chest");
      const sBase = prevSpine?.twist ?? 0;
      const cBase = prevChest?.twist ?? 0;
      const sTwist = trunkShare >= 0
        ? sBase + ((spineTwist?.max ?? sBase) - sBase) * trunkShare * weight
        : sBase + (sBase - (spineTwist?.min ?? sBase)) * trunkShare * weight;
      const cTwist = trunkShare >= 0
        ? cBase + ((chestTwist?.max ?? cBase) - cBase) * trunkShare * weight
        : cBase + (cBase - (chestTwist?.min ?? cBase)) * trunkShare * weight;
      const joints: IAutoMovieJointPose[] = [
        ...base.joints.filter((item) => !managedBones.has(item.bone)),
        ...digits.joints,
        ...(hasCollar && (collarFlex !== 0 || collarAbd !== 0)
          ? [{ bone: collar, flexion: collarFlex * weight, abduction: collarAbd * weight, twist: 0 }] : []),
        ...(hasTrunk && trunkShare !== 0 ? [
          {
            bone: "spine" as const,
            flexion: prevSpine?.flexion ?? 0,
            abduction: prevSpine?.abduction ?? 0,
            twist: sTwist,
          },
          {
            bone: "chest" as const,
            flexion: prevChest?.flexion ?? 0,
            abduction: prevChest?.abduction ?? 0,
            twist: cTwist,
          },
        ] : []),
      ];
      const pose: IAutoMoviePose = { ...base, joints };
      return { pose, bones: resolve(pose) };
    }

    const standoff = V.length(site.frame.position);
    const approachSplit = begin + (arrival - begin) / 2;
    const withdrawSplit = departure + (end - departure) / 2;
    const holdDecisive = collectDecisiveInstants(
      actions,
      [row.performer, partner],
      arrival,
      departure,
    );
    const decisive: Reader.IInstant[] = [
      ...holdDecisive,
      ...(withdrawSplit > departure
        ? [{ filmSecond: departure + (withdrawSplit - departure) * 0.5 }, { filmSecond: withdrawSplit }]
        : []),
    ];
    const handIdx = Index[`${side}Hand`];
    const restWristAt = (instant: Reader.IInstant): Frame | undefined => {
      const actor = context.base(row.performer, instant);
      const w = actor?.bones?.[handIdx];
      return actor && w
        ? Rigid.prepareCompose(actor.root)(Rigid.bone(w))
        : undefined;
    };
    const beginRestWrist = restWristAt({ filmSecond: begin });
    const endRestWrist = restWristAt({ filmSecond: end, side: "left" });
    let approachRetract = 0;
    let withdrawRetract = 0;
    function targetWristAt(
      siteFrame: Frame,
      filmSecond: number,
      spinDeg: number,
      normalOffset: number = 0,
      wRetract: number = withdrawRetract,
      aRetract: number = approachRetract,
    ): Frame {
      const contactWrist = wristFromSite(siteFrame, spinDeg, normalOffset);
      if (filmSecond >= arrival && filmSecond <= departure) return contactWrist;
      const outward = Q.rotateVector(siteFrame.rotation, up);
      const rawFraction = filmSecond < arrival
        ? clamp((arrival - filmSecond) / (arrival - approachSplit), 0, 1)
        : clamp((filmSecond - departure) / (withdrawSplit - departure), 0, 1);
      const share = rest.share(rawFraction);
      const retract = filmSecond < arrival ? aRetract : wRetract;
      const restWrist = filmSecond < arrival ? beginRestWrist : endRestWrist;
      if (retract > 0 && restWrist) {
        const u = retract * share;
        const basePos = V.prepareLerp(contactWrist.position, restWrist.position)(
          u,
        );
        return {
          position: V.addScaled(
            basePos,
            outward,
            standoff * (1 + retract) * share,
          ),
          rotation: Q.prepareSlerp(contactWrist.rotation, restWrist.rotation)(u),
        };
      }
      return {
        position: V.addScaled(contactWrist.position, outward, standoff * share),
        rotation: contactWrist.rotation,
      };
    }
    function buildSwivelKeys(
      instants: readonly Reader.IInstant[],
    ): IAutoMovieResult<IArmSwivelKey[], IAutoMovieCompilerFinding, null> {
      const keys: IArmSwivelKey[] = [];
      for (const instant of instants) {
        const owner = context.base(row.performer, instant);
        if (!owner?.bones)
          return motionFailure("motion.grip", "reference", row.performer, "a posed gripping performer",
            "The gripping performer has no base pose at this instant.", [row.action, side]);
        const goal = goalFrame(context, targetSite, instant, owner);
        if (!goal.success) return goal;
        const targetFrame = goal.value;
        const t = instant.filmSecond;
        keys.push({
          instant,
          owner,
          wrist: (extra) => ({
            success: true,
            value: targetWristAt(
              targetFrame,
              t,
              spinIdx >= 0 ? extra[spinIdx]! : 0,
              normalIdx >= 0 ? extra[normalIdx]! : 0,
            ),
          }),
          contact: site!.frame.position,
          counterpart: counterpartAt(context, partner!, instant),
        });
      }
      return { success: true, value: keys };
    }

    const extraSeed: number[] = [];
    const extraMins: number[] = [];
    const extraMaxs: number[] = [];
    const spinIdx = spinAxis ? extraSeed.length : -1;
    if (spinAxis) {
      extraSeed.push(spinBias);
      extraMins.push(spinFrom);
      extraMaxs.push(spinTo);
    }
    const normalIdx = extraSeed.length;
    extraSeed.push(0);
    extraMins.push(0);
    extraMaxs.push(maxNormalClearance);
    const cFlexIdx = hasCollar ? extraSeed.length : -1;
    if (hasCollar) {
      extraSeed.push(0);
      extraMins.push(collarFlexRange!.min);
      extraMaxs.push(collarFlexRange!.max);
    }
    const cAbdIdx = hasCollar ? extraSeed.length : -1;
    if (hasCollar) {
      extraSeed.push(0);
      extraMins.push(collarAbdRange!.min);
      extraMaxs.push(collarAbdRange!.max);
    }
    const trunkIdx = hasTrunk ? extraSeed.length : -1;
    if (hasTrunk) {
      extraSeed.push(0);
      extraMins.push(-1);
      extraMaxs.push(1);
    }

    const runSolve = (
      instants: readonly Reader.IInstant[],
      seedOverride?: readonly number[],
    ) => {
      const keysRes = buildSwivelKeys(instants);
      if (!keysRes.success) return keysRes;
      return solveArmSwivelConstraint({
        rig,
        row,
        side,
        keys: keysRes.value,
        extra: {
          seed: seedOverride ?? extraSeed,
          project: (vals) =>
            vals.map((v, idx) => clamp(v, extraMins[idx]!, extraMaxs[idx]!)),
          applyPose: (owner, vals) =>
            applyDirectPose(
              owner,
              cFlexIdx >= 0 ? vals[cFlexIdx]! : 0,
              cAbdIdx >= 0 ? vals[cAbdIdx]! : 0,
              trunkIdx >= 0 ? vals[trunkIdx]! : 0,
              1,
            ),
        },
      });
    };

    let solved = runSolve(decisive);
    // When full spin domain is free, deterministic quadrant spin seeds prevent
    // trapping on the wrong side of the partner's limb cylinder.
    if (!solved.success && spinAxis) {
      for (const spinSeed of [90, -90, 180, -180, 45, -45, 135, -135]) {
        if (spinSeed < spinFrom || spinSeed > spinTo) continue;
        const seeded = [...extraSeed];
        seeded[spinIdx] = spinSeed;
        const attempt = runSolve(decisive, seeded);
        if (attempt.success) {
          solved = attempt;
          break;
        }
      }
    }
    if (!solved.success) return solved;
    let best = solved.value;

    // Interval certification: verify midpoints across [t_k, t_{k+1}] spans;
    // subdivide and re-solve if any interior instant violates ROM or clearance.
    const certifyActive = (
      initial: typeof best,
      initialInstants: readonly Reader.IInstant[],
    ): IAutoMovieResult<{ readonly value: typeof best; readonly instants: Reader.IInstant[] }, IAutoMovieCompilerFinding, null> => {
      let current = initial;
      let instants = [...initialInstants].sort(
        (a, b) => a.filmSecond - b.filmSecond,
      );
      for (let depth = 0; depth < MAX_CERT_DEPTH; ++depth) {
        const mids: Reader.IInstant[] = [];
        for (let i = 0; i + 1 < instants.length; ++i) {
          const a = instants[i]!.filmSecond;
          const b = instants[i + 1]!.filmSecond;
          if (b - a > 1 / 240) mids.push({ filmSecond: a + (b - a) / 2 });
        }
        if (!mids.length) break;
        const midKeys = buildSwivelKeys(mids);
        if (!midKeys.success) return midKeys;
        const snapshot = current;
        const verify = solveArmSwivelConstraint({
          rig,
          row,
          side,
          keys: midKeys.value,
          explicitPole: (instant, owner) => {
            const applied = applyDirectPose(
              owner,
              cFlexIdx >= 0 ? snapshot.extra[cFlexIdx]! : 0,
              cAbdIdx >= 0 ? snapshot.extra[cAbdIdx]! : 0,
              trunkIdx >= 0 ? snapshot.extra[trunkIdx]! : 0,
              1,
            );
            const g = goalFrame(context, targetSite, instant, owner);
            if (!g.success) return g;
            const w = targetWristAt(
              g.value,
              instant.filmSecond,
              spinIdx >= 0 ? snapshot.extra[spinIdx]! : 0,
              snapshot.extra[normalIdx] ?? 0,
            );
            const pole = rotateSwivelPole(
              { root: owner.root, bones: applied.bones },
              side,
              w.position,
              snapshot.swivelDegrees,
            );
            return pole
              ? { success: true, value: pole }
              : motionFailure(
                  "motion.grip",
                  "reference",
                  side,
                  "a measurable elbow pole",
                  "The grip lacks a posed elbow for interval verification.",
                );
          },
          extra: {
            seed: snapshot.extra,
            project: () => [...snapshot.extra],
            applyPose: (owner) =>
              applyDirectPose(
                owner,
                cFlexIdx >= 0 ? snapshot.extra[cFlexIdx]! : 0,
                cAbdIdx >= 0 ? snapshot.extra[cAbdIdx]! : 0,
                trunkIdx >= 0 ? snapshot.extra[trunkIdx]! : 0,
                1,
              ),
          },
        });
        if (verify.success) break;
        const badTime = verify.errors[0]?.witness?.filmSecond;
        if (badTime === undefined) break;
        instants = [...instants, { filmSecond: badTime }]
          .sort((a, b) => a.filmSecond - b.filmSecond);
        const refined = runSolve(instants, snapshot.extra);
        if (!refined.success) return refined;
        current = refined.value;
      }
      return { success: true, value: { value: current, instants } };
    };

    const initialCert = certifyActive(best, decisive);
    if (!initialCert.success) return initialCert;
    best = initialCert.value.value;
    let activeInstants = initialCert.value.instants;

    // Verify that both joint-space transition spans ([begin, approachSplit] and
    // [withdrawSplit, end]) clear the partner's limbs; if either clips, escalate
    // its standoff outward along the site normal and re-verify both active and
    // transition spans.
    const ownGeo = rig.geometry ?? rig.segments ?? rig.profile;
    const directFit = prepareLimbFit(rig, `${side}Arm`);
    if (
      (begin < approachSplit ||
      withdrawSplit < end) &&
      ownGeo &&
      directFit &&
      partner
    ) {
      const armBoneSet = new Set<string>([
        `${side}UpperArm`,
        `${side}LowerArm`,
        `${side}Hand`,
      ]);
      for (const chain of Object.values(digitChains(side))) {
        for (const b of chain) armBoneSet.add(b);
      }
      const armGeo: IBodyGeometry = {
        ...ownGeo,
        segments: ownGeo.segments.filter((seg) => armBoneSet.has(seg.bone)),
      };
      const ownSlots = armGeo.segments.filter((seg) => seg.shapes.length)
        .map(({ bone: b }) => ({ bone: b, index: Index[b as Bone] }));
      const partnerGeo = context.rigs.get(partner)?.geometry ??
        context.rigs.get(partner)?.segments ?? context.rigs.get(partner)?.profile;
      const transitionPairCheck = partnerGeo
        ? preparePairs(armGeo, partnerGeo)
        : undefined;
      const transitionClips = (
        candidate: typeof best,
        fromTime: number,
        toTime: number,
        isApproach: boolean,
        reachDist: number,
      ): boolean => {
        if (!transitionPairCheck || toTime <= fromTime) return false;
        const splitTime = isApproach ? toTime : fromTime;
        const restTime = isApproach ? fromTime : toTime;
        const sInst: Reader.IInstant = isApproach
          ? { filmSecond: splitTime }
          : { filmSecond: splitTime, side: "left" };
        const rInst: Reader.IInstant = isApproach
          ? { filmSecond: restTime }
          : { filmSecond: restTime, side: "left" };
        const sOwner = context.base(row.performer, sInst);
        const rOwner = context.base(row.performer, rInst);
        if (!sOwner?.bones || !rOwner?.bones) return false;
        const gRes = goalFrame(context, targetSite, sInst, sOwner);
        if (!gRes.success) return false;
        const cSpin = spinIdx >= 0 ? candidate.extra[spinIdx]! : 0;
        const cNorm = candidate.extra[normalIdx] ?? 0;
        const cFlex = cFlexIdx >= 0 ? candidate.extra[cFlexIdx]! : 0;
        const cAbd = cAbdIdx >= 0 ? candidate.extra[cAbdIdx]! : 0;
        const cTrunk = trunkIdx >= 0 ? candidate.extra[trunkIdx]! : 0;
        const applied = applyDirectPose(sOwner, cFlex, cAbd, cTrunk, 1);
        const wrist = targetWristAt(
          gRes.value,
          splitTime,
          cSpin,
          cNorm,
          isApproach ? withdrawRetract : reachDist,
          isApproach ? reachDist : approachRetract,
        );
        const bend = rotateSwivelPole(
          { root: sOwner.root, bones: applied.bones },
          side,
          wrist.position,
          candidate.swivelDegrees,
        );
        if (!bend) return true;
        const fitted = directFit(
          sOwner.root,
          applied.pose,
          applied.bones,
          {
            point: wrist.position,
            rotation: wrist.rotation,
            bend,
            contact: site.frame.position,
            reach: "exact",
          },
          row.action,
        );
        if (!fitted.success) return true;
        const restPose = rOwner.motion?.pose ??
          { skeleton: skeletonId, root: null, joints: [] };
        const uCollar = cFlex !== 0 || cAbd !== 0;
        const uTrunk = cTrunk !== 0;
        const fDigits = new Set<Bone>([
          ...digits.bones,
          ...(uTrunk ? (["spine", "chest"] as const) : []),
        ]);
        const path = prepareArmPath(
          side,
          rig,
          fromTime,
          toTime,
          isApproach ? restPose : fitted.value.pose,
          isApproach ? fitted.value.pose : restPose,
          undefined,
          false,
          uCollar,
          false,
          fDigits,
        );
        const ownFrames = new Map<string, Frame>();
        for (const frac of [0.2, 0.4, 0.5, 0.6, 0.8]) {
          const t = fromTime + (toTime - fromTime) * frac;
          const inst: Reader.IInstant = isApproach
            ? { filmSecond: t }
            : { filmSecond: t, side: "left" };
          const owner = context.base(row.performer, inst);
          const cp = counterpartAt(context, partner, inst);
          if (!owner?.bones || !cp) continue;
          const base = owner.motion?.pose ??
            { skeleton: skeletonId, root: null, joints: [] };
          const sample = path(t, base, owner.root);
          const world = Rigid.prepareCompose(owner.root);
          ownFrames.clear();
          for (let i = 0; i < ownSlots.length; ++i) {
            const slot = ownSlots[i]!;
            const b = sample.bones[slot.index];
            if (b) ownFrames.set(slot.bone, world(Rigid.bone(b)));
          }
          const depth = transitionPairCheck(ownFrames, cp.frames)?.depth ?? 0;
          if (depth > clearanceLimit) return true;
        }
        return false;
      };
      let approachBad = begin < approachSplit &&
        transitionClips(best, begin, approachSplit, true, approachRetract);
      let withdrawBad = withdrawSplit < end &&
        transitionClips(best, withdrawSplit, end, false, withdrawRetract);
      if (approachBad || withdrawBad) {
        const originalApproach = approachRetract;
        const originalWithdraw = withdrawRetract;
        const retracts = [0, 0.25, 0.45, 0.65, 0.8];
        let aIdx = 0;
        let wIdx = 0;
        let solveInstants = activeInstants;
        let hasApproachInstants = false;
        let current = best;
        let resolved = false;
        while (approachBad || withdrawBad) {
          if (approachBad) {
            ++aIdx;
            if (!hasApproachInstants) {
              solveInstants = [
                { filmSecond: approachSplit },
                { filmSecond: approachSplit + (arrival - approachSplit) * 0.25 },
                { filmSecond: approachSplit + (arrival - approachSplit) * 0.5 },
                { filmSecond: approachSplit + (arrival - approachSplit) * 0.75 },
                ...solveInstants,
              ];
              hasApproachInstants = true;
            }
          }
          if (withdrawBad) ++wIdx;
          if (aIdx >= retracts.length || wIdx >= retracts.length) break;
          approachRetract = retracts[aIdx]!;
          withdrawRetract = retracts[wIdx]!;
          const retry = runSolve(solveInstants, current.extra);
          if (!retry.success) continue;
          const certified = certifyActive(retry.value, solveInstants);
          if (!certified.success) continue;
          current = certified.value.value;
          solveInstants = certified.value.instants;
          approachBad =
            begin < approachSplit && transitionClips(current, begin, approachSplit, true, approachRetract);
          withdrawBad =
            withdrawSplit < end && transitionClips(current, withdrawSplit, end, false, withdrawRetract);
          if (!approachBad && !withdrawBad) {
            best = current;
            activeInstants = solveInstants;
            resolved = true;
            break;
          }
        }
        if (!resolved) {
          approachRetract = originalApproach;
          withdrawRetract = originalWithdraw;
        }
      }
    }

    const finalSwivel = best.swivelDegrees;
    const finalSpin = spinIdx >= 0 ? best.extra[spinIdx]! : 0;
    const finalNormalOffset = best.extra[normalIdx] ?? 0;
    const finalCollarFlex = cFlexIdx >= 0 ? best.extra[cFlexIdx]! : 0;
    const finalCollarAbd = cAbdIdx >= 0 ? best.extra[cAbdIdx]! : 0;
    const finalTrunk = trunkIdx >= 0 ? best.extra[trunkIdx]! : 0;
    const usesCollar = finalCollarFlex !== 0 || finalCollarAbd !== 0;
    const usesTrunk = finalTrunk !== 0;
    const freeDigits = new Set<Bone>([
      ...digits.bones,
      ...(usesTrunk ? (["spine", "chest"] as const) : []),
    ]);

    return { success: true, value: {
      arm: {
        performer: row.performer, action: row.action, limb: `${side}Arm`,
        start: begin, end: Math.min(end, row.interval.end), bearing: true,
        freeArm: {
          collar: usesCollar,
          digits: freeDigits,
          arrival,
          release: departure,
          clasp: true,
          base: (instant) => context.base(row.performer, instant),
        },
        at(instant, owner) {
          const t = instant.filmSecond;
          if (t < begin || t > end) return { success: true, value: null };
          const siteRes = goalFrame(context, targetSite, instant, owner);
          if (!siteRes.success) return siteRes;
          const pose = targetWristAt(siteRes.value, t, finalSpin, finalNormalOffset);
          const touch = t >= arrival && t <= departure;
          const weight = t < approachSplit && approachSplit > begin
            ? rest.share(clamp((t - begin) / (approachSplit - begin), 0, 1))
            : t > withdrawSplit && end > withdrawSplit
              ? 1 - rest.share(clamp((t - withdrawSplit) / (end - withdrawSplit), 0, 1))
              : 1;
          const applied = applyDirectPose(owner, finalCollarFlex, finalCollarAbd, finalTrunk, weight);
          const bend = rotateSwivelPole({ root: owner.root, bones: applied.bones }, side, pose.position, finalSwivel);
          if (!bend) return motionFailure("motion.grip", "reference", side,
            "a posed elbow", "The partner grip has no measured bend plane.");
          return { success: true, value: {
            point: pose.position,
            rotation: pose.rotation,
            bend,
            contact: site.frame.position,
            reach: "exact",
            ...(touch ? { touch: true as const } : {}),
            fitted: applied,
          } };
        },
      },
      contact: {
        performer: row.performer, action: row.action, part: `${side}Hand`,
        start: arrival, end: departure, kind: "grip", counterpart: partner,
        region: palm,
        support: { kind: "person", subject: partner, type: "bone", bone: partnerSite.bone },
      },
    } };
  }

  // Fallback for synthetic non-human rigs without full articulated human metadata.
  const result = prepareReach(context, meetings, row, {
    side,
    start,
    back,
    stages: [
      {
        type: "goal",
        start: time,
        end: release,
        touch: true,
        goal: {
          effector: { type: "hand", side, surface: "palm" },
          target,
          align: "contact",
          freedom: grip.freedom,
          track: "live",
          delay: 0,
        },
      },
    ],
  });
  if (!result.success) return result;
  return { success: true, value: {
    arm: {
      ...result.value, bearing: true,
      freeArm: result.value.freeArm ?? { arrival, release: departure, base: (
        instant,
      ) => context.base(row.performer, instant) },
    },
    contact: {
      performer: row.performer, action: row.action, part: `${side}Hand`,
      start: arrival, end: departure, kind: "grip", counterpart: partner,
      region: palm,
      support: { kind: "person", subject: partner, type: "bone", bone: partnerSite.bone },
    },
  } };
}

const MAX_CERT_DEPTH = 3;

function mapTermination(
  termination: K.DigitTaskDescentTermination,
): AutoMovieSolverTermination {
  if (termination === "nonfinite") return "nonfinite";
  if (termination === "singular") return "singular";
  if (termination === "maxIterations") return "exhausted";
  return "stalled";
}

function clamp(value: number, lo: number, hi: number): number {
  return value < lo ? lo : value > hi ? hi : value;
}

/** Build flat-finger and cleared-thumb poses within declared ROM so a palm grip
 * approaches and contacts a partner surface without burying flexed fingertips.
 */
function clearPalmDigits(
  rig: IRig,
  side: AutoMovieHumanSide,
): { readonly joints: readonly IAutoMovieJointPose[]; readonly bones: ReadonlySet<Bone> } {
  const joints: IAutoMovieJointPose[] = [];
  const bones = new Set<Bone>();
  const thumb = openPalmThumb(rig, side);
  if (thumb) {
    for (const j of thumb) {
      joints.push(j);
      bones.add(j.bone);
    }
  }
  const chains = digitChains(side);
  for (const [digit, chain] of Object.entries(chains)) {
    if (digit === "thumb") continue;
    for (const bone of chain) {
      const rec = rig.skeleton?.bones.find((item) => item.bone === bone);
      const constraint = rec?.constraint ??
        (rig.human ? Range[bone] : undefined);
      const clampAxis = (axis: "flexion" | "abduction" | "twist"): number => {
        const range = constraint?.[axis];
        return range ? clamp(0, range.min, range.max) : 0;
      };
      joints.push({
        bone,
        flexion: clampAxis("flexion"),
        abduction: clampAxis("abduction"),
        twist: clampAxis("twist"),
      });
      bones.add(bone);
    }
  }
  return { joints, bones };
}

function counterpartAt(
  context: IGoalContext,
  partnerId: string,
  instant: Reader.IInstant,
): IArmSwivelKey["counterpart"] {
  const partnerRig = context.rigs.get(partnerId);
  const partnerGeo: IBodyGeometry | undefined = partnerRig?.geometry ??
    partnerRig?.segments ??
    partnerRig?.profile;
  const partnerActor = partnerGeo
    ? context.base(partnerId, instant)
    : undefined;
  if (!partnerGeo || !partnerActor?.bones) return undefined;
  const toWorld = Rigid.prepareCompose(partnerActor.root);
  const frames = new Map<string, Frame>();
  for (const seg of partnerGeo.segments) {
    const b = partnerActor.bones[Index[seg.bone as Bone]];
    if (b) frames.set(seg.bone, toWorld(Rigid.bone(b)));
  }
  return { geometry: partnerGeo, frames };
}

function collectDecisiveInstants(
  actions: readonly IHumanAction[],
  performers: readonly string[],
  arrival: number,
  departure: number,
): Reader.IInstant[] {
  const actorSet = new Set(performers);
  const events = new Set<number>([
    arrival,
    departure,
    arrival + (departure - arrival) / 2,
  ]);
  for (const { row: other } of actions) {
    if (!actorSet.has(other.performer)) continue;
    for (const { filmSecond } of other.instants)
      if (filmSecond > arrival && filmSecond < departure)
        events.add(filmSecond);
  }
  const instants: Reader.IInstant[] = [];
  for (const filmSecond of [...events].sort((a, b) => a - b)) {
    const previous = instants.at(-1);
    if (previous)
      instants.push({ filmSecond: previous.filmSecond + (filmSecond - previous.filmSecond) / 2 });
    instants.push(
      filmSecond === departure ? { filmSecond, side: "left" } : { filmSecond },
    );
  }
  return instants;
}
