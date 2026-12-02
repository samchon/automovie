import type {
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieJointLimitClinical,
  IAutoMovieJointLimitRotation,
  IAutoMovieMotionChain,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import { pendingKernel } from "../internal/pendingKernel";
import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionPath } from "./AutoMovieEngineMotionPath";
import type { IAutoMovieEngineMotionChainAlong } from "./IAutoMovieEngineMotionChainAlong";
import type { IAutoMovieEngineMotionChainCrack } from "./IAutoMovieEngineMotionChainCrack";
import type { IAutoMovieEngineMotionChainWave } from "./IAutoMovieEngineMotionChainWave";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";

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

  /** Fixed aim geometry, with one optional weight in [0, 1] per link. */
  export type IAimSource = Pick<
    IAutoMovieMotionChain.IAim,
    "chain" | "axis" | "offset" | "solver" | "weights"
  >;

  /**
   * Prepares the turning of a chain so an axis fixed in its tip points at a
   * world target.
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
   * Explicit weights select one root-to-tip pass. Each joint blends the
   * correction from identity by its weight. Zero keeps the base articulation.
   * A pivot whose target sphere cannot meet the forward ray contributes no turn.
   *
   * @param props The chain, aimed axis, offset and budget or joint weights.
   * @returns The reader of the articulations, the parent's frame, the target and
   *   the antiparallel axis: each link's articulation within its limit, and the
   *   residual angle, degrees.
   * @throws {RangeError} When the chain is empty or its articulations are not
   *   one per link (fix: give one base articulation per link, root to tip);
   *   when the budget is not a whole number of passes from 1 or its tolerance
   *   is negative (fix: give at least one pass and a tolerance from 0); when
   *   the target lies at the aimed axis's origin (fix: aim at a point away from
   *   the axis's origin); or when an antiparallel turn's `up` lies along the
   *   aimed axis (fix: give an `up` across the aimed axis).
   */
  export function prepareAim(
    props: IAimSource,
  ): (goal: IAimGoal) => IAutoMovieMotionChain.IAimResult {
    admitChain(props.chain);
    const links: readonly ILink[] = props.chain.map(prepareLink);
    const { ray, read }: IAimed = prepareAimed(links, props.axis, props.offset);
    if (props.weights !== undefined)
      return prepareWeightedAim(links, read, props.weights);
    const solver: IAutoMovieMotionChain.ISolver = props.solver ?? {
      iterations: AIM_ITERATIONS,
      tolerance: AIM_TOLERANCE,
    };
    admitBudget(solver);
    const { iterations, tolerance }: IAutoMovieMotionChain.ISolver = solver;
    const total: number = links.reduce(
      (sum: number, link: ILink): number => sum + link.reach,
      0,
    );
    const shares: number[] = links.map((link: ILink): number =>
      total > 0 ? link.reach / total : 1 / links.length,
    );
    const held: (
      base: readonly IAutoMovieQuaternion[],
    ) => IAutoMovieQuaternion[] = prepareHeld(links);
    return (goal: IAimGoal): IAutoMovieMotionChain.IAimResult => {
      // Start inside every limit, so the passes only ever move between
      // admitted rotations.
      const rotations: IAutoMovieQuaternion[] = held(goal.base);
      // The turn still needed after a pass is the next pass's turn, read once.
      let needed: ITurn = aimTurn(read(goal.parent, rotations), goal);
      for (
        let pass: number = 0;
        pass < iterations && needed.degrees > tolerance;
        ++pass
      ) {
        // Each link turns by its share about the world axis at its own origin;
        // its parent's frame is read after the links above it have turned.
        const about: (degrees: number) => IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle(needed.axis);
        let frame: IAutoMovieRigidTransform = goal.parent;
        for (let i: number = 0; i < links.length; ++i) {
          const link: ILink = links[i]!;
          rotations[i] = link.spun(
            frame,
            rotations[i]!,
            about(needed.degrees * shares[i]!),
          );
          frame = link.child(frame, rotations[i]!);
        }
        needed = aimTurn(ray(frame), goal);
      }
      return { rotations, residual: needed.degrees };
    };
  }

  /** One aim's articulations, parent frame, target and antiparallel axis. */
  export type IAimGoal = Pick<
    IAutoMovieMotionChain.IAim,
    "base" | "parent" | "target"
  > &
    Partial<Pick<IAutoMovieMotionChain.IAim, "up">>;

  /**
   * Prepares the turning of a chain so a point fixed in its tip arrives at a
   * world target, and its tip takes an asked attitude when the point still
   * arrives with it.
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
   * @param props The chain, the point and the solver.
   * @returns The reader of the articulations, the parent's frame, the target,
   *   the attitude and the pole: each link's articulation within its limit, the
   *   residual in metres, the attitude's miss in degrees when one was asked, and
   *   the reachable span for `twoBone`.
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
  export function prepareReach(
    props: Pick<IAutoMovieMotionChain.IReach, "chain" | "point" | "solver">,
  ): (goal: IReachGoal) => IAutoMovieMotionChain.IReachResult {
    admitChain(props.chain);
    if (props.solver.type === "twoBone") {
      if (props.chain.length !== 2)
        throw new RangeError(
          `A two-bone reach needs exactly two links, not ${props.chain.length}`,
        );
    } else admitBudget(props.solver);
    const tolerance: number =
      props.solver.type === "twoBone"
        ? REACH_TOLERANCE
        : props.solver.tolerance;
    const links: readonly ILink[] = props.chain.map(prepareLink);
    const held: (
      base: readonly IAutoMovieQuaternion[],
    ) => IAutoMovieQuaternion[] = prepareHeld(links);
    const segments: readonly ISegment[] = prepareSegments(links, props.point);
    const reacher: IReacher = prepareReacher(links, segments);
    const solve: ISolve = prepareReachSolve(reacher, props.solver);
    const attitude: IAttitude = prepareAttitude(reacher, props.solver);
    return (goal: IReachGoal): IAutoMovieMotionChain.IReachResult => {
      const start: IAutoMovieQuaternion[] = held(goal.base);
      if (goal.rotation === undefined) return solve(goal, start);
      const kept: IAutoMovieMotionChain.IReachResult = attitude(
        goal,
        start,
        goal.rotation,
      );
      if (kept.residual <= tolerance) return kept;
      const free: IAutoMovieMotionChain.IReachResult = solve(goal, start);
      return {
        ...free,
        turn: reacher.turn(goal, free.rotations, goal.rotation),
      };
    };
  }

  /** One reach's articulations, parent frame, target, attitude and pole. */
  export type IReachGoal = Pick<
    IAutoMovieMotionChain.IReach,
    "base" | "parent" | "target" | "rotation" | "pole"
  >;

  /**
   * Attach link frames at fixed arc-length offsets behind a head trajectory.
   *
   * Frames start at each leading point and point +Z from its trailing point.
   * Arc spacing is in metres. A bend can shorten the chord. `twist` reads
   * degrees at the leading point's distance from the path start, wrapped on
   * closed paths. Supply a pure `head(t)` in metres for local seconds.
   *
   * Empty chains, invalid spans or gaps and paths shorter than the occupied
   * length refuse in preparation. On an open path keep `head(t)` in
   * `[length, path.length]`. Reads outside this range, nonfinite head or
   * twist, and coincident chord endpoints throw `RangeError`.
   */
  export function alongCurve(
    props: IAutoMovieEngineMotionChainAlong.IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieEngineMotionChainAlong.ILaid>
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainAlong.RefusalKind> {
    const { links, path, head, twist } = props;
    if (links.length === 0)
      return refuseKernel("links", "links", 0, "Give at least one link.", {
        minimum: 1,
        unit: "links",
      });
    const offsets: ILinkOffsets[] = [];
    let length: number = 0;
    for (const [index, link] of links.entries()) {
      if (!(link.length > 0 && Number.isFinite(link.length)))
        return refuseKernel(
          "length",
          `links[${index}].length`,
          link.length,
          "Give a positive finite arc length in metres.",
        );
      const from: number = length;
      const to: number = from + link.length;
      offsets.push({ from, to });
      length = to;
      if (index === links.length - 1) break;
      const gap: number = link.gap ?? 0;
      if (!(gap >= 0 && Number.isFinite(gap)))
        return refuseKernel(
          "length",
          `links[${index}].gap`,
          gap,
          "Give a finite nonnegative gap.",
          { minimum: 0, unit: "m" },
        );
      length += gap;
    }
    if (length > path.length)
      return refuseKernel(
        path.closed ? "closed" : "length",
        "path",
        path.length,
        "Lengthen the path or shorten the occupied span.",
        { minimum: length, unit: "m" },
      );
    return {
      success: true,
      value: { length, at: prepareAlong(path, head, twist, offsets, length) },
    };
  }

  /**
   * Drives a travelling wave along a chain: a swimming fish, an undulating
   * snake or a crawling worm.
   *
   * Positive frequency travels toward the tail at `wavelength * frequency`.
   * Transverse motion samples each link's endpoints at fixed axial distances.
   * Give a finite nonnegative envelope with zero amplitude at the head.
   * Serpenoid links preserve length and sample heading at their arc midpoints.
   * The head stays at the origin. Supply world travel separately (`advance`
   * is zero). `stretch` is a ratio and `rate` is in chain-frame m/s.
   *
   * @todo Anchored peristalsis needs a substrate law to determine advance.
   */
  export function wave(
    wave: IAutoMovieEngineMotionChainWave,
  ):
    | IAutoMovieMotionPreparationSuccess<
        IAutoMovieEngineMotionChainWave.IPrepared
      >
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainWave.RefusalKind> {
    if (wave.links.length === 0)
      return refuseKernel("links", "links", 0, "Give at least one link.");
    const distances: number[] = [0];
    for (const [index, length] of wave.links.entries()) {
      const next: number = distances[index]! + length;
      if (!(length > 0 && Number.isFinite(next) && next > distances[index]!))
        return refuseKernel(
          "links",
          `links[${index}]`,
          length,
          "Give a positive representable link length in metres.",
        );
      distances.push(next);
    }
    if (!(wave.wavelength > 0 && Number.isFinite(wave.wavelength)))
      return refuseKernel(
        "wavelength",
        "wavelength",
        wave.wavelength,
        "Give a positive finite wavelength in metres.",
      );
    const speed: number = wave.wavelength * wave.frequency;
    if (
      !Number.isFinite(speed) ||
      !Number.isFinite(2 * Math.PI * wave.frequency)
    )
      return refuseKernel(
        "wavelength",
        "frequency",
        wave.frequency,
        "Give a frequency with a finite angular rate and propagation speed.",
      );
    const phase: number = wave.phase ?? 0;
    if (!Number.isFinite(phase))
      return refuseKernel(
        "amplitude",
        "phase",
        phase,
        "Give a finite phase in turns.",
      );
    if (wave.type === "peristaltic") {
      if (!(wave.strain >= 0 && wave.strain < 1))
        return refuseKernel(
          "amplitude",
          "strain",
          wave.strain,
          "Give strain from zero up to, but below, one.",
        );
      if (!(wave.duty >= 0 && wave.duty <= 1))
        return refuseKernel(
          "amplitude",
          "duty",
          wave.duty,
          "Give a duty ratio in [0, 1].",
          { minimum: 0, maximum: 1, unit: "ratio" },
        );
      if (wave.strain === 0)
        return { success: true, value: prepareRestWave(distances, speed) };
      return pendingKernel("AutoMovieEngineMotionChain.wave(peristaltic)", [
        wave,
      ]);
    }
    const side: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: wave.plane.x,
      y: wave.plane.y,
      z: 0,
    });
    if (!(Math.hypot(side.x, side.y) > 0) || !Number.isFinite(wave.plane.z))
      return refuseKernel(
        "plane",
        "plane",
        Math.hypot(wave.plane.x, wave.plane.y),
        "Give a finite direction across +Z.",
      );
    const clock: IWaveClock = prepareWaveClock(
      wave.wavelength,
      wave.frequency,
      phase,
      speed,
    );
    return wave.type === "transverse"
      ? prepareTransverse(distances, clock, side, wave.amplitude)
      : prepareSerpenoid(distances, clock, side, wave.winding, wave.bias ?? 0);
  }

  /**
   * Prepare a tapered cord's loop and terminal event.
   *
   * Invalid length, taper, radius or launch plane returns the measured input
   * and a correction. The ratio is in (0, 1] and the radius in (0, length/2].
   *
   * @todo Goriely and McMillen (2002) require a radius profile, elastic
   *   properties and end conditions to determine the terminal event. The
   *   declared tip-to-handle mass ratio alone does not determine them.
   */
  export function crack(
    props: IAutoMovieEngineMotionChainCrack.IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<
        IAutoMovieEngineMotionChainCrack.IPrepared
      >
    | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainCrack.RefusalKind> {
    const { length, taper, radius, direction, side } = props;
    if (!(length > 0 && Number.isFinite(length)))
      return refuseKernel(
        "length",
        "length",
        length,
        "Give a positive finite cord length in metres.",
      );
    if (!(taper > 0 && taper <= 1))
      return refuseKernel(
        "taper",
        "taper",
        taper,
        "Give a tip-to-handle mass ratio above zero and at most one.",
      );
    const maximum: number = length / 2;
    if (!(radius > 0 && radius <= maximum))
      return refuseKernel(
        "radius",
        "radius",
        radius,
        "Give a positive loop radius no greater than half the cord length.",
        { maximum, unit: "m" },
      );
    const forward: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(direction);
    const transverse: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(side);
    if (!(AutoMovieEngineVector3.length(forward) > 0))
      return refuseKernel(
        "direction",
        "direction",
        AutoMovieEngineVector3.length(direction),
        "Give a finite nonzero launch direction.",
      );
    const sine: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.cross(forward, transverse),
    );
    if (!(sine > ALIGNED))
      return refuseKernel(
        "direction",
        "side",
        sine,
        "Give a finite opening direction across the launch direction.",
      );
    return pendingKernel("AutoMovieEngineMotionChain.crack", [props]);
  }
}

