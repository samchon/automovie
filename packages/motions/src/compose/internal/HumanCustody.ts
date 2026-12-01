import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyWear,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPutDownPlacement,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionPropWearLink,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPropFrame } from "../../perform/internal/HumanPropFrame";
import { HumanHand } from "../../posture/internal/HumanHand";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { putDownRestingDemand } from "./putDownRestingDemand";
import { putDownTarget } from "./putDownTarget";

/*
 * The custody owner's private solver: the frame a destination names, the bone
 * a worn prop rides, the grip window that keeps a prop in its hand, and the
 * closed-form turn that keeps a held prop upright.
 *
 * A held prop's frame is a constant of the hand's grip frame (the grip
 * socket's point with the hand bone's rotation) from the instant its grip
 * closed (`motionHumanHeld`), so every rule here is a rigid transform of the
 * hand's goal, never a state carried between seconds.
 */
export namespace HumanCustody {
  /*
   * The frame a destination names, for the hand's goal and for measuring the
   * reach to it: a resting frame as given, a worn prop's bone or region with
   * the authored offset, a mount's receiving socket.
   */
  export function frame(
    destination: IAutoMovieMotionHumanCustody.IDestination,
  ): IAutoMovieMotionFrameTarget {
    switch (destination.type) {
      case "rest":
        return destination.on;
      case "wear":
        return destination.offset === undefined
          ? destination.on
          : {
              type: "offset",
              of: destination.on,
              transform: destination.offset,
            };
      case "mount":
        return {
          type: "site",
          entity: destination.entity,
          site: destination.site,
        };
    }
  }

