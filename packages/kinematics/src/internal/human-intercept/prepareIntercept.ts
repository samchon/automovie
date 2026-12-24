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
  AutoMovieHumanoidRestFrame as Rest,
} from "@automovie/human";
import type {
  AutoMovieHumanSide,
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
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import { preparePairs } from "../audit/preparePairs";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { solveArmSwivelConstraint } from "../human-goals/solveArmSwivelConstraint";
import { digitChains } from "../human-hand/digitChains";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { retainedPropsOf } from "../performance/retainedProps";
import { rigsOf } from "../performance/retainedRigs";
import type { IInterceptBinding } from "./IInterceptBinding";
import type { IInterceptPlan } from "./IInterceptPlan";
import type { IPairedRelease } from "./IPairedRelease";
import { prepareGive } from "./prepareGive";

interface IInterceptRegistration {
  readonly side: AutoMovieHumanSide;
  readonly hand: "leftHand" | "rightHand";
  readonly elbow: number;
  readonly upper: number;
  readonly material: { readonly bone: string; readonly frame: Frame };
  readonly to: Frame;
  readonly target: Frame;
  readonly approach: (second: number) => Frame;
  readonly joint: NonNullable<Bones[number]>;
}

const SOLE_SITES = [
  "heelLeft",
  "ballLeft",
  "toeLeft",
  "heelRight",
  "ballRight",
  "toeRight",
] as const;

export function prepareIntercept(
  { timing }: IPerformanceSnapshot,
  reader: Reader,
  request: IInterceptBinding,
  relay?: IPairedRelease,
): IAutoMovieResult<IInterceptPlan, IAutoMovieCompilerFinding, null> {
  const { performer, action, part, clock, start, terminal } = request;
  const { against, prop, after, receiver } = part.props;
  const { caught, secured } = clock;
  const calls = timing.calls.filter((call) => timing.performers[call.index] === against.performer &&
    call.action === against.action);
  const releases = reader.interactions.filter((item) => item.kind === "release" &&
    item.actor === against.performer && item.actionIndex === calls[0]?.ordinal && item.object === prop);
  const event: Reader.IInteraction | undefined = releases[0];
  const props = retainedPropsOf(reader);
  const path = event && props?.releases?.get(event.id);
  const sphere = path?.launch.sphere;
  if (calls.length !== 1 || releases.length !== 1 || !event?.velocity || !path ||
      path.launch.prop !== prop || !sphere || reader.interval.start > event.filmSecond ||
      event.filmSecond >= caught || secured > terminal)
    return motionFailure("motion.intercept", "reference", prop, "one retained launch and a complete give",
      "The named action cannot supply the receiver's flight.", ["against"]);
  if (after !== undefined && typeof after !== "number" && caught > path.end)
    return motionFailure("motion.intercept", "timing", prop, "a crossing on the first free leg",
      "The incoming trajectory ended before the requested plane.", ["after"]);
  if (
    reader.custody.some((hold) => hold.prop === prop && hold.interval.end > event.filmSecond)
  )
    return motionFailure("motion.intercept", "conflict", prop, "a free flight followed by one catch",
      "Another hold already controls the released prop.");
  const sides: readonly AutoMovieHumanSide[] = receiver.type === "palms"
    ? ["left", "right"]
    : receiver.type === "surface"
      ? receiver.sides
      : receiver.side
        ? [receiver.side]
        : [];
  if (!sides.length || new Set(sides).size !== sides.length)
    return motionFailure("motion.intercept", "service", receiver.type, "paired palms or a specified grip hand",
      "This receiver needs another contact law or a first-hand reach solve.", ["receiver"]);
  const rig = rigsOf(reader)?.get(performer);
  const entry: ReturnType<Reader["read"]> = reader.read({ filmSecond: start });
  if (!entry.success) return entry;
  const incoming: ReturnType<Reader["read"]> = reader.read({
    filmSecond: caught,
    side: "left",
  });
  if (!incoming.success) return incoming;
  const entered = entry.value.performers.find(
    (subject) => subject.id === performer,
  );
  const actor = incoming.value.performers.find(
    (subject) => subject.id === performer,
  );
  const flight = incoming.value.flights.find(
    (item) => item.prop === prop,
  )?.state;
  if (!rig || !entered?.bones || !actor?.bones || !flight?.rotation)
    return motionFailure("motion.intercept", "reference", performer, "a posed receiver and incoming flight",
      "The approach or the incoming limit has no measured frame.");
  const ball: Frame = { position: flight.position, rotation: flight.rotation };
  const centre: Vector = Rigid.preparePoint(ball)(sphere.centre);
  const forward = Q.rotateVector(actor.root.rotation, { x: 0, y: 0, z: 1 });
  // Reserve half the forward clearance for the receiver's body. For
  // constant braking the distance is half the incoming speed times the
  // active interval. Hold at rest for any remaining settling time.
  const clearance = V.dot(V.subtract(centre, actor.root.position), forward) -
    sphere.radius;
  const closing = -V.dot(flight.velocity, forward);
  let depth = clearance;
  const lateral: Vector = Q.rotateVector(actor.root.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  const registrations: IInterceptRegistration[] = [];
  const contacts: Reader.IContact[] = [];
  let custody: Reader.ICustody | undefined;
  for (const side of sides) {
    const hand = side === "left" ? "leftHand" : "rightHand";
    const elbow = Index[side === "left" ? "leftLowerArm" : "rightLowerArm"];
    const upper = Index[side === "left" ? "leftUpperArm" : "rightUpperArm"];
    const palm: "palmLeft" | "palmRight" = side === "left"
      ? "palmLeft"
      : "palmRight";
    const site = receiver.type === "grip"
      ? side === "left"
        ? "gripLeft"
        : "gripRight"
      : receiver.type === "pocket"
        ? hand
        : palm;
    const glove = receiver.type === "pocket" ? receiver.target : undefined;
    const worn = glove &&
      props?.declarations.find((item) => item.id === glove.prop)?.worn;
    const pocket = glove?.site === undefined
      ? worn?.offset
      : props?.sites.get(glove.prop)?.get(glove.site);
    const material = !glove
      ? rig.sites.get(site)
      : worn?.subject === performer && worn.bone === hand && pocket
        ? {
            bone: hand,
            frame: glove.site
              ? Rigid.prepareCompose(worn.offset)(pocket)
              : worn.offset,
          }
        : undefined;
    const wrist = entered.bones[Index[hand]];
    const joint = actor.bones[elbow];
    if (!material || material.bone !== hand || !wrist || !joint)
      return motionFailure("motion.intercept", "reference", site, "a measured hand site, wrist and elbow",
        "The requested hand has no posed receiving surface.", ["receiver"]);
    if (reader.custody.some((item) => item.carrier === performer && item.bone === hand && item.prop !== glove?.prop &&
        item.interval.end > start && item.interval.start < terminal) ||
        reader.contacts.some((item) => item.performer === performer && item.part === hand &&
          item.end > start && item.start < terminal))
      return motionFailure("motion.intercept", "conflict", hand, "a free receiving hand",
        "The receiving hand is already in contact.", ["receiver"]);
    let target: Frame;
    const handle = receiver.type === "grip"
      ? props?.sites.get(prop)?.get("grip")
      : undefined;
    if (
      receiver.type !== "grip" ||
      (handle &&
      V.equals(handle.position, sphere.centre))
    ) {
      const normal: Vector = side === "left" ? V.scale(lateral, -1) : lateral;
      const position: Vector = handle
        ? centre
        : V.addScaled(centre, normal, -sphere.radius);
      // ozz-animation 744eb9d9 src/animation/runtime/ik_aim_job.cc:124-175,
      // test/animation/runtime/ik_aim_job_tests.cc:157-190,449-525. Aim the
      // palm inward and align its finger tangent with the reach from the elbow.
      let pole: Vector = V.subtract(
        position,
        Rigid.preparePoint(actor.root)(joint.worldPosition),
      );
      const length: number = V.length(V.cross(normal, pole));
      // Detect degenerate or overflowed cross-product length in own geometry.
      if (
        length <= 0 ||
        Math3.overflowsBinary64(length) ||
        (!handle &&
        V.dot(V.subtract(centre, position), normal) <= 0)
      )
        return motionFailure("motion.intercept", "reach", hand, "a transverse palm direction",
          "The palm offset or its tangent cannot be resolved from the sphere and elbow.");
      // The pocket extends past the palm. Split its tangent between
      // the reach and the receiver's heading. A centred grip on a sphere
      // has no preferred roll, so align its finger axis with the reach.
      if (glove) pole = V.addScaled(pole, forward, length);
      const tangent = handle
        ? { x: side === "left" ? -1 : 1, y: 0, z: 0 }
        : { x: 0, y: 0, z: 1 };
      // A subsequent paired throw already fixes the palm tangent. Register
      // it at catch so the sphere never rotates relative to its carrier.
      const onwardPalm = relay?.marks[0]?.[side];
      if (
        onwardPalm &&
        V.distance(normal, Q.rotateVector(onwardPalm.rotation, { x: 0, y: 1, z: 0 })) > 1e-8
      )
        return motionFailure("motion.intercept", "reach", hand, "a stable receiving axis",
          "The returning throw turns away from the incoming grip.");
      target = { position, rotation: onwardPalm?.rotation ?? Rotation.aimPlane(
        { x: 0, y: 1, z: 0 }, tangent, normal, pole, 0,
      ) };
    } else {
      if (!handle) return motionFailure("motion.intercept", "reference", prop, "the prop's measured grip",
        "The one-hand catch has no oriented handle.", ["receiver"]);
      target = Rigid.prepareCompose(ball)(handle);
    }
    // Drake a09e1934 math/rigid_transform.h:760-769,809-817 and
    // math/test/rigid_transform_test.cc:446-514. Freeze both registrations
    // at contact. Only the common translation changes during the give.
    const from: Frame = Rigid.prepareCompose(entered.root)({
      position: wrist.worldPosition,
      rotation: wrist.worldRotation,
    });
    const to: Frame = Rigid.prepareParent(material.frame)(target);
    // Reserve the measured wrist-to-contact span as the hand turns,
    // including any worn pocket. Both wrists share one braking profile.
    depth = Math.min(depth, clearance - V.length(material.frame.position));
    const approach = prepareRigidPath([
      { time: start, pose: from },
      { time: caught, pose: to },
    ]);
    if (!approach) return motionFailure("motion.intercept", "timing", action, "a positive approach",
      "The receiving wrist cannot arrive before it starts.");
    registrations.push({
      side,
      hand,
      elbow,
      upper,
      material,
      to,
      target,
      approach,
      joint,
    });
    contacts.push({
      performer,
      action,
      part: hand,
      kind: receiver.type === "surface" ? "bear" : "grip",
      counterpart: prop,
      start: caught,
      end: receiver.type === "surface" ? secured : terminal,
      ...((receiver.type === "palms" || receiver.type === "surface") && { region: palm }),
      support: {
        kind: "prop",
        subject: prop,
        ...(receiver.type === "grip" && { point: "grip" }),
      },
    });
    if (receiver.type !== "surface") custody ??= { prop, carrier: performer, site, bone: hand, moving: false,
      interval: { start: caught, end: terminal }, frame: Rigid.prepareRelative(glove ? to : target)(ball) };
  }
  if (closing > 0 && depth <= 0) return motionFailure("motion.intercept", "reach", prop,
    "a meeting ahead of the receiving wrists", "The incoming sphere has passed the available receiving space.");
  const braking = closing > 0 ? depth / closing : undefined;
  const give = prepareGive(clock, ball, flight.velocity, braking);
  if (!give) return motionFailure("motion.intercept", "range", prop, "representable travel to rest",
    "The measured incoming velocity and give exceed the position range.");
  const travel = give(secured);
  const brakingDuration = Math.min(
    secured - caught,
    braking ?? (secured - caught),
  );
  const onward = relay && prepareRigidPath([
    { time: secured, pose: { position: V.add(ball.position, travel), rotation: ball.rotation } },
    ...relay.marks.map((mark) => ({ time: mark.time, pose: mark.ball })),
  ]);
  const offset = onward
    ? (time: number) =>
        time < secured
          ? give(time)
          : V.subtract(onward(time).position, ball.position)
    : give;
  for (const { hand, to, target } of registrations)
    for (const axis of ["x", "y", "z"] as const)
      // Detect own summed wrist/target position overflow.
      if (Math3.overflowsBinary64(to.position[axis] + travel[axis]) ||
          Math3.overflowsBinary64(target.position[axis] + travel[axis]))
        return motionFailure("motion.intercept", "range", hand, "representable hand travel",
          "The measured hand offset and give exceed the position range.");

  // Solve 1D elbow swivel clearance about each receiving arm's shoulder-to-wrist
  // chord via the shared swivel constraint (ozz-animation@744eb9d) and check
  // whole-body capture-point balance across the give deceleration (IHMC 4d2cfcc).
  const geometry = rig.geometry ?? rig.segments ?? rig.profile;
  const activeArmBones = new Set<string>();
  for (const reg of registrations) {
    activeArmBones.add(`${reg.side}UpperArm`);
    activeArmBones.add(`${reg.side}LowerArm`);
    activeArmBones.add(`${reg.side}Hand`);
    for (const chain of Object.values(digitChains(reg.side))) {
      for (const bone of chain) activeArmBones.add(bone);
    }
  }
  const selfPairs = geometry
    ? preparePairs(geometry, null, activeArmBones, true)
    : undefined;
  const slots = geometry
    ? geometry.segments.filter((seg) => seg.shapes.length)
        .map(({ bone }) => ({ bone, index: Index[bone as Bone] }))
    : [];
  const skeleton = rig.skeleton;
  const resolve = rig.resolve;
  const selfLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;

  const selfFrames = new Map<string, Frame>();
  function selfDepthOf(bones: Bones): number {
    if (!selfPairs) return 0;
    selfFrames.clear();
    for (let i = 0; i < slots.length; ++i) {
      const slot = slots[i]!;
      const resolved = bones[slot.index];
      if (resolved) selfFrames.set(slot.bone, Rigid.bone(resolved));
    }
    return selfPairs(selfFrames, selfFrames)?.depth ?? 0;
  }

  const swivels = new Map<AutoMovieHumanSide, number>();
  const fits = new Map<AutoMovieHumanSide, NonNullable<ReturnType<typeof prepareLimbFit>>>();
  const actionHeader = { performer, action } as Reader.IAction;
  if (skeleton && resolve && rig.human) {
    for (const reg of registrations) {
      const fit = prepareLimbFit(rig, `${reg.side}Arm`);
      if (!fit) continue;
      fits.set(reg.side, fit);
      const solved = solveArmSwivelConstraint({
        rig,
        row: actionHeader,
        side: reg.side,
        keys: [
          {
            instant: { filmSecond: caught },
            owner: actor,
            wrist: () => ({ success: true, value: reg.to }),
            contact: reg.material.frame.position,
          },
          {
            instant: { filmSecond: secured },
            owner: actor,
            wrist: () => ({
              success: true,
              value: {
                position: V.add(reg.to.position, travel),
                rotation: reg.to.rotation,
              },
            }),
            contact: reg.material.frame.position,
          },
        ],
      });
      swivels.set(reg.side, solved.success ? solved.value.swivelDegrees : 0);
    }
  }

  // Whole-body capture-point balance across the give deceleration. Only when
  // the incoming arm recoil drives the capture point outside the receiver's
  // planted sole polygon does the receiver couple minimal catch brace (forward
  // flexion or backward extension) and arm swivel in O(1) dimensionless units
  // so ROM, self-clearance and balance hold simultaneously.
  const massProfile = rig.segments ?? rig.profile;
  const hinges = skeleton && resolve && rig.human
    ? (["spine", "chest"] as const).flatMap((bone) => {
        const rec = skeleton.bones.find((item) => item.bone === bone);
        const flex = rec && (rec.constraint ?? Range[bone])?.flexion;
        const baseJoint = actor.motion?.pose.joints.find((j) => j.bone === bone);
        const startAngle = baseJoint?.flexion ?? Rest[bone]?.flexion?.neutral ?? 0;
        if (!flex) return [];
        const forwardTravel = Math.max(0, flex.max - startAngle);
        const backwardTravel = Math.max(0, startAngle - flex.min);
        return forwardTravel > 0 || backwardTravel > 0
          ? [{ bone, baseJoint, startAngle, forwardTravel, backwardTravel }]
          : [];
      })
    : [];
  const braceBones = new Set<Bone>(hinges.map((h) => h.bone));
  let braceShare = 0;

  if (massProfile && massProfile.mass > 0 && massProfile.segments.length && skeleton && resolve && hinges.length &&
      fits.size === registrations.length) {
    const actorWorld = Rigid.preparePoint(actor.root);
    const solePoints: Vector[] = [];
    for (const siteName of SOLE_SITES) {
      const site = rig.sites.get(siteName);
      const carrier = site && actor.bones[Index[site.bone]];
      if (site && carrier)
        solePoints.push(actorWorld(Rigid.preparePoint(Rigid.bone(carrier))(site.frame.position)));
    }
    if (solePoints.length >= 3) {
      const floorY = solePoints.reduce(
        (min, pt) => Math.min(min, pt.y),
        Infinity,
      );
      const flatSoles = solePoints.map((pt) => ({
        x: pt.x,
        y: floorY,
        z: pt.z,
      }));
      const massSegments = massProfile.segments.map((seg) => ({
        index: Index[seg.bone as Bone],
        mass: seg.mass,
        com: seg.centerOfMass,
      }));
      const invMass = 1 / massProfile.mass;
      const toWorld = Rigid.prepareCompose(actor.root);
      const basePose: IAutoMoviePose = actor.motion?.pose ??
        { skeleton: skeleton.id, root: null, joints: [] };
      const keptJoints = basePose.joints.filter((j) => !braceBones.has(j.bone));

      const braceAngleOf = (
        h: (typeof hinges)[number],
        share: number,
      ): number => share >= 0
        ? h.startAngle + h.forwardTravel * share
        : h.startAngle + h.backwardTravel * share;

      const poseWithBrace = (
        share: number,
      ): { readonly pose: IAutoMoviePose; readonly bones: Bones } => {
        if (share === 0) return { pose: basePose, bones: actor.bones! };
        const joints: IAutoMovieJointPose[] = [
          ...keptJoints,
          ...hinges.map((h) => ({
            bone: h.bone,
            flexion: braceAngleOf(h, share),
            abduction: h.baseJoint?.abduction ?? Rest[h.bone]?.abduction?.neutral ?? 0,
            twist: h.baseJoint?.twist ?? Rest[h.bone]?.twist?.neutral ?? 0,
          })),
        ];
        const pose: IAutoMoviePose = { ...basePose, joints };
        return { pose, bones: resolve(pose) };
      };

      const fitAllAt = (
        braced: { readonly pose: IAutoMoviePose; readonly bones: Bones },
        swivelDegs: readonly number[],
        disp: Vector,
      ): { readonly bones: Bones; readonly posErr: number; readonly rom: number; readonly depth: number } | undefined => {
        let curPose = braced.pose;
        let curBones = braced.bones;
        let maxPosErr = 0;
        let maxRom = 0;
        for (let i = 0; i < registrations.length; ++i) {
          const reg = registrations[i]!;
          const fit = fits.get(reg.side)!;
          const pos = V.add(reg.to.position, disp);
          const ownerAt = {
            ...actor,
            bones: curBones,
            motion: {
              pose: curPose,
              expression: actor.motion?.expression ?? null,
            },
          };
          const bend = rotateSwivelPole(ownerAt, reg.side, pos, swivelDegs[i]!);
          if (!bend) return undefined;
          const fitted = fit(
            actor.root,
            curPose,
            curBones,
            {
              point: pos,
              rotation: reg.to.rotation,
              bend,
              reach: "exact",
              contact: reg.material.frame.position,
            },
            action,
          );
          if (!fitted.value) return undefined;
          maxPosErr =
            Math.max(maxPosErr, fitted.value.observation.positionErrorMetres);
          const excess = fitted.value.observation.limits.reduce(
            (worst, item) => Math.max(worst, item.excessDegrees),
            0,
          );
          maxRom = Math.max(maxRom, excess);
          curPose = fitted.value.pose;
          curBones = fitted.value.bones;
        }
        return {
          bones: curBones,
          posErr: maxPosErr,
          rom: maxRom,
          depth: selfDepthOf(curBones),
        };
      };

      const comOf = (bones: Bones): Vector | undefined => {
        let sx = 0, sy = 0, sz = 0;
        for (const seg of massSegments) {
          const b = bones[seg.index];
          if (!b) return undefined;
          const pt = Rigid.preparePoint(toWorld(Rigid.bone(b)))(seg.com);
          sx += pt.x * seg.mass;
          sy += pt.y * seg.mass;
          sz += pt.z * seg.mass;
        }
        return { x: sx * invMass, y: sy * invMass, z: sz * invMass };
      };

      // Right-derivative step at caught+ strictly upper-bounds finite-difference
      // capture-point velocities across every audit frame rate (24–240+ Hz).
      const dt = Math.min(brakingDuration / 16, 1e-3);
      const dispCatch = give(caught);
      const dispNext = give(caught + dt);
      const dispEnd = give(caught + brakingDuration);
      const targetMargin = 2 * Film.FILM_REFINEMENT;
      const balanceMarginOf = (
        share: number,
        swivelDegs: readonly number[],
      ): { readonly margin: number; readonly posErr: number; readonly rom: number; readonly depth: number } => {
        const braced = poseWithBrace(share);
        const atCatch = fitAllAt(braced, swivelDegs, dispCatch);
        const atNext = fitAllAt(braced, swivelDegs, dispNext);
        const atEnd = fitAllAt(braced, swivelDegs, dispEnd);
        if (!atCatch || !atNext || !atEnd)
          return { margin: -1, posErr: 1, rom: 180, depth: 1 };
        const c0 = comOf(atCatch.bones);
        const c1 = comOf(atNext.bones);
        const cEnd = comOf(atEnd.bones);
        if (!c0 || !c1 || !cEnd)
          return { margin: -1, posErr: 1, rom: 180, depth: 1 };
        const vel1 = V.scale(V.subtract(c1, c0), 1 / dt);
        const cp0 = Balance.resolveCapturePoint({
          center: c0,
          velocity: vel1,
          floor: floorY,
        });
        const cp1 = Balance.resolveCapturePoint({
          center: c1,
          velocity: vel1,
          floor: floorY,
        });
        const cpEnd = Balance.resolveCapturePoint({
          center: cEnd,
          velocity: { x: 0, y: 0, z: 0 },
          floor: floorY,
        });
        if (!cp0.success || !cp1.success || !cpEnd.success)
          return { margin: -1, posErr: 1, rom: 180, depth: 1 };
        const m0 = Balance.evaluateSupportMargin(
          cp0.value.capturePoint,
          flatSoles,
          0,
        ).margin;
        const m1 = Balance.evaluateSupportMargin(
          cp1.value.capturePoint,
          flatSoles,
          0,
        ).margin;
        const mEnd = Balance.evaluateSupportMargin(
          cpEnd.value.capturePoint,
          flatSoles,
          0,
        ).margin;
        return {
          margin: Math.min(m0, m1, mEnd),
          posErr: Math.max(atCatch.posErr, atNext.posErr, atEnd.posErr),
          rom: Math.max(atCatch.rom, atNext.rom, atEnd.rom),
          depth: Math.max(atCatch.depth, atNext.depth, atEnd.depth),
        };
      };

      const baseSwivelsDeg = registrations.map(
        (reg) => swivels.get(reg.side) ?? 0,
      );
      const baseSwivelsRad = baseSwivelsDeg.map((deg) => deg * Q.DEG2RAD);
      const zeroBal = balanceMarginOf(0, baseSwivelsDeg);
      if (zeroBal.margin < targetMargin) {
        const dim = 1 + registrations.length;
        const descend = K.prepareDescendDigitTasks(dim, (values) => [
          Math.max(-1, Math.min(1, values[0]!)),
          ...values.slice(1).map((rad) => Math.max(-Math.PI, Math.min(Math.PI, rad))),
        ]);
        for (const seedShare of [0.15, -0.15]) {
          const solved = descend({
            start: [seedShare, ...baseSwivelsRad],
            maxIterations: 28,
            secondaryAfterPrimary: true,
            relativeStepSize: 1e-3,
            tolerance: () => Film.FILM_REFINEMENT,
            read(at) {
              const share = at[0]!;
              const swDeg = at.slice(1).map((rad) => rad / Q.DEG2RAD);
              const ev = balanceMarginOf(share, swDeg);
              return {
                primary: [],
                secondary: [
                  share * 0.1,
                  ...at.slice(1).map((rad, idx) => (rad - baseSwivelsRad[idx]!) * 0.05),
                ],
                inequalities: [
                  targetMargin - ev.margin,
                  ev.posErr - Film.FILM_REFINEMENT,
                  (ev.rom - Rom.ROM_TOLERANCE) * Q.DEG2RAD,
                  ev.depth - selfLimit,
                ],
              };
            },
          });
          const candShare = solved.values[0]!;
          const candSwivelsDeg = solved.values.slice(1).map(
            (rad) => rad / Q.DEG2RAD,
          );
          const verified = balanceMarginOf(candShare, candSwivelsDeg);
          if (verified.margin >= 0 && verified.posErr <= Film.FILM_REFINEMENT &&
              verified.rom <= Rom.ROM_TOLERANCE && verified.depth <= selfLimit) {
            braceShare = candShare;
            registrations.forEach((reg, idx) => {
              swivels.set(reg.side, candSwivelsDeg[idx]!);
            });
            break;
          }
        }
      }
    }
  }

  const relaxCurve = Sampling.prepareMinimumJerk();
  const braceHoldEnd = caught + brakingDuration;
  const braceRelaxSpan = secured - braceHoldEnd;
  function braceShareAt(time: number): number {
    if (braceShare === 0) return 0;
    if (time <= braceHoldEnd) return braceShare;
    if (time >= secured || braceRelaxSpan <= 0) return 0;
    return braceShare *
      (1 -
      relaxCurve.share((time - braceHoldEnd) / braceRelaxSpan));
  }

  function braceFitted(
    owner: Reader.ISubject,
    time: number,
  ): { readonly pose: IAutoMoviePose; readonly bones: Bones } | undefined {
    const share = braceShareAt(time);
    if (share === 0 || !skeleton || !resolve || !hinges.length)
      return undefined;
    const basePose: IAutoMoviePose = owner.motion?.pose ??
      { skeleton: skeleton.id, root: null, joints: [] };
    const kept = basePose.joints.filter((j) => !braceBones.has(j.bone));
    const pose: IAutoMoviePose = {
      ...basePose,
      joints: [
        ...kept,
        ...hinges.map((h) => ({
          bone: h.bone,
          flexion: share >= 0 ? h.startAngle + h.forwardTravel * share : h.startAngle + h.backwardTravel * share,
          abduction: h.baseJoint?.abduction ?? Rest[h.bone]?.abduction?.neutral ?? 0,
          twist: h.baseJoint?.twist ?? Rest[h.bone]?.twist?.neutral ?? 0,
        })),
      ],
    };
    return { pose, bones: resolve(pose) };
  }

  const arms: IGoalTrack[] = [];
  for (const reg of registrations) {
    const { side, hand, elbow, material, to, approach, joint } = reg;
    const swivelDeg = swivels.get(side) ?? 0;
    let securedElbowPose: Frame = Rigid.prepareCompose(actor.root)(
      Rigid.bone(joint),
    );
    if (relay && skeleton && resolve) {
      const fit = fits.get(side);
      const secPos = V.add(to.position, travel);
      const secBend = rotateSwivelPole(actor, side, secPos, swivelDeg);
      if (fit && secBend) {
        const basePose: IAutoMoviePose = actor.motion?.pose ??
          { skeleton: skeleton.id, root: null, joints: [] };
        const solved = fit(
          actor.root,
          basePose,
          actor.bones,
          {
            point: secPos,
            rotation: to.rotation,
            bend: secBend,
            reach: "exact",
            contact: material.frame.position,
          },
          action,
        );
        const solvedEl = solved.value?.bones[elbow];
        if (solvedEl)
          securedElbowPose =
            Rigid.prepareCompose(actor.root)(Rigid.bone(solvedEl));
      }
    }
    const bend = relay && prepareRigidPath([
      { time: secured, pose: securedElbowPose },
      ...relay.marks.map((mark) => ({ time: mark.time, pose: side === "left" ? mark.leftPole : mark.rightPole }))]);
    arms.push({
      performer, action, start, end: terminal, limb: side === "left" ? "leftArm" : "rightArm",
      freeArm: {
        arrival: caught, release: terminal,
        ...(braceShare !== 0 ? { digits: braceBones } : {}),
        base: (instant) => instant.filmSecond === start ? entered : actor,
      },
      at({ filmSecond }, owner) {
        // Preserve the entered joints even for a straight arm with no bend plane.
        if (filmSecond === start) return { success: true, value: null };
        const braced = filmSecond >= caught ? braceFitted(owner, filmSecond) : undefined;
        const effectiveOwner = braced ? { ...owner, bones: braced.bones } : owner;
        const middle = effectiveOwner.bones?.[elbow];
        if (!middle) return motionFailure("motion.intercept", "reference", hand, "a posed elbow",
          "The arm has no bend reference.");
        const pose: Frame = filmSecond < caught ? approach(filmSecond)
          : { position: V.add(to.position, offset(filmSecond)), rotation: to.rotation };
        const solvedBend = bend && filmSecond >= secured
          ? bend(filmSecond).position
          : (rotateSwivelPole(effectiveOwner, side, pose.position, swivelDeg) ??
            Rigid.preparePoint(effectiveOwner.root)(middle.worldPosition));
        return { success: true, value: {
          point: pose.position, rotation: pose.rotation, reach: "exact",
          bend: solvedBend,
          ...(filmSecond >= caught && { contact: material.frame.position }),
          ...(braced ? { fitted: braced } : {}),
        } };
      },
    });
  }

  return { success: true, value: {
    arms, contacts, custody,
    placed(id, { filmSecond, side }) {
      if (receiver.type === "surface" && (filmSecond > secured ||
          (filmSecond === secured && side !== "left" && secured < terminal))) return null;
      if (id !== prop || filmSecond < caught || filmSecond > terminal ||
          (filmSecond === caught && side === "left") ||
          (filmSecond === terminal && (relay ? side !== "left" : side === "right"))) return null;
      if (onward && filmSecond >= secured)
        return structuredClone(onward(filmSecond));
      return { position: V.add(ball.position, offset(filmSecond)), rotation: { ...ball.rotation } };
    },
  } };
}
