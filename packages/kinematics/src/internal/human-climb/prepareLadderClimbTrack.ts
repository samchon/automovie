import {
  AutoMovieGeometryHumanoidRomOperations as HumanRom,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  AutoMovieHumanSide as Side,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { ILadderClimbClock } from "./ILadderClimbClock";
import { prepareBarGrip } from "./prepareBarGrip";

interface IHoldState {
  readonly position: Vector;
  readonly rotation: Frame["rotation"];
  readonly support: Reader.IContact["support"];
  readonly site: string;
  readonly onLadder: boolean;
  readonly onRail: boolean;
}

interface ILimbSpan {
  readonly start: number;
  readonly end: number;
  readonly moving: boolean;
  readonly from: IHoldState;
  readonly to: IHoldState;
}

const zero: Vector = { x: 0, y: 0, z: 0 };

/**
 * Bind a planned four-beat fixed-ladder climb to the climber's measured rig,
 * keeping >= 3 limbs on the ladder, collision-free swing trajectories, and
 * reach-sphere-compliant pelvis elevation across arbitrary seeks.
 */
export function prepareLadderClimbTrack(
  clock: ILadderClimbClock,
  rig: IRig,
  action: IHumanAction,
  entered: readonly IAutoMovieJointPose[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const owner = "motion.climb";
  const { row } = action;
  const { performer, action: actionId, interval } = row;
  if (!rig.human || !rig.skeleton || !rig.resolve)
    return motionFailure(owner, "reference", performer, "a measured Human rig",
      "Ladder climbing needs the measured skeleton and limb sockets.");

  const restBones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [],
  });
  const enteredBones = entered.length
    ? rig.resolve({
        skeleton: rig.skeleton.id,
        root: null,
        joints: [...entered],
      })
    : restBones;

  const flexion = (bone: Bone) => {
    const record = rig.skeleton!.bones.find((row) => row.bone === bone);
    return record
      ? Rom.readJointRomConstraint(bone, record.constraint)?.flexion
      : undefined;
  };
  const legRest = (side: Side) => {
    const hip = restBones[Index[`${side}UpperLeg`]]?.worldPosition;
    const knee = restBones[Index[`${side}LowerLeg`]]?.worldPosition;
    const foot = restBones[Index[`${side}Foot`]]?.worldPosition;
    const ball = rig.sites.get(side === "left" ? "ballLeft" : "ballRight");
    const sole = rig.sites.get(side === "left" ? "soleLeft" : "soleRight");
    if (
      !hip ||
      !knee ||
      !foot ||
      !ball ||
      !sole ||
      !(hip.y > knee.y &&
      knee.y > foot.y &&
      foot.y > 0)
    )
      return null;
    const thigh = V.distance(hip, knee);
    const shin = V.distance(knee, foot);
    const restPitch = Math.atan2(knee.z - foot.z, knee.y - foot.y);
    const ballLocal = ball.frame.position;
    const soleLocal = sole.frame.position;
    const dorsiflexion = Math.min(
      HumanRom.ANKLE_DORSIFLEXION.unloaded,
      flexion(`${side}Foot`)?.max ?? 0,
    );
    return {
      hip,
      knee,
      foot,
      thigh,
      shin,
      restPitch,
      dorsiflexion,
      reach: thigh + shin,
      minReach: Math.abs(thigh - shin),
      ballLocal,
      soleLocal,
    };
  };
  const armRest = (side: Side) => {
    const shoulder = restBones[Index[`${side}UpperArm`]]?.worldPosition;
    const elbow = restBones[Index[`${side}LowerArm`]]?.worldPosition;
    const hand = restBones[Index[`${side}Hand`]]?.worldPosition;
    const grip = rig.sites.get(side === "left" ? "gripLeft" : "gripRight");
    if (!shoulder || !elbow || !hand || !grip) return null;
    const upper = V.distance(shoulder, elbow);
    const fore = V.distance(elbow, hand);
    const elbowLimit = flexion(`${side}LowerArm`)?.max;
    if (!elbowLimit) return null;
    const angle = elbowLimit * Q.DEG2RAD;
    const minReach = Math.hypot(
      upper + fore * Math.cos(angle),
      fore * Math.sin(angle),
    );
    return {
      shoulder,
      elbow,
      hand,
      upper,
      fore,
      reach: upper + fore,
      minReach,
      grip: grip.frame,
    };
  };

  const leftLeg = legRest("left");
  const rightLeg = legRest("right");
  const leftArm = armRest("left");
  const rightArm = armRest("right");
  if (!leftLeg || !rightLeg || !leftArm || !rightArm)
    return motionFailure(owner, "reference", performer, "two complete legs, arms and hand grip sockets",
      "The climber rig lacks measured legs, arms or grip sockets.");

  const legs = { left: leftLeg, right: rightLeg };
  const arms = { left: leftArm, right: rightArm };

  const startOffset = row.instants.find((i) => i.name === clock.startName)?.filmSecond ??
    row.entry;
  const film = (t: number) => startOffset + t;
  const mj = Sampling.prepareMinimumJerk();
  const { ladder, ladderCenter, front, climberLeft, climbRotation, rungRadius, clearWidth, rails, rungSites, landing } = clock;

  const footX = Math.min(
    Math.abs(leftLeg.foot.x),
    (clearWidth - clock.footBreadth) / 2,
  );
  const handX = Math.min(
    Math.abs(leftArm.shoulder.x),
    (clearWidth - clock.handBreadth) / 2,
  );
  const backDist = clock.standoff;

  // Anatomical wrist-bone rotations in climbRotation frame (+X left, +Y up, +Z forward):
  // Neutral leftHand has fingers +X, palm -Y, thumb +Z; rightHand has fingers -X, palm -Y, thumb +Z.
  // Align the palm normal down on a horizontal bar and inward on a vertical rail.
  function handBoneRotation(side: Side, onRail: boolean): Frame["rotation"] {
    const yawToFwd = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      side === "left" ? -90 : 90,
    );
    const rollDeg = onRail ? (side === "left" ? -90 : 90) : 0;
    const roll = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(rollDeg);
    return Q.multiply(climbRotation, Q.multiply(roll, yawToFwd));
  }

  const enteredWorld = Rigid.prepareCompose(clock.entry);
  function enteredHandHold(side: Side): IHoldState {
    const bone = enteredBones[Index[`${side}Hand`]]!;
    const worldBone = enteredWorld(Rigid.bone(bone));
    const gripWorld = Rigid.prepareCompose(worldBone)(arms[side].grip);
    return {
      position: gripWorld.position,
      rotation: worldBone.rotation,
      support: { kind: "ground", height: clock.entry.position.y },
      site: "",
      onLadder: false,
      onRail: false,
    };
  }
  function rungFootHold(side: Side, rungIndex: number): IHoldState {
    const rung = rungSites[rungIndex - 1]!;
    const sign = side === "left" ? 1 : -1;
    // Place the ball on the crown of the measured rung
    // so pitching the ankle about the ball keeps the rung contact completely stationary (zero slip).
    const ballWorld: Vector = {
      x: rung.position.x + climberLeft.x * (sign * footX),
      y: rung.position.y + rungRadius,
      z: rung.position.z + climberLeft.z * (sign * footX),
    };
    return {
      position: ballWorld,
      rotation: climbRotation,
      support: {
        kind: "prop",
        subject: ladder,
        point: rung.site,
        carries: false,
      },
      site: rung.site,
      onLadder: true,
      onRail: false,
    };
  }

  function enteredFootHold(side: Side): IHoldState {
    const bone = enteredBones[Index[`${side}Foot`]]!;
    const worldBone = enteredWorld(Rigid.bone(bone));
    const ballWorld = Rigid.preparePoint(worldBone)(legs[side].ballLocal);
    return {
      position: ballWorld,
      rotation: worldBone.rotation,
      support: { kind: "ground", height: clock.entry.position.y },
      site: "",
      onLadder: false,
      onRail: false,
    };
  }

  const spinePos = restBones[Index.spine]?.worldPosition;
  const chestPos = restBones[Index.chest]?.worldPosition;
  const landingStand = landing?.stand;

  function flexedShoulder(
    side: Side,
    spineDeg: number,
    chestDeg: number,
  ): Vector {
    let p = arms[side].shoulder;
    if (chestDeg !== 0 && chestPos) {
      const qC = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(chestDeg);
      p = V.add(chestPos, Q.rotateVector(qC, V.subtract(p, chestPos)));
    }
    if (spineDeg !== 0 && spinePos) {
      const qS = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(spineDeg);
      p = V.add(spinePos, Q.rotateVector(qS, V.subtract(p, spinePos)));
    }
    return p;
  }

  function landingFootHold(side: Side): IHoldState {
    const surf = landing!;
    const anklePos = V.add(
      surf.stand,
      Q.rotateVector(climbRotation, legs[side].foot),
    );
    const ballWorld = V.add(
      anklePos,
      Q.rotateVector(climbRotation, legs[side].ballLocal),
    );
    return {
      position: ballWorld,
      rotation: climbRotation,
      support: {
        kind: "prop",
        subject: surf.prop,
        point: surf.point,
        carries: false,
      },
      site: surf.point,
      onLadder: false,
      onRail: false,
    };
  }

  function rungHandHold(side: Side, rungIndex: number): IHoldState {
    const rung = rungSites[rungIndex - 1]!;
    const sign = side === "left" ? 1 : -1;
    const gripPos: Vector = {
      x: rung.position.x + climberLeft.x * (sign * handX),
      y: rung.position.y,
      z: rung.position.z + climberLeft.z * (sign * handX),
    };
    return {
      position: gripPos,
      rotation: handBoneRotation(side, false),
      support: {
        kind: "prop",
        subject: ladder,
        point: rung.site,
        carries: false,
      },
      site: rung.site,
      onLadder: true,
      onRail: false,
    };
  }

  function railHandHold(side: Side, height: number): IHoldState {
    const rail = rails[side];
    const gripPos: Vector = { ...rail.position, y: height };
    return {
      position: gripPos,
      rotation: handBoneRotation(side, true),
      support: {
        kind: "prop",
        subject: ladder,
        point: rail.site,
        carries: false,
      },
      site: rail.site,
      onLadder: true,
      onRail: true,
    };
  }

  function standingHandHold(side: Side, rootPos: Vector): IHoldState {
    const restHand = enteredBones[Index[`${side}Hand`]]!;
    const worldBone = Rigid.prepareCompose({ position: rootPos, rotation: climbRotation })(
      Rigid.bone(restHand),
    );
    const gripWorld = Rigid.prepareCompose(worldBone)(arms[side].grip);
    return {
      position: gripWorld.position,
      rotation: worldBone.rotation,
      support: { kind: "ground", height: rootPos.y },
      site: "",
      onLadder: false,
      onRail: false,
    };
  }

  // Build per-limb timelines and contact intervals from clock.beats.
  const current: Record<ILadderClimbClock.Limb, IHoldState> = {
    leftHand: enteredHandHold("left"),
    rightHand: enteredHandHold("right"),
    leftFoot: enteredFootHold("left"),
    rightFoot: enteredFootHold("right"),
  };
  const spans: Record<ILadderClimbClock.Limb, ILimbSpan[]> = {
    leftHand: [],
    rightHand: [],
    leftFoot: [],
    rightFoot: [],
  };
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const knots = new Set<number>([interval.start, interval.end]);

  // Track open contact start time per limb.
  const contactStart: Record<ILadderClimbClock.Limb, number | null> = {
    leftHand: null,
    rightHand: null,
    leftFoot: interval.start,
    rightFoot: interval.start,
  };

  function closeContact(limb: ILadderClimbClock.Limb, atFilm: number): void {
    const opened = contactStart[limb];
    if (opened === null) return;
    const endFilm = Math.min(interval.end, atFilm);
    if (endFilm > opened) {
      const state = current[limb];
      const isHand = limb === "leftHand" || limb === "rightHand";
      const side: Side = limb.startsWith("left") ? "left" : "right";
      contacts.push({
        performer,
        action: actionId,
        part: limb,
        kind: isHand ? "grip" : "plant",
        support: state.support,
        counterpart: isHand && state.onLadder ? ladder : null,
        ...(isHand && state.onLadder ? { load: 1 / Object.keys(current).length } : {}),
        start: opened,
        end: endFilm,
        ...(isHand
          ? {}
          : { socket: { type: "point", point: state.onLadder ? legs[side].ballLocal : legs[side].soleLocal } }),
      });
    }
    contactStart[limb] = null;
  }

  // Pelvis waypoints aligned with beat boundaries.
  const pelvisKeys: { time: number; position: Vector; rotation: Frame["rotation"]; lean: number }[] = [
    {
      time: 0,
      position: V.copy(clock.entry.position),
      rotation: Q.copy(clock.entry.rotation),
      lean: 0,
    },
  ];
  let footBaseLeftY = clock.entry.position.y;
  let footBaseRightY = clock.entry.position.y;

  // Find the least sagittal fold that lets both shoulders reach their
  // final rail holds. Bend above the pelvis before folding over the thighs.
  const spineRange = spinePos ? (flexion("spine")?.max ?? 0) : 0;
  const chestRange = chestPos ? (flexion("chest")?.max ?? 0) : 0;
  const range = spineRange + chestRange;
  const chestAt = (lean: number) => Math.min(chestRange, lean * range);
  const spineAt = (lean: number) => lean * range - chestAt(lean);
  let maxLeanNeed = 0;
  if (landing && range > 0) for (const side of ["left", "right"] as const) {
    const last = [...clock.beats].reverse().find(
      (beat) => beat.onRail && beat.limb === side + "Hand",
    );
    if (last?.height === undefined) continue;
    const limit = last.height + arms[side].reach - landing.stand.y;
    if (arms[side].shoulder.y <= limit) continue;
    let lo = 0, hi = Math.min(1, 90 / range);
    while ((hi - lo) * range > Tolerance.FILM_REFINEMENT_ANGLE) {
      const mid = (lo + hi) / 2;
      if (flexedShoulder(side, spineAt(mid), chestAt(mid)).y > limit) lo = mid;
      else hi = mid;
    }
    maxLeanNeed = Math.max(maxLeanNeed, hi);
  }

  const nominalPelvisAt = (
    leftY: number,
    rightY: number,
    onLandingCount: number,
  ): Vector => {
    if (landingStand && onLandingCount >= 2) {
      // Keep the shoulders directly over the top rails while stepping feet onto the deck;
      // handsFree then shifts CoM over the feet and stands upright on landingStand.
      return {
        x: ladderCenter.x + front.x * Math.min(backDist, clock.forefoot),
        y: Math.max(leftY, rightY),
        z: ladderCenter.z + front.z * Math.min(backDist, clock.forefoot),
      };
    }
    const baseY = Math.max(leftY, rightY);
    return {
      x: ladderCenter.x + front.x * backDist,
      y: baseY,
      z: ladderCenter.z + front.z * backDist,
    };
  };

  let onLandingFeet = 0;
  let transfer: number | undefined;

  for (const beat of clock.beats) {
    const beatStartFilm = film(beat.start);
    const beatEndFilm = film(beat.end);
    if (interval.start <= beatStartFilm && beatStartFilm <= interval.end)
      knots.add(beatStartFilm);
    if (interval.start <= beatEndFilm && beatEndFilm <= interval.end)
      knots.add(beatEndFilm);

    if (beat.kind === "handsOn") {
      const nextL = clock.grips === "rails"
        ? railHandHold("left", clock.startHandHeight)
        : rungHandHold("left", clock.startHandRung);
      const nextR = clock.grips === "rails"
        ? railHandHold("right", clock.startHandHeight)
        : rungHandHold("right", clock.startHandRung);
      spans.leftHand.push({
        start: beat.start,
        end: beat.end,
        moving: true,
        from: current.leftHand,
        to: nextL,
      });
      spans.rightHand.push({
        start: beat.start,
        end: beat.end,
        moving: true,
        from: current.rightHand,
        to: nextR,
      });
      spans.leftFoot.push({
        start: beat.start,
        end: beat.end,
        moving: false,
        from: current.leftFoot,
        to: current.leftFoot,
      });
      spans.rightFoot.push({
        start: beat.start,
        end: beat.end,
        moving: false,
        from: current.rightFoot,
        to: current.rightFoot,
      });
      current.leftHand = nextL;
      current.rightHand = nextR;
      if (beatEndFilm <= interval.end) {
        contactStart.leftHand = Math.max(interval.start, beatEndFilm);
        contactStart.rightHand = Math.max(interval.start, beatEndFilm);
      }
      pelvisKeys.push({
        time: beat.end,
        position: {
          x: clock.entry.position.x,
          y: clock.entry.position.y,
          z: clock.entry.position.z,
        },
        rotation: climbRotation,
        lean: 0,
      });
    } else if (beat.kind === "handsFree") {
      // Shift CoM over the landing feet while hands still steady the rails,
      // then release the rails and straighten upright onto landingStand.
      // Keep one continuous pelvis and trunk curve across the release.
      // A stop at the rails would require a second takeoff on the deck.
      const endPos = landingStand ??
        pelvisKeys[pelvisKeys.length -
        1]!.position;
      const from = pelvisKeys[pelvisKeys.length - 1]!.position;
      transfer = beat.start;
      const approach = V.horizontalDistance(from, ladderCenter);
      const departure = V.horizontalDistance(endPos, ladderCenter);
      const shiftEnd = beat.start +
        (beat.end -
        beat.start) * approach / (approach +
        departure);
      const shiftEndFilm = film(shiftEnd);
      if (interval.start <= shiftEndFilm && shiftEndFilm <= interval.end)
        knots.add(shiftEndFilm);
      closeContact("leftHand", shiftEndFilm);
      closeContact("rightHand", shiftEndFilm);
      const nextL = standingHandHold("left", endPos);
      const nextR = standingHandHold("right", endPos);
      spans.leftHand.push(
        {
          start: beat.start,
          end: shiftEnd,
          moving: false,
          from: current.leftHand,
          to: current.leftHand,
        },
        {
          start: shiftEnd,
          end: beat.end,
          moving: true,
          from: current.leftHand,
          to: nextL,
        },
      );
      spans.rightHand.push(
        {
          start: beat.start,
          end: shiftEnd,
          moving: false,
          from: current.rightHand,
          to: current.rightHand,
        },
        {
          start: shiftEnd,
          end: beat.end,
          moving: true,
          from: current.rightHand,
          to: nextR,
        },
      );
      spans.leftFoot.push({
        start: beat.start,
        end: beat.end,
        moving: false,
        from: current.leftFoot,
        to: current.leftFoot,
      });
      spans.rightFoot.push({
        start: beat.start,
        end: beat.end,
        moving: false,
        from: current.rightFoot,
        to: current.rightFoot,
      });
      current.leftHand = nextL;
      current.rightHand = nextR;
      pelvisKeys.push({
        time: beat.end,
        position: V.copy(endPos),
        rotation: climbRotation,
        lean: 0,
      });
    } else if (beat.kind === "move" && beat.limb) {
      const limb = beat.limb;
      const side: Side = limb.startsWith("left") ? "left" : "right";
      const isHand = limb === "leftHand" || limb === "rightHand";
      closeContact(limb, beatStartFilm);
      let next: IHoldState;
      if (isHand) {
        next = beat.onRail
          ? railHandHold(side, beat.height!)
          : rungHandHold(side, beat.rung!);
      } else if (beat.onLanding) {
        next = landingFootHold(side);
        ++onLandingFeet;
        if (side === "left") footBaseLeftY = landing!.stand.y;
        else footBaseRightY = landing!.stand.y;
      } else {
        next = rungFootHold(side, beat.rung!);
        const rungTop = rungSites[beat.rung! - 1]!.position.y + rungRadius;
        if (side === "left") footBaseLeftY = rungTop;
        else footBaseRightY = rungTop;
      }
      for (
        const other of
        ["leftHand", "rightHand", "leftFoot", "rightFoot"] as const
      ) {
        if (other === limb) {
          spans[other].push({
            start: beat.start,
            end: beat.end,
            moving: true,
            from: current[other],
            to: next,
          });
        } else {
          spans[other].push({
            start: beat.start,
            end: beat.end,
            moving: false,
            from: current[other],
            to: current[other],
          });
        }
      }
      current[limb] = next;
      if (beatEndFilm <= interval.end) {
        contactStart[limb] = Math.max(interval.start, beatEndFilm);
        if (!isHand) {
          footfalls.push({
            id: JSON.stringify([
              performer,
              actionId,
              row.occurrence.path,
              row.occurrence.iterations,
              "climb",
              limb,
              beat.end,
            ]),
            performer,
            foot: limb,
            filmSecond: beatEndFilm,
            point: V.copy(next.position),
            velocity: zero,
          });
        }
      }
      const nearTop = landing !== undefined &&
        Math.max(footBaseLeftY, footBaseRightY) >= rungSites[clock.rungs -
          1]!.position.y;
      const lean = landing && (onLandingFeet > 0 || (nearTop && isHand && beat.onRail && current.leftHand.onRail && current.rightHand.onRail))
        ? maxLeanNeed
        : 0;
      pelvisKeys.push({
        time: beat.end,
        position: nominalPelvisAt(footBaseLeftY, footBaseRightY, onLandingFeet),
        rotation: climbRotation,
        lean,
      });
    }
  }
  for (
    const limb of
    ["leftHand", "rightHand", "leftFoot", "rightFoot"] as const
  )
    closeContact(limb, interval.end);

  const prepareGrip = (side: Side) => prepareBarGrip(
    rig,
    side,
    entered,
    arms[side].grip.position,
    {
      axis: climberLeft,
      radius: rungRadius,
      rotation: handBoneRotation(side, false),
    },
    {
      axis: { x: 0, y: 1, z: 0 },
      radius: rails[side].radius,
      rotation: handBoneRotation(side, true),
    },
  );
  const leftGrip = prepareGrip("left"), rightGrip = prepareGrip("right");
  if (!leftGrip || !rightGrip)
    return motionFailure(owner, "reference", performer, "measured digit chains and bar surfaces",
      "Cannot fit the fingers to the declared supports.");
  const fingers = { left: leftGrip, right: rightGrip };

  function findSpan(list: readonly ILimbSpan[], localT: number): ILimbSpan {
    let lo = 0, hi = list.length - 1;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (list[mid]!.end < localT) lo = mid + 1;
      else hi = mid;
    }
    return list[lo]!;
  }

  function samplePelvis(localT: number): { frame: Frame; lean: number } {
    if (localT <= 0)
      return { frame: { position: V.copy(pelvisKeys[0]!.position), rotation: Q.copy(pelvisKeys[0]!.rotation) }, lean: pelvisKeys[0]!.lean };
    const lastKey = pelvisKeys[pelvisKeys.length - 1]!;
    if (localT >= lastKey.time)
      return { frame: { position: V.copy(lastKey.position), rotation: Q.copy(lastKey.rotation) }, lean: lastKey.lean };
    let idx = 0;
    while (idx + 1 < pelvisKeys.length && pelvisKeys[idx +
      1]!.time < localT)
      ++idx;
    const a = pelvisKeys[idx]!;
    const b = pelvisKeys[idx + 1]!;
    const u = b.time > a.time
      ? Math.max(0, Math.min(1, (localT - a.time) / (b.time - a.time)))
      : 1;
    const w = mj.share(u);
    return {
      frame: {
        position: V.addScaled(a.position, V.subtract(b.position, a.position), w),
        rotation: Q.prepareSlerp(a.rotation, b.rotation)(w),
      },
      lean: a.lean + (b.lean - a.lean) * w,
    };
  }

  let rise: ((time: number) => number) | undefined;
  let release: ((time: number) => IAutoMovieJointPose[]) | undefined;
  const pitchAxis = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });

  // Closed-form pelvis + foot/hand target sampler shared by preparation and at().
  function sampleTargets(localT: number) {
    const sampled = samplePelvis(localT);
    const pelvis = sampled.frame;
    const spineDeg = spineAt(sampled.lean);
    const chestDeg = chestAt(sampled.lean);

    const footTargets: Record<Side, { pos: Vector; rot: Frame["rotation"]; planted: boolean; onLadder: boolean }> = {
      left: { pos: zero, rot: climbRotation, planted: true, onLadder: false },
      right: { pos: zero, rot: climbRotation, planted: true, onLadder: false },
    };
    const handTargets: Record<Side, { gripPos: Vector; gripRot: Frame["rotation"]; planted: boolean; onLadder: boolean; railShare: number; gripShare: number }> = {
      left: {
        gripPos: zero,
        gripRot: climbRotation,
        planted: false,
        onLadder: false,
        railShare: 0,
        gripShare: 0,
      },
      right: {
        gripPos: zero,
        gripRot: climbRotation,
        planted: false,
        onLadder: false,
        railShare: 0,
        gripShare: 0,
      },
    };

    for (const side of ["left", "right"] as const) {
      const fSpan = findSpan(spans[`${side}Foot`], localT);
      if (!fSpan.moving || localT <= fSpan.start || localT >= fSpan.end) {
        const state = localT >= fSpan.end ? fSpan.to : fSpan.from;
        footTargets[side] =
          { pos: V.copy(state.position), rot: Q.copy(state.rotation), planted: true, onLadder: state.onLadder };
      } else {
        const u = (localT - fSpan.start) / (fSpan.end - fSpan.start);
        const pullback = fSpan.from.onLadder
          ? rungRadius + Math.max(0, clock.forefoot - legs[side].ballLocal.z)
          : 0;
        const peakY = Math.max(fSpan.from.position.y, fSpan.to.position.y) +
          2 * rungRadius;
        const lift = peakY - fSpan.from.position.y;
        const drop = peakY - fSpan.to.position.y;
        const across = V.horizontalDistance(fSpan.from.position, fSpan.to.position) +
          2 * pullback;
        const length = lift + drop + across;
        const liftEnd = lift / length;
        const dropStart = (lift + across) / length;
        const tHoriz = across > 0
          ? Math.max(0, Math.min(1, (u - liftEnd) / (dropStart - liftEnd)))
          : u;
        const wH = mj.share(tHoriz);
        const pullArc = mj.share(2 * Math.min(tHoriz, 1 - tHoriz));
        const baseX = fSpan.from.position.x +
          (fSpan.to.position.x -
          fSpan.from.position.x) * wH;
        const baseZ = fSpan.from.position.z +
          (fSpan.to.position.z -
          fSpan.from.position.z) * wH;
        const baseY = u <= liftEnd
          ? fSpan.from.position.y + (peakY - fSpan.from.position.y) * mj.share(u / liftEnd)
          : u >= dropStart
            ? peakY + (fSpan.to.position.y - peakY) * mj.share((u - dropStart) / (1 - dropStart))
            : peakY;
        const basePos: Vector = {
          x: baseX + front.x * (pullback * pullArc),
          y: baseY,
          z: baseZ + front.z * (pullback * pullArc),
        };
        footTargets[side] = {
          pos: basePos,
          rot: Q.prepareSlerp(fSpan.from.rotation, fSpan.to.rotation)(wH),
          planted: false,
          onLadder: false,
        };
      }

      const hSpan = findSpan(spans[`${side}Hand`], localT);
      if (!hSpan.moving || localT <= hSpan.start || localT >= hSpan.end) {
        const state = localT >= hSpan.end ? hSpan.to : hSpan.from;
        handTargets[side] = {
          gripPos: V.copy(state.position),
          gripRot: Q.copy(state.rotation),
          planted: state.onLadder,
          onLadder: state.onLadder,
          railShare: state.onRail ? 1 : 0,
          gripShare: state.onLadder ? 1 : 0,
        };
      } else {
        const u = (localT - hSpan.start) / (hSpan.end - hSpan.start);
        const w = mj.share(u);
        const arc = hSpan.from.onLadder && hSpan.to.onLadder
          ? Math.sin(Math.PI * w)
          : 0;
        const handPullback = Math.max(rails[side].radius, rungRadius) +
          clock.handBreadth / 2;
        const releaseOut = hSpan.from.onLadder && !hSpan.to.onLadder
          ? clock.handBreadth * Math.sin(Math.PI * w)
          : 0;
        const sign = side === "left" ? 1 : -1;
        const basePos = V.addScaled(
          hSpan.from.position,
          V.subtract(hSpan.to.position, hSpan.from.position),
          w,
        );
        basePos.x +=
          front.x * (handPullback *
          arc) + climberLeft.x * (sign *
          releaseOut);
        basePos.z +=
          front.z * (handPullback *
          arc) + climberLeft.z * (sign *
          releaseOut);
        const fromShare = hSpan.from.onLadder ? 1 : 0;
        const toShare = hSpan.to.onLadder ? 1 : 0;
        const gripShare = fromShare + (toShare - fromShare) * w;
        const fromRail = hSpan.from.onRail ? 1 : 0;
        const toRail = hSpan.to.onRail ? 1 : 0;
        const railShare = fromRail + (toRail - fromRail) * w;
        handTargets[side] = {
          gripPos: basePos,
          gripRot: Q.prepareSlerp(hSpan.from.rotation, hSpan.to.rotation)(w),
          planted: false,
          onLadder: false,
          railShare,
          gripShare,
        };
      }
    }

    let minPelvisY = -Infinity;
    let maxPelvisY = Infinity;
    for (const side of ["left", "right"] as const) {
      const leg = legs[side];
      const hipOff = Q.rotateVector(pelvis.rotation, leg.hip);
      const ankle = V.subtract(
        footTargets[side].pos,
        Q.rotateVector(footTargets[side].rot, leg.ballLocal),
      );
      const horiz = Math.hypot(
        pelvis.position.x + hipOff.x - ankle.x,
        pelvis.position.z + hipOff.z - ankle.z,
      );
      if (horiz < leg.reach) {
        const dyMax = Math.sqrt((leg.reach - horiz) * (leg.reach + horiz));
        maxPelvisY = Math.min(maxPelvisY, ankle.y + dyMax - hipOff.y);
      }
      const g = handTargets[side].gripShare;
      if (rise && localT > spans.leftHand.at(-1)!.start) continue;
      if (g > 0) {
        const arm = arms[side];
        const shLocal = flexedShoulder(side, spineDeg, chestDeg);
        const shOff = Q.rotateVector(pelvis.rotation, shLocal);
        const wristPos = V.subtract(
          handTargets[side].gripPos,
          Q.rotateVector(handTargets[side].gripRot, arm.grip.position),
        );
        const armHoriz = Math.hypot(
          pelvis.position.x + shOff.x - wristPos.x,
          pelvis.position.z + shOff.z - wristPos.z,
        );
        const safeArm = arm.reach;
        if (armHoriz < safeArm) {
          const dyArm = Math.sqrt(safeArm * safeArm - armHoriz * armHoriz);
          const armMinY = wristPos.y - dyArm - shOff.y;
          const armMaxY = wristPos.y + dyArm - shOff.y;
          if (pelvis.position.y < armMinY)
            minPelvisY =
              Math.max(minPelvisY, pelvis.position.y + g * (armMinY - pelvis.position.y));
          if (pelvis.position.y > armMaxY)
            maxPelvisY =
              Math.min(maxPelvisY, pelvis.position.y + g * (armMaxY - pelvis.position.y));
        }
      }
    }
    if (rise && localT > spans.leftHand.at(-1)!.start)
      pelvis.position.y = rise(localT);
    if (pelvis.position.y > maxPelvisY) pelvis.position.y = maxPelvisY;
    if (pelvis.position.y < minPelvisY && minPelvisY <= maxPelvisY)
      pelvis.position.y = minPelvisY;
    return { pelvis, footTargets, handTargets, spineDeg, chestDeg };
  }

  // Audit #4: solve foot pitch during preparation with certified upper bound
  // (refusing with witness if vertical pitch 90 deg still violates dorsiflexion).
  function solveFootPitchAt(
    side: Side,
    localT: number,
  ): { readonly ok: true; readonly pitch: number } | { readonly ok: false; readonly reason: string } {
    const { pelvis, footTargets } = sampleTargets(localT);
    const leg = legs[side];
    const target = footTargets[side];
    if (target.planted && !target.onLadder) return { ok: true, pitch: 0 };
    const hipWorld = V.add(
      pelvis.position,
      Q.rotateVector(pelvis.rotation, leg.hip),
    );
    const hipToBall = Q.rotateVector(
      Q.inverse(target.rot),
      V.subtract(target.pos, hipWorld),
    );
    const diff = (leg.shin - leg.thigh) * (leg.shin + leg.thigh);
    const excess = (angle: number) => {
      const local = V.subtract(
        hipToBall,
        Q.rotateVector(pitchAxis(angle), leg.ballLocal),
      );
      const span = V.length(local);
      if (span === 0) return 0;
      const cosine = (span * span + diff) / (2 * span * leg.shin);
      const altitude = span * Math.sqrt(Math.max(0, 1 - cosine * cosine));
      const projected = Math.hypot(local.y, local.z);
      const shin = Math.atan2(altitude, Math.sqrt(Math.max(0, projected * projected - altitude * altitude))) -
        Math.atan2(local.z, -local.y);
      return (shin - leg.restPitch) / Q.DEG2RAD - angle - leg.dorsiflexion;
    };
    const e0 = excess(0);
    if (e0 <= 0) return { ok: true, pitch: 0 };
    const maxPitch = 90;
    const eHi = excess(maxPitch);
    if (eHi > 0) {
      return {
        ok: false,
        reason: `Unloaded ankle dorsiflexion on ${side}Foot still exceeds limit by ${eHi} deg at max foot pitch ${maxPitch} deg (localT=${localT} s, excess0=${e0} deg).`,
      };
    }
    const pitchTolerance: number = Rom.ROM_TOLERANCE / 4;
    let lo = 0;
    let hi = maxPitch;
    while (hi - lo > pitchTolerance) {
      const mid = (lo + hi) / 2;
      if (excess(mid) > 0) lo = mid;
      else hi = mid;
    }
    return { ok: true, pitch: hi };
  }

  interface IPitchKey {
    readonly time: number;
    readonly pitch: number;
  }
  interface IPitchSegment {
    readonly start: number;
    readonly end: number;
    readonly keys: readonly IPitchKey[];
  }
  let preparedFootPitch: Record<Side, readonly IPitchSegment[]> = {
    left: [],
    right: [],
  };

  function buildFootPitchCurves(): IAutoMovieCompilerFinding | null {
    const built: Record<Side, IPitchSegment[]> = { left: [], right: [] };
    for (const side of ["left", "right"] as const) {
      for (const span of spans[`${side}Foot`]) {
        const aTime = Math.max(0, Math.min(clock.seconds, span.start));
        const bTime = Math.max(aTime, Math.min(clock.seconds, span.end));
        if (bTime === aTime) {
          const solved = solveFootPitchAt(side, aTime);
          if (!solved.ok)
            return motionFailure(owner, "range", `${side}Foot`, "an unloaded ankle pitch within clinical dorsiflexion", solved.reason).errors[0]!;
          built[side].push({
            start: aTime,
            end: bTime,
            keys: [{ time: aTime, pitch: solved.pitch }],
          });
          continue;
        }
        // Sample inside span endpoints to keep span-local planted/onLadder state exact.
        const seedTimes = new Set<number>([aTime, bTime]);
        if (span.moving) {
          const spanLen = span.end - span.start;
          const pullback = span.from.onLadder
            ? rungRadius + Math.max(0, clock.forefoot - legs[side].ballLocal.z)
            : 0;
          const peakY = Math.max(span.from.position.y, span.to.position.y) +
            2 * rungRadius;
          const lift = peakY - span.from.position.y;
          const drop = peakY - span.to.position.y;
          const across = V.horizontalDistance(span.from.position, span.to.position) +
            2 * pullback;
          const length = lift + drop + across;
          if (length > 0 && spanLen > 0) {
            for (const u of [lift / length, (lift + across) / length]) {
              const tPhase = span.start + u * spanLen;
              if (tPhase > aTime && tPhase < bTime) seedTimes.add(tPhase);
            }
          }
          for (let k = 1; k < 8; ++k) {
            seedTimes.add(aTime + ((bTime - aTime) * k) / 8);
          }
        } else {
          seedTimes.add(aTime + 0.5 * (bTime - aTime));
        }
        for (const pk of pelvisKeys) {
          if (pk.time > aTime && pk.time < bTime) seedTimes.add(pk.time);
        }
        const sorted = [...seedTimes].sort((x, y) => x - y);
        let keys: IPitchKey[] = [];
        for (const t of sorted) {
          // Bias boundary probes slightly into the open span if moving so footTargets matches the span.
          const probeT = span.moving && t === aTime
            ? Math.min(bTime, aTime + 1e-9)
            : span.moving && t === bTime
              ? Math.max(aTime, bTime - 1e-9)
              : t;
          const solved = solveFootPitchAt(side, probeT);
          if (!solved.ok)
            return motionFailure(owner, "range", `${side}Foot`, "an unloaded ankle pitch within clinical dorsiflexion", solved.reason).errors[0]!;
          keys.push({ time: t, pitch: solved.pitch });
        }
        for (;;) {
          const next: IPitchKey[] = [keys[0]!];
          let split = false;
          for (let i = 0; i + 1 < keys.length; ++i) {
            const ka = keys[i]!;
            const kb = keys[i + 1]!;
            const dt = kb.time - ka.time;
            if (dt > 1 / 240) {
              const mid = ka.time + 0.5 * dt;
              const solvedMid = solveFootPitchAt(side, mid);
              if (!solvedMid.ok)
                return motionFailure(owner, "range", `${side}Foot`, "an unloaded ankle pitch within clinical dorsiflexion", solvedMid.reason).errors[0]!;
              const interp = 0.5 * (ka.pitch + kb.pitch);
              if (Math.abs(interp - solvedMid.pitch) > Rom.ROM_TOLERANCE / 4) {
                next.push({ time: mid, pitch: solvedMid.pitch });
                split = true;
              }
            }
            next.push(kb);
          }
          keys = next;
          if (!split) break;
        }
        built[side].push({ start: aTime, end: bTime, keys });
      }
    }
    preparedFootPitch = built;
    return null;
  }

  function readFootPitch(side: Side, localT: number): number {
    const segs = preparedFootPitch[side];
    if (!segs.length) return 0;
    let lo = 0;
    let hi = segs.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (segs[mid]!.end < localT) lo = mid + 1;
      else hi = mid;
    }
    const keys = segs[lo]!.keys;
    if (keys.length === 1 || localT <= keys[0]!.time) return keys[0]!.pitch;
    if (localT >= keys[keys.length -
      1]!.time)
      return keys[keys.length -
      1]!.pitch;
    let klo = 0;
    let khi = keys.length - 1;
    while (khi - klo > 1) {
      const mid = (klo + khi) >> 1;
      if (keys[mid]!.time <= localT) klo = mid;
      else khi = mid;
    }
    const ka = keys[klo]!;
    const kb = keys[khi]!;
    const dt = kb.time - ka.time;
    const alpha = dt > 0 ? (localT - ka.time) / dt : 0;
    return ka.pitch + (kb.pitch - ka.pitch) * alpha;
  }

  function at(second: number, _left: boolean): ITravelPose {
    const clamped = Math.max(interval.start, Math.min(interval.end, second));
    const localT = Math.max(0, Math.min(clock.seconds, clamped - startOffset));
    const { pelvis, footTargets, handTargets, spineDeg, chestDeg } = sampleTargets(
      localT,
    );

    function legGoal(side: Side): Goal {
      const leg = legs[side];
      const target = footTargets[side];
      const pitchDeg = !target.planted || target.onLadder
        ? readFootPitch(side, localT)
        : 0;
      const footRot = pitchDeg > 0
        ? Q.multiply(target.rot, pitchAxis(pitchDeg))
        : target.rot;
      const anklePos = V.subtract(
        target.pos,
        Q.rotateVector(footRot, leg.ballLocal),
      );
      // Keep the knee pole directly over the ankle's lateral offset so lateral foot
      // shifts (e.g., stepping onto a landing deck) induce zero ankle abduction/twist.
      const anklePelvis = Q.rotateVector(
        Q.inverse(pelvis.rotation),
        V.subtract(anklePos, pelvis.position),
      );
      const poleLocal: Vector = {
        x: anklePelvis.x,
        y: leg.hip.y,
        z: Math.max(leg.hip.z, anklePelvis.z) + leg.thigh,
      };
      const contact = target.planted
        ? target.onLadder
          ? leg.ballLocal
          : leg.soleLocal
        : undefined;
      return {
        point: anklePos,
        rotation: footRot,
        bend: V.add(pelvis.position, Q.rotateVector(pelvis.rotation, poleLocal)),
        reach: "exact",
        planted: target.planted,
        ...(contact ? { contact } : {}),
      };
    }

    function alignedHandRotation(
      side: Side,
      shWorld: Vector,
      wristPos: Vector,
      poleWorld: Vector,
      targetRot: Frame["rotation"],
    ): Frame["rotation"] {
      // Compute the exact analytical 2-bone elbow position so the hand's distal axis
      // aligns with the forearm direction during free reach (zero wrist abduction/flexion spike).
      const arm = arms[side];
      const sw = V.subtract(wristPos, shWorld);
      const d = V.length(sw);
      if (!(d > 0)) return targetRot;
      const clampedD = Math.min(d, arm.reach);
      const dir = V.scale(sw, 1 / d);
      const sp = V.subtract(poleWorld, shWorld);
      const proj = V.subtract(sp, V.scale(dir, V.dot(sp, dir)));
      const pLen = V.length(proj);
      const bendDir = pLen > 0
        ? V.scale(proj, 1 / pLen)
        : { x: -front.x, y: 0, z: -front.z };
      const a = (arm.upper * arm.upper + clampedD * clampedD -
        arm.fore * arm.fore) /
        (2 *
        clampedD);
      const h = Math.sqrt(Math.max(0, arm.upper * arm.upper - a * a));
      const elbow = V.add(V.addScaled(shWorld, dir, a), V.scale(bendDir, h));
      const fore = V.subtract(wristPos, elbow);
      const fLen = V.length(fore);
      if (!(fLen > 0)) return targetRot;
      const foreUnit = V.scale(fore, 1 / fLen);
      const localDistal = side === "left"
        ? { x: 1, y: 0, z: 0 }
        : { x: -1, y: 0, z: 0 };
      const curDistal = Q.rotateVector(targetRot, localDistal);
      const dot = Math.max(-1, Math.min(1, V.dot(curDistal, foreUnit)));
      if (dot === 1) return targetRot;
      const cross = V.cross(curDistal, foreUnit);
      const cLen = V.length(cross);
      if (cLen === 0) return targetRot;
      const axis = V.scale(cross, 1 / cLen);
      const deg = Math.acos(dot) / Q.DEG2RAD;
      return Q.multiply(Q.prepareAxisAngle(axis)(deg), targetRot);
    }

    function armGoal(side: Side): Goal {
      const arm = arms[side];
      const target = handTargets[side];
      const sign = side === "left" ? 1 : -1;
      const shLocal = flexedShoulder(side, spineDeg, chestDeg);
      const shWorld = V.add(
        pelvis.position,
        Q.rotateVector(pelvis.rotation, shLocal),
      );
      // Outward-down-back elbow pole stays well separated (~55-125 deg) from both
      // hanging arms (-Y) and forward-up climbing arms (+Z/+Y), eliminating swivel flips.
      const poleLocal: Vector = {
        x: shLocal.x + sign * arm.upper,
        y: shLocal.y - arm.fore,
        z: shLocal.z - arm.fore,
      };
      const poleWorld = V.add(
        pelvis.position,
        Q.rotateVector(pelvis.rotation, poleLocal),
      );
      let handRot = target.gripRot;
      let wristPos = V.subtract(
        target.gripPos,
        Q.rotateVector(handRot, arm.grip.position),
      );
      const { minReach: minArmDist, reach: maxArmDist } = arm;
      const clampFreeWrist = (pos: Vector): Vector => {
        if (target.planted) return pos;
        const delta = V.subtract(pos, shWorld);
        const dist = V.length(delta);
        if (dist > maxArmDist && dist > 0)
          return V.addScaled(shWorld, delta, maxArmDist / dist);
        if (dist < minArmDist && dist > 0)
          return V.addScaled(shWorld, delta, minArmDist / dist);
        return pos;
      };
      wristPos = clampFreeWrist(wristPos);
      // Two fixed-point passes align the hand's distal axis with the exact forearm
      // vector after accounting for the grip-to-wrist lever arm (< 0.01 deg wrist error).
      for (let pass = 0; pass < 2; ++pass) {
        handRot =
          alignedHandRotation(side, shWorld, wristPos, poleWorld, handRot);
        wristPos =
          clampFreeWrist(V.subtract(target.gripPos, Q.rotateVector(handRot, arm.grip.position)));
      }
      handRot =
        alignedHandRotation(side, shWorld, wristPos, poleWorld, handRot);
      return {
        point: wristPos,
        rotation: handRot,
        bend: poleWorld,
        reach: "exact",
        planted: target.planted,
        ...(target.planted ? { contact: arm.grip.position, limits: [{ contact: arm.grip.position, bound: Tolerance.FILM_SITE }] } : {}),
      };
    }

    const joints: IAutoMovieJointPose[] = [
      ...(spinePos && maxLeanNeed > 0 ? [{ bone: "spine" as Bone, flexion: spineDeg, abduction: 0, twist: 0 }] : []),
      ...(chestPos && maxLeanNeed > 0 ? [{ bone: "chest" as Bone, flexion: chestDeg, abduction: 0, twist: 0 }] : []),
      ...fingers.left(handTargets.left.gripShare, handTargets.left.railShare),
      ...fingers.right(handTargets.right.gripShare, handTargets.right.railShare),
    ];

    const released = release?.(localT);
    if (released?.length) joints.push(...released);
    return {
      root: pelvis,
      velocity: null,
      angularVelocity: zero,
      joints,
      limbs: {
        leftLeg: legGoal("left"),
        rightLeg: legGoal("right"),
        ...(released?.length ? {} : { leftArm: armGoal("left"), rightArm: armGoal("right") }),
      },
    };
  }

  // Once the last grips open, return along the admitted joint branch.
  // Cartesian interpolation through an extended elbow loses its swivel.
  const last = spans.leftHand.at(-1);
  if (
    transfer !== undefined &&
    last?.moving &&
    last.from.onLadder &&
    !last.to.onLadder &&
    film(last.start) < interval.end
  ) {
    const start = at(film(last.start), true);
    const releaseHeight = start.root.position.y;
    const finishHeight = pelvisKeys.at(-1)!.position.y;
    // Keep the horizontal transfer's progress when rising from the rails.
    const onset = transfer;
    const base = mj.share((last.start - onset) / (last.end - onset));
    rise = (time) => releaseHeight + (finishHeight - releaseHeight) *
      (mj.share((time - onset) / (last.end - onset)) - base) / (1 - base);
    const pose = {
      skeleton: rig.skeleton.id,
      root: null,
      joints: [...start.joints],
    };
    const bones = rig.resolve(pose);
    const released: ((share: number) => IAutoMovieJointPose)[] = [];
    for (const side of ["left", "right"] as const) {
      const limb = side === "left" ? "leftArm" : "rightArm";
      const fit = prepareLimbFit(rig, limb);
      const result = fit?.(
        start.root,
        pose,
        bones,
        start.limbs[limb]!,
        actionId,
      );
      if (!result) return motionFailure(owner, "reference", limb,
        "a measured arm chain", "Cannot resolve the final rail release.");
      if (!result.success)
        return { success: false, errors: result.errors, value: null };
      for (const joint of result.value.pose.joints) {
        if (
          joint.bone !== side + "UpperArm" &&
          joint.bone !== side + "LowerArm" &&
          joint.bone !== side + "Hand"
        )
          continue;
        const end = entered.find((j) => j.bone === joint.bone);
        const base = AutoMovieHumanoidRestFrame[joint.bone];
        released.push((share) => {
          function angle(key: "flexion" | "abduction" | "twist") {
            const from = joint[key] ?? 0;
            return from + share * ((end?.[key] ?? base?.[key]?.neutral ?? 0) - from);
          }
          return { bone: joint.bone, flexion: angle("flexion"), abduction: angle("abduction"), twist: angle("twist") };
        });
      }
    }
    release = (time) => {
      if (time <= last.start) return [];
      const share = mj.share((time - last.start) / (last.end - last.start));
      return released.map((sample) => sample(share));
    };
  }
  const pitchFailure = buildFootPitchCurves();
  if (pitchFailure)
    return { success: false, value: null, errors: [pitchFailure] };
  return {
    success: true,
    value: {
      at,
      contacts,
      footfalls,
      knots: [...knots].sort((a, b) => a - b),
    },
  };
}
