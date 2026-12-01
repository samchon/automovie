import type {
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieJointLimitClinical,
  IAutoMovieJointLimitRotation,
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionChainAlong } from "./IAutoMovieEngineMotionChainAlong";
import type { IAutoMovieEngineMotionChainCrack } from "./IAutoMovieEngineMotionChainCrack";
import type { IAutoMovieEngineMotionChainWave } from "./IAutoMovieEngineMotionChainWave";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRigidTransform } from "../math/AutoMovieEngineRigidTransform";

/**
 * Solves an articulated chain of any rig against a goal: aiming it, so an axis
 * fixed in its tip points at a world target (a head at a sound, a crane's jib
 * at a load, a turret at a mark), or reaching with it, so a point fixed in its
 * tip arrives at a world target (a foot on a step, a forehead on a partner's, a
 * hook on a load).
 *
 * Every solve starts from the given articulations, holds every link within its
 * limit at every step, carries no state between calls and runs a fixed budget
 * in a fixed link order, so the same inputs give the same rotations. No solve
 * stretches a link, moves the root or lays a chain straight toward a target it
 * cannot reach: what the limits or the chain's length leave is returned as a
 * residual, for the caller to accept or refuse.
 */
export namespace AutoMovieEngineMotionChain {
  /** The default pass budget of an aim. */
  export const AIM_ITERATIONS: number = 32;

  /** The default residual of an aim, degrees, below which its passes stop. */
  export const AIM_TOLERANCE: number = 1e-3;

  /**
   * The budget of an aim read at every sample, such as a gaze on a moving
   * target or a trunk kept clear while the body moves: four passes, stopping
   * once the residual is under the film's angular refinement
   * (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`, half a degree). Godot's
   * per-frame iterative IK runs the same budget, four iterations from the
   * animated pose (Godot 7c97c297793ce4711679491d34693a5719a79ebe,
   * `doc/classes/IterateIK3D.xml`, lines 173-180). Keep the default budget
   * for a fit at a key.
   */
  export const AIM_READ: IAutoMovieMotionChain.ISolver = {
    iterations: 4,
    tolerance: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
  };

  /**
   * The residual of a two-link or one-link reach, metres, at or below which an
   * asked attitude is kept: a tenth of a millimetre, far under any contact a
   * caller tests.
   */
  export const REACH_TOLERANCE: number = 1e-4;

  /**
   * Turns a chain so an axis fixed in its tip points at a world target.
   *
   * The aim is a cyclic, share-weighted solve after Godot's `AimModifier3D` and
   * Unity Animation Rigging's Multi-Aim, without their frame-to-frame
   * interpolation. Each pass shares the turn between the aimed axis and the
   * target's direction over the links in proportion to each link's swing reach
   * (a cone's half angle, a swing-twist region's reach, the swing at a clinical
   * box's corner, a half turn for a free link), applies each share about the
   * turn's world axis at the link's own origin and projects the link onto its
   * limit: clinical boxes on the link's axes with any combined swing cap, or
   * the swing-twist decomposition about its twist axis (Dobrowolski 2015)
   * within a cone or swing-twist region. A clinical constraint's
   * flexion-coupled abduction ceiling (`abductionFlexed`) and its own
   * swing-twist region (`swingTwist`) are not read; a chain that needs them
   * states the limit as a swing-twist variant. Shares by reach saturate no link
   * before the turn exceeds the links' summed reach; a link its limit stops
   * short of its share leaves the rest as residual for the next pass. When the
   * aimed axis points straight away from the target, the turn is made about
   * `up`, its part across the aimed axis, so its side is declared. The passes
   * stop at the budget or once the residual is under its tolerance.
   *
   * Use it when an axis must point along a direction: eyes, a head and spine at
   * a sound, a lamp, a jib, a muzzle held in a hand through `offset`. To bring
   * a tip's point onto a goal point, use `reach`. It reads no seed and no
   * clock: the same props give the same rotations. A residual above zero is not
   * an error; it reports how far the limits stopped the chain short.
   *
   * @param props The chain, its articulations, its parent's frame, the aimed
   *   axis and its frame, the target, the antiparallel axis and the budget.
   * @returns Each link's articulation within its limit, and the residual angle,
   *   degrees.
   * @throws {RangeError} When the chain is empty or its articulations are not
   *   one per link (fix: give one base articulation per link, root to tip);
   *   when the budget is not a whole number of passes from 1 or its tolerance
   *   is negative (fix: give at least one pass and a tolerance from 0); when
   *   the target lies at the aimed axis's origin (fix: aim at a point away from
   *   the axis's origin); or when an antiparallel turn's `up` lies along the
   *   aimed axis (fix: give an `up` across the aimed axis).
   */
  export function aim(
    props: IAutoMovieMotionChain.IAim,
  ): IAutoMovieMotionChain.IAimResult {
    admitChain(props.chain, props.base);
    const solver: IAutoMovieMotionChain.ISolver = props.solver ?? {
      iterations: AIM_ITERATIONS,
      tolerance: AIM_TOLERANCE,
    };
    admitBudget(solver);
    const reaches: number[] = props.chain.map(reachOf);
    const total: number = reaches.reduce(
      (sum: number, reach: number): number => sum + reach,
      0,
    );
    const shares: number[] = reaches.map((reach: number): number =>
      total > 0 ? reach / total : 1 / reaches.length,
    );
    // Start inside every limit, so the passes only ever move between
    // admitted rotations.
    const rotations: IAutoMovieQuaternion[] = held(props.chain, props.base);
    // The turn still needed after a pass is the next pass's turn, read once.
    let needed: ITurn = turn(props, rotations);
    for (
      let pass: number = 0;
      pass < solver.iterations && needed.degrees > solver.tolerance;
      ++pass
    ) {
      // Each link turns by its share about the world axis at its own origin;
      // its parent's frame is read after the links above it have turned.
      let frame: IAutoMovieRigidTransform = props.parent;
      for (let i: number = 0; i < props.chain.length; ++i) {
        const link: IAutoMovieMotionChain.ILink = props.chain[i]!;
        rotations[i] = spun(
          frame,
          link,
          rotations[i]!,
          AutoMovieEngineQuaternion.fromAxisAngle(
            needed.axis,
            needed.degrees * shares[i]!,
          ),
        );
        frame = child(frame, link, rotations[i]!);
      }
      needed = turn(props, rotations);
    }
    return { rotations, residual: needed.degrees };
  }

