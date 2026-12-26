import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigRoomOperations as Room,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPose,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { placeFrame } from "../frame-reading/placeFrame";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
import { hingeTurn } from "./hingeTurn";
import { movePose } from "./movePose";
import { softminReach } from "./softminReach";

const ORIGIN: Vector = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const DEG_PER_RAD: number = 180 / Math.PI;
const RAD_PER_DEG: number = Math.PI / 180;
const PARALLEL_DOT: number = 0.99;

/**
 * Start the search by placing a free root and folding the chains that reach from it.
 *
 * Translate toward the requested root position before measuring reach. A pin can already
 * be met but need a bend once the root moves. Only unstated freedoms may move, and beside them the
 * chains at their full length that have to get shorter and can bend to one side alone. Such a chain has
 * no other posture that the search could lose.
 *
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): smooth reach-ceiling clamping.
 */
export function warmPose(
  problem: IPoseProblem,
  pose: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose | null {
  const { ground, statements, bodies, freedoms } = problem;
  if (bodies.length === 0 || statements.length === 0) return null;

  let swept: IMeasuringScene | null = null;
  /** The pose as it stands, swept once a place is asked. */
  const standing = (): IMeasuringScene => (swept ??= sweepScene(ground, pose, []));
  const rootShifts: Map<number, Vector> = new Map();
  const targetsByBody: Map<number, IChainTarget[]> = new Map();
  const bodyByStaging: Map<number, number> = new Map(
    bodies.map((one, index) => [one.body, index]),
  );

  /** Whether any unknown root or ancestor joint moves this fixed frame. */
  const frameMoves = (fixed: IAutoMovieResolvedFrameFixed): boolean => {
    const bodyPlace: number | undefined = bodyByStaging.get(fixed.body);
    if (bodyPlace === undefined) return false;
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    if (own.root) return true;
    for (
      let link: number = fixed.link;
      link > 0;
      link = own.rig.links[link]!.parent
    ) {
      const info = own.rig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset)
        if (own.columns[info.first + offset]! >= 0) return true;
    }
    return false;
  };

  // Gather position targets whose reference frame is stationary relative to the unknowns.
  for (const statement of statements) {
    const asks = ground.asks.get(statement);
    if (!asks) continue;
    for (const ask of asks) {
      let frame: IAutoMovieResolvedFrameFixed;
      let targetWorld: Vector;
      if (ask.type === "place" && ask.shift && ask.frame.type === "fixed") {
        if (!frameMoves(ask.frame)) continue;
        if (ask.in.type === "fixed" && frameMoves(ask.in)) continue;
        const placedIn = placeFrame(standing().placing, ask.in);
        if (!placedIn.success) continue;
        frame = ask.frame;
        targetWorld = V.add(
          placedIn.value.at.position,
          Q.rotateVector(placedIn.value.at.rotation, ask.at.position),
        );
      } else if (
        ask.type === "hold" &&
        ask.surfaces === null &&
        ask.directions.slice(0, 3).some((one) => one?.type === "range")
      ) {
        const aMoves: boolean = ask.a.type === "fixed" && frameMoves(ask.a);
        const bMoves: boolean = ask.b.type === "fixed" && frameMoves(ask.b);
        if (aMoves === bMoves) continue;
        const moving = bMoves ? ask.b : ask.a;
        if (moving.type !== "fixed") continue;
        const first = placeFrame(standing().placing, ask.a);
        const second = placeFrame(standing().placing, ask.b);
        if (!first.success || !second.success) continue;
        const a = first.value.at;
        const b = second.value.at;
        // Leave open directions where they are, in the frame that measures the hold.
        const relative: Vector = Q.rotateVector(
          Q.inverse(a.rotation),
          V.subtract(b.position, a.position),
        );
        const delta = (axis: number, value: number): number => {
          const direction = ask.directions[axis];
          return direction?.type === "range"
            ? Math.min(direction.most, Math.max(direction.least, value)) - value
            : 0;
        };
        const shift: Vector = Q.rotateVector(a.rotation, {
          x: delta(0, relative.x),
          y: delta(1, relative.y),
          z: delta(2, relative.z),
        });
        frame = moving;
        targetWorld = bMoves ? V.add(b.position, shift) : V.subtract(a.position, shift);
      } else continue;
      const bodyPlace: number = bodyByStaging.get(frame.body)!;
      const own: IPoseProblem.IBody = bodies[bodyPlace]!;
      if (frame.link === 0 && own.root) {
        const placed = placeFrame(standing().placing, frame);
        if (placed.success && !rootShifts.has(bodyPlace))
          rootShifts.set(bodyPlace, V.subtract(targetWorld, placed.value.at.position));
        continue;
      }
      const exactSiteIndex: number =
        frame.site >= 0
          ? own.rig.ends.findIndex(({ site }) => frame.site === site)
          : -1;
      const endIndex: number =
        exactSiteIndex >= 0
          ? exactSiteIndex
          : own.rig.ends.findIndex(
              ({ site }) => own.rig.sites[site]!.link === frame.link,
            );
      if (endIndex < 0) continue;
      const list: IChainTarget[] = targetsByBody.get(bodyPlace) ?? [];
      if (!list.some((one) => one.end === endIndex)) {
        list.push({ end: endIndex, frame, world: targetWorld, tolerance: ask.tolerance.distance });
        targetsByBody.set(bodyPlace, list);
      }
    }
  }
  if (targetsByBody.size === 0) return null;

  const scene: IMeasuringScene = standing();
  const step: Float64Array = new Float64Array(freedoms.length);
  let changed: boolean = false;

  // Step 1: Softmin multi-limb reach-ceiling root shift (carrier-tilt / reach sharing).
  for (const [bodyPlace, targets] of targetsByBody) {
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    if (!own.root) continue;
    const rootShiftHabit: boolean =
      freedoms[own.first]!.habit &&
      freedoms[own.first + 1]!.habit &&
      freedoms[own.first + 2]!.habit;
    if (!rootShiftHabit) continue;
    const swept = scene.placing.links[own.body];
    const bodyPose = pose.bodies.find((one) => one.body === own.body);
    if (!swept || !bodyPose) continue;
    const requested: Vector = rootShifts.get(bodyPlace) ?? ORIGIN;
    let shiftX: number = 0;
    let shiftY: number = 0;
    let shiftZ: number = 0;
    let excessCount: number = 0;
    for (const { end, frame, world } of targets) {
      const chain = own.rig.ends[end]!;
      if (chain.links.length === 0) continue;
      const baseLink: number = chain.links[0]!;
      const baseFrame = frameOfLink(swept.frames, baseLink);
      const boundReach = problem.props.boundReach ?? AutoMovieKinematicsReach.bound;
      const bound = boundReach({
        rig: own.rig,
        from: { link: baseLink, transform: { position: ORIGIN, rotation: IDENTITY } },
        to: { link: frame.link, transform: frame.transform },
        free: null,
        values: bodyPose.values,
      }).value;
      if (bound === null) continue;
      const maxReach: number = bound.most;
      // Ignore degenerate chains shorter than 1e-6 m (numerical floor well below any physical rig segment).
      if (!(maxReach > 1e-6 && maxReach < Infinity)) continue;
      const diff: Vector = V.subtract(world, V.add(baseFrame.position, requested));
      const dist: number = V.length(diff);
      if (dist <= maxReach || dist === Infinity) continue;
      const allowed: number = softminReach(dist, maxReach);
      // Warm-start root pull activates only when reach excess exceeds 1e-4 m (scaled well below meter-scale reach) and dist > 1e-9 m avoids 0/0 normalization.
      if (dist > allowed + 1e-4 && dist > 1e-9) {
        const pull: number = (dist - allowed) / dist;
        shiftX += diff.x * pull;
        shiftY += diff.y * pull;
        shiftZ += diff.z * pull;
        ++excessCount;
      }
    }
    const divisor: number = Math.max(1, excessCount);
    step[own.first] = requested.x + shiftX / divisor;
    step[own.first + 1] = requested.y + shiftY / divisor;
    step[own.first + 2] = requested.z + shiftZ / divisor;
    if (excessCount > 0 || V.length(requested) > 0) changed = true;
  }

  const currentPose: IAutoMovieResolvedPose = changed
    ? movePose(problem, pose, step)
    : pose;
  const afterRootScene = changed ? sweepScene(ground, currentPose, []) : scene;

  // Step 2: Closed-form 2-link analytical IK warm-start (planar or spherical+hinge).
  const ikStep: Float64Array = new Float64Array(freedoms.length);
  let ikChanged: boolean = false;
  for (const [bodyPlace, targets] of targetsByBody) {
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    const swept = afterRootScene.placing.links[own.body];
    const bodyPose = currentPose.bodies.find((one) => one.body === own.body);
    if (!swept || !bodyPose) continue;
    for (const { end, frame, world, tolerance } of targets) {
      if (
        solveTwoLinkChain(
          own,
          freedoms,
          end,
          frame,
          world,
          tolerance,
          swept.frames,
          bodyPose.values,
          ikStep,
        )
      )
        ikChanged = true;
    }
  }
  if (!changed && !ikChanged) return null;
  return ikChanged ? movePose(problem, currentPose, ikStep) : currentPose;
}