  /*
   * The wearer and bone a worn prop rides: a link or a point along a link
   * names its bone, a site names a touch region, whose bone the wearer's body
   * surfaces give.
   *
   * Throws an `affordance` refusal on `target.on` when the region is not one
   * of the wearer's body regions.
   */
  export function worn(
    context: IAutoMovieMotionHumanActionContext,
    destination: IAutoMovieMotionHumanCustodyWear,
  ): IWorn {
    const wearer: string = destination.on.entity ?? context.subject;
    const body: IAutoMovieMotionHumanBody =
      wearer === context.subject
        ? context.body
        : context.performer(wearer).body;
    if (destination.on.type === "link" || destination.on.type === "segment")
      return { wearer, bone: destination.on.link as AutoMovieHumanoidBone };
    const regions: IAutoMovieMotionHumanBody["surfaces"]["regions"] =
      body.surfaces.regions;
    const region: AutoMovieHumanoidRegion = destination.on
      .site as AutoMovieHumanoidRegion;
    const found: { bone: AutoMovieHumanoidBone } | undefined = regions[region];
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "target.on",
        value: destination.on.site,
        feasible: { kind: "alternatives", values: Object.keys(regions) },
        reason: `${wearer} has no body region named ${destination.on.site} to wear the prop on`,
        fix: "wear the prop on one of the wearer's body regions, or on a bone with a link",
      });
    return { wearer, bone: found.bone };
  }

  /*
   * The records a placement leaves from the share it lands at: a wear on its
   * bone (with its tie), a mount on its socket; a rest leaves the prop where it
   * was laid, so it leaves none.
   *
   * Throws the refusals of `worn` and `link`.
   */
  export function placed(
    context: IAutoMovieMotionHumanActionContext,
    prop: string,
    destination: IAutoMovieMotionHumanCustody.IDestination,
    bond: IAutoMovieMotionHumanCustody.IBond | undefined,
    share: number,
  ): IAutoMovieMotionHumanAuthoring.IAttachment[] {
    switch (destination.type) {
      case "rest":
        return [];
      case "wear": {
        const wearing: IWorn = worn(context, destination);
        return [
          {
            type: "wear",
            prop,
            bone: wearing.bone,
            from: share,
            ...(wearing.wearer === context.subject
              ? {}
              : { wearer: wearing.wearer }),
            ...(bond === undefined ? {} : { link: link(bond) }),
          },
        ];
      }
      case "mount":
        return [
          {
            type: "mount",
            prop,
            onto: destination.entity,
            point: destination.site,
            from: share,
          },
        ];
    }
  }

  /*
   * A slack tie from a worn prop, as the performance keeps it: to the
   * wearer's bone (a link target), to a prop's site (a chair's back rail) or
   * to a world point.
   *
   * Throws a `parameter` refusal on `bond.to` for any other frame.
   */
  export function link(
    bond: IAutoMovieMotionHumanCustody.IBond,
  ): IAutoMovieMotionPropWearLink {
    const to: IAutoMovieMotionFrameTarget = bond.to;
    if (to.type === "link")
      return {
        type: "bone",
        bone: to.link as AutoMovieHumanoidBone,
        slack: bond.length,
      };
    if (to.type === "site" && to.entity !== undefined)
      return {
        type: "target",
        target: { kind: "prop", subject: to.entity, point: to.site },
        slack: bond.length,
      };
    if (to.type === "world")
      return {
        type: "target",
        target: { kind: "point", at: to.transform.position, frame: "world" },
        slack: bond.length,
      };
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "bond.to",
      value: to.type,
      feasible: { kind: "alternatives", values: ["link", "site", "world"] },
      reason: "a worn prop is tied to a bone, a prop's site or a world point",
      fix: "tie the prop to a bone with a link target, a prop's site or a world point",
    });
  }

  /*
   * The grip window that keeps a prop in a hand between two shares of the
   * action, as the performance attaches a held prop to its hand.
   */
  export function grip(
    side: AutoMovieHumanSide,
    prop: string,
    from: number,
    to: number,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part: `${side}Hand`,
      kind: "grip",
      from,
      to,
      support: { kind: "prop", subject: prop },
    };
  }

  /*
   * The arm goal that keeps a held prop upright: the least turn of the hand
   * about its grip socket that brings the prop's own +Y onto the world's up,
   * which leaves the prop's yaw where the hand put it (the swing of a
   * swing-twist split). The grip socket stays where the goal puts it, so the
   * prop does not move, only turns. A goal attached to a bone, or one with no
   * rotation, is returned unchanged: there is no world rotation to correct.
   *
   * Parameter offset: The prop's frame in the hand's grip frame.
   */
  export function upright(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    goal: IAutoMovieHumanLimbGoal,
    offset: IAutoMovieRigidTransform,
  ): IAutoMovieHumanLimbGoal {
    if (goal.on !== undefined || goal.rotation === undefined) return goal;
    const socket: IAutoMovieVector3 = HumanHand.offset(
      body,
      side,
      "grip",
    ).point;
    const hand: IAutoMovieQuaternion = goal.rotation;
    const grip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      goal.point,
      AutoMovieEngineQuaternion.rotateVector(hand, socket),
    );
    const prop: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      hand,
      offset.rotation,
    );
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      prop,
      UP,
    );
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineMath.rotationBetween(up, UP),
        hand,
      ),
    );
    return {
      ...goal,
      point: AutoMovieEngineVector3.subtract(
        grip,
        AutoMovieEngineQuaternion.rotateVector(turned, socket),
      ),
      rotation: turned,
    };
  }

  /*
   * A posture with the hand's arm goal kept upright, when the arm is goal-led.
   */
  export function uprightPosture(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    posture: IAutoMovieMotionHumanPosture,
    offset: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanPosture {
    const limb: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
    const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
    if (goal === undefined) return posture;
    return {
      ...posture,
      limbs: { ...posture.limbs, [limb]: upright(body, side, goal, offset) },
    };
  }

  /*
   * What a placement asks of the grip taken earlier, as the look-ahead reads
   * it: a free placement at an authored resting attitude asks the grip to lay
   * the prop at it (`putDownRestingDemand`); a socket mount through the
   * prop's own socket asks both sockets aligned, read on a rigid receiver at
   * the placement's start. A receiver driven by an authored track is fitted
   * when its placement starts, so it asks nothing ahead; nor does a grip of
   * another prop or hand.
   */
  export function demands(
    ahead: IAutoMovieMotionHumanActionLaw.IAhead<IAutoMovieMotionHumanPutDownPlacement>,
  ): readonly IAutoMovieMotionHumanActionLaw.IDemand[] {
    const resting: IAutoMovieMotionHumanActionLaw.IDemand | undefined =
      putDownRestingDemand(ahead);
    if (resting !== undefined) return [resting];
    const via: string | undefined = ahead.params.onto?.via;
    if (
      via === undefined ||
      ahead.grip.prop !== ahead.params.prop ||
      ahead.grip.side !== (ahead.params.hand ?? "right")
    )
      return [];
    if (putDownTarget.track(ahead, ahead.params.onto!.prop) !== undefined)
      return [];
    const destination: IAutoMovieRigidTransform = putDownTarget(
      ahead,
      (): ReturnType<typeof resolveHumanPosture> =>
        resolveHumanPosture(ahead.body, ahead.grip.posture),
    )!;
    const tool: IAutoMovieMotionHumanStrikingHeld.ITool = ahead.grip.tool({
      tip: via,
    });
    const frame: IAutoMovieRigidTransform = HumanPropFrame.parent(
      destination,
      tool.held!.frame,
    );
    return [
      {
        posture: ahead.grip.posture,
        tool,
        frame: { point: frame.position, rotation: frame.rotation },
        back: 0,
        bound: StrikingRoll.MISS,
      },
    ];
  }

  /*
   * The placement a custody destination names, as the look-ahead reads it: a
   * world rest at its frame, a bone a prop is worn on, a socket it is mounted
   * on through its own `via` socket; none for a rest on any other frame, which
   * asks the grip nothing ahead.
   */
  export function placement(
    props: IAutoMovieMotionHumanCustody.IDemands,
  ): IAutoMovieMotionHumanPutDownPlacement | undefined {
    const target: IAutoMovieMotionHumanCustody.IDestination = props.target;
    switch (target.type) {
      case "rest":
        return target.on.type === "world"
          ? {
              type: "world",
              prop: props.prop,
              hand: props.side,
              to: target.on.transform.position,
              rotation: target.on.transform.rotation,
            }
          : undefined;
      case "wear":
        return target.on.type === "link" && target.on.entity === undefined
          ? {
              type: "bone",
              prop: props.prop,
              hand: props.side,
              on: {
                bone: target.on.link as AutoMovieHumanoidBone,
                offset: target.offset ?? IDENTITY,
              },
            }
          : undefined;
      case "mount":
        return {
          type: "socket",
          prop: props.prop,
          hand: props.side,
          onto: {
            prop: target.entity,
            point: target.site,
            ...(props.via === undefined ? {} : { via: props.via }),
          },
        };
    }
  }

  /*
   * The release velocity of a projectile from `point` that passes through
   * `target` when released `elevation` degrees above the horizontal, under
   * gravity `g` downward: from y = R tan θ − g R² / (2 v² cos² θ) over the
   * horizontal distance R and the rise Δy, v² = g R² / (2 cos² θ (R tan θ − Δy)).
   * Undefined when no speed reaches it (the target lies on or above the
   * release line, R tan θ ≤ Δy) or the target is straight above or below.
   */
  export function angled(
    point: IAutoMovieVector3,
    target: IAutoMovieVector3,
    elevation: number,
    g: number,
  ): IAutoMovieVector3 | undefined {
    const dx: number = target.x - point.x;
    const dz: number = target.z - point.z;
    const rise: number = target.y - point.y;
    const range: number = Math.hypot(dx, dz);
    const theta: number = (elevation * Math.PI) / 180;
    const cos: number = Math.cos(theta);
    const over: number = range * Math.tan(theta) - rise;
    if (range < 1e-9 || over <= 0 || cos <= 0) return undefined;
    const speed: number = Math.sqrt(
      (g * range * range) / (2 * cos * cos * over),
    );
    return {
      x: speed * cos * (dx / range),
      y: speed * Math.sin(theta),
      z: speed * cos * (dz / range),
    };
  }

  /*
   * The push velocity that bounces a prop once on a level surface at height
   * `floor` and brings it to `hand` `seconds` after leaving `point`, the
   * surface returning `restitution` of the vertical speed and none of the
   * horizontal (a frictionless bounce). The horizontal velocity is the
   * horizontal gap over the time. The vertical one is found from the bounce
   * second t₁ ∈ (0, T): leaving with v₀ = (floor − y₀ + ½ g t₁²) / t₁, it lands
   * with v₁ = v₀ − g t₁, leaves with −e v₁ and must stand at the hand's height
   * at T; that height falls from +∞ as t₁ → 0 to the floor as t₁ → T, so the
   * one crossing is found by bisection to machine precision. Undefined when
   * the release point or the hand is not above the surface.
   */
  export function rebound(
    point: IAutoMovieVector3,
    hand: IAutoMovieVector3,
    surface: number,
    seconds: number,
    restitution: number,
    g: number,
    ball?: IReboundBall,
  ): IAutoMovieVector3 | undefined {
    const T: number = seconds;
    // A ball's origin meets the surface when its underside does: the surface
    // raised by the origin's height above the underside.
    const floor: number = surface + (ball?.lift ?? 0);
    // A surface that returns no speed brings nothing back.
    if (!(point.y > floor) || !(hand.y > floor) || !(restitution > 0))
      return undefined;
    const down: (t: number) => number = (t: number): number =>
      (floor - point.y + 0.5 * g * t * t) / t;
    const height: (t: number) => number = (t: number): number => {
      const up: number = -restitution * (down(t) - g * t);
      const rest: number = T - t;
      return floor + up * rest - 0.5 * g * rest * rest - hand.y;
    };
    let low: number = 0;
    let high: number = T;
    for (let i: number = 0; i < 80; i++) {
      const mid: number = (low + high) / 2;
      if (height(mid) > 0) low = mid;
      else high = mid;
    }
    const t: number = (low + high) / 2;
    // The horizontal: the gap over the time for a frictionless bounce. A ball
    // the surface grips loses part of its sliding at the bounce by Coulomb's
    // impulse `min(mu (1 + e) |v_n|, |v_t| k / (1 + k))` (the engine's own
    // bounce, `AutoMovieEnginePhysicalProjectile.continueFlight`, a ball
    // released without spin), so it keeps `1 / (1 + k)` of its horizontal
    // speed when gripped and loses the impulse when it slides; the push is
    // the speed that still covers the gap by `T`.
    const gap: IAutoMovieVector3 = { x: hand.x - point.x, y: 0, z: hand.z - point.z };
    const length: number = Math.hypot(gap.x, gap.z);
    let speed: number = length / T;
    if (ball !== undefined && ball.friction > 0 && length > 0) {
      const impulse: number =
        ball.friction * (1 + restitution) * Math.abs(down(t) - g * t);
      const gripped: number = length / (t + (T - t) / (1 + ball.gyration));
      speed =
        impulse >= (gripped * ball.gyration) / (1 + ball.gyration)
          ? gripped
          : (length + impulse * (T - t)) / T;
    }
    const scale: number = length > 0 ? speed / length : 0;
    return {
      x: gap.x * scale,
      y: down(t),
      z: gap.z * scale,
    };
  }

  /*
   * What a ball's bounce reads beyond a point's: how far its origin stands
   * above its underside, and its friction and gyration on the surface.
   */
  export interface IReboundBall {
    /*
     * The origin's height above the ball's underside at the release, metres.
     */
    lift: number;

    /*
     * Coulomb's friction coefficient on the surface; 0 for none.
     */
    friction: number;

    /*
     * The gyration ratio `I / (m r²)`: 2/5 a solid, 2/3 a thin shell.
     */
    gyration: number;
  }

  /*
   * The wearer and bone of a worn prop.
   */
  export interface IWorn {
    wearer: string;
    bone: AutoMovieHumanoidBone;
  }
}

/*
 * The world's up and the prop's own up axis.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * A worn prop's frame on its bone when the destination states none.
 */
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