  /**
   * Turns a chain so a point fixed in its tip arrives at a world target, and
   * its tip takes an asked attitude when the point still arrives with it.
   *
   * `twoBone` is the closed form by the law of cosines (as Unity's
   * `SolveTwoBoneIK` and Godot's `TwoBoneIK3D` construct it): the middle joint
   * is placed where both links' lengths meet, in the plane through the root
   * joint, the target and the pole (or the side the posture so far bends to),
   * each link is turned onto its placed segment by the least rotation, and each
   * is projected onto its limit. When the second link is a hinge (a clinical
   * limit with flexion only), the first link is also rolled about its own
   * segment so the hinge's axis stands normal to the bend plane, trying both
   * normals and keeping the one that reaches nearer, so a knee or an elbow
   * bends about its own axis and within its range. `fabrik` alternates a
   * backward pass that lays the segments from the target toward the root, each
   * within the next link's swing reach of the segment after it, with a forward
   * pass that turns each link, root to tip, toward the laid points and projects
   * it onto its exact limit (Aristidou and Lasenby 2011, with the per-step
   * bound of Godot's `FABRIK3D` and its cone limitation, here for every limit
   * variant and its twist); a pole starts its first backward pass on the pole's
   * side. `ccd` turns each link, tip to root, so the point lies on the line
   * from the link's origin to the target, and projects it (Godot's `CCDIK3D`).
   * Both iterative solvers stop at the budget or once the residual is under its
   * tolerance. A chain lying straight along the line to a nearer target has no
   * plane to bend in: `fabrik` bends it toward a pole when one is given, and
   * otherwise either solver leaves it, with its residual. For a target the
   * limits cannot meet, `ccd` drives each link to its limit toward the target,
   * while `fabrik` returns where its passes settle, which can miss by more than
   * the limits require; a caller that reports how far short a chain falls reads
   * it from `ccd`.
   *
   * A target farther from the root joint than the chain's summed segment
   * lengths, or for `twoBone` nearer than the folded chain reaches, is not
   * reached for: the posture so far is returned, held within its limits, with
   * its residual, and `twoBone` reports the reachable `span` for the caller's
   * refusal. With `rotation`, the chain short of the tip first brings the tip's
   * origin to where the asked attitude puts it, and the tip takes that attitude
   * within its limit; when the point then misses by more than the tolerance
   * (`REACH_TOLERANCE` for the closed forms), the point is solved alone and the
   * result reports the attitude's miss as `turn`.
   *
   * Use it when a point must arrive somewhere: a foot on a step, a forehead, a
   * crown or a chin on a partner, a hook on a load. To point an axis, use
   * `aim`. Choose `twoBone` for a two-link limb, `fabrik` for a chain that
   * bends along its length (a spine, a neck, a tail, a three-link leg) and
   * `ccd` for a chain of hinges. FABRIK spreads the motion over the links by
   * geometry, not by each link's range: a spine that must share a lean by range
   * shares is the trunk owner's. It reads no seed and no clock: the same props
   * give the same rotations.
   *
   * @param props The chain, its articulations, its parent's frame, the point,
   *   the target, the attitude, the pole and the solver.
   * @returns Each link's articulation within its limit, the residual in metres,
   *   the attitude's miss in degrees when one was asked, and the reachable span
   *   for `twoBone`.
   * @throws {RangeError} When the chain is empty or its articulations are not
   *   one per link (fix: give one base articulation per link, root to tip);
   *   when `twoBone` is given a chain of other than two links (fix: give two
   *   links, or use `fabrik` or `ccd`); when an iterative budget is not a whole
   *   number of passes from 1 or its tolerance is negative (fix: give at least
   *   one pass and a tolerance from 0); when a `twoBone` link has no length
   *   (fix: give each link a segment, the second ending at the point); or when
   *   `twoBone` cannot name its bend plane, because the pole lies on the line
   *   from the root joint to the target or, with no pole, the chain is straight
   *   along it (fix: give a pole off that line).
   */
  export function reach(
    props: IAutoMovieMotionChain.IReach,
  ): IAutoMovieMotionChain.IReachResult {
    admitChain(props.chain, props.base);
    if (props.solver.type === "twoBone") {
      if (props.chain.length !== 2)
        throw new RangeError(
          `A two-bone reach needs exactly two links, not ${props.chain.length}`,
        );
    } else admitBudget(props.solver);
    const reacher: IReacher = {
      chain: props.chain,
      parent: props.parent,
      point: props.point,
      target: props.target,
      pole: props.pole,
      solver: props.solver,
    };
    const start: IAutoMovieQuaternion[] = held(props.chain, props.base);
    if (props.rotation === undefined) return solve(reacher, start);
    const tolerance: number =
      props.solver.type === "twoBone"
        ? REACH_TOLERANCE
        : props.solver.tolerance;
    const kept: IAutoMovieMotionChain.IReachResult = attitude(
      reacher,
      start,
      props.rotation,
    );
    if (kept.residual <= tolerance) return kept;
    const free: IAutoMovieMotionChain.IReachResult = solve(reacher, start);
    return {
      ...free,
      turn: turnOff(reacher, free.rotations, props.rotation),
    };
  }