interface ILinkOffsets {
  from: number;
  to: number;
}

/* Use baked arc-length samples and their transported frames (Godot 7c97c29,
 * scene/resources/curve.cpp, Curve3D::sample_baked_with_rotation, MIT).
 */
function prepareAlong(
  path: AutoMovieEngineMotionPath.IPrepared,
  head: IAutoMovieEngineMotionChainAlong.IProps["head"],
  twist: IAutoMovieEngineMotionChainAlong.IProps["twist"],
  offsets: readonly ILinkOffsets[],
  length: number,
): IAutoMovieEngineMotionChainAlong.ILaid["at"] {
  const { length: pathLength, closed, at } = path;
  const roll: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(FORWARD);
  const slots = offsets.map(({ from, to }, index) => ({
    from,
    to,
    previous: index > 0 && from === offsets[index - 1]!.to,
  }));
  return (t: number): IAutoMovieRigidTransform[] => {
    const distance: number = head(t);
    if (
      !Number.isFinite(distance) ||
      (!closed && (distance < length || distance > pathLength))
    )
      throw new RangeError(
        `The head distance must be ${closed ? "finite" : `in [${length}, ${pathLength}] metres`}.`,
      );
    const leading: number = closed
      ? AutoMovieEngineMath.positiveModulo(distance, pathLength)
      : distance;
    let trailing: AutoMovieEngineMotionPath.ISample | undefined;
    return slots.map(
      ({ from, to, previous }, index): IAutoMovieRigidTransform => {
        const front: AutoMovieEngineMotionPath.ISample = previous
          ? trailing!
          : at(leading - from);
        trailing = at(leading - to);
        const chord: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          front.point,
          trailing.point,
        );
        if (AutoMovieEngineVector3.length(chord) === 0)
          throw new RangeError(
            `Link ${index} has coincident chord endpoints. Shorten its arc span or change the head course.`,
          );
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(
            fromTo(front.tangent, chord),
            front.rotation,
          );
        if (twist === undefined) return { position: front.point, rotation };
        const degrees: number = twist(front.distance);
        if (!Number.isFinite(degrees))
          throw new RangeError(
            `Give a finite path twist at ${front.distance} metres.`,
          );
        return {
          position: front.point,
          rotation: AutoMovieEngineQuaternion.multiply(rotation, roll(degrees)),
        };
      },
    );
  };
}

