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
  IAutoMovieResolvedRig,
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
import { SMALL } from "./SMALL";
import { hingeTurn } from "./hingeTurn";
import { holdTarget } from "./holdTarget";
import { movePose } from "./movePose";
import { softminReach } from "./softminReach";

const ORIGIN: Vector = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const DEG_PER_RAD: number = 180 / Math.PI;
const RAD_PER_DEG: number = Math.PI / 180;
/**
 * Start the search by placing a free root and folding the chains that reach from it.
 *
 * Translate toward the requested root position before measuring reach. A pin can already
 * be met but need a bend once the root moves. Only unstated freedoms may move, and beside them the
 * chains at their full length that have to get shorter and can bend to one side alone. Such a chain has
 * no other posture that the search could lose.
 *
 * A link that stays in the world is a target like a stated one. An addition states the place of a root that it moves, so
 * the chains fold below that place. The other frame of a closed loop moves along, so its chains are no targets.
 *
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): smooth reach-ceiling clamping.
 */
export function warmPose(
  problem: IPoseProblem,
  pose: IAutoMovieResolvedPose,
  measured?: IMeasuringScene,
): IAutoMovieResolvedPose | null {
  const { ground, statements, additions, joints, bodies, freedoms } = problem;
  const wishes: readonly number[] = [...statements, ...additions];
  if (bodies.length === 0 || wishes.length === 0) return null;

  let swept: IMeasuringScene | null = measured?.pose === pose ? measured : null;
  /** The pose as it stands, swept once a place is asked. */
  const standing = (): IMeasuringScene => (swept ??=
    sweepScene(ground, pose, []));
  const rootShifts: Map<number, Vector> = new Map();
  const holders: Map<number, Set<number>> = new Map();
  /** Bodies whose root an addition moves, so that its place is stated and the chains have to follow. */
  const added: Set<number> = new Set();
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

  // A declared bend can approach another branch on the same body.
  // Its two moving links must not carry the reference site. Common
  // ancestors carry both sides, so this start need not turn them.
  const bendsApart = (tip: IAutoMovieResolvedFrameFixed, other: IAutoMovieResolvedFrameFixed): boolean => {
    const index = bodyByStaging.get(tip.body);
    if (index === undefined || other.body !== tip.body) return false;
    const { rig, root } = bodies[index]!;
    if (root) return false;
    const end = rig.ends.find(({ site }) => site === tip.site)
      ?? rig.ends.find(({ site }) => rig.sites[site]!.link === tip.link);
    if (!end || end.bend < 0) return false;
    const upper = rig.links[end.bend]!.parent;
    return upper > 0 && (other.link < upper || other.link > rig.links[upper]!.last);
  };

  // Gather position targets whose reference is stationary during the fold.
  for (const number of [...wishes, ...joints.map((one) => one.number)]) {
    const asks = ground.asks.get(number);
    if (!asks) continue;
    for (const ask of asks) {
      let frame: IAutoMovieResolvedFrameFixed;
      let targetWorld: Vector;
      let attitude: IAutoMovieQuaternion | null = null;
      if (
        ask.type === "place" &&
        ask.shift &&
        ask.kept !== true &&
        ask.frame.type === "fixed"
      ) {
        if (!frameMoves(ask.frame)) continue;
        if (ask.in.type === "fixed" && frameMoves(ask.in)) continue;
        const placedIn = placeFrame(standing().placing, ask.in);
        if (!placedIn.success) continue;
        frame = ask.frame;
        targetWorld = V.add(
          placedIn.value.at.position,
          Q.rotateVector(placedIn.value.at.rotation, ask.at.position),
        );
      } else if (ask.type === "hold") {
        const aMoves: boolean = ask.a.type === "fixed" && frameMoves(ask.a);
        const bMoves: boolean = ask.b.type === "fixed" && frameMoves(ask.b);
        if (!aMoves && !bMoves) continue;
        let foldB = bMoves;
        if (aMoves && bMoves) {
          if (ask.a.type !== "fixed" || ask.b.type !== "fixed" || ask.surfaces !== null) continue;
          // Two moving chains need the same reference during a transfer.
          // Remember only positional holds on a rigid load, never a turn alone.
          if (ask.a.body !== ask.b.body && (ask.a.link === 0) !== (ask.b.link === 0) &&
              ask.directions[0] && ask.directions[1] && ask.directions[2]) {
            const load = ask.a.link === 0 ? ask.a : ask.b;
            const hand = load === ask.a ? ask.b : ask.a;
            const index = bodyByStaging.get(load.body)!;
            const own = bodies[index]!;
            if (own.root && own.rig.coordinates.length === 0 &&
                !bodies[bodyByStaging.get(hand.body)!]!.root) {
              const set = holders.get(index) ?? new Set<number>();
              set.add(hand.body);
              holders.set(index, set);
            }
          }
          const foldA = bendsApart(ask.a, ask.b);
          foldB = bendsApart(ask.b, ask.a);
          if (foldA === foldB) continue;
        }
        const moving = foldB ? ask.b : ask.a;
        const target = holdTarget(standing(), ask, foldB ? "b" : "a");
        if (moving.type !== "fixed" || target === null) continue;
        frame = moving;
        ({ position: targetWorld, rotation: attitude } = target);
      } else continue;
      const bodyPlace: number = bodyByStaging.get(frame.body)!;
      const own: IPoseProblem.IBody = bodies[bodyPlace]!;
      if (frame.link === 0 && own.root) {
        const placed = placeFrame(standing().placing, frame);
        if (placed.success && !rootShifts.has(bodyPlace)) {
          rootShifts.set(
            bodyPlace,
            V.subtract(targetWorld, placed.value.at.position),
          );
          if (additions.includes(number)) added.add(bodyPlace);
        }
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
      const end: IAutoMovieResolvedRig.IEnd | undefined = own.rig.ends[endIndex];
      const [links, bend]: readonly [readonly number[], number] = end === undefined
        ? [chainOf(own.rig, frame.link), -1]
        : [[...end.links], end.bend];
      const list: IChainTarget[] = targetsByBody.get(bodyPlace) ?? [];
      if (
        links.length > 0 &&
        !list.some((one) => one.links.at(-1) === links.at(-1))
      ) {
        list.push({
          links,
          bend,
          declared: end !== undefined,
          frame,
          world: targetWorld,
          attitude,
          tolerance: ask.tolerance.distance,
        });
        targetsByBody.set(bodyPlace, list);
      }
    }
  }
  // A rigid load has no chain of its own. Try its requested translation
  // before the two chains compete for it. The ordinary search remeasures
  // both holds and restores stronger ranks before accepting this pose.
  for (const [index, hands] of holders) {
    const shift = rootShifts.get(index);
    if (hands.size < 2 || !shift || added.has(index) ||
        problem.speeds.length > 0 || problem.masses.length > 0) continue;
    if (V.length(shift) === 0) continue;
    const { first } = bodies[index]!;
    if (freedoms[first]!.habit && freedoms[first + 1]!.habit && freedoms[first + 2]!.habit)
      targetsByBody.set(index, []);
  }
  if (targetsByBody.size === 0) return null;

  const scene: IMeasuringScene = standing();
  const step: Float64Array = new Float64Array(freedoms.length);
  let changed: boolean = false;
  /** Whether a root has gone where an addition states it. The slopes tell that too, so it counts only with a chain that folds. */
  let moved: boolean = false;

  // Step 1: Softmin multi-limb reach-ceiling root shift (carrier-tilt / reach sharing).
  for (const [bodyPlace, targets] of targetsByBody) {
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    if (!own.root) continue;
    const rootShiftHabit: boolean =
      freedoms[own.first]!.habit &&
      freedoms[own.first + 1]!.habit &&
      freedoms[own.first + 2]!.habit;
    const requested: Vector = rootShifts.get(bodyPlace) ?? ORIGIN;
    if (
      (added.has(bodyPlace) ||
      (rootShiftHabit &&
      !targets.some((
      { declared },
    ) => declared))) &&
      V.length(requested) > 0
    ) {
      [
        step[own.first],
        step[own.first + 1],
        step[own.first + 2],
      ] = [requested.x, requested.y, requested.z];
      moved = true;
      if (targets.length === 0) changed = true;
      continue;
    }
    if (!rootShiftHabit) continue;
    const swept = scene.placing.links[own.body];
    const bodyPose = pose.bodies.find((one) => one.body === own.body);
    if (!swept || !bodyPose) continue;
    let shiftX: number = 0;
    let shiftY: number = 0;
    let shiftZ: number = 0;
    let excessCount: number = 0;
    for (const { links, declared, frame, world } of targets) {
      if (!declared) continue;
      const baseLink: number = links[0]!;
      const baseFrame = frameOfLink(swept.frames, baseLink);
      const boundReach = problem.props.boundReach ??
        AutoMovieKinematicsReach.bound;
      const bound = boundReach({
        rig: own.rig,
        from: {
          link: baseLink,
          transform: { position: ORIGIN, rotation: IDENTITY },
        },
        to: { link: frame.link, transform: frame.transform },
        free: null,
        values: bodyPose.values,
      }).value;
      if (bound === null) continue;
      const maxReach: number = bound.most;
      // Ignore degenerate chains shorter than 1e-6 m (numerical floor well below any physical rig segment).
      if (!(maxReach > 1e-6 && maxReach < Infinity)) continue;
      const diff: Vector = V.subtract(
        world,
        V.add(baseFrame.position, requested),
      );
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

  const currentPose: IAutoMovieResolvedPose = changed || moved
    ? movePose(problem, pose, step)
    : pose;
  const afterRootScene = changed || moved
    ? sweepScene(ground, currentPose, [])
    : scene;

  // Step 2: Closed-form 2-link analytical IK warm-start (planar or spherical+hinge).
  const ikStep: Float64Array = new Float64Array(freedoms.length);
  let ikChanged: boolean = false;
  for (const [bodyPlace, targets] of targetsByBody) {
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    const swept = afterRootScene.placing.links[own.body];
    const bodyPose = currentPose.bodies.find((one) => one.body === own.body);
    if (!swept || !bodyPose) continue;
    for (const target of targets) {
      if (
        solveTwoLinkChain(
          own,
          freedoms,
          target,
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

const PARALLEL_DOT: number = 0.99;

interface ITurn {
  readonly coord: number;
  readonly unknown: number;
  readonly direction: Vector;
}

interface IChainTarget {
  /** Links from the first joint of the chain to its end. */
  readonly links: readonly number[];

  /** The link that bends, or -1 where nobody states it. */
  readonly bend: number;

  /** Whether the rig declares this chain. The others are folded only at their full length. */
  readonly declared: boolean;

  readonly frame: IAutoMovieResolvedFrameFixed;
  readonly world: Vector;

  /** The attitude that the frame has to have in the world, or `null` where some of it is open. */
  readonly attitude: IAutoMovieQuaternion | null;
  readonly tolerance: number;
}

/** The links between a root and a link that have a joint which moves, the first one in front. */
function chainOf(rig: IAutoMovieResolvedRig, link: number): readonly number[] {
  const links: number[] = [];
  for (let one: number = link; one > 0; one = rig.links[one]!.parent)
    if (rig.links[one]!.count > 0) links.unshift(one);
  return links;
}

/**
 * Fold a two-link chain within its hinge room and align the resulting reach to the target.
 * Classifies the chain strictly from joint axes and segment offsets (zero joint names).
 */
function solveTwoLinkChain(
  own: IPoseProblem.IBody,
  freedoms: readonly IPoseProblem.IFreedom[],
  { links, bend, declared, frame, world: targetWorld, attitude, tolerance }: IChainTarget,
  frames: Float64Array,
  values: Float64Array,
  outStep: Float64Array,
): boolean {
  const { rig, columns } = own;
  if (links.length < 2) return false;
  const hingeLink: number = bend >= 0 ? bend : links[1]!;
  if (!links.includes(hingeLink)) return false;
  const hingeInfo = rig.links[hingeLink]!;
  const upperLink: number =
    hingeInfo.parent >= 0 ? hingeInfo.parent : links[0]!;
  if (hingeLink <= upperLink || upperLink < 0) return false;

  const upperInfo = rig.links[upperLink]!;
  const upperJoint: IAutoMovieRigJoint | undefined =
    upperInfo.joint >= 0 ? rig.rig.joints![upperInfo.joint] : undefined;
  const isBallUpper: boolean =
    upperJoint !== undefined &&
    upperJoint.motion.type === "ball" &&
    upperInfo.parent >= 0;
  // A point alone leaves the bend plane free. Keep its declared direction
  // instead of choosing an axial twist from the shortest rotation to the point.
  const axesUpper: IOrthoAxes | null =
    attitude !== null && !isBallUpper && upperInfo.parent >= 0
      ? orthoAxesOf(rig, upperLink, columns, 3)
      : null;
  const isSphericalUpper: boolean = isBallUpper || axesUpper !== null;

  // Behind the bend one more joint keeps the attitude of the end. A longer chain folds in more than one way.
  if (
    links.length > 2 &&
    ((bend < 0 &&
    (declared ||
    links.length > 3)) ||
    !links.includes(upperLink))
  )
    return false;

  // With a parallel turn beyond the bend, solve to its pivot and undo the net
  // rotation there. Every point carried farther down then translates together.
  // For a 3-orthogonal-axis upper joint with a requested attitude and an orthogonal
  // distal joint directly below the bend, also solve to the distal pivot and align
  // the distal joint analytically.
  let distal: number = -1;
  let distalAxes: IOrthoAxes | null = null;
  if (!isBallUpper) {
    for (
      let link: number = frame.link;
      link > hingeLink;
      link = rig.links[link]!.parent
    )
      distal = link;
    if (axesUpper !== null) {
      if (
        distal >= 0 &&
        attitude !== null &&
        rig.links[distal]!.parent === hingeLink
      ) {
        distalAxes = orthoAxesOf(rig, distal, columns, 1);
        if (distalAxes === null) distal = -1;
      } else {
        distal = -1;
      }
    } else if (distal >= 0 && rig.links[distal]!.parent !== hingeLink) {
      return false;
    }
  }

  const upperWorld = frameOfLink(frames, upperLink);
  const hingeWorld = frameOfLink(frames, hingeLink);
  const siteWorld = frameOfLink(frames, frame.link);
  const at: Vector = V.add(
    siteWorld.position,
    Q.rotateVector(siteWorld.rotation, frame.transform.position),
  );
  if (V.distance(at, targetWorld) <= tolerance) return false;
  const sitePos: Vector = distal < 0
    ? at
    : frameOfLink(frames, distal).position;
  // A chain of a stated posture that is bent already stays on its side, and its end takes the attitude that is asked.
  // A free root takes a part of the way, so each chain alone would go too far.
  const isPosed: boolean = !own.root && [hingeLink, upperLink].every((link) => {
    const { first, count } = rig.links[link]!;
    const own: readonly number[] = Array.from(columns.subarray(first, first + count)).filter((
      unknown,
    ) => unknown >= 0);
    return own.length > 0 && own.every((unknown) => !freedoms[unknown]!.habit);
  });
  const back: IAutoMovieQuaternion =
    distal < 0 || attitude === null || (!isPosed && axesUpper === null)
      ? IDENTITY
      : Q.multiply(
          attitude,
          Q.inverse(Q.multiply(siteWorld.rotation, frame.transform.rotation)),
        );
  const wanted: Vector = distal < 0
    ? targetWorld
    : V.add(targetWorld, Q.rotateVector(back, V.subtract(sitePos, at)));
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
  const stretched: boolean = maxReach - curDist <= tolerance &&
    rawDist < curDist;
  const isBent: boolean = isPosed && !isBallUpper && !stretched && rawDist <= maxReach && rawDist >= Math.abs(l1 - l2) &&
    (distal < 0 || attitude !== null);
  if (!declared && !stretched && !isBent) return false;

  // A joint can have several intrinsic axes. Each earlier turn carries the next axis.
  const turnsOf = (link: number): readonly ITurn[] => {
    const info = rig.links[link]!;
    if (info.joint < 0) return [];
    const joint: IAutoMovieRigJoint = rig.rig.joints![info.joint]!;
    if (joint.motion.type !== "axes") return [];
    let rotation: IAutoMovieQuaternion = Q.multiply(
      frameOfLink(frames, info.parent).rotation,
      joint.frame.rotation,
    );
    const turns: ITurn[] = [];
    for (const [index, axis] of joint.motion.axes.entries()) {
      if (axis.motion !== "turn") continue;
      const coord: number = info.first + index;
      const unknown: number = columns[coord]!;
      if (unknown >= 0 && (stretched || isBent || freedoms[unknown]!.habit))
        turns.push({ coord, unknown, direction: Q.rotateVector(rotation, axis.direction) });
      rotation = Q.multiply(rotation, Q.fromAxisAngleVector(
        V.scale(axis.direction, values[coord]! * RAD_PER_DEG),
      ));
    }
    return turns;
  };
  const turnOf = (link: number, parallel: Vector | null): ITurn | null => {
    let best: ITurn | null = null;
    let leverage: number = 0;
    for (const one of turnsOf(link)) {
      const arm: number = parallel === null
        ? V.length(V.cross(one.direction, lowerVec))
        : Math.abs(V.dot(one.direction, parallel));
      if (arm > leverage && (parallel === null || arm >= PARALLEL_DOT)) {
        best = one;
        leverage = arm;
      }
    }
    return best;
  };
  const hinge: ITurn | null = turnOf(hingeLink, null);
  if (hinge === null) return false;
  const { coord: hingeCoord, unknown: hingeUnknown, direction: hingeAxisWorld } = hinge;
  const upper: ITurn | null = isSphericalUpper
    ? null
    : turnOf(upperLink, hingeAxisWorld);
  const counter: ITurn | null =
    distal < 0 || axesUpper !== null ? null : turnOf(distal, hingeAxisWorld);
  if (!isSphericalUpper && (upper === null || (distal >= 0 && counter === null)))
    return false;
  if (upper !== null) {
    const outOfPlane: number = V.dot(
      V.subtract(wanted, sitePos),
      upper.direction,
    );
    // A swing out of the plane changes no length. So a stretched chain folds as well where another turn of its
    // first joint takes the end there within a radian, and that turn is left to the search.
    if (
      Math.abs(outOfPlane) > tolerance &&
      !(stretched && turnsOf(upperLink).some(({ direction }) =>
        Math.abs(V.dot(V.cross(direction, V.subtract(sitePos, upperWorld.position)), upper.direction)) >= Math.abs(outOfPlane)))
    )
      return false;
    // Away from extension the bend already has leverage. Let the ranked solve
    // choose the distal attitude instead of imposing a translation on the chain.
    if (counter !== null && !stretched && !isBent) return false;
  }
  // A turn of the end out of the plane of the chain is none of its three turns.
  const spin: number = 2 *
    M.atan2((back.w < 0 ? -1 : 1) * V.dot(back, hingeAxisWorld), Math.abs(back.w));
  if (!isSphericalUpper && V.length(V.cross(back, hingeAxisWorld)) > 1 - PARALLEL_DOT)
    return false;
  // Keep an interior request exact, especially when another rank already pins the end.
  const targetDist: number = isBent
    ? rawDist
    : rawDist < curDist
      ? Math.max(Math.abs(l1 - l2), rawDist)
      : softminReach(rawDist, maxReach);

  const room = Room.roomOf(rig, hingeCoord, values);
  const current: number = values[hingeCoord]!;
  // The lower radius is fixed at a rigid end or a counterturn's pivot.
  // An open distal joint can change it in the same step as the bend.
  let rigid: boolean = true;
  if (counter === null && distalAxes === null) {
    for (
      let link: number = frame.link;
      link > hingeLink;
      link = rig.links[link]!.parent
    ) {
      const info = rig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset)
        if (columns[info.first + offset]! >= 0) rigid = false;
      if (!rigid) break;
    }
  }
  const [least, most] = [
    (room.least - current) * RAD_PER_DEG,
    (room.most - current) * RAD_PER_DEG,
  ];
  const posed: boolean = !freedoms[hingeUnknown]!.habit;
  if (posed && !rigid) return false;
  let appliedHingeRad: number;
  if (rigid) {
    appliedHingeRad =
      hingeTurn(upperVec, lowerVec, hingeAxisWorld, l1, l2, targetDist, least, most, tolerance, isBent);
    // A chain that begins at a stated posture is folded only where its range or its own bend leaves it one side.
    if (posed && !isBent) {
      const straight: number = hingeTurn(
        upperVec,
        lowerVec,
        hingeAxisWorld,
        l1,
        l2,
        maxReach,
        -Math.PI,
        Math.PI,
        0,
      );
      // Within the tolerance of its full length a chain can be bent by several degrees, and that tells its side too.
      const kept: number = Math.abs(straight) > SMALL
        ? hingeTurn(upperVec, lowerVec, hingeAxisWorld, l1, l2, targetDist, least, most, tolerance, true)
        : 0;
      const other: number = 2 * straight - appliedHingeRad;
      if (kept !== 0) appliedHingeRad = kept;
      else if (other >= least && other <= most) return false;
    }
  } else {
    // Start a compound chain with its local change in interior angle. A turn
    // about a nearly axial joint can sweep a full circle for negligible gain.
    const cosine: number = (l1 * l1 + l2 * l2 -
      targetDist * targetDist) /
      (2 *
      l1 *
      l2);
    const interior: number = V.dot(
      V.scale(upperVec, -1 / l1),
      V.scale(lowerVec, 1 / l2),
    );
    const delta: number = M.acos(Math.min(1, Math.max(-1, interior))) -
      M.acos(Math.min(1, Math.max(-1, cosine)));
    const slope: number = 2 *
      V.dot(V.add(upperVec, lowerVec), V.cross(hingeAxisWorld, lowerVec));
    // A room open at either end has no midpoint. Keep the positive tie
    // direction there, even when the pose has already turned several times.
    const forward: boolean = room.least === -Infinity || room.most === Infinity ||
      0.5 * (room.least + room.most) >= current;
    // Below a relative squared-distance slope of 1e-9, turn into available room.
    const change: number = Math.abs(slope) > 1e-9 * maxReach * maxReach
      ? slope > 0
        ? -delta
        : delta
      : forward
        ? Math.abs(delta)
        : -Math.abs(delta);
    const desired: number = Math.min(
      room.most,
      Math.max(room.least, current + change * DEG_PER_RAD),
    );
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
        bounds.most,
        Math.max(bounds.least, current + angle * DEG_PER_RAD),
      );
      const step: number = (desired - current) * RAD_PER_DEG;
      outStep[axis.unknown] = step;
      return step;
    };
    const normal: Vector = upper.direction;
    const inPlane = (v: Vector): Vector => V.subtract(
      v,
      V.scale(normal, V.dot(v, normal)),
    );
    const a: Vector = inPlane(newEndVec);
    const b: Vector = inPlane(toTarget);
    const angle: number = M.atan2(V.dot(normal, V.cross(a, b)), V.dot(a, b));
    const applied: number = turn(upper, angle);
    movedRoot = applied !== 0;
    if (counter !== null) {
      const rotation: Vector = V.add(
        V.scale(normal, applied),
        V.scale(hingeAxisWorld, appliedHingeRad - spin),
      );
      turn(counter, -V.dot(rotation, counter.direction));
    }
  } else if (
    axesUpper !== null &&
    upperJoint !== undefined &&
    upperInfo.parent >= 0
  ) {
    const canMoveUpper: boolean = axesUpper.unknowns.every(
      (u) => stretched || isBent || freedoms[u]!.habit,
    );
    if (canMoveUpper) {
      let deltaWorld: IAutoMovieQuaternion | null = alignRotation(
        newEndVec,
        toTarget,
        hingeAxisWorld,
      );
      if (deltaWorld !== null) {
        const parentRot: IAutoMovieQuaternion = frameOfLink(
          frames,
          upperInfo.parent,
        ).rotation;
        const baseRot: IAutoMovieQuaternion = Q.multiply(
          parentRot,
          upperJoint.frame.rotation,
        );
        // When a 2-axis distal joint has a full attitude target, its missing 3rd axis
        // is controlled by twisting the 3-DOF upper joint around the upper-to-distal line.
        // Solve the exact pole twist psi so distal axis 0 is perpendicular to wanted axis 1.
        if (
          distalAxes !== null &&
          distalAxes.coords.length === 2 &&
          distal >= 0 &&
          attitude !== null &&
          rawDist > 1e-6
        ) {
          const distalJoint: IAutoMovieRigJoint =
            rig.rig.joints![rig.links[distal]!.joint]!;
          const upperInv0: IAutoMovieQuaternion = Q.inverse(upperWorld.rotation);
          const hingeRel0: IAutoMovieQuaternion = Q.multiply(
            upperInv0,
            hingeWorld.rotation,
          );
          const hingeAxisInUpper0: Vector = Q.rotateVector(
            upperInv0,
            hingeAxisWorld,
          );
          const upperRot0: IAutoMovieQuaternion = Q.normalize(
            Q.multiply(deltaWorld, upperWorld.rotation),
          );
          const hingeRot0: IAutoMovieQuaternion = Q.normalize(
            Q.multiply(
              upperRot0,
              Q.multiply(
                Q.fromAxisAngleVector(V.scale(hingeAxisInUpper0, appliedHingeRad)),
                hingeRel0,
              ),
            ),
          );
          const distalWorld0 = frameOfLink(frames, distal);
          const siteInDistal0: IAutoMovieQuaternion = Q.multiply(
            Q.inverse(distalWorld0.rotation),
            Q.multiply(siteWorld.rotation, frame.transform.rotation),
          );
          const wantedDistal0: IAutoMovieQuaternion = Q.multiply(
            attitude,
            Q.inverse(siteInDistal0),
          );
          const aWorld: Vector = Q.rotateVector(
            Q.multiply(hingeRot0, distalJoint.frame.rotation),
            distalAxes.basis[0],
          );
          const bWorld: Vector = Q.rotateVector(
            wantedDistal0,
            distalAxes.basis[1],
          );
          const poleAxis: Vector = V.scale(toTarget, 1 / rawDist);
          const aPar: Vector = V.scale(poleAxis, V.dot(poleAxis, aWorld));
          const aPerp: Vector = V.subtract(aWorld, aPar);
          const cTerm: number = V.dot(aPar, bWorld);
          const aTerm: number = V.dot(aPerp, bWorld);
          const bTerm: number = V.dot(V.cross(poleAxis, aPerp), bWorld);
          const radius: number = M.hypot(aTerm, bTerm);
          if (radius > 1e-9) {
            const phi: number = M.atan2(bTerm, aTerm);
            const delta: number = M.acos(
              Math.min(1, Math.max(-1, -cTerm / radius)),
            );
            const wrapRad = (r: number): number =>
              ((((r + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
            const psi1: number = wrapRad(phi + delta);
            const psi2: number = wrapRad(phi - delta);
            const psi: number = Math.abs(psi1) <= Math.abs(psi2) ? psi1 : psi2;
            deltaWorld = Q.normalize(
              Q.multiply(
                Q.fromAxisAngleVector(V.scale(poleAxis, psi)),
                deltaWorld,
              ),
            );
          }
        }
        const localRot: IAutoMovieQuaternion = Q.normalize(
          Q.multiply(
            Q.inverse(baseRot),
            Q.multiply(deltaWorld, upperWorld.rotation),
          ),
        );
        const solvedDeg: readonly number[] = decomposeOrthoAxes(
          rig,
          axesUpper,
          localRot,
          values,
        );
        for (let k: number = 0; k < axesUpper.coords.length; ++k) {
          const coord: number = axesUpper.coords[k]!;
          const unknown: number = axesUpper.unknowns[k]!;
          const deltaRad: number = (solvedDeg[k]! - values[coord]!) * RAD_PER_DEG;
          outStep[unknown] = deltaRad;
          if (Math.abs(deltaRad) > 1e-5) movedRoot = true;
        }
        if (
          distalAxes !== null &&
          distal >= 0 &&
          attitude !== null &&
          distalAxes.unknowns.every(
            (u) => stretched || isBent || freedoms[u]!.habit,
          )
        ) {
          const distalJoint: IAutoMovieRigJoint =
            rig.rig.joints![rig.links[distal]!.joint]!;
          let newUpperRot: IAutoMovieQuaternion = baseRot;
          for (let k: number = 0; k < axesUpper.axes.length; ++k) {
            newUpperRot = Q.multiply(
              newUpperRot,
              Q.fromAxisAngleVector(
                V.scale(axesUpper.axes[k]!, solvedDeg[k]! * RAD_PER_DEG),
              ),
            );
          }
          newUpperRot = Q.normalize(newUpperRot);
          const upperInv: IAutoMovieQuaternion = Q.inverse(upperWorld.rotation);
          const hingeRel: IAutoMovieQuaternion = Q.multiply(
            upperInv,
            hingeWorld.rotation,
          );
          const hingeAxisInUpper: Vector = Q.rotateVector(
            upperInv,
            hingeAxisWorld,
          );
          const newHingeRot: IAutoMovieQuaternion = Q.normalize(
            Q.multiply(
              newUpperRot,
              Q.multiply(
                Q.fromAxisAngleVector(V.scale(hingeAxisInUpper, appliedHingeRad)),
                hingeRel,
              ),
            ),
          );
          const distalWorld = frameOfLink(frames, distal);
          const siteInDistal: IAutoMovieQuaternion = Q.multiply(
            Q.inverse(distalWorld.rotation),
            Q.multiply(siteWorld.rotation, frame.transform.rotation),
          );
          const wantedDistalWorld: IAutoMovieQuaternion = Q.multiply(
            attitude,
            Q.inverse(siteInDistal),
          );
          const distalBaseRot: IAutoMovieQuaternion = Q.multiply(
            newHingeRot,
            distalJoint.frame.rotation,
          );
          const distalLocalRot: IAutoMovieQuaternion = Q.normalize(
            Q.multiply(Q.inverse(distalBaseRot), wantedDistalWorld),
          );
          const distalDeg: readonly number[] = decomposeOrthoAxes(
            rig,
            distalAxes,
            distalLocalRot,
            values,
          );
          for (let k: number = 0; k < distalAxes.coords.length; ++k) {
            const coord: number = distalAxes.coords[k]!;
            const unknown: number = distalAxes.unknowns[k]!;
            const deltaRad: number = (distalDeg[k]! - values[coord]!) * RAD_PER_DEG;
            outStep[unknown] = deltaRad;
            if (Math.abs(deltaRad) > 1e-5) movedRoot = true;
          }
        }
      }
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
            deltaWorld =
              Q.fromAxisAngleVector(V.scale(perp, Math.PI / perpLen));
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
        let swingQuat: IAutoMovieQuaternion = Q.multiply(localRot, {
          x: -twistQuat.x,
          y: -twistQuat.y,
          z: -twistQuat.z,
          w: twistQuat.w,
        });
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
          const tStep: number = (newTwistDeg -
            values[twistCoord]!) /
            DEG_PER_RAD;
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

interface IOrthoAxes {
  readonly coords: readonly number[];
  readonly unknowns: readonly number[];
  readonly axes: readonly Vector[];
  readonly basis: readonly [Vector, Vector, Vector];
  readonly sign: 1 | -1;
}

/**
 * Detect a joint whose motion is 1..3 mutually orthogonal pure turn axes, all
 * belonging to this pose solve's unknowns, with at least `minAxes` axes.
 */
function orthoAxesOf(
  rig: IAutoMovieResolvedRig,
  link: number,
  columns: Int32Array,
  minAxes: number,
): IOrthoAxes | null {
  const info = rig.links[link]!;
  if (info.joint < 0) return null;
  const joint: IAutoMovieRigJoint = rig.rig.joints![info.joint]!;
  if (joint.motion.type !== "axes") return null;
  const { axes } = joint.motion;
  if (axes.length < minAxes || axes.length > 3) return null;
  const coords: number[] = [];
  const unknowns: number[] = [];
  const dirs: Vector[] = [];
  for (let k: number = 0; k < axes.length; ++k) {
    const axis = axes[k]!;
    if (axis.motion !== "turn") return null;
    const coord: number = info.first + k;
    const unknown: number = columns[coord]!;
    if (unknown < 0) return null;
    const len: number = V.length(axis.direction);
    if (len < 0.999 || len > 1.001) return null;
    coords.push(coord);
    unknowns.push(unknown);
    dirs.push(V.scale(axis.direction, 1 / len));
  }
  for (let i: number = 0; i < dirs.length; ++i)
    for (let j: number = i + 1; j < dirs.length; ++j)
      if (Math.abs(V.dot(dirs[i]!, dirs[j]!)) > 1e-4) return null;

  let b0: Vector;
  let b1: Vector;
  let b2: Vector;
  let sign: 1 | -1 = 1;
  if (dirs.length === 3) {
    b0 = dirs[0]!;
    b1 = dirs[1]!;
    b2 = dirs[2]!;
    const det: number = V.dot(b0, V.cross(b1, b2));
    if (Math.abs(det) < 0.999) return null;
    sign = det >= 0 ? 1 : -1;
  } else if (dirs.length === 2) {
    b0 = dirs[0]!;
    b1 = dirs[1]!;
    b2 = V.cross(b0, b1);
    sign = 1;
  } else {
    b0 = dirs[0]!;
    const ref: Vector = Math.abs(b0.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
    const cross1: Vector = V.cross(b0, ref);
    b1 = V.scale(cross1, 1 / V.length(cross1));
    b2 = V.cross(b0, b1);
    sign = 1;
  }
  return { coords, unknowns, axes: dirs, basis: [b0, b1, b2], sign };
}

/** Minimum-angle world rotation taking `from` direction to `to` direction. */
function alignRotation(
  from: Vector,
  to: Vector,
  fallbackAxis: Vector,
): IAutoMovieQuaternion | null {
  const lenA: number = V.length(from);
  const lenB: number = V.length(to);
  if (lenA <= 1e-6 || lenB <= 1e-6) return null;
  const dirA: Vector = V.scale(from, 1 / lenA);
  const dirB: Vector = V.scale(to, 1 / lenB);
  const dot: number = Math.min(1, Math.max(-1, V.dot(dirA, dirB)));
  const cross: Vector = V.cross(dirA, dirB);
  const crossLen: number = V.length(cross);
  if (crossLen > 1e-9) {
    return Q.fromAxisAngleVector(
      V.scale(cross, M.atan2(crossLen, dot) / crossLen),
    );
  }
  if (dot < 0) {
    const perp: Vector = V.subtract(
      fallbackAxis,
      V.scale(dirA, V.dot(fallbackAxis, dirA)),
    );
    const perpLen: number = V.length(perp);
    if (perpLen > 1e-6)
      return Q.fromAxisAngleVector(V.scale(perp, Math.PI / perpLen));
  }
  return IDENTITY;
}

/**
 * Decompose an intrinsic local rotation onto 1..3 mutually orthogonal turn axes
 * (`R = R(e0, t0) R(e1, t1) R(e2, t2)`), clamping each coordinate into its room
 * and choosing the branch nearest the current joint values.
 */
function decomposeOrthoAxes(
  rig: IAutoMovieResolvedRig,
  joint: IOrthoAxes,
  localRot: IAutoMovieQuaternion,
  values: Float64Array,
): readonly number[] {
  const { coords, basis, sign } = joint;
  const [e0, e1, e2] = basis;
  const clampNearest = (coord: number, rad: number): number => {
    const room = Room.roomOf(rig, coord, values);
    const cur: number = values[coord]!;
    let deg: number = rad * DEG_PER_RAD;
    deg = cur + ((((deg - cur) % 360) + 540) % 360) - 180;
    return Math.min(room.most, Math.max(room.least, deg));
  };
  if (coords.length === 1) {
    const proj: number = V.dot({ x: localRot.x, y: localRot.y, z: localRot.z }, e0);
    const rad: number = 2 * M.atan2((localRot.w < 0 ? -1 : 1) * proj, Math.abs(localRot.w));
    return [clampNearest(coords[0]!, rad)];
  }
  const w0: Vector = Q.rotateVector(localRot, e0);
  const w1: Vector = Q.rotateVector(localRot, e1);
  const w2: Vector = Q.rotateVector(localRot, e2);
  const s1: number = Math.min(1, Math.max(-1, sign * V.dot(e0, w2)));
  const t1: number = M.asin(s1);
  const cos1: number = Math.sqrt(Math.max(0, 1 - s1 * s1));
  const candidates: readonly (readonly [number, number, number])[] =
    cos1 > 1e-6
      ? (() => {
          const a0: number = M.atan2(-sign * V.dot(e1, w2), V.dot(e2, w2));
          const a2: number = M.atan2(-sign * V.dot(e0, w1), V.dot(e0, w0));
          return [
            [a0, t1, a2],
            [a0 + Math.PI, Math.PI - t1, a2 + Math.PI],
          ];
        })()
      : (() => {
          const keep2: number =
            coords.length === 3 ? values[coords[2]!]! * RAD_PER_DEG : 0;
          const rest: IAutoMovieQuaternion = Q.multiply(
            localRot,
            Q.inverse(
              Q.multiply(
                Q.fromAxisAngleVector(V.scale(e1, t1)),
                Q.fromAxisAngleVector(V.scale(e2, keep2)),
              ),
            ),
          );
          const proj: number = V.dot({ x: rest.x, y: rest.y, z: rest.z }, e0);
          const a0: number = 2 * M.atan2((rest.w < 0 ? -1 : 1) * proj, Math.abs(rest.w));
          return [[a0, t1, keep2]];
        })();
  let best: readonly number[] = [];
  let bestCost: number = Infinity;
  for (const branch of candidates) {
    const degs: number[] = [];
    let cost: number = 0;
    for (let k: number = 0; k < coords.length; ++k) {
      const coord: number = coords[k]!;
      const clamped: number = clampNearest(coord, branch[k]!);
      degs.push(clamped);
      const diff: number = clamped - values[coord]!;
      cost += diff * diff;
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = degs;
    }
  }
  return best;
}