  /**
   * Lays rigid links along a path so a body, a train or a line of people
   * follows its head.
   *
   * Both ends of every link lie on the path. Use it for a snake, a tail, a
   * dragon, rail cars or cable cars. For a wave in place use `wave`, and for a
   * tail that lags use `AutoMovieEngineMotionSecondary`.
   *
   * Skill and seed change nothing here.
   *
   * Follows Godot 7c97c29, `scene/3d/spline_ik_3d.cpp`, MIT.
   *
   * @param props The links, the path, the head's distance and the twist.
   * @returns The laid chain, or a refusal: `links` (axis `links`) for none:
   *   give one; `length` (axis `links[i].length`) not positive: give one that
   *   is; `closed` (axis `path`) for a chain longer than its closed path:
   *   lengthen the path or shorten the chain.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function alongCurve(
    props: IAutoMovieEngineMotionChainAlong.IProps,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieEngineMotionChainAlong.ILaid>
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainAlong.RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionChain.alongCurve", [props]);
  }

  /**
   * Drives a travelling wave along a chain: a swimming fish, an undulating
   * snake or a crawling worm.
   *
   * The wave moves at `wavelength` times `frequency` along the chain. Place the
   * chain in the world by its own root. To follow a course use `alongCurve`
   * too, and for a passive tail use `AutoMovieEngineMotionSecondary`.
   *
   * Skill and seed change nothing here.
   *
   * Follows Sfakiotakis, Lane and Davies 1999, IEEE J. Oceanic Eng. 24:237, and
   * Hirose 1993, Biologically Inspired Robots, the serpenoid curve.
   *
   * @param wave The wave.
   * @returns The wave by time, or a refusal: `links` (axis `links`) for none or
   *   a length not positive: fix it; `wavelength` (axis `wavelength`) not
   *   positive: give one that is; `amplitude` (axis `amplitude`, `winding` or
   *   `strain`) that folds a link onto its neighbour: use one in `feasible`;
   *   `plane` (axis `plane`) along the chain: give one across it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function wave(
    wave: IAutoMovieEngineMotionChainWave,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieEngineMotionChainWave.IPrepared>
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainWave.RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionChain.wave", [wave]);
  }

  /**
   * Runs a loop out along a tapered cord until its tip cracks, as a whip does.
   *
   * The loop keeps its energy as the cord thins, so it speeds up toward the
   * tip. Use it for a whip, a flicked rope or a snapped towel. For a cord that
   * hangs or drapes use `AutoMovieEngineSoftBody`.
   *
   * Skill and seed change nothing here.
   *
   * Follows Goriely and McMillen 2002, "Shape of a cracking whip", Phys. Rev.
   * Lett. 88:244301. No open source gives the closed form: PyElastica 2626d91,
   * MIT, simulates the same rod.
   *
   * @param props The cord and its release.
   * @returns The cord by time, or a refusal: `length` (axis `length`) not
   *   positive: give one that is; `taper` (axis `taper`) outside (0, 1]: bring
   *   it in; `radius` (axis `radius`) over half the cord: shrink it;
   *   `direction` (axis `side`) along `direction`: give one across it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function crack(
    props: IAutoMovieEngineMotionChainCrack.IProps,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieEngineMotionChainCrack.IPrepared>
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainCrack.RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionChain.crack", [props]);
  }
}

/*
 * The turn that would bring the aimed axis onto the target's direction: its
 * world axis and its angle, degrees.
 */
interface ITurn {
  axis: IAutoMovieVector3;
  degrees: number;
}

/*
 * The angles of a clinical joint, degrees.
 */
interface IClinicalAngles {
  flexion: number;
  abduction: number;
  twist: number;
}

/*
 * A reach's chain, goal and solver, as each solver reads them.
 */
interface IReacher {
  chain: readonly IAutoMovieMotionChain.ILink[];
  parent: IAutoMovieRigidTransform;
  point: IAutoMovieVector3;
  target: IAutoMovieVector3;
  pole: IAutoMovieVector3 | undefined;
  solver: IAutoMovieMotionChain.IMethod;
}

/*
 * How many halvings a combined swing cap's scale is found to: below a double's
 * resolution of the angles it scales.
 */
const HALVINGS: number = 40;

/*
 * The sine of the angle between two unit directions at or below which they
 * read as parallel or antiparallel, so their cross product names no axis:
 * rounding, not a tolerance, so the least turn any solver takes stays exact.
 */
const ALIGNED: number = 1e-12;

/*
 * A length below which a segment or a direction reads as none, metres: a
 * picometre, far under any rig's link.
 */
const NONE: number = 1e-12;

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * Refuse an empty chain or articulations not one per link.
 */
function admitChain(
  chain: readonly IAutoMovieMotionChain.ILink[],
  base: readonly IAutoMovieQuaternion[],
): void {
  if (chain.length === 0 || base.length !== chain.length)
    throw new RangeError(
      "A chain solve needs at least one link and one articulation per link",
    );
}

/*
 * Refuse a budget that is not a whole number of passes from 1, or a negative
 * or non-finite tolerance.
 */
function admitBudget(solver: IAutoMovieMotionChain.ISolver): void {
  if (!Number.isInteger(solver.iterations) || solver.iterations < 1)
    throw new RangeError(
      `A chain solve's budget must be a whole number of passes from 1, not ${solver.iterations}`,
    );
  if (solver.tolerance < 0)
    throw new RangeError(
      `A chain solve's tolerance must be from 0, not ${solver.tolerance}`,
    );
}

/*
 * The given articulations, normalised and held within their links' limits.
 */
function held(
  chain: readonly IAutoMovieMotionChain.ILink[],
  base: readonly IAutoMovieQuaternion[],
): IAutoMovieQuaternion[] {
  return base.map(
    (q: IAutoMovieQuaternion, i: number): IAutoMovieQuaternion =>
      project(AutoMovieEngineQuaternion.normalize(q), chain[i]!),
  );
}

/*
 * A link's frame from its parent's, its rest placement and its articulation.
 */
function child(
  parent: IAutoMovieRigidTransform,
  link: IAutoMovieMotionChain.ILink,
  rotation: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      parent.position,
      AutoMovieEngineQuaternion.rotateVector(
        parent.rotation,
        link.rest.position,
      ),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(parent.rotation, link.rest.rotation),
        rotation,
      ),
    ),
  };
}