interface IWaveClock {
  speed: number;
  omega: number;
  spatial: (distance: number) => number;
  temporal: (t: number) => number;
}

function prepareWaveClock(
  wavelength: number,
  frequency: number,
  phase: number,
  speed: number,
): IWaveClock {
  const turn: number = 2 * Math.PI;
  const period: number = 1 / Math.abs(frequency);
  const initial: number = phase % 1;
  return {
    speed,
    omega: turn * frequency,
    spatial: (distance: number): number =>
      turn * ((distance % wavelength) / wavelength),
    temporal: (t: number): number =>
      turn * (initial + (t % period) * frequency),
  };
}

function prepareRestWave(
  distances: readonly number[],
  speed: number,
): IAutoMovieEngineMotionChainWave.IPrepared {
  const starts: readonly number[] = distances
    .slice(0, -1)
    .map((distance): number => -distance);
  return {
    speed,
    advance: 0,
    at: (): IAutoMovieRigidTransform[] =>
      starts.map(
        (z): IAutoMovieRigidTransform => ({
          position: { x: 0, y: 0, z },
          rotation: { ...IDENTITY },
        }),
      ),
    stretch: (): number[] => starts.map((): number => 1),
    rate: (): IAutoMovieVector3[] =>
      starts.map((): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 })),
  };
}

type IWaveResult =
  | IAutoMovieMotionPreparationSuccess<
      IAutoMovieEngineMotionChainWave.IPrepared
    >
  | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainWave.RefusalKind>;

interface ITransversePoint {
  amplitude: number;
  rate: number;
  z: number;
  phase: number;
}

/* Barrett et al.'s body wave with a sampled envelope, as in Chowdhury et al.
 * (2014), DOI 10.1186/s40638-014-0015-2. Differentiate the same sine for rates.
 */
function prepareTransverse(
  distances: readonly number[],
  clock: IWaveClock,
  side: IAutoMovieVector3,
  amplitude: (distance: number) => number,
): IWaveResult {
  const points: ITransversePoint[] = [];
  for (const distance of distances) {
    const metres: number = amplitude(distance);
    const rate: number = clock.omega * metres;
    if (
      !(metres >= 0 && Number.isFinite(metres) && Number.isFinite(rate)) ||
      (distance === 0 && metres !== 0)
    )
      return refuseKernel(
        "amplitude",
        "amplitude",
        metres,
        `Give a finite nonnegative amplitude and rate at ${distance} metres${distance === 0 ? ", with amplitude zero at the head" : ""}.`,
      );
    points.push({
      amplitude: metres,
      rate,
      z: -distance,
      phase: clock.spatial(distance),
    });
  }
  const leading: readonly ITransversePoint[] = points.slice(0, -1);
  const lengths: number[] = leading.map(
    (point, i): number => point.z - points[i + 1]!.z,
  );
  const about: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: -side.y, y: side.x, z: 0 });
  function displacements(t: number): number[] {
    const phase: number = clock.temporal(t);
    return points.map(
      (point): number => point.amplitude * Math.sin(phase - point.phase),
    );
  }
  return {
    success: true,
    value: {
      speed: clock.speed,
      advance: 0,
      at: (t: number): IAutoMovieRigidTransform[] => {
        const values: number[] = displacements(t);
        return leading.map(
          (point, i): IAutoMovieRigidTransform => ({
            position: {
              x: side.x * values[i]!,
              y: side.y * values[i]!,
              z: point.z,
            },
            rotation: about(
              (Math.atan2(values[i]! - values[i + 1]!, lengths[i]!) * 180) /
                Math.PI,
            ),
          }),
        );
      },
      stretch: (t: number): number[] => {
        const values: number[] = displacements(t);
        return lengths.map((length, i): number =>
          Math.hypot(1, (values[i]! - values[i + 1]!) / length),
        );
      },
      rate: (t: number): IAutoMovieVector3[] => {
        const phase: number = clock.temporal(t);
        return leading.map(
          (point): IAutoMovieVector3 =>
            AutoMovieEngineVector3.scale(
              side,
              point.rate * Math.cos(phase - point.phase),
            ),
        );
      },
    },
  };
}

interface ISerpenoidLink {
  length: number;
  phase: number;
  heading: number;
}

/* Midpoint discretization of Hirose's tangent field, Rezapour et al. (2014),
 * DOI 10.1186/s40638-014-0003-6, eqs. 43–44. Its two rigid-link sums use
 * the position and velocity kinematics in the same paper, eqs. 2–5.
 */
function prepareSerpenoid(
  distances: readonly number[],
  clock: IWaveClock,
  side: IAutoMovieVector3,
  winding: number,
  bias: number,
): IWaveResult {
  if (!(winding >= 0 && winding <= 180))
    return refuseKernel(
      "amplitude",
      "winding",
      winding,
      "Give a winding angle in [0, 180] degrees.",
      { minimum: 0, maximum: 180, unit: "deg" },
    );
  const amplitude: number = (winding * Math.PI) / 180;
  const angularRate: number = -amplitude * clock.omega;
  if (!Number.isFinite(angularRate))
    return refuseKernel(
      "amplitude",
      "winding",
      winding,
      "Lower the winding or frequency to give a finite angular rate.",
    );
  const links: ISerpenoidLink[] = [];
  for (let i: number = 1; i < distances.length; ++i) {
    const start: number = distances[i - 1]!;
    const length: number = distances[i]! - start;
    const midpoint: number = start + length / 2;
    const heading: number = midpoint * bias;
    const phase: number = clock.spatial(midpoint);
    if (!Number.isFinite(heading))
      return refuseKernel(
        "amplitude",
        "bias",
        bias,
        "Give a finite heading bias along the whole chain.",
      );
    const previous: ISerpenoidLink | undefined = links[i - 2];
    if (previous !== undefined) {
      const swing: number =
        2 * Math.abs(Math.sin((phase - previous.phase) / 2));
      if (
        Math.abs(bias) * (length / 2 + previous.length / 2) +
          swing * amplitude >=
        Math.PI
      )
        return refuseKernel(
          "amplitude",
          "winding",
          winding,
          "Lower winding or bias until adjacent links cannot fold back onto each other.",
        );
    }
    links.push({ length, phase, heading });
  }
  const about: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: -side.y, y: side.x, z: 0 });
  return {
    success: true,
    value: {
      speed: clock.speed,
      advance: 0,
      at: (t: number): IAutoMovieRigidTransform[] => {
        const phase: number = clock.temporal(t);
        let lateral: number = 0;
        let z: number = 0;
        return links.map((link): IAutoMovieRigidTransform => {
          const heading: number =
            link.heading + amplitude * Math.cos(phase - link.phase);
          const frame: IAutoMovieRigidTransform = {
            position: { x: side.x * lateral, y: side.y * lateral, z },
            rotation: about((heading * 180) / Math.PI),
          };
          lateral -= link.length * Math.sin(heading);
          z -= link.length * Math.cos(heading);
          return frame;
        });
      },
      stretch: (): number[] => links.map((): number => 1),
      rate: (t: number): IAutoMovieVector3[] => {
        const phase: number = clock.temporal(t);
        let lateral: number = 0;
        let z: number = 0;
        return links.map((link): IAutoMovieVector3 => {
          const velocity: IAutoMovieVector3 = {
            x: side.x * lateral,
            y: side.y * lateral,
            z,
          };
          const angle: number = phase - link.phase;
          const heading: number = link.heading + amplitude * Math.cos(angle);
          const speed: number = link.length * angularRate * Math.sin(angle);
          lateral -= speed * Math.cos(heading);
          z += speed * Math.sin(heading);
          return velocity;
        });
      },
    },
  };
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
 * One link prepared once: its rest, its swing reach in degrees, its hinge axis
 * where it is a hinge, and its readers by articulation.
 */
