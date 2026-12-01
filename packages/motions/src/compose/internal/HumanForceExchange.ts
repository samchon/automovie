import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionAirborneRotation,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanForceSite,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanForce } from "../../perform/internal/HumanForce";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanTrunkPose } from "./HumanTrunkPose";
import { readHumanFoot } from "../../posture/internal/readHumanFoot";

/*
 * The mechanics of a force exchanged through grips, behind
 * `AutoMovieMotionHumanForce`: a base's extent, the pendulum drawn by a pull,
 * the swing over a fulcrum, a pull's sustained records, and a pulled body's
 * answer (resisted, drawn, thrown) built from one tip of the whole body about
 * its ankles.
 *
 * - **Off-balancing.** The partner is a linear inverted pendulum of its own
 *   mass `M` and eigenfrequency `ω = sqrt(g / l)` (Hof, Gazendam and Sinke
 *   2005). A constant horizontal pull `F` from rest gives `x(t) = (F / M
 *   ω²)(cosh ωt - 1)` along the pull, and the extrapolated centre leaves the
 *   base `e` from the centre at `T = ln(1 + e M ω² / F) / ω`.
 * - **Resistance.** The pull at grip height `h` shifts the centre of pressure
 *   `F h / (M g)` toward the pull (static moment balance); the body leans back
 *   by that shift while it stays inside the base behind.
 * - **Throw.** Once the base is broken, the body turns about the thrower's
 *   fulcrum as a rigid body, `I φ'' = M g r sin φ + τ`, from the momentum the
 *   pull left, until its centre comes level with the fulcrum (`φ = π / 2`),
 *   then flies on the parabola with its angular momentum kept until its lowest
 *   joint reaches the floor.
 *
 * Standing with the feet side by side, the centre moves along the facing by
 * the whole body's tip about the ankles, and across it by the pelvis carried
 * sideways over the planted legs (Winter 1995, "Human balance and posture
 * control during standing and walking", Gait Posture 3:193).
 *
 * The pull, the break and the resistance are closed forms; the swing and the
 * flight are the physical phases, integrated once per answer and read by time.
 * An answer is memoized per context and start, so the reader and the commands
 * that share it solve it once.
 */
export namespace HumanForceExchange {
  /*
   * A base's extent along a horizontal direction: the distance the centre's
   * floor point travels along it before it leaves the convex hull of the
   * support points, heights ignored; zero outside the hull or for a hull of
   * fewer than three corners.
   */
  export function edge(
    centre: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    support: readonly IAutoMovieVector3[],
  ): number {
    const hull: IAutoMovieVector3[] = AutoMovieEngineMath.convexHull2D(support);
    if (hull.length < 3) return 0;
    let nearest: number = Number.POSITIVE_INFINITY;
    let inside: boolean = true;
    for (let i: number = 0; i < hull.length; i++) {
      const a: IAutoMovieVector3 = hull[i]!;
      const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      const ex: number = b.x - a.x;
      const ez: number = b.z - a.z;

      // Counter-clockwise hull: the inside is on each edge's left.
      const side: number = ex * (centre.z - a.z) - ez * (centre.x - a.x);
      if (side < 0) inside = false;
      const denominator: number = direction.x * ez - direction.z * ex;
      if (Math.abs(denominator) <= Number.EPSILON) continue;
      const t: number =
        ((a.x - centre.x) * ez - (a.z - centre.z) * ex) / denominator;
      const u: number =
        ((a.x - centre.x) * direction.z - (a.z - centre.z) * direction.x) /
        denominator;
      if (t > 0 && u >= 0 && u <= 1) nearest = Math.min(nearest, t);
    }
    return inside && nearest < Infinity ? nearest : 0;
  }