/*
 * A link's articulation after a world rotation about its own origin, held
 * within its limit: the world turn conjugated into the link's placed frame.
 */
function spun(
  parent: IAutoMovieRigidTransform,
  link: IAutoMovieMotionChain.ILink,
  rotation: IAutoMovieQuaternion,
  world: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  const placed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    parent.rotation,
    link.rest.rotation,
  );
  return project(
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(placed),
        AutoMovieEngineQuaternion.multiply(
          world,
          AutoMovieEngineQuaternion.multiply(placed, rotation),
        ),
      ),
    ),
    link,
  );
}

/*
 * The least rotation carrying one direction onto another; a half turn about a
 * fixed perpendicular, the world axis least along it, when they point straight
 * apart, so the choice never depends on rounding.
 */
function fromTo(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(from);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(to);
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
  const sine: number = AutoMovieEngineVector3.length(cross);
  const cosine: number = AutoMovieEngineVector3.dot(a, b);
  if (sine <= ALIGNED && cosine > 0) return IDENTITY;
  if (sine <= ALIGNED) {
    const least: IAutoMovieVector3 =
      Math.abs(a.x) <= Math.abs(a.y) && Math.abs(a.x) <= Math.abs(a.z)
        ? { x: 1, y: 0, z: 0 }
        : Math.abs(a.y) <= Math.abs(a.z)
          ? { x: 0, y: 1, z: 0 }
          : { x: 0, y: 0, z: 1 };
    return AutoMovieEngineQuaternion.fromAxisAngle(
      AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.cross(a, least)),
      180,
    );
  }
  // atan2 keeps a small angle's digits, which acos near 1 loses.
  return AutoMovieEngineQuaternion.fromAxisAngle(
    AutoMovieEngineVector3.scale(cross, 1 / sine),
    (Math.atan2(sine, cosine) * 180) / Math.PI,
  );
}

/*
 * Every link's world frame under the given articulations, root to tip.
 */
function frames(
  reacher: IReacher,
  rotations: readonly IAutoMovieQuaternion[],
): IAutoMovieRigidTransform[] {
  const out: IAutoMovieRigidTransform[] = [];
  let frame: IAutoMovieRigidTransform = reacher.parent;
  reacher.chain.forEach(
    (link: IAutoMovieMotionChain.ILink, i: number): void => {
      frame = child(frame, link, rotations[i]!);
      out.push(frame);
    },
  );
  return out;
}

/*
 * The joints' origins and the reached point under the given frames: one more
 * point than links.
 */
function joints(
  reacher: IReacher,
  placed: readonly IAutoMovieRigidTransform[],
): IAutoMovieVector3[] {
  return [
    ...placed.map(
      (frame: IAutoMovieRigidTransform): IAutoMovieVector3 => frame.position,
    ),
    AutoMovieEngineRigidTransform.point(
      placed[placed.length - 1]!,
      reacher.point,
    ),
  ];
}

/*
 * The reached point's distance from the target, metres.
 */
function missOf(
  reacher: IReacher,
  rotations: readonly IAutoMovieQuaternion[],
): number {
  const placed: IAutoMovieRigidTransform[] = frames(reacher, rotations);
  return AutoMovieEngineVector3.distance(
    AutoMovieEngineRigidTransform.point(
      placed[placed.length - 1]!,
      reacher.point,
    ),
    reacher.target,
  );
}

/*
 * Degrees between the tip's world attitude and an asked one.
 */
function turnOff(
  reacher: IReacher,
  rotations: readonly IAutoMovieQuaternion[],
  rotation: IAutoMovieQuaternion,
): number {
  const placed: IAutoMovieRigidTransform[] = frames(reacher, rotations);
  return (
    (AutoMovieEngineQuaternion.angle(
      placed[placed.length - 1]!.rotation,
      AutoMovieEngineQuaternion.normalize(rotation),
    ) *
      180) /
    Math.PI
  );
}

/*
 * The result of leaving the posture so far as it is.
 */
function unchanged(
  reacher: IReacher,
  rotations: IAutoMovieQuaternion[],
): IAutoMovieMotionChain.IReachResult {
  return { rotations, residual: missOf(reacher, rotations) };
}

/*
 * The point solved alone by the chain's solver; a one-link chain by its
 * closed form whatever the solver.
 */
function solve(
  reacher: IReacher,
  start: readonly IAutoMovieQuaternion[],
): IAutoMovieMotionChain.IReachResult {
  const rotations: IAutoMovieQuaternion[] = [...start];
  if (reacher.chain.length === 1) return single(reacher, rotations);
  if (reacher.solver.type === "twoBone") return twoBone(reacher, rotations);
  if (reacher.solver.type === "fabrik")
    return fabrik(reacher, rotations, reacher.solver);
  return ccd(reacher, rotations, reacher.solver);
}

/*
 * The asked attitude kept: the chain short of the tip brings the tip's origin
 * to where the attitude puts it, and the tip takes the attitude within its
 * limit.
 */
function attitude(
  reacher: IReacher,
  start: readonly IAutoMovieQuaternion[],
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionChain.IReachResult {
  const asked: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.normalize(rotation);
  const n: number = reacher.chain.length;
  const tip: IAutoMovieMotionChain.ILink = reacher.chain[n - 1]!;
  let rotations: IAutoMovieQuaternion[] = [...start];
  if (n > 1) {
    // The tip's origin is where the attitude puts it for the point to land
    // on the target; the links before it reach that origin.
    const shorter: IReacher = {
      ...reacher,
      chain: reacher.chain.slice(0, n - 1),
      point: tip.rest.position,
      target: AutoMovieEngineVector3.subtract(
        reacher.target,
        AutoMovieEngineQuaternion.rotateVector(asked, reacher.point),
      ),
    };
    rotations = [
      ...solve(shorter, start.slice(0, n - 1)).rotations,
      start[n - 1]!,
    ];
  }
  const placed: IAutoMovieRigidTransform[] = frames(reacher, rotations);
  const parent: IAutoMovieRigidTransform =
    n > 1 ? placed[n - 2]! : reacher.parent;
  rotations[n - 1] = project(
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            parent.rotation,
            tip.rest.rotation,
          ),
        ),
        asked,
      ),
    ),
    tip,
  );
  return {
    rotations,
    residual: missOf(reacher, rotations),
    turn: turnOff(reacher, rotations, asked),
  };
}