interface ILink {
  rest: IAutoMovieRigidTransform;
  reach: number;
  hinge: IAutoMovieVector3 | null;

  /* An articulation projected onto the link's limit. */
  project: (q: IAutoMovieQuaternion) => IAutoMovieQuaternion;

  /* The link's frame from its parent's and its articulation. */
  child: (
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieRigidTransform;

  /* Its articulation after a world rotation about its own origin. */
  spun: (
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
    world: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion;
}

/*
 * What a solve reads of one goal.
 */
type IGoal = Pick<IAutoMovieMotionChain.IReach, "parent" | "target" | "pole">;

/*
 * One goal solved from the articulations it starts at.
 */
type ISolve = (
  goal: IGoal,
  start: readonly IAutoMovieQuaternion[],
) => IAutoMovieMotionChain.IReachResult;

/*
 * One goal solved with an asked attitude.
 */
type IAttitude = (
  goal: IGoal,
  start: readonly IAutoMovieQuaternion[],
  rotation: IAutoMovieQuaternion,
) => IAutoMovieMotionChain.IReachResult;

/*
 * A reach's chain and point, as each solver reads them.
 */
interface IReacher {
  links: readonly ILink[];
  segments: readonly ISegment[];
  total: number;
  tipPoint: (frame: IAutoMovieRigidTransform) => IAutoMovieVector3;
  tipOffset: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3;

  /* Every link's world frame under the given articulations, root to tip. */
  frames: (
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ) => IAutoMovieRigidTransform[];

  /* The joints' origins and the reached point: one more point than links. */
  joints: (placed: readonly IAutoMovieRigidTransform[]) => IAutoMovieVector3[];

  /* Degrees between the tip's world attitude and an asked one. */
  turn: (
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
    rotation: IAutoMovieQuaternion,
  ) => number;

  /* The result of leaving the posture so far as it is. */
  unchanged: (
    goal: IGoal,
    rotations: IAutoMovieQuaternion[],
  ) => IAutoMovieMotionChain.IReachResult;
}

interface ISegment {
  local: IAutoMovieVector3;
  length: number;
  offset: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3;
}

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

const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * Refuse an empty chain.
 */
function admitChain(chain: readonly IAutoMovieMotionChain.ILink[]): void {
  if (chain.length === 0)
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
  if (!(solver.tolerance >= 0 && Number.isFinite(solver.tolerance)))
    throw new RangeError(
      `A chain solve's tolerance must be from 0, not ${solver.tolerance}`,
    );
}

/*
 * Prepare the given articulations, normalised and held within their links'
 * limits. Articulations not one per link are refused.
 */
function prepareHeld(
  links: readonly ILink[],
): (base: readonly IAutoMovieQuaternion[]) => IAutoMovieQuaternion[] {
  return (base: readonly IAutoMovieQuaternion[]): IAutoMovieQuaternion[] => {
    if (base.length !== links.length)
      throw new RangeError(
        "A chain solve needs at least one link and one articulation per link",
      );
    return base.map(
      (q: IAutoMovieQuaternion, i: number): IAutoMovieQuaternion =>
        links[i]!.project(AutoMovieEngineQuaternion.normalize(q)),
    );
  };
}

/*
 * Prepare one link: its frame from its parent's, its rest placement and its
 * articulation, and that articulation after a world rotation about the link's
 * own origin, held within its limit (the world turn conjugated into the link's
 * placed frame).
 */
function prepareLink(link: IAutoMovieMotionChain.ILink): ILink {
  const { limit }: IAutoMovieMotionChain.ILink = link;
  const rest: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.copy(link.rest.position),
    rotation: AutoMovieEngineQuaternion.normalize(link.rest.rotation),
  };
  const inverseRest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    rest.rotation,
  );
  const axes: IAutoMovieJointAxes =
    link.axes ?? AutoMovieEngineDefaultJointAxes;
  const project: (q: IAutoMovieQuaternion) => IAutoMovieQuaternion =
    prepareProject(limit, axes);
  return {
    rest,
    reach: reachOf(link),
    // A hinge is a clinical limit that flexes and neither abducts nor twists.
    hinge:
      limit.type === "clinical" &&
      limit.constraint.flexion !== null &&
      limit.constraint.abduction === null &&
      limit.constraint.twist === null
        ? AutoMovieEngineVector3.copy(axes.flexion)
        : null,
    project,
    child: (
      parent: IAutoMovieRigidTransform,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineVector3.add(
        parent.position,
        AutoMovieEngineQuaternion.rotateVector(parent.rotation, rest.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(parent.rotation, rest.rotation),
          rotation,
        ),
      ),
    }),
    spun: (
      parent: IAutoMovieRigidTransform,
      rotation: IAutoMovieQuaternion,
      world: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const placed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        parent.rotation,
        rest.rotation,
      );
      return project(
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(
              inverseRest,
              AutoMovieEngineQuaternion.inverse(parent.rotation),
            ),
            AutoMovieEngineQuaternion.multiply(
              world,
              AutoMovieEngineQuaternion.multiply(placed, rotation),
            ),
          ),
        ),
      );
    },
  };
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
    return AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.cross(a, least)),
    )(180);
  }
  // atan2 keeps a small angle's digits, which acos near 1 loses.
  return AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.scale(cross, 1 / sine),
  )((Math.atan2(sine, cosine) * 180) / Math.PI);
}

/*
 * Prepare the readings of a chain and its point that every solver shares.
 */
