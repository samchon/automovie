import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropMount,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import type { humanArmPlannedTogether } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_DEPTH";
import { HumanHand } from "../../posture/internal/HumanHand";
import { pickUpPosture } from "./pickUpPosture";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { prepareHumanHeldPoint } from "../../compose/internal/prepareHumanHeldPoint";

/*
 * The parts a held tool's work shares between `write` and `workHeld`: a surface
 * the other hand holds still, the reach refusal of a working point, the other
 * hand's tool kept on the work, the fingers' drives of the tool's articulations
 * and the props a tool takes or leaves at the work's end.
 *
 * A held tool rides its hand rigidly, so its working point lies at a fixed
 * lever from the wrist for the whole work: the wrist goal is the point less
 * that lever, as `write` aims it, and a point is within reach exactly when that
 * wrist is (`pickUpPosture.prepareReachable`). A drive moves an articulation
 * from where the performance has it at the work's start to its target across
 * the work's span, on the clock's stroke progress. A mount sets its prop on the
 * socket at the instant the work ends, so the prop rides from where it lies then
 * (`IAutoMovieMotionPropMount`).
 */
export namespace writeWith {
  /*
   * Whether a surface prop is stationary for a stroke: fixed in the scene, or
   * held at entry by the hand that does not stroke, which holds still.
   * Parameter context: The action's context.
   * Parameter on: The surface prop's subject.
   * Parameter side: The stroking hand.
   * Returns: Whether the surface may carry the stroke.
   */
  export function stationary(
    context: IAutoMovieMotionHumanActionContext<object>,
    on: string,
    side: AutoMovieHumanSide,
  ): boolean {
    const support: IAutoMovieMotionHumanPropReader = context.prop(on);
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    return (
      (support.prop.fixed === true || context.entry.holds[other] === on) &&
      context.entry.holds[side] !== on &&
      support.prop.motion === undefined &&
      !(support.prop.hasArticulations ?? support.prop.articulate !== undefined)
    );
  }

  /*
   * Refuse a working point whose wrist lies beyond the arm.
   * Parameter context: The action's context.
   * Parameter side: The working hand.
   * Parameter points: The working point's targets, world metres.
   * Parameter lever: The working point from the wrist, world-turned, metres.
   * With the distance, when any wrist lies beyond the
   * straight arm.
   */
  export function reach(
    context: IAutoMovieMotionHumanActionContext<object>,
    side: AutoMovieHumanSide,
    points: readonly IAutoMovieVector3[],
    lever: IAutoMovieVector3,
  ): void {
    if (points.length === 0) return;
    const check: (wrist: IAutoMovieVector3) => void =
      pickUpPosture.prepareReachable(context, side)(context.entry.posture);
    for (const point of points)
      check(AutoMovieEngineVector3.subtract(point, lever));
  }