/*
 * One link turned so the point lies on the line from its origin to the
 * target, held within its limit.
 */
function single(
  reacher: IReacher,
  rotations: IAutoMovieQuaternion[],
): IAutoMovieMotionChain.IReachResult {
  const placed: IAutoMovieRigidTransform[] = frames(reacher, rotations);
  const origin: IAutoMovieVector3 = placed[0]!.position;
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineRigidTransform.point(placed[0]!, reacher.point),
    origin,
  );
  const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    reacher.target,
    origin,
  );
  if (
    AutoMovieEngineVector3.length(from) > NONE &&
    AutoMovieEngineVector3.length(to) > NONE
  )
    rotations[0] = spun(
      reacher.parent,
      reacher.chain[0]!,
      rotations[0]!,
      fromTo(from, to),
    );
  return unchanged(reacher, rotations);
}

/*
 * Whether a link is a hinge: a clinical limit that flexes and neither abducts
 * nor twists.
 */
function hinge(link: IAutoMovieMotionChain.ILink): boolean {
  return (
    link.limit.type === "clinical" &&
    link.limit.constraint.flexion !== null &&
    link.limit.constraint.abduction === null &&
    link.limit.constraint.twist === null
  );
}

/*
 * The two-link closed form. The middle joint is placed by the law of cosines
 * in the bend plane, the first link turned onto it (and, before a hinge,
 * rolled so the hinge's axis stands normal to the plane), then the second
 * link turned onto the target, each held within its limit.
 */
function twoBone(
  reacher: IReacher,
  rotations: IAutoMovieQuaternion[],
): IAutoMovieMotionChain.IReachResult {
  const placed: IAutoMovieRigidTransform[] = frames(reacher, rotations);
  const [root, middle, point] = joints(reacher, placed) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  const a: number = AutoMovieEngineVector3.distance(root, middle);
  const b: number = AutoMovieEngineVector3.distance(middle, point);
  if (a <= NONE || b <= NONE)
    throw new RangeError(
      `A two-bone reach needs both links to have length, not ${a} and ${b} metres`,
    );
  const span: IAutoMovieMotionChain.ISpan = {
    near: Math.abs(a - b),
    far: a + b,
  };
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    reacher.target,
    root,
  );
  const d: number = AutoMovieEngineVector3.length(toward);
  // Out of reach: the posture so far, never a chain laid straight or folded
  // toward a target it cannot meet.
  if (d > span.far + NONE || d < span.near - NONE || d <= NONE)
    return { ...unchanged(reacher, rotations), span };
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.scale(toward, 1 / d);
  const side: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    reacher.pole ?? middle,
    root,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    side,
    AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(side, u)),
  );
  if (
    AutoMovieEngineVector3.length(across) <=
    1e-9 * Math.max(1, AutoMovieEngineVector3.length(side))
  )
    throw new RangeError(
      reacher.pole === undefined
        ? "A two-bone reach of a straight chain along the line to its target needs a pole to name its bend plane"
        : "A two-bone reach's pole lies on the line from its root joint to its target",
    );
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(across);
  const cosine: number = Math.max(
    -1,
    Math.min(1, (a * a + d * d - b * b) / (2 * a * d)),
  );
  const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
  const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    root,
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(u, a * cosine),
      AutoMovieEngineVector3.scale(v, a * sine),
    ),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(u, v);
  const normals: readonly (IAutoMovieVector3 | null)[] = hinge(
    reacher.chain[1]!,
  )
    ? [normal, AutoMovieEngineVector3.scale(normal, -1)]
    : [null];
  let best: IAutoMovieMotionChain.IReachResult | null = null;
  for (const wanted of normals) {
    const trial: IAutoMovieQuaternion[] = [...rotations];
    // The first link onto the placed middle joint.
    let at: IAutoMovieRigidTransform[] = frames(reacher, trial);
    trial[0] = spun(
      reacher.parent,
      reacher.chain[0]!,
      trial[0]!,
      fromTo(
        AutoMovieEngineVector3.subtract(at[1]!.position, at[0]!.position),
        AutoMovieEngineVector3.subtract(knee, at[0]!.position),
      ),
    );
    if (wanted !== null) {
      // Roll the first link about its own segment so the hinge's axis
      // stands along the wanted normal.
      at = frames(reacher, trial);
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(at[1]!.position, at[0]!.position),
      );
      const axes: IAutoMovieJointAxes =
        reacher.chain[1]!.axes ?? AutoMovieEngineDefaultJointAxes;
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          at[0]!.rotation,
          reacher.chain[1]!.rest.rotation,
        ),
        axes.flexion,
      );
      const flat: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        axis,
        AutoMovieEngineVector3.scale(
          along,
          AutoMovieEngineVector3.dot(axis, along),
        ),
      );
      if (AutoMovieEngineVector3.length(flat) > NONE) {
        const degrees: number =
          (Math.atan2(
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.cross(flat, wanted),
              along,
            ),
            AutoMovieEngineVector3.dot(flat, wanted),
          ) *
            180) /
          Math.PI;
        trial[0] = spun(
          reacher.parent,
          reacher.chain[0]!,
          trial[0]!,
          AutoMovieEngineQuaternion.fromAxisAngle(along, degrees),
        );
      }
    }
    // The second link onto the target from where the middle joint now is.
    at = frames(reacher, trial);
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineRigidTransform.point(at[1]!, reacher.point),
      at[1]!.position,
    );
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      reacher.target,
      at[1]!.position,
    );
    if (AutoMovieEngineVector3.length(to) > NONE)
      trial[1] = spun(at[0]!, reacher.chain[1]!, trial[1]!, fromTo(from, to));
    const result: IAutoMovieMotionChain.IReachResult = {
      ...unchanged(reacher, trial),
      span,
    };
    if (best === null || result.residual < best.residual) best = result;
  }
  return best!;
}