function prepareSegments(
  links: readonly ILink[],
  point: IAutoMovieVector3,
): ISegment[] {
  const end: IAutoMovieVector3 = AutoMovieEngineVector3.copy(point);
  return links.map((_, i): ISegment => {
    const local: IAutoMovieVector3 = links[i + 1]?.rest.position ?? end;
    return {
      local,
      length: AutoMovieEngineVector3.length(local),
      offset: (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(rotation, local),
    };
  });
}

function prepareReacher(
  links: readonly ILink[],
  segments: readonly ISegment[],
): IReacher {
  const last: number = links.length - 1;
  const tipOffset: ISegment["offset"] = segments[last]!.offset;
  function tipPoint(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      frame.position,
      tipOffset(frame.rotation),
    );
  }
  function frames(
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieRigidTransform[] {
    const out: IAutoMovieRigidTransform[] = [];
    let frame: IAutoMovieRigidTransform = goal.parent;
    for (let i: number = 0; i < links.length; ++i) {
      frame = links[i]!.child(frame, rotations[i]!);
      out.push(frame);
    }
    return out;
  }
  function miss(
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ): number {
    return AutoMovieEngineVector3.distance(
      tipPoint(frames(goal, rotations)[last]!),
      goal.target,
    );
  }
  return {
    links,
    segments,
    total: segments.reduce((sum, segment): number => sum + segment.length, 0),
    tipOffset,
    tipPoint,
    frames,
    joints: (
      placed: readonly IAutoMovieRigidTransform[],
    ): IAutoMovieVector3[] => [
      ...placed.map(
        (frame: IAutoMovieRigidTransform): IAutoMovieVector3 => frame.position,
      ),
      tipPoint(placed[last]!),
    ],
    turn: (
      goal: IGoal,
      rotations: readonly IAutoMovieQuaternion[],
      rotation: IAutoMovieQuaternion,
    ): number =>
      (AutoMovieEngineQuaternion.angle(
        frames(goal, rotations)[last]!.rotation,
        AutoMovieEngineQuaternion.normalize(rotation),
      ) *
        180) /
      Math.PI,
    unchanged: (
      goal: IGoal,
      rotations: IAutoMovieQuaternion[],
    ): IAutoMovieMotionChain.IReachResult => ({
      rotations,
      residual: miss(goal, rotations),
    }),
  };
}

/*
 * Prepare the point solved alone by the chain's solver; a one-link chain by its
 * closed form whatever the solver.
 */
function prepareReachSolve(
  reacher: IReacher,
  solver: IAutoMovieMotionChain.IMethod,
): ISolve {
  if (reacher.links.length === 1) return prepareSingle(reacher);
  if (solver.type === "twoBone") return prepareTwoBone(reacher);
  if (solver.type === "fabrik") return prepareFabrik(reacher, solver);
  return prepareCcd(reacher, solver);
}

/*
 * Prepare the asked attitude kept: the chain short of the tip brings the tip's
 * origin to where the attitude puts it, and the tip takes the attitude within
 * its limit.
 */
function prepareAttitude(
  reacher: IReacher,
  solver: IAutoMovieMotionChain.IMethod,
): IAttitude {
  const n: number = reacher.links.length;
  const tip: ILink = reacher.links[n - 1]!;
  const inverseRest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    tip.rest.rotation,
  );
  const shorter: ISolve | null =
    n > 1
      ? prepareReachSolve(
          prepareReacher(
            reacher.links.slice(0, -1),
            reacher.segments.slice(0, -1),
          ),
          solver,
        )
      : null;
  return (
    goal: IGoal,
    start: readonly IAutoMovieQuaternion[],
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionChain.IReachResult => {
    const asked: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.normalize(rotation);
    // The tip's origin is where the attitude puts it for the point to land
    // on the target; the links before it reach that origin.
    const rotations: IAutoMovieQuaternion[] =
      shorter === null
        ? [...start]
        : [
            ...shorter(
              {
                parent: goal.parent,
                target: AutoMovieEngineVector3.subtract(
                  goal.target,
                  reacher.tipOffset(asked),
                ),
                ...(goal.pole === undefined ? {} : { pole: goal.pole }),
              },
              start.slice(0, n - 1),
            ).rotations,
            start[n - 1]!,
          ];
    const placed: IAutoMovieRigidTransform[] = reacher.frames(goal, rotations);
    const parent: IAutoMovieRigidTransform =
      n > 1 ? placed[n - 2]! : goal.parent;
    rotations[n - 1] = tip.project(
      AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            inverseRest,
            AutoMovieEngineQuaternion.inverse(parent.rotation),
          ),
          asked,
        ),
      ),
    );
    const frame: IAutoMovieRigidTransform = tip.child(
      parent,
      rotations[n - 1]!,
    );
    return {
      rotations,
      residual: AutoMovieEngineVector3.distance(
        reacher.tipPoint(frame),
        goal.target,
      ),
      turn:
        (AutoMovieEngineQuaternion.angle(frame.rotation, asked) * 180) /
        Math.PI,
    };
  };
}

/*
 * Prepare one link turned so the point lies on the line from its origin to the
 * target, held within its limit.
 */
function prepareSingle(reacher: IReacher): ISolve {
  const link: ILink = reacher.links[0]!;
  const hasLength: boolean = reacher.segments[0]!.length > NONE;
  return (
    goal: IGoal,
    start: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const rotations: IAutoMovieQuaternion[] = [...start];
    const placed: IAutoMovieRigidTransform = link.child(
      goal.parent,
      rotations[0]!,
    );
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.target,
      placed.position,
    );
    if (hasLength && AutoMovieEngineVector3.length(to) > NONE)
      rotations[0] = link.spun(
        goal.parent,
        rotations[0]!,
        fromTo(reacher.tipOffset(placed.rotation), to),
      );
    return reacher.unchanged(goal, rotations);
  };
}

/*
 * Prepare the two-link closed form. The middle joint is placed by the law of
 * cosines in the bend plane, the first link turned onto it (and, before a
 * hinge, rolled so the hinge's axis stands normal to the plane), then the
 * second link turned onto the target, each held within its limit.
 */
function prepareTwoBone(reacher: IReacher): ISolve {
  const first: ILink = reacher.links[0]!;
  const second: ILink = reacher.links[1]!;
  const firstSegment: ISegment = reacher.segments[0]!;
  const a: number = firstSegment.length;
  const b: number = reacher.segments[1]!.length;
  if (a <= NONE || b <= NONE)
    throw new RangeError(
      `A two-bone reach needs both links to have length, not ${a} and ${b} metres`,
    );
  const near: number = Math.abs(a - b);
  const far: number = reacher.total;
  const differenceSquared: number = (a - b) * far;
  const hinge: IAutoMovieVector3 | null =
    second.hinge === null
      ? null
      : AutoMovieEngineQuaternion.rotateVector(
          second.rest.rotation,
          second.hinge,
        );
  return (
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const span: IAutoMovieMotionChain.ISpan = { near, far };
    const rootFrame: IAutoMovieRigidTransform = first.child(
      goal.parent,
      rotations[0]!,
    );
    const root: IAutoMovieVector3 = rootFrame.position;
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.target,
      root,
    );
    const d: number = AutoMovieEngineVector3.length(toward);
    // Out of reach: the posture so far, never a chain laid straight or folded
    // toward a target it cannot meet.
    if (d > span.far + NONE || d < span.near - NONE || d <= NONE)
      return { ...reacher.unchanged(goal, [...rotations]), span };
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.scale(toward, 1 / d);
    const firstOffset: IAutoMovieVector3 = firstSegment.offset(
      rootFrame.rotation,
    );
    const side: IAutoMovieVector3 =
      goal.pole === undefined
        ? firstOffset
        : AutoMovieEngineVector3.subtract(goal.pole, root);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      side,
      AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(side, u)),
    );
    if (
      AutoMovieEngineVector3.length(across) <=
      1e-9 * Math.max(1, AutoMovieEngineVector3.length(side))
    )
      throw new RangeError(
        goal.pole === undefined
          ? "A two-bone reach of a straight chain along the line to its target needs a pole to name its bend plane"
          : "A two-bone reach's pole lies on the line from its root joint to its target",
      );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(across);
    const cosine: number =
      d >= far - NONE
        ? 1
        : d <= near + NONE
          ? Math.sign(a - b)
          : Math.max(-1, Math.min(1, (differenceSquared / d + d) / (2 * a)));
    const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
    const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(u, a * cosine),
        AutoMovieEngineVector3.scale(v, a * sine),
      ),
    );
    // The bend plane's two normals, along which a hinge's axis may stand; one
    // trial of none without a hinge.
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(u, v);
    const wanteds: readonly (IAutoMovieVector3 | null)[] =
      hinge === null
        ? [null]
        : [normal, AutoMovieEngineVector3.scale(normal, -1)];
    const firstTurn: IAutoMovieQuaternion = fromTo(
      firstOffset,
      AutoMovieEngineVector3.subtract(knee, root),
    );
    const firstRotation: IAutoMovieQuaternion = first.spun(
      goal.parent,
      rotations[0]!,
      firstTurn,
    );
    const firstPlaced: IAutoMovieRigidTransform = first.child(
      goal.parent,
      firstRotation,
    );
    let best: IAutoMovieMotionChain.IReachResult | null = null;
    for (const wanted of wanteds) {
      const trial: IAutoMovieQuaternion[] = [firstRotation, rotations[1]!];
      let placedRoot: IAutoMovieRigidTransform = firstPlaced;
      if (hinge !== null && wanted !== null) {
        // Roll the first link about its own segment so the hinge's axis
        // stands along the wanted normal.
        const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          firstSegment.offset(placedRoot.rotation),
        );
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          placedRoot.rotation,
          hinge,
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
          trial[0] = first.spun(
            goal.parent,
            trial[0]!,
            AutoMovieEngineQuaternion.prepareAxisAngle(along)(degrees),
          );
          placedRoot = first.child(goal.parent, trial[0]!);
        }
      }
      // The second link onto the target from where the middle joint now is.
      const middle: IAutoMovieRigidTransform = second.child(
        placedRoot,
        trial[1]!,
      );
      const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        goal.target,
        middle.position,
      );
      if (AutoMovieEngineVector3.length(to) > NONE)
        trial[1] = second.spun(
          placedRoot,
          trial[1]!,
          fromTo(reacher.tipOffset(middle.rotation), to),
        );
      const result: IAutoMovieMotionChain.IReachResult = {
        ...reacher.unchanged(goal, trial),
        span,
      };
      if (best === null || result.residual < best.residual) best = result;
    }
    return best!;
  };
}

