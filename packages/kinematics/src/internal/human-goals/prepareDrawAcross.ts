import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IHumanAction } from "../human-action/IHumanAction";
import { enteredLimbPole } from "../human-action/enteredLimbPole";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { handleWraps } from "../human-custody/handleWraps";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { transverseWrap } from "../human-custody/transverseWrap";
import { digitChains } from "../human-hand/digitChains";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { goalFrame } from "./goalFrame";
import { rotateSwivelPole } from "./rotateSwivelPole";

/**
 * Draw the straight edge of a held prop across one sounding point of a bar,
 * approaching to clearance, lowering onto the bar, sliding across the point
 * and lifting clear again.
 */
export function prepareDrawAcross(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "drawAcross" }>["props"],
): IAutoMovieResult<IDrawAcrossTrack, IAutoMovieCompilerFinding, null> {
  const { side, edge, bar, at, tilt, travel, clearance, elbow } = props;
  const { performer, action } = row;
  if (!(at >= -0.5 && at <= 0.5 && Number.isFinite(at) && Number.isFinite(tilt) &&
      clearance > 0 && Number.isFinite(clearance) &&
      travel[0] >= 0 && travel[0] <= 1 && travel[1] >= 0 && travel[1] <= 1 &&
      Number.isFinite(travel[0]) && Number.isFinite(travel[1])))
    return motionFailure("motion.drawAcross", "range", action, "valid bar share, tilt, travel and clearance",
      "The drawAcross parameters are outside their geometric domain.", [action, side]);
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const entry = row.entry;
  const ready = times.get(props.ready);
  const start = times.get(props.start);
  const end = times.get(props.end);
  const lifted = times.get(props.lifted);
  if (ready === undefined || start === undefined || end === undefined || lifted === undefined ||
      !(entry <= ready &&
        ready < start &&
        start < end &&
        end < lifted &&
        lifted <= row.interval.end))
    return motionFailure("motion.drawAcross", "timing", action, "ordered ready, start, end and lifted instants",
      "The drawAcross phases are missing or out of order.", [action, side]);

  const stop = lifted;
  const hand = `${side}Hand` as const;
  const socket = side === "left" ? "gripLeft" : "gripRight";
  const custody = context.custody?.find((item) => item.prop === edge.prop && item.carrier === performer &&
    item.site === socket && item.bone === hand && !item.moving &&
    item.interval.start <= entry && item.interval.end >= stop);
  if (!custody)
    return motionFailure("motion.drawAcross", "reference", edge.prop, "a held prop covering the stroke",
      "The operating hand does not hold the edge prop throughout the stroke.", [action, side, "edge"]);

  const rig = context.rigs.get(performer);
  const grip = rig?.sites.get(socket);
  const fromSite = context.props.sites.get(edge.prop)?.get(edge.from);
  const toSite = context.props.sites.get(edge.prop)?.get(edge.to);
  if (!rig || !grip || grip.bone !== hand || !fromSite || !toSite)
    return motionFailure("motion.drawAcross", "reference", edge.prop, "measured hand grip and edge sites",
      "The hand grip or edge endpoints are missing.", [action, side, "edge"]);

  const edgeVec = V.subtract(toSite.position, fromSite.position);
  const edgeLen = V.length(edgeVec);
  if (!(edgeLen > 1e-6))
    return motionFailure("motion.drawAcross", "affordance", edge.prop, "distinct edge endpoints",
      "The edge sites coincide.", [action, side, "edge"]);
  const edgeDir = V.scale(edgeVec, 1 / edgeLen);
  const edgeOut = Q.rotateVector(fromSite.rotation, { x: 0, y: 1, z: 0 });
  const localBasis = Transform.facing(
    { x: 0, y: 0, z: 0 },
    edgeOut,
    edgeDir,
  ).rotation;

  const barAffordance = context.props.participants?.get(bar.entity)?.affordances?.find(
    (item) => item.id === bar.site,
  );
  const barLength = barAffordance?.length ?? 0;
  const enteredActor = context.base(performer, {
    filmSecond: entry,
    side: entry > 0 ? "left" : "right",
  });
  const barResolved = enteredActor
    ? goalFrame(context, bar, { filmSecond: start }, enteredActor)
    : undefined;
  if (!enteredActor || !barResolved)
    return motionFailure("motion.drawAcross", "reference", performer, "an entered performer",
      "The drawAcross performer has no opening pose.", [action, side]);
  if (!barResolved.success) return barResolved;

  const barFrame = barResolved.value;
  const barX = Q.rotateVector(barFrame.rotation, { x: 1, y: 0, z: 0 });
  const barY = Q.rotateVector(barFrame.rotation, { x: 0, y: 1, z: 0 });
  const barZ = Q.rotateVector(barFrame.rotation, { x: 0, y: 0, z: 1 });
  const soundingPoint = V.addScaled(barFrame.position, barX, at * barLength);
  const tiltTurn = Q.prepareAxisAngle(barX)(tilt);
  const worldEdgeOut = Q.rotateVector(tiltTurn, V.scale(barY, -1));

  // W_prop = W_wrist * wristToProp => W_wrist = W_prop * inverse(wristToProp).
  let wristToProp: Frame = Rigid.prepareCompose(grip.frame)(custody.frame);
  let toWrist = Rigid.prepareParent(wristToProp);

  const handIndex = Index[hand];
  const elbowIndex = Index[`${side}LowerArm`];
  const shoulderIndex = Index[`${side}UpperArm`];
  const wristOf = (actor: Reader.ISubject | undefined): Frame | undefined => {
    const bone = actor?.bones?.[handIndex];
    return actor && bone && Rigid.prepareCompose(actor.root)(Rigid.bone(bone));
  };
  const enteredWrist = wristOf(enteredActor);
  if (!enteredWrist)
    return motionFailure("motion.drawAcross", "reference", performer, "a measured entered wrist",
      "The operating arm has no entered wrist pose.", [action, side]);

  const poleFor = (
    actor: Reader.ISubject,
    wristPos: Frame["position"],
  ): Frame["position"] => {
    const middle = actor.bones?.[elbowIndex];
    const shoulder = actor.bones?.[shoulderIndex];
    const wrist = actor.bones?.[handIndex];
    if (elbow?.type === "forearmLevel" && shoulder && middle && wrist) {
      const sWorld = Rigid.preparePoint(actor.root)(shoulder.worldPosition);
      const outward = Q.rotateVector(actor.root.rotation, {
        x: side === "left" ? 1 : -1,
        y: 0,
        z: 0,
      });
      // At wrist height the elbow lies on the forearm circle about the wrist
      // and the horizontal section of the upper arm sphere. Their common
      // chord is normal to the horizontal shoulder-to-wrist line.
      const delta = V.subtract(sWorld, wristPos);
      const distance = Math.hypot(delta.x, delta.z);
      const forearm = V.distance(wrist.worldPosition, middle.worldPosition);
      const upper = V.distance(shoulder.worldPosition, middle.worldPosition);
      if (distance > 0 && forearm > 0) {
        const along = Math.max(
          -forearm,
          Math.min(
            forearm,
            (V.dot(delta, delta) + forearm * forearm - upper * upper) / (2 * distance),
          ),
        );
        const normal = { x: delta.z / distance, y: 0, z: -delta.x / distance };
        const across = Math.sqrt((forearm - along) * (forearm + along));
        const center = V.addScaled(
          wristPos,
          { x: delta.x, y: 0, z: delta.z },
          along / distance,
        );
        return V.addScaled(
          center,
          normal,
          V.dot(normal, outward) < 0 ? -across : across,
        );
      }
      return V.addScaled(wristPos, outward, forearm);
    }
    return enteredLimbPole(actor, `${side}Arm`) ??
      (middle ? Rigid.preparePoint(actor.root)(middle.worldPosition) : wristPos);
  };

  // Both transverse directions preserve the edge normal. Only an initial
  // symmetric grip may also rotate at the declared socket.
  const buildPropRot = (dirSign: 1 | -1) => {
    const worldEdgeDir = Q.rotateVector(tiltTurn, V.scale(barZ, dirSign));
    const worldBasis = Transform.facing(
      { x: 0, y: 0, z: 0 },
      worldEdgeOut,
      worldEdgeDir,
    ).rotation;
    return Q.multiply(worldBasis, Q.inverse(localBasis));
  };
  const wristAtWith = (
    parentOfProp: (propPose: Frame) => Frame,
    propRot: Frame["rotation"],
    shareOnEdge: number,
    lift: number,
  ): Frame => {
    const edgeLocal = V.prepareLerp(fromSite.position, toSite.position)(
      shareOnEdge,
    );
    const worldContact = V.addScaled(soundingPoint, barY, lift);
    const propPose: Frame = {
      position: V.subtract(worldContact, Q.rotateVector(propRot, edgeLocal)),
      rotation: propRot,
    };
    return parentOfProp(propPose);
  };

  let chosenRot = buildPropRot(1);
  let chosenSwivel = 0;
  const fit = rig.skeleton && rig.human
    ? prepareLimbFit(rig, `${side}Arm`)
    : null;
  if (fit && enteredActor.bones) {
    const basePose = enteredActor.motion?.pose ??
      { skeleton: rig.skeleton!.id, root: null, joints: [] };
    const checks: readonly [number, number][] = [
      [travel[0], clearance],
      [travel[0], 0],
      [travel[0] + (travel[1] - travel[0]) * 0.25, 0],
      [(travel[0] + travel[1]) * 0.5, 0],
      [travel[0] + (travel[1] - travel[0]) * 0.75, 0],
      [travel[1], 0],
      [travel[1], clearance],
    ];
    const body = rig.geometry ?? rig.segments ?? rig.profile;
    const armBones = new Set<string>([
      `${side}UpperArm`,
      `${side}LowerArm`,
      `${side}Hand`,
      ...Object.values(digitChains(side)).flat(),
    ]);
    const compare = body ? preparePairs(body, null, armBones, true) : undefined;
    const selfDepth = (
      bones: NonNullable<Reader.ISubject["bones"]>,
    ): number => {
      if (!compare) return 0;
      const frames = new Map<string, Frame>();
      for (const bone of bones)
        if (bone) frames.set(bone.bone, Rigid.bone(bone));
      return compare(frames)?.depth ?? Infinity;
    };
    const clearLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;
    const scoreStroke = (
      parentOfProp: (p: Frame) => Frame,
      w2p: Frame,
      propRot: Frame["rotation"],
      swivelDeg: number,
      limit: number,
    ): number => {
      const fitted: NonNullable<Reader.ISubject["bones"]>[] = [];
      for (const [s, lift] of checks) {
        const w = wristAtWith(parentOfProp, propRot, s, lift);
        const basePole = poleFor(enteredActor, w.position);
        const bend = swivelDeg === 0
          ? basePole
          : (rotateSwivelPole(enteredActor, side, w.position, swivelDeg, basePole) ?? basePole);
        const edgeContact = Rigid.preparePoint(w2p)(
          V.prepareLerp(fromSite.position, toSite.position)(s),
        );
        const res = fit(
          enteredActor.root,
          basePose,
          enteredActor.bones!,
          {
            point: w.position,
            rotation: w.rotation,
            bend,
            reach: "exact",
            contact: edgeContact,
          },
          action,
        );
        if (!res.success) return Infinity;
        fitted.push(res.value.bones);
      }
      let worst = 0;
      for (const bones of fitted) {
        const d = selfDepth(bones);
        if (d > worst) worst = d;
        if (worst >= limit) return worst;
      }
      return worst;
    };
    const decl = context.declarations.get(edge.prop);
    const initialGrip = decl?.held?.subject === performer && decl.held.side === side && entry === 0
      ? context.props.sites.get(edge.prop)?.get(decl.held.site)
      : undefined;
    const gripAff = decl?.held
      ? context.props.participants?.get(edge.prop)?.affordances?.find(
          (item) => item.id === decl.held!.site,
        )
      : undefined;
    const adjustable = context.refineInitialGrip &&
      (gripAff?.symmetry === "half" ||
      gripAff?.symmetry === "round");
    let bestDepth = Infinity;
    let bestChoice: { rot: Frame["rotation"]; custody: Frame; w2p: Frame; toW: (
      p: Frame,
    ) => Frame; swivel: number
    } | undefined;
    const buildCandidates = (rot: Frame["rotation"]): Frame[] => {
      const attachments: Frame[] = [custody.frame];
      if (initialGrip && adjustable) {
        const wrist = wristAtWith(toWrist, rot, (travel[0] + travel[1]) / 2, 0);
        const world = Rigid.prepareCompose(wrist)(grip.frame);
        const pole = poleFor(enteredActor, wrist.position);
        for (
          const wrap of
          handleWraps(side, initialGrip, { world, elbow: pole })
        )
          attachments.push(Rigid.inverse(wrap));
        if (gripAff?.symmetry === "round" || gripAff?.symmetry === "half") {
          const roll = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
          const flips: readonly Frame["rotation"][] = [
            Q.identity(),
            { x: 0, y: 0, z: 1, w: 0 },
            transverseWrap(1),
            transverseWrap(-1),
          ];
          const rolls = gripAff.symmetry === "round"
            ? [0, 45, -45, 90, -90, 135, -135, 180]
            : [0, 180];
          const halfSpan = gripAff.length !== undefined && gripAff.length > 0
            ? gripAff.length / 2
            : 0;
          const alongs = halfSpan > 0 ? [0, -halfSpan, halfSpan] : [0];
          for (const along of alongs) {
            const shifted = along === 0
              ? initialGrip.position
              : Rigid.preparePoint(initialGrip)({ x: along, y: 0, z: 0 });
            for (const flip of flips) {
              for (const deg of rolls) {
                attachments.push(
                  Rigid.inverse({
                    position: shifted,
                    rotation: Q.multiply(
                      initialGrip.rotation,
                      Q.multiply(roll(deg), flip),
                    ),
                  }),
                );
              }
            }
          }
        }
      }
      return attachments;
    };
    const swivelTrials = [0, -15, 15, -30, 30, -45, 45, -60, 60];
    search: for (const swivelDeg of swivelTrials) {
      if (swivelDeg !== 0 && bestDepth <= clearLimit) break;
      for (const dirSign of [1, -1] as const) {
        const rot = buildPropRot(dirSign);
        for (const candidateCustody of buildCandidates(rot)) {
          const candidateW2P = Rigid.prepareCompose(grip.frame)(
            candidateCustody,
          );
          const candidateToWrist = Rigid.prepareParent(candidateW2P);
          const depth = scoreStroke(
            candidateToWrist,
            candidateW2P,
            rot,
            swivelDeg,
            bestDepth,
          );
          if (depth < bestDepth) {
            bestDepth = depth;
            bestChoice =
              { rot, custody: candidateCustody, w2p: candidateW2P, toW: candidateToWrist, swivel: swivelDeg };
            if (depth === 0) break search;
          }
        }
      }
    }
    if (bestChoice) {
      chosenRot = bestChoice.rot;
      chosenSwivel = bestChoice.swivel;
      if (initialGrip && bestChoice.custody !== custody.frame) {
        wristToProp = bestChoice.w2p;
        toWrist = bestChoice.toW;
        context.refineInitialGrip?.(custody, bestChoice.custody);
      }
    }
  }

  const wristAt = (
    propRot: Frame["rotation"],
    shareOnEdge: number,
    lift: number,
  ): Frame =>
    wristAtWith(toWrist, propRot, shareOnEdge, lift);

  const readyWrist = wristAt(chosenRot, travel[0], clearance);
  const contactWrist = wristAt(chosenRot, travel[0], 0);
  const liftWrist = wristAt(chosenRot, travel[1], 0);
  const liftedWrist = wristAt(chosenRot, travel[1], clearance);
  const approach = ready > entry
    ? prepareRigidPath([
        { time: entry, pose: enteredWrist },
        { time: ready, pose: readyWrist },
      ])
    : null;
  const { share } = Sampling.prepareMinimumJerk();
  const arm: IGoalTrack = {
    performer, action, held: edge.prop, limb: `${side}Arm`, start: entry, end: stop,
    freeArm: ready > entry ? {
      arrival: ready, release: stop, fixed: false,
      base: (instant) => context.base(performer, instant),
    } : undefined,
    at(instant, owner) {
      const t = instant.filmSecond;
      if (t < entry || t > stop) return { success: true, value: null };
      let pose: Frame;
      let edgeShare: number = travel[0];
      if (t < ready) {
        pose = approach ? approach(t) : readyWrist;
      } else if (t < start) {
        const u = share((t - ready) / (start - ready));
        pose = wristAt(chosenRot, travel[0], clearance * (1 - u));
      } else if (t <= end) {
        const u = share((t - start) / (end - start));
        edgeShare = travel[0] + (travel[1] - travel[0]) * u;
        pose = wristAt(chosenRot, edgeShare, 0);
      } else {
        const u = share((t - end) / (lifted - end));
        edgeShare = travel[1];
        pose = wristAt(chosenRot, travel[1], clearance * u);
      }
      if (t === start) pose = contactWrist;
      else if (t === end) pose = liftWrist;
      else if (t === lifted) pose = liftedWrist;
      const basePole = poleFor(owner, pose.position);
      const bend = chosenSwivel === 0
        ? basePole
        : (rotateSwivelPole(owner, side, pose.position, chosenSwivel, basePole) ?? basePole);
      const contact = Rigid.preparePoint(wristToProp)(V.prepareLerp(fromSite.position, toSite.position)(edgeShare));
      return { success: true, value: {
        point: pose.position, rotation: pose.rotation, bend, reach: "exact", contact,
      } };
    },
  };
  return { success: true, value: { arm, contacts: [] } };
}

interface IDrawAcrossTrack {
  readonly arm: IGoalTrack;
  readonly contacts: readonly Reader.IContact[];
}