  /*
   * The centre's state along a constant pull from rest at `t` seconds: the
   * offset `a (cosh ωt - 1)` with `a = F / M ω²`, the speed and the
   * extrapolated offset; negative seconds read the rest state.
   */
  export function drawn(
    props: IAutoMovieMotionHumanForce.IDrawnProps,
  ): IAutoMovieMotionHumanForce.IDrawnResult {
    const w: number = props.frequency;
    const a: number = props.force / (props.mass * w * w);
    const phase: number = w * Math.max(0, props.seconds);
    const offset: number = a * (Math.cosh(phase) - 1);
    const speed: number = a * w * Math.sinh(phase);
    return { offset, speed, extrapolated: offset + speed / w };
  }

  /*
   * A throw's swing over the fulcrum, `I φ'' = M g r sin φ + τ` with `I = I_c
   * + M r²`, integrated once by fourth-order Runge-Kutta at the engine's
   * trajectory step in spans of the pendulum's time scale `sqrt(I / M g r)`,
   * released at the first second `φ` reaches `π / 2`, bisected to the step's
   * square; null when the rate falls to zero before the release after the
   * pull's drive has ended.
   */
  export function swing(props: ISwingProps): ISwing | null {
    const { mass, radius } = props;
    const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    const moment: number = props.inertia + mass * radius * radius;
    const k: number = (mass * gravity * radius) / moment;
    const span: number = 1 / Math.sqrt(k);
    const until: number = props.until ?? 0;
    const drive: number = (props.torque ?? 0) / moment;
    function rate(
      t: number,
      x: readonly number[],
    ): IAutoMovieIntegrateMotionTrajectory.IRate {
      return {
        dx: [x[1]!, k * Math.sin(x[0]!) + (t < until ? drive : 0)],
      };
    }
    const spans: IAutoMovieIntegrateMotionTrajectory.ITrajectory[] = [];
    let start: readonly number[] = [props.angle, props.rate];
    let t0: number = 0;
    for (;;) {
      const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f: rate,
          x0: start,
          t0,
          t1: t0 + span,
          h: AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep(),
        });
      spans.push(trajectory);
      const end: readonly number[] = trajectory.at(t0 + span).x;
      if (end[0]! >= Math.PI / 2) break;
      // While the pull still drives it, a body carried the other way by the
      // momentum it broke with is turned back; with the pull gone, a rate
      // fallen to none is a swing that has stopped.
      if (end[1]! <= 0 && t0 + span >= until) return null;
      start = end;
      t0 += span;
    }
    function at(seconds: number): readonly number[] {
      const index: number = Math.min(
        spans.length - 1,
        Math.max(0, Math.floor(seconds / span)),
      );
      return spans[index]!.at(seconds).x;
    }
    const last: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      spans[spans.length - 1]!;
    const release: number = AutoMovieEngineMath.bracketedBisection(
      (seconds: number): boolean => at(seconds)[0]! < Math.PI / 2,
      last.t0,
      last.t1,
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep() ** 2,
    );
    return {
      release,
      sample: (seconds: number): ISwingState => {
        const read: readonly number[] = at(Math.min(release, seconds));
        return { angle: read[0]!, rate: read[1]! };
      },
    };
  }

  /*
   * A pull as the force input's sustained records, one per grip site, spread
   * equally over them and constant over the window; none for no site.
   */
  export function sustained(props: {
    subject: string;
    sites: readonly IAutoMovieHumanForceSite.Input[];
    direction: IAutoMovieVector3;
    force: number;
    from: number;
    to: number;
  }): IAutoMovieMotionHumanForceSustainedInput[] {
    const each: number =
      props.sites.length === 0 ? 0 : props.force / props.sites.length;
    return props.sites.map(
      (
        site: IAutoMovieHumanForceSite.Input,
      ): IAutoMovieMotionHumanForceSustainedInput => ({
        kind: "sustained",
        subject: props.subject,
        at: site,
        from: props.from,
        to: props.to,
        force: {
          type: "constant",
          value: AutoMovieEngineVector3.scale(props.direction, each),
        },
      }),
    );
  }

  /*
   * A force site's world point on resolved bones.
   */
  export function site(
    body: Pick<IAutoMovieMotionHumanBody, "surfaces">,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    at: IAutoMovieHumanForceSite,
  ): IAutoMovieVector3 {
    if (at.type === "bone") {
      const bone: IAutoMovieResolvedBone = bones.get(at.bone)!;
      return AutoMovieEngineVector3.add(
        bone.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, at.point),
      );
    }
    const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"][typeof at.region] =
      body.surfaces.regions[at.region];
    return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
      frame,
      bones.get(frame.bone)!,
    );
  }

  /*
   * A standing body as the pendulum the pull draws: its mass, eigenfrequency,
   * centre, base and the midpoint of its ankles, read on resolved bones.
   */
  export function stance(
    body: IAutoMovieMotionHumanBody,
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IStance {
    const model: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
    const frequency: number =
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
        AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
          body.measure.hipHeight,
        ),
      );
    const centre: IAutoMovieVector3 =
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
        model,
        bones as Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
      );
    const base: IAutoMovieVector3[] = readHumanFoot(body, bones as Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>).base();
    const left: IAutoMovieResolvedBone | undefined = bones.get("leftFoot");
    const right: IAutoMovieResolvedBone | undefined = bones.get("rightFoot");
    const pivot: IAutoMovieVector3 =
      left === undefined || right === undefined
        ? { x: centre.x, y: 0, z: centre.z }
        : AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(left.worldPosition, right.worldPosition),
            0.5,
          );
    return { model, frequency, centre, base, pivot };
  }

  /*
   * A partner's stance where the performance places it at a film second.
   */
  export function partner(
    reader: IAutoMovieMotionHumanPerformerReader,
    seconds: number,
  ): IStance {
    return stance(reader.body, reader.bones(seconds));
  }

  /*
   * The pulled body's answer from `from` seconds since the action's start,
   * memoized per context, start and stated outcome.
   *
   * Refuses with `parameter` on `outcome` when no sustained pull acts on the
   * body from `from` on, when a stated resist passes the base behind (with
   * the force range that can be resisted), or when a stated drawn pull ends
   * before the base breaks (with the force that breaks it in time).
   */
  export function answer(
    context: IAutoMovieMotionHumanActionContext,
    from: number,
    stated?: IAutoMovieMotionHumanForce.Outcome,
  ): IAnswer {
    let byContext: Map<string, IAnswer> | undefined = ANSWERS.get(context);
    if (byContext === undefined) {
      byContext = new Map();
      ANSWERS.set(context, byContext);
    }
    const key: string = `${from}/${stated ?? ""}`;
    const kept: IAnswer | undefined = byContext.get(key);
    if (kept !== undefined) return kept;
    const made: IAnswer = solve(context, from, stated);
    byContext.set(key, made);
    return made;
  }

  /*
   * A drawn body's throw over a thrower's fulcrum from its break, memoized on
   * the answer.
   *
   * Refuses with `participant` on `fulcrum` when the thrower is not placed at
   * the break, and with `parameter` on `outcome` when the swing stops before
   * the vertical.
   */
  export function thrown(
    context: IAutoMovieMotionHumanActionContext,
    answered: IAnswer,
    fulcrum: IAutoMovieMotionHumanForce.IFulcrum,
  ): IThrow {
    const key: string = `${fulcrum.by}/${fulcrum.fulcrum}`;
    const kept: IThrow | undefined = answered.throws.get(key);
    if (kept !== undefined) return kept;
    const made: IThrow = throwOver(context, answered, fulcrum);
    answered.throws.set(key, made);
    return made;
  }

  /*
   * A throw's entry (tsukuri): how far the thrower's root moves so its
   * fulcrum region stands across the floor at the partner's region and down
   * at the partner's centre of mass, as the thrower's hips go below the
   * thrown body's in a hip or shoulder throw (Kano, Kodokan Judo, 1986). The
   * partner is read where the performance places it at the film second, the
   * fulcrum on the thrower's posture. The root only goes down: a fulcrum
   * already below the partner's centre is not raised.
   */
  export function entry(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      posture: IAutoMovieMotionHumanPosture;
      seconds: number;
      partner: string;
      fulcrum: AutoMovieHumanoidRegion;
      on: AutoMovieHumanoidRegion;
    },
  ): IAutoMovieVector3 {
    const reader: IAutoMovieMotionHumanPerformerReader = context.performer(
      props.partner,
    );
    const theirs: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      reader.bones(props.seconds);
    const region: IAutoMovieVector3 = site(reader.body, theirs, {
      type: "region",
      region: props.on,
    });
    const centre: IAutoMovieVector3 = stance(reader.body, theirs).centre;
    const fulcrum: IAutoMovieVector3 = site(
      context.body,
      poseBones(
        context.body,
        resolveHumanPosture.seeded(
          context.body,
          props.posture,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
        ).pose,
      ),
      { type: "region", region: props.fulcrum },
    );
    return {
      x: region.x - fulcrum.x,
      y: Math.min(0, centre.y - fulcrum.y),
      z: region.z - fulcrum.z,
    };
  }

  /*
   * A posture written by its achieved clinical angles with its limb goals
   * cleared, so it turns as a rigid body.
   */
  export function frozen(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    const pose = resolveHumanPosture.seeded(
      body,
      posture,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of pose.joints as readonly IAutoMovieJointPose[])
      // A joint the pose leaves unset stands at clinical zero, as the
      // resolver itself reads it.
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    return { ...posture, joints, limbs: {} };
  }

  /** A swing's angle and rate. */
  export interface ISwingState {
    /** Radians from the vertical through the fulcrum. */
    angle: number;

    /** Radians per second. */
    rate: number;
  }

  /** A swing over a fulcrum, read by seconds since the break. */
  export interface ISwing {
    /** Seconds from the break to the release. */
    release: number;

    /** The state at a second, held at the release after it. */
    sample(seconds: number): ISwingState;
  }

  /** The swing's inputs. */
  export interface ISwingProps {
    mass: number;
    inertia: number;
    radius: number;
    angle: number;
    rate: number;
    torque?: number;
    until?: number;
    gravity?: number;
  }

  /** A standing body as a pendulum. */
  export interface IStance {
    model: IAutoMovieResolveCenterOfMass.IModel;
    frequency: number;
    centre: IAutoMovieVector3;
    base: IAutoMovieVector3[];
    pivot: IAutoMovieVector3;
  }

  /** A pulled body's answer, seconds since the answer's start. */
  export interface IAnswer {
    outcome: IAutoMovieMotionHumanForce.Outcome;
    onset: number;
    braced: number;
    broken: number;
    force: number;
    direction: IAutoMovieVector3;
    grip: number;
    span: number;
    stance: IStance;

    /*
     * The body moved by the answer at a second since the answer's start: the
     * counter-lean or the draw, held at the break.
     */
    move(posture: IAutoMovieMotionHumanPosture, seconds: number): IAutoMovieMotionHumanPosture;

    /* The centre's speed along the pull at the break. */
    speed: number;

    /* The throws read on this answer. */
    throws: Map<string, IThrow>;
  }

  /** A throw read by seconds since the break. */
  export interface IThrow {
    release: number;
    land: number;
    posture(seconds: number): IAutoMovieMotionHumanPosture;
  }
}