/*
 * The degrees between each link's segment and the next link's segment with the
 * next link at rest, the bend the rig itself builds in; zero for the last link
 * and wherever a segment has no length.
 */
function restBends(reacher: IReacher): number[] {
  const { links, segments }: IReacher = reacher;
  const n: number = links.length;
  return links.map((_: ILink, i: number): number => {
    if (i + 1 >= n) return 0;
    const own: ISegment = segments[i]!;
    const next: ISegment = segments[i + 1]!;
    if (own.length <= NONE || next.length <= NONE) return 0;
    const a: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      own.local,
      1 / own.length,
    );
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      next.offset(links[i + 1]!.rest.rotation),
      1 / next.length,
    );
    return (
      (Math.atan2(
        AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(a, b)),
        AutoMovieEngineVector3.dot(a, b),
      ) *
        180) /
      Math.PI
    );
  });
}

/*
 * Prepare a direction held within a cone of some degrees about an axis: the
 * direction itself inside it, else turned toward the axis, in their common
 * plane, to the cone's edge.
 */
function prepareWithinCone(
  degrees: number,
): (
  direction: IAutoMovieVector3,
  axis: IAutoMovieVector3,
) => IAutoMovieVector3 {
  if (degrees >= 180)
    return (direction: IAutoMovieVector3): IAutoMovieVector3 => direction;
  const radians: number = (degrees * Math.PI) / 180;
  const edge: number = Math.cos(radians);
  const rise: number = Math.sin(radians);
  return (
    direction: IAutoMovieVector3,
    axis: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const cosine: number = AutoMovieEngineVector3.dot(direction, axis);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      direction,
      AutoMovieEngineVector3.scale(axis, cosine),
    );
    const sine: number = AutoMovieEngineVector3.length(across);
    if (
      (Math.atan2(sine, cosine) * 180) / Math.PI <= degrees ||
      sine <= ALIGNED
    )
      return direction;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(axis, edge),
      AutoMovieEngineVector3.scale(across, rise / sine),
    );
  };
}

/*
 * Prepare forward and backward reaching (Aristidou and Lasenby 2011). The
 * backward pass lays each segment, tip to root, at its length from the one
 * after it, starting from the target, its direction held within the next link's
 * swing reach and rest bend of the segment after it, as Godot's cone limitation
 * bounds it; the forward pass turns each link, root to tip, so its segment
 * points at the laid joint, and holds it within its exact limit, so the next
 * link starts where the limited link really puts it. With a pole, the first
 * backward pass starts each interior joint a segment's length toward the
 * pole's side of the line from the root joint to the target, so a chain lying
 * straight along that line bends toward it; without one, such a chain has no
 * bend plane and stays, with its residual.
 */
function prepareFabrik(
  reacher: IReacher,
  solver: IAutoMovieMotionChain.ISolver,
): ISolve {
  const { links, segments, total, tipPoint }: IReacher = reacher;
  const length: number[] = segments.map((segment): number => segment.length);
  const { iterations, tolerance }: IAutoMovieMotionChain.ISolver = solver;
  const n: number = links.length;
  const within: ((
    direction: IAutoMovieVector3,
    axis: IAutoMovieVector3,
  ) => IAutoMovieVector3)[] = restBends(reacher).map(
    (bend: number, i: number) =>
      prepareWithinCone(i + 1 < n ? bend + links[i + 1]!.reach : 180),
  );
  return (
    goal: IGoal,
    begun: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const rotations: IAutoMovieQuaternion[] = [...begun];
    const start: IAutoMovieVector3[] = reacher.joints(
      reacher.frames(goal, rotations),
    );
    let residual: number = AutoMovieEngineVector3.distance(
      start[n]!,
      goal.target,
    );
    if (AutoMovieEngineVector3.distance(start[0]!, goal.target) > total + NONE)
      return { rotations, residual };
    const lean: IAutoMovieVector3 | null = poleSide(goal, start[0]!);
    for (
      let pass: number = 0;
      pass < iterations && residual > tolerance;
      ++pass
    ) {
      const posed: IAutoMovieVector3[] =
        pass === 0 ? start : reacher.joints(reacher.frames(goal, rotations));
      const laid: IAutoMovieVector3[] = posed.map(
        (p: IAutoMovieVector3, i: number): IAutoMovieVector3 =>
          pass === 0 && lean !== null && i > 0 && i < n
            ? AutoMovieEngineVector3.add(
                p,
                AutoMovieEngineVector3.scale(lean, length[i]!),
              )
            : p,
      );
      laid[n] = goal.target;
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
            : AutoMovieEngineVector3.subtract(posed[i]!, posed[i + 1]!);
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
            along = within[i]!(along, AutoMovieEngineVector3.normalize(after));
        }
        laid[i] = AutoMovieEngineVector3.subtract(
          laid[i + 1]!,
          AutoMovieEngineVector3.scale(along, length[i]!),
        );
      }
      let frame: IAutoMovieRigidTransform = goal.parent;
      for (let i: number = 0; i < n; ++i) {
        const link: ILink = links[i]!;
        if (length[i]! > NONE) {
          const placed: IAutoMovieRigidTransform = link.child(
            frame,
            rotations[i]!,
          );
          const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            laid[i + 1]!,
            placed.position,
          );
          if (AutoMovieEngineVector3.length(to) > NONE)
            rotations[i] = link.spun(
              frame,
              rotations[i]!,
              fromTo(segments[i]!.offset(placed.rotation), to),
            );
        }
        frame = link.child(frame, rotations[i]!);
      }
      // The forward pass ends on the tip's frame: the residual is read from it
      // rather than from a second walk of the chain.
      residual = AutoMovieEngineVector3.distance(tipPoint(frame), goal.target);
    }
    return { rotations, residual };
  };
}