interface ITurn {
  readonly coord: number;
  readonly unknown: number;
  readonly direction: Vector;
}

interface IChainTarget {
  readonly end: number;
  readonly frame: IAutoMovieResolvedFrameFixed;
  readonly world: Vector;
  readonly tolerance: number;
}

/**
 * Fold a two-link chain within its hinge room and align the resulting reach to the target.
 * Classifies the chain strictly from joint axes and segment offsets (zero joint names).
 */
function solveTwoLinkChain(
  own: IPoseProblem.IBody,
  freedoms: readonly IPoseProblem.IFreedom[],
  endIndex: number,
  frame: IAutoMovieResolvedFrameFixed,
  targetWorld: Vector,
  tolerance: number,
  frames: Float64Array,
  values: Float64Array,
  outStep: Float64Array,
): boolean {
  const { rig, columns } = own;
  const end = rig.ends[endIndex]!;
  if (end.links.length < 2) return false;
  const hingeLink: number = end.bend >= 0 ? end.bend : end.links[1]!;
  if (!end.links.includes(hingeLink)) return false;
  const hingeInfo = rig.links[hingeLink]!;
  const upperLink: number =
    hingeInfo.parent >= 0 ? hingeInfo.parent : end.links[0]!;
  if (hingeLink <= upperLink || upperLink < 0) return false;

  const upperInfo = rig.links[upperLink]!;
  const upperJoint: IAutoMovieRigJoint | undefined =
    upperInfo.joint >= 0 ? rig.rig.joints![upperInfo.joint] : undefined;
  const isBallUpper: boolean =
    upperJoint !== undefined &&
    upperJoint.motion.type === "ball" &&
    upperInfo.parent >= 0;

  if (end.links.length > 2 && (end.bend < 0 || !end.links.includes(upperLink)))
    return false;

  // With a parallel turn beyond the bend, solve to its pivot and undo the net
  // rotation there. Every point carried farther down then translates together.
  let distal: number = -1;
  if (!isBallUpper) {
    for (let link: number = frame.link; link > hingeLink; link = rig.links[link]!.parent)
      distal = link;
    if (distal >= 0 && rig.links[distal]!.parent !== hingeLink) return false;
  }

  const upperWorld = frameOfLink(frames, upperLink);
  const hingeWorld = frameOfLink(frames, hingeLink);
  const siteWorld = frameOfLink(frames, frame.link);
  const at: Vector = V.add(
    siteWorld.position,
    Q.rotateVector(siteWorld.rotation, frame.transform.position),
  );
  if (V.distance(at, targetWorld) <= tolerance) return false;
  const sitePos: Vector = distal < 0 ? at : frameOfLink(frames, distal).position;
  const wanted: Vector = distal < 0 ? targetWorld : V.add(sitePos, V.subtract(targetWorld, at));
  const upperVec: Vector = V.subtract(hingeWorld.position, upperWorld.position);
  const lowerVec: Vector = V.subtract(sitePos, hingeWorld.position);
  const l1: number = V.length(upperVec);
  const l2: number = V.length(lowerVec);
  if (l1 === 0 || l2 === 0) return false;
  const toTarget: Vector = V.subtract(wanted, upperWorld.position);
  const rawDist: number = V.length(toTarget);
  const maxReach: number = l1 + l2;
  const curDist: number = V.distance(sitePos, upperWorld.position);
  // At its full length no slope shows a chain how it gets shorter.
  const stretched: boolean = maxReach - curDist <= tolerance && rawDist < curDist;

  // A joint can have several intrinsic axes. Each earlier turn carries the next axis.
  const turnOf = (link: number, parallel: Vector | null): ITurn | null => {
    const info = rig.links[link]!;
    if (info.joint < 0) return null;
    const joint: IAutoMovieRigJoint = rig.rig.joints![info.joint]!;
    if (joint.motion.type !== "axes") return null;
    let rotation: IAutoMovieQuaternion = Q.multiply(
      frameOfLink(frames, info.parent).rotation,
      joint.frame.rotation,
    );
    let best: ITurn | null = null;
    let leverage: number = 0;
    for (const [index, axis] of joint.motion.axes.entries()) {
      if (axis.motion !== "turn") continue;
      const coord: number = info.first + index;
      const unknown: number = columns[coord]!;
      if (unknown >= 0 && (stretched || freedoms[unknown]!.habit)) {
        const direction: Vector = Q.rotateVector(rotation, axis.direction);
        const arm: number = parallel === null
          ? V.length(V.cross(direction, lowerVec))
          : Math.abs(V.dot(direction, parallel));
        if (arm > leverage && (parallel === null || arm >= PARALLEL_DOT)) {
          best = { coord, unknown, direction };
          leverage = arm;
        }
      }
      rotation = Q.multiply(rotation, Q.fromAxisAngleVector(
        V.scale(axis.direction, values[coord]! * RAD_PER_DEG),
      ));
    }
    return best;
  };
  const hinge: ITurn | null = turnOf(hingeLink, null);
  if (hinge === null) return false;
  const { coord: hingeCoord, unknown: hingeUnknown, direction: hingeAxisWorld } = hinge;
  const upper: ITurn | null = isBallUpper ? null : turnOf(upperLink, hingeAxisWorld);
  const counter: ITurn | null = distal < 0 ? null : turnOf(distal, hingeAxisWorld);
  if (!isBallUpper && (upper === null || (distal >= 0 && counter === null)))
    return false;
  if (upper !== null) {
    const outOfPlane: number = V.dot(V.subtract(wanted, sitePos), upper.direction);
    if (Math.abs(outOfPlane) > tolerance) return false;
    // Away from extension the bend already has leverage. Let the ranked solve
    // choose the distal attitude instead of imposing a translation on the chain.
    if (counter !== null && !stretched) return false;
  }
  // Keep an interior request exact, especially when another rank already pins the end.
  const targetDist: number = rawDist < curDist
    ? Math.max(Math.abs(l1 - l2), rawDist)
    : softminReach(rawDist, maxReach);

  const room = Room.roomOf(rig, hingeCoord, values);
  const current: number = values[hingeCoord]!;
  // The lower radius is fixed at a rigid end or a counterturn's pivot.
  // An open distal joint can change it in the same step as the bend.
  let rigid: boolean = true;
  if (counter === null) {
    for (let link: number = frame.link; link > hingeLink; link = rig.links[link]!.parent) {
      const info = rig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset)
        if (columns[info.first + offset]! >= 0) rigid = false;
      if (!rigid) break;
    }
  }
  const [least, most] = [(room.least - current) * RAD_PER_DEG, (room.most - current) * RAD_PER_DEG];
  const posed: boolean = !freedoms[hingeUnknown]!.habit;
  if (posed && !rigid) return false;
  let appliedHingeRad: number;
  if (rigid) {
    appliedHingeRad = hingeTurn(upperVec, lowerVec, hingeAxisWorld, l1, l2, targetDist, least, most, tolerance);
    // A chain that begins at a stated posture is folded only where its range leaves it one side.
    const straight: number = posed ? hingeTurn(upperVec, lowerVec, hingeAxisWorld, l1, l2, maxReach, -Math.PI, Math.PI, 0) : 0;
    const other: number = 2 * straight - appliedHingeRad;
    if (posed && other >= least && other <= most) return false;
  } else {
    // Start a compound chain with its local change in interior angle. A turn
    // about a nearly axial joint can sweep a full circle for negligible gain.
    const cosine: number = (l1 * l1 + l2 * l2 - targetDist * targetDist) / (2 * l1 * l2);
    const interior: number = V.dot(V.scale(upperVec, -1 / l1), V.scale(lowerVec, 1 / l2));
    const delta: number = M.acos(Math.min(1, Math.max(-1, interior))) -
      M.acos(Math.min(1, Math.max(-1, cosine)));
    const slope: number = 2 * V.dot(V.add(upperVec, lowerVec), V.cross(hingeAxisWorld, lowerVec));
    // A room open at either end has no midpoint. Keep the positive tie
    // direction there, even when the pose has already turned several times.
    const forward: boolean = room.least === -Infinity || room.most === Infinity ||
      0.5 * (room.least + room.most) >= current;
    // Below a relative squared-distance slope of 1e-9, turn into available room.
    const change: number = Math.abs(slope) > 1e-9 * maxReach * maxReach
      ? (slope > 0 ? -delta : delta)
      : (forward ? Math.abs(delta) : -Math.abs(delta));
    const desired: number = Math.min(room.most, Math.max(room.least, current + change * DEG_PER_RAD));
    appliedHingeRad = (desired - current) / DEG_PER_RAD;
  }
  outStep[hingeUnknown] = appliedHingeRad;

  let movedRoot: boolean = false;
  const hingeRotation: IAutoMovieQuaternion = Q.fromAxisAngleVector(
    V.scale(hingeAxisWorld, appliedHingeRad),
  );
  const newEndVec: Vector = V.add(
    upperVec,
    Q.rotateVector(hingeRotation, lowerVec),
  );

  if (upper !== null) {
    const turn = (axis: ITurn, angle: number): number => {
      const bounds = Room.roomOf(rig, axis.coord, values);
      const current: number = values[axis.coord]!;
      const desired: number = Math.min(
        bounds.most, Math.max(bounds.least, current + angle * DEG_PER_RAD),
      );
      const step: number = (desired - current) * RAD_PER_DEG;
      outStep[axis.unknown] = step;
      return step;
    };
    const normal: Vector = upper.direction;
    const inPlane = (v: Vector): Vector => V.subtract(v, V.scale(normal, V.dot(v, normal)));
    const a: Vector = inPlane(newEndVec);
    const b: Vector = inPlane(toTarget);
    const angle: number = M.atan2(V.dot(normal, V.cross(a, b)), V.dot(a, b));
    const applied: number = turn(upper, angle);
    movedRoot = applied !== 0;
    if (counter !== null) {
      const rotation: Vector = V.add(V.scale(normal, applied), V.scale(hingeAxisWorld, appliedHingeRad));
      turn(counter, -V.dot(rotation, counter.direction));
    }
  } else if (
    upperJoint !== undefined &&
    upperJoint.motion.type === "ball" &&
    upperInfo.parent >= 0
  ) {
    const xCoord: number = upperInfo.first;
    const yCoord: number = upperInfo.first + 1;
    const twistCoord: number = upperInfo.first + 2;
    const xUnknown: number = columns[xCoord]!;
    const yUnknown: number = columns[yCoord]!;
    const twistUnknown: number = columns[twistCoord]!;
    if (
      xUnknown >= 0 &&
      yUnknown >= 0 &&
      (stretched || (freedoms[xUnknown]!.habit && freedoms[yUnknown]!.habit))
    ) {
      const lenA: number = V.length(newEndVec);
      const lenB: number = V.length(toTarget);
      // Require segment and target vectors > 1e-6 m before unit-direction normalization.
      if (lenA > 1e-6 && lenB > 1e-6) {
        const dirA: Vector = V.scale(newEndVec, 1 / lenA);
        const dirB: Vector = V.scale(toTarget, 1 / lenB);
        const dot: number = Math.min(1, Math.max(-1, V.dot(dirA, dirB)));
        const cross: Vector = V.cross(dirA, dirB);
        const crossLen: number = V.length(cross);
        let deltaWorld: IAutoMovieQuaternion = IDENTITY;
        // Dimensionless sine floor (1e-9 rad) separating general axis-angle rotation from collinear/antiparallel case.
        if (crossLen > 1e-9) {
          deltaWorld = Q.fromAxisAngleVector(
            V.scale(cross, M.atan2(crossLen, dot) / crossLen),
          );
        } else if (dot < 0) {
          const perp: Vector = V.subtract(
            hingeAxisWorld,
            V.scale(dirA, V.dot(hingeAxisWorld, dirA)),
          );
          const perpLen: number = V.length(perp);
          // Dimensionless unit-vector perpendicularity floor (1e-6) for 180-deg flip axis normalization.
          if (perpLen > 1e-6)
            deltaWorld = Q.fromAxisAngleVector(V.scale(perp, Math.PI / perpLen));
        }
        const parentRot: IAutoMovieQuaternion = frameOfLink(
          frames,
          upperInfo.parent,
        ).rotation;
        const baseRot: IAutoMovieQuaternion = Q.multiply(
          parentRot,
          upperJoint.frame.rotation,
        );
        let localRot: IAutoMovieQuaternion = Q.normalize(
          Q.multiply(
            { x: -baseRot.x, y: -baseRot.y, z: -baseRot.z, w: baseRot.w },
            Q.multiply(deltaWorld, upperWorld.rotation),
          ),
        );
        if (localRot.w < 0)
          localRot = {
            x: -localRot.x,
            y: -localRot.y,
            z: -localRot.z,
            w: -localRot.w,
          };
        const ball: IAutoMovieRigJointBall = upperJoint.motion;
        const { axis, side } = ball;
        const across: Vector = V.cross(axis, side);
        const proj: number = V.dot(
          { x: localRot.x, y: localRot.y, z: localRot.z },
          axis,
        );
        const tLen: number = Math.sqrt(proj * proj + localRot.w * localRot.w);
        // Dimensionless swing-twist quaternion normalization floor (1e-9) guarding degenerate 180-deg twist.
        let twistQuat: IAutoMovieQuaternion =
          tLen > 1e-9
            ? {
                x: (axis.x * proj) / tLen,
                y: (axis.y * proj) / tLen,
                z: (axis.z * proj) / tLen,
                w: localRot.w / tLen,
              }
            : IDENTITY;
        if (twistQuat.w < 0)
          twistQuat = {
            x: -twistQuat.x,
            y: -twistQuat.y,
            z: -twistQuat.z,
            w: -twistQuat.w,
          };
        let swingQuat: IAutoMovieQuaternion = Q.multiply(
          localRot,
          { x: -twistQuat.x, y: -twistQuat.y, z: -twistQuat.z, w: twistQuat.w },
        );
        if (swingQuat.w < 0)
          swingQuat = {
            x: -swingQuat.x,
            y: -swingQuat.y,
            z: -swingQuat.z,
            w: -swingQuat.w,
          };
        const swingPart: Vector = {
          x: swingQuat.x,
          y: swingQuat.y,
          z: swingQuat.z,
        };
        const sinHalf: number = V.length(swingPart);
        // Dimensionless half-angle sine floor (1e-9 rad) avoiding 0/0 in quaternion logarithm.
        const swingVec: Vector =
          sinHalf > 1e-9
            ? V.scale(swingPart, (2 * M.atan2(sinHalf, swingQuat.w)) / sinHalf)
            : ORIGIN;
        const roomX = Room.roomOf(rig, xCoord, values);
        const roomY = Room.roomOf(rig, yCoord, values);
        let newXDeg: number = Math.min(
          roomX.most,
          Math.max(roomX.least, V.dot(swingVec, side) * DEG_PER_RAD),
        );
        let newYDeg: number = Math.min(
          roomY.most,
          Math.max(roomY.least, V.dot(swingVec, across) * DEG_PER_RAD),
        );
        const swingBounds: Room.ISwingBounds = { x: roomX, y: roomY };
        for (let pass: number = 0; pass < 2; ++pass) {
          const at = Room.swingOf(ball, swingBounds, newXDeg, newYDeg);
          if (!(at.share > 1)) break;
          newXDeg /= at.share;
          newYDeg /= at.share;
        }
        const xStep: number = (newXDeg - values[xCoord]!) / DEG_PER_RAD;
        const yStep: number = (newYDeg - values[yCoord]!) / DEG_PER_RAD;
        outStep[xUnknown] = xStep;
        outStep[yUnknown] = yStep;
        // 1e-5 rad (~0.0006 deg) minimum angular step threshold to report a warm-start move.
        movedRoot = Math.abs(xStep) > 1e-5 || Math.abs(yStep) > 1e-5;
        if (twistUnknown >= 0 && (stretched || freedoms[twistUnknown]!.habit)) {
          const twistRad: number =
            2 *
            M.atan2(
              V.dot({ x: twistQuat.x, y: twistQuat.y, z: twistQuat.z }, axis),
              twistQuat.w,
            );
          const roomT = Room.roomOf(rig, twistCoord, values);
          const newTwistDeg: number = Math.min(
            roomT.most,
            Math.max(roomT.least, twistRad * DEG_PER_RAD),
          );
          const tStep: number = (newTwistDeg - values[twistCoord]!) / DEG_PER_RAD;
          outStep[twistUnknown] = tStep;
          // 1e-5 rad minimum twist step threshold.
          if (Math.abs(tStep) > 1e-5) movedRoot = true;
        }
      }
    }
  }
  // 1e-5 rad minimum hinge step threshold.
  return Math.abs(appliedHingeRad) > 1e-5 || movedRoot;
}