/*
 * The answers solved, per context.
 */
const ANSWERS: WeakMap<
  IAutoMovieMotionHumanActionContext,
  Map<string, HumanForceExchange.IAnswer>
> = new WeakMap();

/*
 * Solve a pulled body's answer (`HumanForceExchange.answer`).
 */
function solve(
  context: IAutoMovieMotionHumanActionContext,
  from: number,
  stated?: IAutoMovieMotionHumanForce.Outcome,
): HumanForceExchange.IAnswer {
  const body: IAutoMovieMotionHumanBody = context.body;

  // The pull: the sustained forces open at the start, or the first to open
  // after it, answered from its onset.
  function sustained(
    f: IAutoMovieMotionHumanForce,
  ): f is IAutoMovieMotionHumanSustainedForce {
    return f.kind === "sustained";
  }
  const later: IAutoMovieMotionHumanSustainedForce[] = (
    context.forces?.(from, Number.POSITIVE_INFINITY) ?? []
  ).filter(sustained);
  const opened: number = (context.forces?.(from, from) ?? []).some(sustained)
    ? 0
    : Math.min(
        Number.POSITIVE_INFINITY,
        ...later.map(
          (f: IAutoMovieMotionHumanSustainedForce): number =>
            f.from - context.start - from,
        ),
      );
  const open: IAutoMovieMotionHumanSustainedForce[] =
    opened === Infinity
      ? []
      : (context.forces?.(from + opened, from + opened) ?? []).filter(
          sustained,
        );
  const at: number = context.start + from + opened;
  const sum: IAutoMovieVector3 = open.reduce(
    (s: IAutoMovieVector3, f: IAutoMovieMotionHumanSustainedForce) =>
      AutoMovieEngineVector3.add(s, HumanForce.at(f, at)),
    { x: 0, y: 0, z: 0 },
  );
  const force: number = Math.hypot(sum.x, sum.z);
  if (open.length === 0 || force <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome",
      value: stated ?? null,
      feasible: null,
      reason: `an answer to a pull needs a sustained force on ${context.subject}, and none acts from ${from.toFixed(3)} s on`,
      fix: "give the pull as a sustained force on the performer (`AutoMovieMotionHumanForce.pull` on the partner's act, or the scene's forces)",
    });
  const direction: IAutoMovieVector3 = {
    x: sum.x / force,
    y: 0,
    z: sum.z / force,
  };
  const span: number =
    Math.min(
      ...open.map((f: IAutoMovieMotionHumanSustainedForce): number => f.to),
    ) - at;

  // The centre, the planted base and the pivot at the ankles, on the entry.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    context.entry.pose,
  );
  const stance: HumanForceExchange.IStance = HumanForceExchange.stance(
    body,
    bones,
  );
  const feet = context.entry.feet;
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(feet.left.ankle, feet.right.ankle),
    0.5,
  );
  const w: number = stance.frequency;
  const mass: number = stance.model.mass;
  const height: number = stance.centre.y - pivot.y;
  const forward: IAutoMovieVector3 = {
    x: Math.sin((entry.yaw * Math.PI) / 180),
    y: 0,
    z: Math.cos((entry.yaw * Math.PI) / 180),
  };
  // The body's right: +X is its left when it faces +Z.
  const right: IAutoMovieVector3 = { x: -forward.z, y: 0, z: forward.x };

  // The grips' mean height, where the pull acts.
  const grip: number =
    open
      .map(
        (f: IAutoMovieMotionHumanSustainedForce): number =>
          HumanForceExchange.site(body, bones, f.at).y,
      )
      .reduce((s: number, y: number): number => s + y, 0) / open.length;

  // The centre's shift across the facing per shift of the root, read on the
  // entry posture with its legs solved; the centre is read through an
  // iterative leg fit whose error is its place tolerance, so the forward
  // difference takes a step of sqrt(tolerance / height) of the centre's
  // height (Nocedal and Wright, Numerical Optimization, 2nd ed., 8.1). Read
  // once, when a draw across the facing first needs it.
  let across: number | undefined;
  function acrossShare(): number {
    if (across !== undefined) return across;
    const resolution: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution();
    const projection: ReturnType<typeof prepareHumanPostureProjection> =
      prepareHumanPostureProjection(body);
    function shown(root: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
        stance.model,
        poseBones(
          body,
          resolveHumanPosture.seeded(
            body,
            { ...entry, root },
            undefined,
            {},
            resolution,
            undefined,
            projection,
          ).pose,
          resolution(),
        ),
      );
    }
    const h: number = Math.sqrt(
      (HumanArmTrajectoryTerms.TOLERANCE / 1000) * height,
    );
    across =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          shown(
            AutoMovieEngineVector3.add(
              entry.root,
              AutoMovieEngineVector3.scale(right, h),
            ),
          ),
          shown(entry.root),
        ),
        right,
      ) / h;
    return across;
  }

  // The whole body moved by an offset of its centre along a direction: the
  // part along the facing tips it about the ankles, the part across moves
  // its root (`HumanTrunkPose.about`).
  function shifted(
    along: IAutoMovieVector3,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    offset: number,
  ) => IAutoMovieMotionHumanPosture {
    const alongForward: number = AutoMovieEngineVector3.dot(along, forward);
    const alongRight: number = AutoMovieEngineVector3.dot(along, right);
    return (posture, offset) => {
      const tip: IAutoMovieMotionHumanPosture = HumanTrunkPose.about(
        posture,
        pivot,
        {
          pitch:
            (Math.asin(
              Math.max(-1, Math.min(1, (offset * alongForward) / height)),
            ) *
              180) /
            Math.PI,
          roll: 0,
        },
      );
      if (alongRight === 0 || offset === 0) return tip;
      return {
        ...tip,
        root: AutoMovieEngineVector3.add(
          tip.root,
          AutoMovieEngineVector3.scale(
            right,
            (offset * alongRight) / acrossShare(),
          ),
        ),
      };
    };
  }

  // Resisted while the counter-lean's shift stays inside the base behind.
  const back: IAutoMovieVector3 = AutoMovieEngineVector3.scale(direction, -1);
  const behind: number = HumanForceExchange.edge(
    stance.centre,
    back,
    stance.base,
  );
  const shift: number =
    (force * grip) / (mass * AutoMovieEngineGravity.STANDARD);
  const resists: boolean = shift <= behind;
  const outcome: IAutoMovieMotionHumanForce.Outcome =
    stated ?? (resists ? "resist" : "drawn");
  const throws: Map<string, HumanForceExchange.IThrow> = new Map();
  if (outcome === "resist") {
    if (!resists)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "outcome",
        value: outcome,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: (mass * AutoMovieEngineGravity.STANDARD * behind) / grip,
          unit: "N",
        },
        reason: `a pull of ${force.toFixed(0)} N at ${grip.toFixed(2)} m moves the centre of pressure ${shift.toFixed(3)} m, past the base ${behind.toFixed(3)} m behind`,
        fix: "pull with less force, or let the body be drawn",
      });
    const lean: ReturnType<typeof shifted> = shifted(back);
    return {
      outcome,
      onset: opened,
      braced: opened + 1 / w,
      broken: Number.POSITIVE_INFINITY,
      force,
      direction,
      grip,
      span,
      stance,
      speed: 0,
      throws,
      move: (posture, seconds) =>
        lean(
          posture,
          shift *
            AutoMovieEngineMotionSampling.minimumJerkShare(
              Math.min(1, Math.max(0, (seconds - opened) * w)),
            ),
        ),
    };
  }

  // Drawn: the base breaks where the extrapolated centre leaves it.
  const ahead: number = HumanForceExchange.edge(
    stance.centre,
    direction,
    stance.base,
  );
  const broken: number =
    Math.log1p((ahead * mass * w * w) / force) / w;
  if (!(broken <= span))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome",
      value: outcome,
      feasible: {
        kind: "range",
        minimum:
          span > 0 && ahead > 0
            ? (ahead * mass * w * w) / Math.expm1(w * span)
            : null,
        maximum: null,
        unit: "N",
      },
      reason: `a pull of ${force.toFixed(0)} N for ${span.toFixed(3)} s breaks the base only after ${broken.toFixed(3)} s`,
      fix: "pull harder or for longer, or let the body resist",
    });
  const draw: ReturnType<typeof shifted> = shifted(direction);
  const offset = (seconds: number): number =>
    HumanForceExchange.drawn({
      mass,
      frequency: w,
      force,
      seconds: Math.min(broken, seconds - opened),
    }).offset;
  return {
    outcome,
    onset: opened,
    braced: opened + 1 / w,
    broken: opened + broken,
    force,
    direction,
    grip,
    span,
    stance,
    speed: HumanForceExchange.drawn({
      mass,
      frequency: w,
      force,
      seconds: broken,
    }).speed,
    throws,
    move: (posture, seconds) => draw(posture, offset(seconds)),
  };
}