/*
 * The unit direction from the line through the root joint and the target
 * toward the pole; none without a pole, or with one on that line.
 */
function poleSide(
  goal: IGoal,
  root: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  if (goal.pole === undefined) return null;
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.target,
    root,
  );
  const side: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.pole,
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
 * Prepare cyclic coordinate descent: each link, tip to root, turned so the point
 * lies on the line from its origin to the target, and held within its limit. A
 * link's turn moves only the links after it, so the frames before it stay as
 * they were, and the point follows the link's actual turn about its origin.
 */
function prepareCcd(
  reacher: IReacher,
  solver: IAutoMovieMotionChain.ISolver,
): ISolve {
  const { links, total, tipPoint }: IReacher = reacher;
  const { iterations, tolerance }: IAutoMovieMotionChain.ISolver = solver;
  const n: number = links.length;
  return (
    goal: IGoal,
    begun: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const rotations: IAutoMovieQuaternion[] = [...begun];
    const start: IAutoMovieRigidTransform[] = reacher.frames(goal, rotations);
    const startPoint: IAutoMovieVector3 = tipPoint(start[n - 1]!);
    let residual: number = AutoMovieEngineVector3.distance(
      startPoint,
      goal.target,
    );
    if (
      AutoMovieEngineVector3.distance(start[0]!.position, goal.target) >
      total + NONE
    )
      return { rotations, residual };
    for (
      let pass: number = 0;
      pass < iterations && residual > tolerance;
      ++pass
    ) {
      const placed: IAutoMovieRigidTransform[] =
        pass === 0 ? start : reacher.frames(goal, rotations);
      let point: IAutoMovieVector3 =
        pass === 0 ? startPoint : tipPoint(placed[n - 1]!);
      for (let i: number = n - 1; i >= 0; --i) {
        const parent: IAutoMovieRigidTransform =
          i > 0 ? placed[i - 1]! : goal.parent;
        const origin: IAutoMovieVector3 = placed[i]!.position;
        const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          point,
          origin,
        );
        const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          goal.target,
          origin,
        );
        if (
          AutoMovieEngineVector3.length(from) <= NONE ||
          AutoMovieEngineVector3.length(to) <= NONE
        )
          continue;
        const was: IAutoMovieQuaternion = placed[i]!.rotation;
        rotations[i] = links[i]!.spun(parent, rotations[i]!, fromTo(from, to));
        const turned: IAutoMovieRigidTransform = links[i]!.child(
          parent,
          rotations[i]!,
        );
        // The point turns with the link's actual turn, after its limit.
        point = AutoMovieEngineVector3.add(
          origin,
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.multiply(
              turned.rotation,
              AutoMovieEngineQuaternion.inverse(was),
            ),
            from,
          ),
        );
        placed[i] = turned;
      }
      residual = AutoMovieEngineVector3.distance(point, goal.target);
    }
    return { rotations, residual };
  };
}

interface IAimRay {
  origin: IAutoMovieVector3;
  direction: IAutoMovieVector3;
}

interface IAimed {
  ray: (tip: IAutoMovieRigidTransform) => IAimRay;
  read: (
    parent: IAutoMovieRigidTransform,
    rotations: readonly IAutoMovieQuaternion[],
  ) => IAimRay;
}

function prepareAimed(
  links: readonly ILink[],
  axis: IAutoMovieVector3,
  offset: IAutoMovieRigidTransform | undefined,
): IAimed {
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  if (!(AutoMovieEngineVector3.length(unit) > 0))
    throw new RangeError("Give the aim a finite nonzero axis.");
  const direction: IAutoMovieVector3 =
    offset === undefined
      ? unit
      : AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.normalize(offset.rotation),
          unit,
        );
  const origin: IAutoMovieVector3 | undefined =
    offset === undefined
      ? undefined
      : AutoMovieEngineVector3.copy(offset.position);
  function ray(tip: IAutoMovieRigidTransform): IAimRay {
    return {
      origin:
        origin === undefined
          ? tip.position
          : AutoMovieEngineVector3.add(
              tip.position,
              AutoMovieEngineQuaternion.rotateVector(tip.rotation, origin),
            ),
      direction: AutoMovieEngineQuaternion.rotateVector(
        tip.rotation,
        direction,
      ),
    };
  }
  return {
    ray,
    read: (parent, rotations): IAimRay => {
      let tip: IAutoMovieRigidTransform = parent;
      for (let i: number = 0; i < links.length; ++i)
        tip = links[i]!.child(tip, rotations[i]!);
      return ray(tip);
    },
  };
}

/* Ozz Animation 744eb9d99f60, src/animation/runtime/ik_aim_job.cc (MIT),
 * ComputeOffsettedForward and IKAimJob::Run. The offset ray intersects the
 * target sphere before the weighted correction is applied at each pivot.
 */
function prepareWeightedAim(
  links: readonly ILink[],
  read: IAimed["read"],
  weights: readonly number[],
): (
  goal: AutoMovieEngineMotionChain.IAimGoal,
) => IAutoMovieMotionChain.IAimResult {
  if (
    weights.length !== links.length ||
    weights.some((weight): boolean => !(weight >= 0 && weight <= 1))
  )
    throw new RangeError("Give one aim weight in [0, 1] per link.");
  const shares: readonly number[] = [...weights];
  return (goal): IAutoMovieMotionChain.IAimResult => {
    if (goal.base.length !== links.length)
      throw new RangeError("A chain solve needs one articulation per link.");
    const rotations: IAutoMovieQuaternion[] = goal.base.map(
      (q, i): IAutoMovieQuaternion =>
        shares[i] === 0
          ? AutoMovieEngineQuaternion.copy(q)
          : links[i]!.project(AutoMovieEngineQuaternion.normalize(q)),
    );
    let aimed: IAimRay = read(goal.parent, rotations);
    let parent: IAutoMovieRigidTransform = goal.parent;
    for (let i: number = 0; i < links.length; ++i) {
      const link: ILink = links[i]!;
      const placed: IAutoMovieRigidTransform = link.child(
        parent,
        rotations[i]!,
      );
      const weight: number = shares[i]!;
      if (weight !== 0) {
        const corrected: ITurn | null = offsetAimTurn(
          aimed,
          placed.position,
          goal,
        );
        if (corrected !== null && corrected.degrees > 0) {
          const full: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.prepareAxisAngle(corrected.axis)(
              corrected.degrees,
            );
          const rotation: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.normalize({
              x: full.x * weight,
              y: full.y * weight,
              z: full.z * weight,
              w: 1 + (full.w - 1) * weight,
            });
          rotations[i] = link.spun(parent, rotations[i]!, rotation);
          parent = link.child(parent, rotations[i]!);
          const delta: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.multiply(
              parent.rotation,
              AutoMovieEngineQuaternion.inverse(placed.rotation),
            );
          aimed = {
            origin: AutoMovieEngineVector3.add(
              placed.position,
              AutoMovieEngineQuaternion.rotateVector(
                delta,
                AutoMovieEngineVector3.subtract(aimed.origin, placed.position),
              ),
            ),
            direction: AutoMovieEngineQuaternion.rotateVector(
              delta,
              aimed.direction,
            ),
          };
          continue;
        }
      }
      parent = placed;
    }
    return { rotations, residual: aimDifference(aimed, goal.target).degrees };
  };
}