/*
 * The segment lengths from each joint to the next and to the point, metres.
 */
function lengths(points: readonly IAutoMovieVector3[]): number[] {
  return points
    .slice(1)
    .map((p: IAutoMovieVector3, i: number): number =>
      AutoMovieEngineVector3.distance(points[i]!, p),
    );
}

/*
 * The degrees between each link's segment and the next link's segment with the
 * next link at rest, the bend the rig itself builds in; zero for the last link
 * and wherever a segment has no length.
 */
function restBends(reacher: IReacher): number[] {
  const n: number = reacher.chain.length;
  return reacher.chain.map(
    (_: IAutoMovieMotionChain.ILink, i: number): number => {
      if (i + 1 >= n) return 0;
      const own: IAutoMovieVector3 = reacher.chain[i + 1]!.rest.position;
      const next: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        reacher.chain[i + 1]!.rest.rotation,
        i + 2 < n ? reacher.chain[i + 2]!.rest.position : reacher.point,
      );
      if (
        AutoMovieEngineVector3.length(own) <= NONE ||
        AutoMovieEngineVector3.length(next) <= NONE
      )
        return 0;
      const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(own);
      const b: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(next);
      return (
        (Math.atan2(
          AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(a, b)),
          AutoMovieEngineVector3.dot(a, b),
        ) *
          180) /
        Math.PI
      );
    },
  );
}

/*
 * A direction held within a cone about an axis: the direction itself inside
 * it, else turned toward the axis, in their common plane, to the cone's edge.
 */
function withinCone(
  direction: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  degrees: number,
): IAutoMovieVector3 {
  if (degrees >= 180) return direction;
  const cosine: number = AutoMovieEngineVector3.dot(direction, axis);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    direction,
    AutoMovieEngineVector3.scale(axis, cosine),
  );
  const sine: number = AutoMovieEngineVector3.length(across);
  if ((Math.atan2(sine, cosine) * 180) / Math.PI <= degrees || sine <= ALIGNED)
    return direction;
  const radians: number = (degrees * Math.PI) / 180;
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(axis, Math.cos(radians)),
    AutoMovieEngineVector3.scale(across, Math.sin(radians) / sine),
  );
}

/*
 * Forward and backward reaching (Aristidou and Lasenby 2011). The backward
 * pass lays each segment, tip to root, at its length from the one after it,
 * starting from the target, its direction held within the next link's swing
 * reach and rest bend of the segment after it, as Godot's cone limitation
 * bounds it; the forward pass turns each link, root to tip, so its segment
 * points at the laid joint, and holds it within its exact limit, so the next
 * link starts where the limited link really puts it. With a pole, the first
 * backward pass starts each interior joint a segment's length toward the
 * pole's side of the line from the root joint to the target, so a chain lying
 * straight along that line bends toward it; without one, such a chain has no
 * bend plane and stays, with its residual.
 */
function fabrik(
  reacher: IReacher,
  rotations: IAutoMovieQuaternion[],
  solver: IAutoMovieMotionChain.ISolver,
): IAutoMovieMotionChain.IReachResult {
  const n: number = reacher.chain.length;
  const start: IAutoMovieVector3[] = joints(
    reacher,
    frames(reacher, rotations),
  );
  const length: number[] = lengths(start);
  const total: number = length.reduce(
    (sum: number, l: number): number => sum + l,
    0,
  );
  if (AutoMovieEngineVector3.distance(start[0]!, reacher.target) > total + NONE)
    return unchanged(reacher, rotations);
  const bounds: number[] = restBends(reacher).map(
    (bend: number, i: number): number =>
      i + 1 < n ? bend + reachOf(reacher.chain[i + 1]!) : 180,
  );
  const lean: IAutoMovieVector3 | null = poleSide(reacher, start[0]!);
  let residual: number = missOf(reacher, rotations);
  for (
    let pass: number = 0;
    pass < solver.iterations && residual > solver.tolerance;
    ++pass
  ) {
    const now: IAutoMovieVector3[] = joints(
      reacher,
      frames(reacher, rotations),
    );
    const laid: IAutoMovieVector3[] = now.map(
      (p: IAutoMovieVector3, i: number): IAutoMovieVector3 =>
        pass === 0 && lean !== null && i > 0 && i < n
          ? AutoMovieEngineVector3.add(
              p,
              AutoMovieEngineVector3.scale(lean, length[i]!),
            )
          : p,
    );
    laid[n] = reacher.target;
    for (let i: number = n - 1; i >= 0; --i) {
      if (length[i]! <= NONE) {
        laid[i] = laid[i + 1]!;
        continue;
      }
      const back: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        laid[i]!,
        laid[i + 1]!,
      );
      const away: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(back) > NONE
          ? back
          : AutoMovieEngineVector3.subtract(now[i]!, now[i + 1]!);
      if (AutoMovieEngineVector3.length(away) <= NONE) {
        laid[i] = laid[i + 1]!;
        continue;
      }
      // The segment's direction, root to tip, within the next link's bound
      // about the segment after it.
      let along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.scale(away, -1),
      );
      if (i + 1 < n) {
        const after: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          laid[i + 2]!,
          laid[i + 1]!,
        );
        if (AutoMovieEngineVector3.length(after) > NONE)
          along = withinCone(
            along,
            AutoMovieEngineVector3.normalize(after),
            bounds[i]!,
          );
      }
      laid[i] = AutoMovieEngineVector3.subtract(
        laid[i + 1]!,
        AutoMovieEngineVector3.scale(along, length[i]!),
      );
    }
    let frame: IAutoMovieRigidTransform = reacher.parent;
    for (let i: number = 0; i < n; ++i) {
      const link: IAutoMovieMotionChain.ILink = reacher.chain[i]!;
      if (length[i]! > NONE) {
        const placed: IAutoMovieRigidTransform = child(
          frame,
          link,
          rotations[i]!,
        );
        const next: IAutoMovieVector3 = AutoMovieEngineRigidTransform.point(
          placed,
          i + 1 < n ? reacher.chain[i + 1]!.rest.position : reacher.point,
        );
        const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          laid[i + 1]!,
          placed.position,
        );
        if (AutoMovieEngineVector3.length(to) > NONE)
          rotations[i] = spun(
            frame,
            link,
            rotations[i]!,
            fromTo(AutoMovieEngineVector3.subtract(next, placed.position), to),
          );
      }
      frame = child(frame, link, rotations[i]!);
    }
    // The forward pass ends on the tip's frame: the residual is read from it
    // rather than from a second walk of the chain.
    residual = AutoMovieEngineVector3.distance(
      AutoMovieEngineRigidTransform.point(frame, reacher.point),
      reacher.target,
    );
  }
  return { rotations, residual };
}