  /*
   * The other hand's held tool kept on one point of the work through the
   * stroke: its arm primitive, its grip contact, its kept hold and fingers.
   * Parameter context: The action's context.
   * Parameter steady: The steadying tool and its point.
   * Parameter side: The stroking hand; the other one steadies.
   * Parameter origin: The surface's origin, world metres.
   * Parameter facing: The surface's attitude, world.
   * Parameter clock: The stroke's clock.
   * Parameter turn: The steadying tool's turn about the surface's normal (`splay`);
   * none when absent.
   * Parameter together: The group the stroking arm is planned in, so the two arms
   * are one problem over one span; planned alone when absent.
   * Returns: The steadying hand's parts.
   * When the other hand does not hold the tool, the tool
   * has no such point, or the point is beyond the arm.
   */
  export function steady(
    context: IAutoMovieMotionHumanActionContext<object>,
    steady: IAutoMovieMotionHumanHeldWork.ISteady,
    side: AutoMovieHumanSide,
    origin: IAutoMovieVector3,
    facing: IAutoMovieQuaternion,
    clock: IAutoMovieMotionClock,
    turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity(),
    together?: ReturnType<typeof humanArmPlannedTogether>,
  ): writeWith.ISteadied {
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const aim: writeWith.IAim = steadyAim(
      context,
      steady,
      side,
      origin,
      facing,
    );
    const held: IAutoMovieMotionHumanHeld.IHeld = aim.held;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(turn, aim.rotation),
    );
    const contact: IAutoMovieVector3 = aim.contact;
    const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      contact,
    );
    // The steadying tip presses over the radius it declares; none, a point.
    const radius: number =
      held.affordances.find(
        (affordance: IAutoMovieAffordance): boolean =>
          affordance.id === steady.tip,
      )?.radius ?? 0;
    const target: IAutoMovieVector3 = aim.target;
    reach(context, other, [target], lever);
    const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
      context.body,
      other,
    )(context.entry.posture);
    const kept: IAutoMovieMotionPropHold = humanHeldHold(context, held);
    return {
      primitive: humanArmCarryCarried({
        body: context.body,
        side: other,
        start: 0,
        end: clock.end,
        ...(together === undefined ? {} : { together }),
        span: {
          start: 0,
          ready: clock.time("strokeStart"),
          relax: clock.time("strokeEnd"),
          end: clock.end,
        },
        rest: prepareHumanArmAnglesAngles(other)(context.entry.pose),
        disc: radius,
        weight: clock.envelope(["start", "ready"], ["relax", "end"]),
        goal: (
          _posture: IAutoMovieMotionHumanPosture,
          _t: number,
        ): IAutoMovieHumanLimbGoal => ({
          point: AutoMovieEngineVector3.subtract(target, lever),
          rotation,
          contact,
          bend,
        }),
      }),
      contact: humanHeldGrip(held),
      hold: kept,
    };
  }

  /*
   * The steadying tool's aim: the tool as the other hand holds it, its attitude
   * at the entry, its working point from the wrist and the surface point it
   * presses.
   * Parameter context: The action's context.
   * Parameter steady: The steadying tool and its point.
   * Parameter side: The stroking hand; the other one steadies.
   * Parameter origin: The surface's origin, world metres.
   * Parameter facing: The surface's attitude, world.
   * Returns: The aim.
   * When the other hand does not hold the tool or the
   * tool has no such point.
   */
  export function steadyAim(
    context: IAutoMovieMotionHumanActionContext<object>,
    steady: IAutoMovieMotionHumanHeldWork.ISteady,
    side: AutoMovieHumanSide,
    origin: IAutoMovieVector3,
    facing: IAutoMovieQuaternion,
  ): writeWith.IAim {
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      other,
      steady.tool,
    );
    const frame: IAutoMovieRigidTransform = context
      .prop(steady.tool)
      .frame(context.entry.time);
    return {
      held,
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          AutoMovieEngineQuaternion.inverse(held.frame.rotation),
        ),
      ),
      contact: AutoMovieEngineVector3.add(
        HumanHand.prepareOffset(context.body, other, "grip")().point,
        prepareHumanHeldPoint(held)(steady.tip).point,
      ),
      target: AutoMovieEngineVector3.add(
        origin,
        AutoMovieEngineQuaternion.rotateVector(facing, {
          x: steady.at.x,
          y: 0,
          z: steady.at.z,
        }),
      ),
    };
  }

  /*
   * The turns about the surface's normal that set two held tools' grips a hand
   * apart: the stroking tool's and the steadying one's, each through its
   * working point, its handle swung toward its own hand's side.
   *
   * Two tools taken up as they lay (a knife and a fork side by side) point the
   * same way, so with their working points a short way apart on the food the
   * two hands holding them meet. Held as diners hold them, each handle leaves
   * the plate toward its own hand. The grips are the working points less the
   * levers, so turning each lever about the normal through its point moves its
   * grip on a circle; the least equal turn of both that keeps the grips'
   * centres a hand's length and the arm planner's clearance
   * (`HUMAN_ARM_TRAJECTORY_DEPTH` for each hand) apart over the whole stroke
   * is found by bisection on that separation, which grows with the turn up to a
   * right angle. A hand closed on a handle lies within half its length of the
   * grip's centre, the palm's middle, so two hands whose grips stand a hand's
   * length apart lie in disjoint spheres and cannot meet, the sphere bound the
   * arm planner's own clearance reads; a hand's breadth apart, measured at the
   * stroke's first point alone, left the stroking hand 16 mm inside the
   * steadying one across a knife's saw (measured on the dining cut). The
   * stroking grip moves along the stroke's segments with its lever fixed, so
   * its least distance from the steadying grip is the least over those
   * segments, each a closed-form point-to-segment distance. Grips already that
   * far apart are left as held.
   * Parameter body: The body.
   * Parameter facing: The surface's attitude, world.
   * Parameter stroke: The stroking tool's working point at the stroke's start and
   * its lever, world metres.
   * Parameter steady: The steadying tool's working point and lever, world metres.
   * Parameter path: The stroking working point's vertices in order, world metres;
   * the start alone when absent.
   * Returns: The stroking tool's turn and the steadying tool's, world.
   */
  export function splay(
    body: IAutoMovieMotionHumanActionContext<object>["body"],
    facing: IAutoMovieQuaternion,
    stroke: writeWith.ILever,
    steady: writeWith.ILever,
    path: readonly IAutoMovieVector3[] = [stroke.point],
  ): writeWith.ISplay {
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      facing,
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );
    function flat(v: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        v,
        AutoMovieEngineVector3.scale(up, AutoMovieEngineVector3.dot(v, up)),
      );
    }
    const need: number = body.measure.hand + 2 * HUMAN_ARM_TRAJECTORY_DEPTH;
    function grip(
      l: writeWith.ILever,
      q: IAutoMovieQuaternion,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        l.point,
        AutoMovieEngineQuaternion.rotateVector(q, l.lever),
      );
    }
    // The least flat distance of the stroking grip, carried along the path
    // with its lever fixed, from the steadying grip.
    function apart(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
      const fixed: IAutoMovieVector3 = grip(steady, b);
      const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        a,
        stroke.lever,
      );
      function at(point: IAutoMovieVector3): IAutoMovieVector3 {
        return flat(
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.subtract(point, lever),
            fixed,
          ),
        );
      }
      let least: number = Infinity;
      let next: IAutoMovieVector3 | undefined;
      for (let i: number = 0; i < path.length; ++i) {
        const p: IAutoMovieVector3 = next ?? at(path[i]!);
        least = Math.min(least, AutoMovieEngineVector3.length(p));
        if (i + 1 === path.length) break;
        next = at(path[i + 1]!);
        const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(next, p);
        const dd: number = AutoMovieEngineVector3.dot(d, d);
        if (dd <= 0) continue;
        const u: number = Math.max(
          0,
          Math.min(1, -AutoMovieEngineVector3.dot(p, d) / dd),
        );
        least = Math.min(
          least,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.add(p, AutoMovieEngineVector3.scale(d, u)),
          ),
        );
      }
      return least;
    }
    const none: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    if (apart(none, none) >= need) return { stroke: none, steady: none };
    // Each grip swings toward its own side of the other's: the sense whose
    // first motion of the grip, -(up x lever), points away from the other.
    const away: IAutoMovieVector3 = flat(
      AutoMovieEngineVector3.subtract(grip(stroke, none), grip(steady, none)),
    );
    function sense(l: writeWith.ILever, outward: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.cross(up, l.lever),
          -1,
        ),
        outward,
      ) >= 0
        ? 1
        : -1;
    }
    const s: number = sense(stroke, away);
    const f: number = sense(steady, AutoMovieEngineVector3.scale(away, -1));
    const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
      AutoMovieEngineQuaternion.prepareAxisAngle(up);
    function turns(degrees: number): writeWith.ISplay {
      return {
        stroke: about(s * degrees),
        steady: about(f * degrees),
      };
    }
    let lo: number = 0;
    let hi: number = 90;
    for (let i: number = 0; i < 24; ++i) {
      const mid: number = (lo + hi) / 2;
      const t: writeWith.ISplay = turns(mid);
      if (apart(t.stroke, t.steady) >= need) hi = mid;
      else lo = mid;
    }
    return turns(hi);
  }

  /*
   * A held tool's working point and its lever from the wrist.
   */
  export interface ILever {
    /*
     * The working point's target, world metres.
     */
    point: IAutoMovieVector3;

    /*
     * The working point from the wrist, world-turned, metres.
     */
    lever: IAutoMovieVector3;
  }

  /*
   * The two tools' turns about the surface's normal.
   */
  export interface ISplay {
    /*
     * The stroking tool's turn.
     */
    stroke: IAutoMovieQuaternion;

    /*
     * The steadying tool's turn.
     */
    steady: IAutoMovieQuaternion;
  }

  /*
   * The steadying tool's aim.
   */
  export interface IAim {
    /*
     * The held tool.
     */
    held: IAutoMovieMotionHumanHeld.IHeld;

    /*
     * The hand's world rotation holding it as at the entry.
     */
    rotation: IAutoMovieQuaternion;

    /*
     * The working point from the wrist, in the hand's frame, metres.
     */
    contact: IAutoMovieVector3;

    /*
     * The surface point it presses, world metres.
     */
    target: IAutoMovieVector3;
  }

  /*
   * The drives of a held tool's articulations across a span of the work.
   * Parameter context: The action's context.
   * Parameter tool: The held tool's subject.
   * Parameter drive: The articulations and their target travels.
   * Parameter duration: The work's duration, seconds.
   * Parameter start: Seconds at which the drives start.
   * Parameter end: Seconds at which they reach their targets.
   * Returns: One drive per articulation.
   * When the tool has no such articulation or a target
   * lies outside its travel.
   */
  export function drives(
    context: IAutoMovieMotionHumanActionContext<object>,
    tool: string,
    drive: readonly IAutoMovieMotionHumanHeldWork.IDrive[],
    duration: number,
    start: number,
    end: number,
  ): IAutoMovieMotionPropDrive[] {
    const reader: IAutoMovieMotionHumanPropReader = context.prop(tool);
    const state: Readonly<Record<string, number>> =
      reader.state?.(context.offset) ?? {};
    return drive.map(
      (d: IAutoMovieMotionHumanHeldWork.IDrive): IAutoMovieMotionPropDrive => {
        const site: IAutoMovieAffordance | undefined =
          reader.prop.affordances?.find(
            (a: IAutoMovieAffordance): boolean => a.id === d.articulation,
          );
        const travel: number | undefined = site?.travel;
        if (site === undefined || travel === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "drive",
            value: d.articulation,
            feasible: null,
            reason: `${tool} has no articulation called ${d.articulation}`,
            fix: "name an articulation the held prop declares with its travel",
          });
        if (d.to < 0 || d.to > travel)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "drive",
            value: d.to,
            feasible: { kind: "range", minimum: 0, maximum: travel, unit: "" },
            reason: `${d.articulation} travels from 0 to ${travel}`,
            fix: "drive the articulation within its travel",
          });
        const rest: number = state[d.articulation] ?? 0;
        const span: number = Math.max(end - start, 1e-9);
        return {
          prop: tool,
          articulation: d.articulation,
          start: start / duration,
          end: end / duration,
          travel: (t: number): number => {
            const u: number = Math.min(1, Math.max(0, (t - start) / span));
            // A blend of the two ends lands on each exactly, so a drive
            // back to a stop never overshoots it by a rounding.
            const s: number = u * u * (3 - 2 * u);
            return rest * (1 - s) + d.to * s;
          },
        };
      },
    );
  }

  /*
   * A prop set on a contact at a share of the work, refused when the contact
   * does not exist: a socket, or a working point such as a fork's face, which
   * the prop then rides as it rides a socket.
   * Parameter context: The action's context.
   * Parameter mount: The prop and the socket.
   * Parameter onto: The socket's prop.
   * Parameter ratio: The share of the work it is set at.
   * Returns: The mount.
   * When the socket is not on `onto`.
   */
  export function mount(
    context: IAutoMovieMotionHumanActionContext<object>,
    mount: IAutoMovieMotionHumanHeldWork.IMount,
    onto: string,
    ratio: number,
  ): IAutoMovieMotionPropMount {
    const sites: readonly IAutoMovieAffordance[] =
      context.prop(onto).prop.affordances ?? [];
    if (!sites.some((a: IAutoMovieAffordance): boolean => a.id === mount.point))
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "point",
        value: mount.point,
        feasible: {
          kind: "alternatives",
          values: sites.map((a: IAutoMovieAffordance): string => a.id),
        },
        reason: `${onto} has no contact called ${mount.point}`,
        fix: "name a contact the receiving prop declares",
      });
    return { prop: mount.prop, onto, point: mount.point, start: ratio };
  }

  /*
   * The steadying hand's parts.
   */
  export interface ISteadied {
    /*
     * The steadying arm.
     */
    primitive: IAutoMovieMotionHumanPrimitive;

    /*
     * Its grip on the tool.
     */
    contact: IAutoMovieMotionHumanContactWindow;

    /*
     * Its kept hold and fingers.
     */
    hold: IAutoMovieMotionPropHold;
  }
}