function offsetAimTurn(
  ray: IAimRay,
  pivot: IAutoMovieVector3,
  goal: AutoMovieEngineMotionChain.IAimGoal,
): ITurn | null {
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.target,
    pivot,
  );
  const range: number = AutoMovieEngineVector3.length(toward);
  if (range === 0) return null;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    ray.origin,
    pivot,
  );
  const along: number = AutoMovieEngineVector3.dot(offset, ray.direction);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    offset,
    AutoMovieEngineVector3.scale(ray.direction, along),
  );
  const radius: number = AutoMovieEngineVector3.length(across);
  if (radius > range) return null;
  const ratio: number = radius / range;
  const projected: number = range * Math.sqrt((1 - ratio) * (1 + ratio));
  if (projected <= along) return null;
  return aimTurn(
    {
      origin: pivot,
      direction: AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(
          across,
          AutoMovieEngineVector3.scale(ray.direction, projected),
        ),
      ),
    },
    goal,
  );
}

interface IAimDifference {
  cross: IAutoMovieVector3;
  sine: number;
  degrees: number;
}

function aimDifference(
  ray: IAimRay,
  target: IAutoMovieVector3,
): IAimDifference {
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    target,
    ray.origin,
  );
  if (AutoMovieEngineVector3.length(toward) === 0)
    throw new RangeError(
      "A chain aim's target lies at its aimed axis's origin",
    );
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(toward);
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    ray.direction,
    direction,
  );
  const sine: number = AutoMovieEngineVector3.length(cross);
  const cosine: number = AutoMovieEngineVector3.dot(ray.direction, direction);
  const degrees: number =
    sine <= ALIGNED && cosine > 0
      ? 0
      : (Math.atan2(sine, cosine) * 180) / Math.PI;
  return { cross, sine, degrees };
}

function aimTurn(
  ray: IAimRay,
  goal: AutoMovieEngineMotionChain.IAimGoal,
): ITurn {
  const { cross, sine, degrees }: IAimDifference = aimDifference(
    ray,
    goal.target,
  );
  if (degrees === 0) return { axis: ray.direction, degrees };
  if (sine > ALIGNED)
    return { axis: AutoMovieEngineVector3.scale(cross, 1 / sine), degrees };
  const up: IAutoMovieVector3 | undefined = goal.up;
  if (up === undefined)
    throw new RangeError(
      "Give the chain aim an up axis for an antiparallel turn.",
    );
  const pointing: IAutoMovieVector3 = ray.direction;
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    up,
    AutoMovieEngineVector3.scale(
      pointing,
      AutoMovieEngineVector3.dot(up, pointing),
    ),
  );
  if (!(AutoMovieEngineVector3.length(across) > ALIGNED))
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
  const corner: number = AutoMovieEngineKinematics.swingConeAngle(
    widest(c.flexion),
    widest(c.abduction),
  );
  return c.swingDeg === undefined || c.swingDeg === null
    ? corner
    : Math.min(corner, c.swingDeg);
}

/*
 * A range's angle farthest from zero, degrees; zero for none.
 */
function widest(range: IAutoMovieAngleRange | null): number {
  return range === null
    ? 0
    : Math.max(Math.abs(range.min), Math.abs(range.max));
}

/*
 * Prepare an articulation's projection onto its link's limit; the articulation
 * itself when it already lies inside.
 */
function prepareProject(
  limit: IAutoMovieJointLimitRotation,
  axes: IAutoMovieJointAxes,
): (q: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  if (limit.type === "free")
    return (q: IAutoMovieQuaternion): IAutoMovieQuaternion => q;
  if (limit.type === "clinical") return prepareClinical(limit.constraint, axes);
  return prepareSwingTwist(
    axes.twist,
    limit.type === "cone" ? limit.swing : (limit.limit.reach ?? 180),
    limit.type === "cone" ? limit.twist : limit.limit.twist,
  );
}

/*
 * Prepare an articulation held within clinical boxes on its axes: each angle
 * within its box (an axis without a box held at 0) and, under a combined swing
 * cap, the flexion and abduction move toward the box point nearest neutral
 * until their swing meets the cap.
 */
function prepareClinical(
  constraint: IAutoMovieJointLimitClinical["constraint"],
  axes: IAutoMovieJointAxes,
): (q: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  const decompose: (q: IAutoMovieQuaternion) => IClinicalAngles =
    AutoMovieEngineKinematics.prepareDecomposeJointRotation(axes);
  const compose: (angles: IClinicalAngles) => IAutoMovieQuaternion =
    AutoMovieEngineKinematics.prepareJointToQuaternion(axes);
  const flexion: (angle: number) => number = prepareBoxed(constraint.flexion);
  const abduction: (angle: number) => number = prepareBoxed(
    constraint.abduction,
  );
  const twist: (angle: number) => number = prepareBoxed(constraint.twist);
  const cap: number | null = constraint.swingDeg ?? null;
  const neutralFlexion: number = flexion(0);
  const neutralAbduction: number = abduction(0);
  if (
    cap !== null &&
    AutoMovieEngineKinematics.swingConeAngle(neutralFlexion, neutralAbduction) >
      cap
  )
    throw new RangeError(
      "A chain's clinical joint boxes do not meet its swing cap.",
    );
  const blend: ((flexion: number, abduction: number) => number) | undefined =
    cap === null
      ? undefined
      : AutoMovieEngineKinematics.prepareSwingConeBlend(
          neutralFlexion,
          neutralAbduction,
          cap,
        );
  return (q: IAutoMovieQuaternion): IAutoMovieQuaternion => {
    const read: IClinicalAngles = decompose(q);
    const held: IClinicalAngles = {
      ...read,
      flexion: flexion(read.flexion),
      abduction: abduction(read.abduction),
      twist: twist(read.twist),
    };
    const share: number = blend?.(held.flexion, held.abduction) ?? 1;
    if (share < 1) {
      held.flexion = neutralFlexion + (held.flexion - neutralFlexion) * share;
      held.abduction =
        neutralAbduction + (held.abduction - neutralAbduction) * share;
    }
    if (
      held.flexion === read.flexion &&
      held.abduction === read.abduction &&
      held.twist === read.twist
    )
      return q;
    return compose(held);
  };
}

/*
 * Prepare an angle held within its box; 0 without one.
 */
function prepareBoxed(
  range: IAutoMovieAngleRange | null,
): (angle: number) => number {
  if (range === null) return (): number => 0;
  const { min, max } = range;
  return (angle: number): number => Math.min(max, Math.max(min, angle));
}

/*
 * Prepare an articulation held within a swing reach and a twist interval about a
 * twist axis: split into a swing and a twist (q = swing · twist, Dobrowolski
 * 2015), the twist's angle held within its interval and the swing's within its
 * reach about its own axis, then recomposed.
 */
function prepareSwingTwist(
  axis: IAutoMovieVector3,
  reach: number,
  interval: IAutoMovieAngleRange,
): (q: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  const holdTwist: (angle: number) => number = prepareBoxed(interval);
  const twisted: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(unit);
  return (q: IAutoMovieQuaternion): IAutoMovieQuaternion => {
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
      norm === 0
        ? 0
        : (2 * Math.atan2(along / norm, q.w / norm) * 180) / Math.PI;
    if (twist > 180) twist -= 360;
    if (twist <= -180) twist += 360;
    const swingW: number = Math.min(1, Math.abs(swingQ.w));
    const swing: number = (2 * Math.acos(swingW) * 180) / Math.PI;
    const heldTwist: number = holdTwist(twist);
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
        AutoMovieEngineQuaternion.prepareAxisAngle(swingAxis)(heldSwing),
        twisted(heldTwist),
      ),
    );
  };
}