/*
 * The unit direction from the line through the root joint and the target
 * toward the pole; none without a pole, or with one on that line.
 */
function poleSide(
  reacher: IReacher,
  root: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  if (reacher.pole === undefined) return null;
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    reacher.target,
    root,
  );
  const side: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    reacher.pole,
    root,
  );
  const across: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(line) <= NONE
      ? side
      : AutoMovieEngineVector3.subtract(
          side,
          AutoMovieEngineVector3.scale(
            line,
            AutoMovieEngineVector3.dot(side, line) /
              AutoMovieEngineVector3.dot(line, line),
          ),
        );
  return AutoMovieEngineVector3.length(across) <= NONE
    ? null
    : AutoMovieEngineVector3.normalize(across);
}

/*
 * Cyclic coordinate descent: each link, tip to root, turned so the point lies
 * on the line from its origin to the target, and held within its limit. A
 * link's turn moves only the links after it, so the frames before it stay as
 * they were, and the point follows the link's actual turn about its origin.
 */
function ccd(
  reacher: IReacher,
  rotations: IAutoMovieQuaternion[],
  solver: IAutoMovieMotionChain.ISolver,
): IAutoMovieMotionChain.IReachResult {
  const n: number = reacher.chain.length;
  const start: IAutoMovieVector3[] = joints(
    reacher,
    frames(reacher, rotations),
  );
  const total: number = lengths(start).reduce(
    (sum: number, l: number): number => sum + l,
    0,
  );
  if (AutoMovieEngineVector3.distance(start[0]!, reacher.target) > total + NONE)
    return unchanged(reacher, rotations);
  let residual: number = missOf(reacher, rotations);
  for (
    let pass: number = 0;
    pass < solver.iterations && residual > solver.tolerance;
    ++pass
  ) {
    const placed: IAutoMovieRigidTransform[] = frames(reacher, rotations);
    let point: IAutoMovieVector3 = AutoMovieEngineRigidTransform.point(
      placed[n - 1]!,
      reacher.point,
    );
    for (let i: number = n - 1; i >= 0; --i) {
      const parent: IAutoMovieRigidTransform =
        i > 0 ? placed[i - 1]! : reacher.parent;
      const origin: IAutoMovieVector3 = placed[i]!.position;
      const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        origin,
      );
      const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        reacher.target,
        origin,
      );
      if (
        AutoMovieEngineVector3.length(from) <= NONE ||
        AutoMovieEngineVector3.length(to) <= NONE
      )
        continue;
      const was: IAutoMovieQuaternion = placed[i]!.rotation;
      rotations[i] = spun(
        parent,
        reacher.chain[i]!,
        rotations[i]!,
        fromTo(from, to),
      );
      const now: IAutoMovieRigidTransform = child(
        parent,
        reacher.chain[i]!,
        rotations[i]!,
      );
      // The point turns with the link's actual turn, after its limit.
      point = AutoMovieEngineVector3.add(
        origin,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            now.rotation,
            AutoMovieEngineQuaternion.inverse(was),
          ),
          from,
        ),
      );
      placed[i] = now;
    }
    residual = missOf(reacher, rotations);
  }
  return { rotations, residual };
}

/*
 * The aimed axis's world origin and direction under the given articulations.
 */
function aimed(
  props: IAutoMovieMotionChain.IAim,
  rotations: readonly IAutoMovieQuaternion[],
): IAutoMovieRigidTransform {
  let frame: IAutoMovieRigidTransform = props.parent;
  props.chain.forEach((link: IAutoMovieMotionChain.ILink, i: number): void => {
    frame = child(frame, link, rotations[i]!);
  });
  if (props.offset === undefined) return frame;
  return {
    position: AutoMovieEngineRigidTransform.point(frame, props.offset.position),
    rotation: AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      props.offset.rotation,
    ),
  };
}

/*
 * The turn from the aimed axis to the target's direction under the given
 * articulations; about `up`'s part across the aimed axis when they point
 * straight apart.
 */
function turn(
  props: IAutoMovieMotionChain.IAim,
  rotations: readonly IAutoMovieQuaternion[],
): ITurn {
  const frame: IAutoMovieRigidTransform = aimed(props, rotations);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, props.axis),
  );
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    props.target,
    frame.position,
  );
  if (AutoMovieEngineVector3.length(toward) === 0)
    throw new RangeError(
      "A chain aim's target lies at its aimed axis's origin",
    );
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(toward);
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    axis,
    direction,
  );
  const sine: number = AutoMovieEngineVector3.length(cross);
  const cosine: number = AutoMovieEngineVector3.dot(axis, direction);
  // atan2 keeps a small residual's digits, which acos near 1 loses.
  const degrees: number = (Math.atan2(sine, cosine) * 180) / Math.PI;
  if (sine <= ALIGNED && cosine > 0) return { axis, degrees: 0 };
  if (sine > ALIGNED)
    return { axis: AutoMovieEngineVector3.scale(cross, 1 / sine), degrees };
  // Straight apart: the declared up axis, less its part along the aimed axis.
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    props.up,
    AutoMovieEngineVector3.scale(
      axis,
      AutoMovieEngineVector3.dot(props.up, axis),
    ),
  );
  if (AutoMovieEngineVector3.length(across) === 0)
    throw new RangeError(
      "A chain aim's up axis lies along the aimed axis, so it cannot choose the turn's side",
    );
  return { axis: AutoMovieEngineVector3.normalize(across), degrees };
}