/*
 * Throw a drawn body over a thrower's fulcrum (`HumanForceExchange.thrown`).
 * The body is rigid in the pose it had at the break (the entry drawn to the
 * break), and the fulcrum is the thrower's region placed at the break.
 */
function throwOver(
  context: IAutoMovieMotionHumanActionContext,
  answered: HumanForceExchange.IAnswer,
  props: IAutoMovieMotionHumanForce.IFulcrum,
): HumanForceExchange.IThrow {
  const body: IAutoMovieMotionHumanBody = context.body;
  const model: IAutoMovieResolveCenterOfMass.IModel = answered.stance.model;
  const direction: IAutoMovieVector3 = answered.direction;
  const broken: number = answered.broken;
  const thrower: IAutoMovieMotionHumanPerformerReader = context.performer(
    props.by,
  );
  const frozen: IAutoMovieMotionHumanPosture = HumanForceExchange.frozen(
    body,
    answered.move(context.entry.posture, broken),
  );
  const point: IAutoMovieVector3 = HumanForceExchange.site(
    thrower.body,
    thrower.bones(context.start + broken),
    { type: "region", region: props.fulcrum },
  );

  // The swing's plane holds the vertical and the pull; its axis turns the
  // vertical toward the pull.
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, direction);
  const shape: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture.seeded(
      body,
      frozen,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ).pose,
  );
  const centre: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(model, shape);
  const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(centre, point);
  const radius: number = Math.hypot(
    AutoMovieEngineVector3.dot(r, direction),
    AutoMovieEngineVector3.dot(r, up),
  );
  const start: number = Math.atan2(
    AutoMovieEngineVector3.dot(r, direction),
    AutoMovieEngineVector3.dot(r, up),
  );
  const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(direction, Math.cos(start)),
    AutoMovieEngineVector3.scale(up, -Math.sin(start)),
  );
  const tensor: number[][] =
    AutoMovieEngineKinematics.resolveAutoMovieMomentumInertia(model, shape);
  const about: number = [0, 1, 2].reduce(
    (s: number, i: number): number =>
      s +
      [0, 1, 2].reduce(
        (t: number, j: number): number =>
          t + component(axis, i) * tensor[i]![j]! * component(axis, j),
        0,
      ),
    0,
  );
  const rate0: number =
    (answered.speed * AutoMovieEngineVector3.dot(direction, tangent)) / radius;
  const swing: HumanForceExchange.ISwing | null = HumanForceExchange.swing({
    mass: model.mass,
    inertia: about,
    radius,
    angle: start,
    rate: rate0,
    // A horizontal pull at the grips turns the body about the fulcrum by its
    // force times the grips' height above it.
    torque: answered.force * (answered.grip - point.y),
    until: answered.span - (broken - answered.onset),
  });
  if (swing === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome",
      value: "drawn",
      feasible: null,
      reason: `the momentum the pull left does not carry the body over ${props.by}'s ${props.fulcrum}: at the break the centre stands ${(centre.y - point.y).toFixed(3)} m above the fulcrum and ${AutoMovieEngineVector3.dot(r, direction).toFixed(3)} m along the pull, ${((start * 180) / Math.PI).toFixed(1)} degrees from its vertical, turning at ${rate0.toFixed(3)} rad/s`,
      fix: "pull harder, or bring the fulcrum under the body's centre",
    });
  function turnAt(angle: number): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.fromAxisAngle(
      axis,
      ((angle - start) * 180) / Math.PI,
    );
  }
  const state: HumanForceExchange.ISwingState = swing.sample(swing.release);
  const turned: IAutoMovieQuaternion = turnAt(state.angle);
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    point,
    AutoMovieEngineQuaternion.rotateVector(turned, r),
  );
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.cross(
      axis,
      AutoMovieEngineQuaternion.rotateVector(turned, r),
    ),
    state.rate,
  );
  const g: number = AutoMovieEngineGravity.STANDARD;

  // The flight lasts at most until the centre itself reaches the floor.
  const fall: number =
    (velocity.y + Math.sqrt(velocity.y * velocity.y + 2 * g * from.y)) / g;
  function path(tau: number): IAutoMovieVector3 {
    return {
      x: from.x + velocity.x * tau,
      y: from.y + velocity.y * tau - (g * tau * tau) / 2,
      z: from.z + velocity.z * tau,
    };
  }
  const heading: IAutoMovieQuaternion = humanPostureHeading(frozen);
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(heading);
  const local: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture.seeded(
      body,
      { ...frozen, root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0 },
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ).pose,
  );
  const momentum: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineQuaternion.rotateVector(turned, apply(tensor, axis)),
    state.rate,
  );

  // The rigid flight holds this geometry, every history read on the same
  // resolved bone frames.
  const end: number = Math.max(
    fall,
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep(),
  );
  // A history the engine cannot cache over the window is read once at its
  // start, the body being rigid.
  const fixed: AutoMovieEngineMotionAirborneRotation.ICachedHistory | undefined =
    AutoMovieEngineMotionAirborneRotation.fixed(model, body.skeleton, local, {
      from: 0,
      to: end,
    });
  let rigid: IAutoMovieIntegrateAirborneRotation.IInstant | undefined;
  if (fixed === undefined) {
    const history: AutoMovieEngineMotionAirborneRotation.ICachedHistory =
      AutoMovieEngineMotionAirborneRotation.history(model, () => local);
    try {
      rigid = history(0);
    } finally {
      history.clear();
    }
  }
  let flight: IAutoMovieIntegrateAirborneRotation.IFlight;
  try {
    flight = AutoMovieEngineMotionAirborneRotation.integrate({
      history:
        fixed ?? ((): IAutoMovieIntegrateAirborneRotation.IInstant => rigid!),
      t0: 0,
      t1: end,
      q0: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(turned, heading),
      ),
      momentum,
    });
  } finally {
    fixed?.clear();
  }
  function turnIn(tau: number): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(flight.orientation(tau), inverse),
    );
  }

  // The landing: the first step at which the lowest joint reaches the floor.
  const offsets: IAutoMovieVector3[] = Array.from(
    shape.values(),
    (bone: IAutoMovieResolvedBone): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(bone.worldPosition, centre),
  );
  function lowest(tau: number): number {
    const c: IAutoMovieVector3 = path(tau);
    const q: IAutoMovieQuaternion = turnIn(tau);
    let low: number = Number.POSITIVE_INFINITY;
    for (const offset of offsets)
      low = Math.min(low, c.y + AutoMovieEngineQuaternion.rotateVectorY(q, offset));
    return low;
  }
  let land: number = fall;
  for (
    let tau: number = 0;
    tau <= fall;
    tau += AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep()
  )
    if (lowest(tau) <= 0) {
      land = tau;
      break;
    }
  return {
    release: swing.release,
    land: swing.release + land,
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      if (seconds <= swing.release)
        return {
          ...frozen,
          rotation: {
            about: point,
            turn: turnAt(swing.sample(Math.max(0, seconds)).angle),
          },
        };
      const tau: number = Math.min(land, seconds - swing.release);
      const c: IAutoMovieVector3 = path(tau);
      return {
        ...frozen,
        root: AutoMovieEngineVector3.add(
          frozen.root,
          AutoMovieEngineVector3.subtract(c, centre),
        ),
        rotation: { about: c, turn: turnIn(tau) },
      };
    },
  };
}

/*
 * A vector's component by index.
 */
function component(v: IAutoMovieVector3, i: number): number {
  return i === 0 ? v.x : i === 1 ? v.y : v.z;
}

/*
 * A 3x3 tensor applied to a vector.
 */
function apply(tensor: number[][], v: IAutoMovieVector3): IAutoMovieVector3 {
  return {
    x: tensor[0]![0]! * v.x + tensor[0]![1]! * v.y + tensor[0]![2]! * v.z,
    y: tensor[1]![0]! * v.x + tensor[1]![1]! * v.y + tensor[1]![2]! * v.z,
    z: tensor[2]![0]! * v.x + tensor[2]![1]! * v.y + tensor[2]![2]! * v.z,
  };
}