/*
 * A link's swing reach, degrees: how far its limit lets it swing, the weight
 * its share of each turn is taken by.
 */
function reachOf(link: IAutoMovieMotionChain.ILink): number {
  const limit: IAutoMovieJointLimitRotation = link.limit;
  if (limit.type === "free") return 180;
  if (limit.type === "cone") return limit.swing;
  if (limit.type === "swing-twist") return limit.limit.reach ?? 180;
  const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
  function widest(range: IAutoMovieAngleRange | null): number {
    return range === null
      ? 0
      : Math.max(Math.abs(range.min), Math.abs(range.max));
  }
  const corner: number = AutoMovieEngineKinematics.swingConeAngle(
    widest(c.flexion),
    widest(c.abduction),
  );
  return c.swingDeg === undefined || c.swingDeg === null
    ? corner
    : Math.min(corner, c.swingDeg);
}

/*
 * An articulation projected onto its link's limit; the articulation itself
 * when it already lies inside.
 */
function project(
  q: IAutoMovieQuaternion,
  link: IAutoMovieMotionChain.ILink,
): IAutoMovieQuaternion {
  const limit: IAutoMovieJointLimitRotation = link.limit;
  const axes: IAutoMovieJointAxes =
    link.axes ?? AutoMovieEngineDefaultJointAxes;
  if (limit.type === "free") return q;
  if (limit.type === "clinical") return clinical(q, limit.constraint, axes);
  return swingTwist(
    q,
    axes.twist,
    limit.type === "cone" ? limit.swing : (limit.limit.reach ?? 180),
    limit.type === "cone" ? limit.twist : limit.limit.twist,
  );
}

/*
 * An articulation held within clinical boxes on its axes: each angle within
 * its box (an axis without a box held at 0) and, under a combined swing cap,
 * the flexion and the abduction scaled down together until their swing
 * 2·acos(cos(f/2)·cos(a/2)) meets it.
 */
function clinical(
  q: IAutoMovieQuaternion,
  constraint: IAutoMovieJointLimitClinical["constraint"],
  axes: IAutoMovieJointAxes,
): IAutoMovieQuaternion {
  const read: IClinicalAngles =
    AutoMovieEngineKinematics.decomposeJointRotation(q, axes);
  const held: IClinicalAngles = { ...read };
  for (const axis of ["flexion", "abduction", "twist"] as const) {
    const range: IAutoMovieJointLimitClinical["constraint"]["flexion"] = constraint[axis];
    held[axis] =
      range === null ? 0 : Math.min(range.max, Math.max(range.min, read[axis]));
  }
  const cap: number | null | undefined = constraint.swingDeg;
  if (
    cap !== undefined &&
    cap !== null &&
    AutoMovieEngineKinematics.swingConeAngle(held.flexion, held.abduction) > cap
  ) {
    let low: number = 0;
    let high: number = 1;
    for (let i: number = 0; i < HALVINGS; ++i) {
      const middle: number = (low + high) / 2;
      if (
        AutoMovieEngineKinematics.swingConeAngle(
          held.flexion * middle,
          held.abduction * middle,
        ) > cap
      )
        high = middle;
      else low = middle;
    }
    held.flexion *= low;
    held.abduction *= low;
  }
  if (
    held.flexion === read.flexion &&
    held.abduction === read.abduction &&
    held.twist === read.twist
  )
    return q;
  return AutoMovieEngineKinematics.jointToQuaternion(held, axes);
}

/*
 * An articulation held within a swing reach and a twist interval about a twist
 * axis: split into a swing and a twist (q = swing · twist, Dobrowolski 2015),
 * the twist's angle held within its interval and the swing's within its
 * reach about its own axis, then recomposed.
 */
function swingTwist(
  q: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
  reach: number,
  interval: IAutoMovieAngleRange,
): IAutoMovieQuaternion {
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  const along: number = q.x * unit.x + q.y * unit.y + q.z * unit.z;
  const norm: number = Math.hypot(along, q.w);
  // A half-turn swing leaves no twist to read; it is held at the reach about
  // the swing's own axis below.
  const twistQ: IAutoMovieQuaternion =
    norm === 0
      ? IDENTITY
      : {
          x: (unit.x * along) / norm,
          y: (unit.y * along) / norm,
          z: (unit.z * along) / norm,
          w: q.w / norm,
        };
  const swingQ: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    q,
    AutoMovieEngineQuaternion.inverse(twistQ),
  );
  let twist: number =
    norm === 0 ? 0 : (2 * Math.atan2(along / norm, q.w / norm) * 180) / Math.PI;
  if (twist > 180) twist -= 360;
  if (twist <= -180) twist += 360;
  const swingW: number = Math.min(1, Math.abs(swingQ.w));
  const swing: number = (2 * Math.acos(swingW) * 180) / Math.PI;
  const heldTwist: number = Math.min(
    interval.max,
    Math.max(interval.min, twist),
  );
  const heldSwing: number = Math.min(reach, swing);
  if (heldTwist === twist && heldSwing === swing) return q;
  const sign: number = swingQ.w < 0 ? -1 : 1;
  const swingAxis: IAutoMovieVector3 =
    swing === 0
      ? unit
      : AutoMovieEngineVector3.normalize({
          x: swingQ.x * sign,
          y: swingQ.y * sign,
          z: swingQ.z * sign,
        });
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle(swingAxis, heldSwing),
      AutoMovieEngineQuaternion.fromAxisAngle(unit, heldTwist),
    ),
  );
}
