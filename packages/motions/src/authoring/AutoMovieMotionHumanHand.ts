import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionStack,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionInfluence,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanGrip } from "../handling/internal/HumanGrip";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { blendHumanJoint } from "../posture/internal/blendHumanJoint";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanPinch } from "../posture/internal/HumanPinch";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * The hand's shapes and its digits: a named shape held over a window, the
 * digits closed on a solid (solved, never authored), an opposed pinch, a
 * digit pressing a key, the digits assigned to a sequence, and the hand's
 * rotation from a named facing.
 *
 * Closure curls the grip kind's digits proximal to distal until each phalanx
 * first touches the object (Miller and Allen 2004), the four fingers before
 * the thumb in a power grip (Napier 1956); the phalanges are the body's own
 * digit colliders.
 */
export namespace AutoMovieMotionHumanHand {
  /**
   * Holds the fingers in a named shape (a fist, a flat palm, a point) over a
   * window, blended in and out.
   *
   * Use it for a hand whose fingers take a posture of their own, touching
   * nothing: a gesture, a ready hand before a grasp, a fist. For digits closed
   * on a prop or a body, use `close`, which solves the angles against the
   * site's solids; for a thumb-and-index pinch on a small item, use `pinch`.
   *
   * Inputs:
   *
   * - `shape`: `relaxed` (the hand at rest, every finger joint partly
   *   flexed), `flat` (every finger straight), `point` (the index straight,
   *   the others curled), `fist`, or `bridge` (a sprinter's set hand on its
   *   fingertips).
   * - `curl`: degrees of flexion added to every joint of the four fingers
   *   over the shape, the thumb unchanged; 0 when absent. A joint the curl
   *   takes past its range ends at the range, as the pose's range clamp
   *   holds every joint.
   * - `from` and `to`: instants of `phases`. The shape rises from the posture
   *   before the part over the window's first tenth from `from`, holds, and
   *   falls back over its last tenth to `to`; with `to` absent it rises over
   *   a tenth of the time to the action's end and is held to that end.
   *
   * Each joint is blended the way it moves: a ball joint as a rotation on the
   * shorter arc, a hinge angle by angle. The weight is the phases' minimum-jerk
   * influence (Flash and Hogan 1985); the shape's angles follow Jeannerod 1984,
   * where a hand's pre-shape is a posture of the fingers themselves.
   *
   * Result: one primitive claiming the hand's finger channel (`leftHand` or
   * `rightHand`) from `from` to `to`; no modifier, event, slot claim or
   * default. Skill and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the shape, the curl and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} As the phases refuse a window that
   *   closes at or before it opens: name a `to` after `from`.
   */
  export function shape<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IShaping<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const opens: number = props.phases.at(props.from);
    const closes: number =
      props.to === undefined ? props.phases.duration : props.phases.at(props.to);
    const influence: IAutoMovieMotionInfluence =
      props.to === undefined
        ? {
            from: opens,
            to: closes,
            rise: RAMP * (closes - opens),
            fall: 0,
            peak: 1,
          }
        : props.phases.influence({ from: props.from, to: props.to });
    // A copy: the curl replaces entries of the shape's own table.
    const target: IAutoMovieMotionHumanPosture["joints"] = {
      ...HumanHand.shape(props.side, props.shape),
    };
    const curl: number = props.curl ?? 0;
    if (curl !== 0)
      for (const digit of FINGERS)
        for (const bone of AutoMovieEngineKinematics.humanoidDigitBones(
          `${props.side}${digit}`,
        )) {
          const [flexion, abduction, twist] = target[bone] ?? [0, 0, 0];
          target[bone] = [flexion + curl, abduction, twist];
        }
    const bones: readonly AutoMovieHumanoidBone[] = Object.keys(
      target,
    ) as AutoMovieHumanoidBone[];
    return {
      primitives: [
        {
          channels: [`${props.side}Hand`],
          from: opens,
          to: closes,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieMotionHumanPosture => {
            const share: number = AutoMovieEngineMotionStack.weight(
              influence,
              seconds,
            );
            if (share === 0) return posture;
            const joints: IAutoMovieMotionHumanPosture["joints"] = {
              ...posture.joints,
            };
            for (const bone of bones)
              joints[bone] = blendHumanJoint(
                context.body,
                bone,
                joints[bone] ?? [0, 0, 0],
                target[bone]!,
                share,
              );
            return { ...posture, joints };
          },
        },
      ],
      modifiers: [],
      events: [],
      claims: [],
      defaults: [],
    };
  }

  /**
   * Closes the hand's digits on a solid at a planned grasp: the finger angles
   * at contact, solved, never authored.
   *
   * Use it where a law or an owner already has the hand's grasp (the wrist's
   * place and rotation) and needs the digits wrapped on the object there: a
   * handle, a rail, a bottle, a phone. It is pure: it plans no motion and
   * claims no channel; `close` wraps it into a part over a window, and a grip
   * owner calls it for each candidate grasp. For a thumb-and-index pinch on a
   * small item, use `pinch`; for a posture that touches nothing, `shape`.
   *
   * Inputs: `grip`, the grip kind (`power`, `lateral` and `two-hand` close the
   * four fingers then the thumb; `hook` the four fingers only; `precision`
   * the thumb, the index and the middle finger, the ring and little fingers
   * tucked); `hand`, the wrist joint's world point and the hand's world
   * rotation from rest at the grasp; `colliders`, the object's solids in the
   * world at that grasp; `from`, the finger angles the closure starts from,
   * the rest hand when absent (pass an open shape for a hand that opens
   * before it closes).
   *
   * Each closing digit curls proximal to distal until each phalanx, a capsule
   * of the body's own radius, first touches the object (Miller and Allen
   * 2004, IEEE Robot. Autom. Mag. 11(4):110), the fingers before the thumb so
   * the thumb closes over them (Napier 1956). On a bar the palm lies on, each
   * finger's knuckle abducts within its range so the finger closes square to
   * the bar's line, however obliquely the grasp lays it, and a thumb that would
   * start inside the bar starts from its base opened. On a slab thinner than a
   * phalanx (a phone), every phalanx stays behind the face away from the palm.
   *
   * Result: `joints`, the whole hand's angles, clinical degrees; `gaps`, each
   * closing digit's end distance to the object, metres, negative where the
   * digit ends inside it (a grasp the hand cannot take: reject it). The
   * result depends only on where the object sits in the hand; skill and seed
   * change nothing.
   *
   * @param body The body.
   * @param props The hand, the grip kind, the hand's goal, the object's
   *   colliders and the start.
   * @returns The closed digit angles and each closing digit's gap, metres.
   */
  export function closed(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IClosed,
  ): IAutoMovieMotionHumanGrip.ICloseResult {
    return HumanGrip.close(
      body,
      props.side,
      props.grip,
      props.hand,
      props.colliders,
      props.from,
      props.others,
    );
  }

  /**
   * Pinches a small box between the thumb pad and the index pad: where the
   * box sits in the hand, and the hand's joint angles.
   *
   * Use it to take a small item by two opposite faces with the fingertips (a
   * die, a coin on edge, a zipper's tab, a card's edge), then carry the
   * returned `item` frame as the box's rigid offset from the wrist and write
   * `joints` as the hand's shape. It is pure: it plans no motion and claims no
   * channel. For an item held in the palm, a handle or a rail, use `close`;
   * for a hand shape that touches nothing, use `shape`.
   *
   * Inputs: `item`, what is pinched, about 1 to 30 mm across for an adult
   * hand:
   *
   * - `{ type: "width", width }`: two parallel faces `width` metres apart (a
   *   tab, a zip pull, a card's edge); the result places no box.
   * - `{ type: "box", box, support? }`: a box by its two x faces, `2 *
   *   box.halfExtents.x` apart; turn the item's shape so the faces to pinch
   *   are its x faces. `support` is the face the box rests on, in the box's
   *   own frame (its centre the origin), its normal square to x and pointing
   *   out of the box; absent for a box pinched in the air. To start from a
   *   world support plane, express it in the box's frame first.
   *
   * The thumb (its base's flexion, abduction and the twist that turns it to
   * face the fingers, then its two hinges) and the index (its knuckle's
   * flexion and abduction, then its two hinges) are solved together, by a
   * damped task-priority descent on the body's own kinematics, so the two pad
   * normals oppose, each points along the line between the pads, and the pads
   * lie the width apart, each within 1 mm of its face; the index's end joint
   * follows its middle joint at two thirds. The middle, ring and little
   * fingers curl into a fist, out of the way. About the pads' axis, the box is
   * turned so its support face (its +Y in the air) looks away from the side
   * the hand fills most. On a support, the box is set within the pinch by the
   * least that keeps every part of the hand 1 mm above the face it rests on,
   * so the fingers never reach into the table under the item.
   *
   * Result, relative to the wrist joint in the hand's rest frame: `joints`,
   * the whole hand's angles, clinical degrees; `contact`, the pads' midpoint,
   * metres; `axis`, the unit opposition axis from the index pad toward the
   * thumb pad (turn it onto the faces' normal to place the hand); and, for a
   * box, `item`, the box's frame, its x along `axis`. The result is the same
   * for the same body, side and item; skill and seed change nothing.
   *
   * Sources: pad-to-pad opposition, Napier 1956 (J. Bone Joint Surg.
   * 38-B:902) and Cutkosky 1989 (IEEE Trans. Robot. Autom. 5:269); the
   * interphalangeal coupling, Rijpkema and Girard 1991 (SIGGRAPH 25(4):339).
   *
   * @param body The body.
   * @param props The hand, the box and the face it rests on.
   * @returns The box's frame relative to the wrist and the hand's angles.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `item` where the
   *   pads cannot face each other across the width within the joints' ranges:
   *   pinch a narrower pair of faces, or take the item with `close`.
   *   `parameter` on `support` for a support face not square to the x faces:
   *   rest the box on a face square to them. `affordance` on `support` where
   *   clearing the support would take the pads off the faces, `feasible` the
   *   offset the faces allow: pinch a taller item, or lift it by another grip
   *   first.
   */
  export function pinch(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanHand.IPinch,
  ): IAutoMovieMotionHumanHand.IPinched {
    return HumanPinch.pinch(body, props);
  }

  /**
   * Closes the hand's digits on a prop's site at an instant, holds them, and
   * opens them again.
   *
   * Use it in a law whose hand another part already brings to the site (a
   * grip, a reach): the hand arrives, the digits close on the prop's solids,
   * hold through the carry or the use, and open at a release. For the
   * closure's angles alone (to rank grasps or test one), use `closed`; for a
   * fingertip pinch on a small item, `pinch`; for a posture touching nothing,
   * `shape`.
   *
   * Inputs:
   *
   * - `target`: the site, `{ type: "site", entity, site }`, on a prop of the
   *   performance; the digits close on every solid of that prop.
   * - `grip`: the grip kind (`power`, `lateral`, `two-hand`, `hook`,
   *   `precision`, as `closed` closes each); the site's affordance's own grip
   *   when absent, else `power`.
   * - `at`: the instant the digits are closed. They start closing the
   *   defaults key `grip.closure` (seconds) earlier, or at the action's
   *   start if that is sooner.
   * - `until`: the instant they start to open, over the defaults key
   *   `grip.open` (seconds); held to the action's end when absent.
   *
   * The closed angles are solved once, at `at`, by `closed`: the hand where
   * the arm's goal at `at` puts it (its wrist point and rotation), the prop's
   * solids where the prop is at that second, and the digits starting from the
   * angles they had as closing began. The digits blend from the posture
   * before the part to those angles and back, joint by joint, by a
   * minimum-jerk weight.
   *
   * Result: one primitive claiming the hand's finger channel (`leftHand` or
   * `rightHand`) from the start of closing to the end of opening; the events
   * `gripClosed` at `at` and `gripOpen` at `until`; the defaults it read
   * (`grip.closure`, `grip.open`). Skill and seed change nothing.
   *
   * Source: the closure is Miller and Allen's auto-grasp stopping rule (2004,
   * IEEE Robot. Autom. Mag. 11(4):110), the fingers before the thumb (Napier
   * 1956).
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the site, the grip kind and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `target` for a site
   *   of a performer (the closure reads only a prop's solids) or of a prop with
   *   no solid: close on a prop's site, or hold a hand shape with `shape`.
   *   `parameter` on `side`, when the part is run, where the arm has no goal at
   *   `at`: place the hand on the site first with a grip or a reach.
   */
  export function close<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IClose<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const reader: IAutoMovieMotionHumanPropReader | undefined = propOf(
      context,
      props.target.entity,
    );
    const shapes: readonly IAutoMoviePhysicalShape[] =
      reader?.prop.shapes ?? [];
    if (reader === undefined || shapes.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "target",
        value: props.target.entity ?? context.subject,
        reason:
          reader === undefined
            ? "the closure reads a prop's solids, and a performer's site carries none it can read"
            : "the prop has no solid for the digits to close on",
        fix:
          reader === undefined
            ? "close on a prop's site, or hold a hand shape with `shape`"
            : "give the prop its physical shapes",
      });
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const closure: number = defaulted(context, "grip.closure", uses);
    const opening: number = defaulted(context, "grip.open", uses);
    const grip: AutoMovieGripKind =
      props.grip ??
      reader.prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === props.target.site,
      )?.grip ??
      "power";
    const closed: number = props.phases.at(props.at);
    const opened: number =
      props.until === undefined
        ? props.phases.duration
        : props.phases.at(props.until);
    const from: number = Math.max(0, closed - closure);
    const to: number =
      props.until === undefined
        ? props.phases.duration
        : Math.min(props.phases.duration, opened + opening);
    const influence: IAutoMovieMotionInfluence = {
      from,
      to,
      rise: closed - from,
      fall: to - Math.min(opened, to),
      peak: 1,
    };
    const digits: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>(
        DIGITS.flatMap(
          (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
            AutoMovieEngineKinematics.humanoidDigitBones(
              `${props.side}${digit}`,
            ),
        ),
      );
    // The closed angles, solved once on the posture at the closing instant:
    // the arm's goal there places the hand, the prop's solids are placed at
    // that second, and the digits start from where they were as closing began.
    let target: IAutoMovieMotionHumanPosture["joints"] | undefined;
    function solve(before: IAutoMovieMotionHumanPrimitive.Reader): void {
      const at: IAutoMovieMotionHumanPosture = before(closed);
      const goal: IAutoMovieHumanLimbGoal | undefined =
        at.limbs[`${props.side}Arm`];
      if (goal === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "side",
          value: props.side,
          reason: `the ${props.side} arm has no goal at the closing instant, so no grasp places the hand`,
          fix: "place the hand on the site first (a grip or a reach), then close it",
        });
      const frame: IAutoMovieRigidTransform = reader!.frame(
        context.start + closed,
      );
      const start: IAutoMovieMotionHumanPosture["joints"] = {};
      const begun: IAutoMovieMotionHumanPosture = before(from);
      for (const bone of digits)
        if (begun.joints[bone] !== undefined)
          start[bone] = begun.joints[bone]!;
      target = HumanGrip.close(
        context.body,
        props.side,
        grip,
        {
          point: goal.point,
          rotation: goal.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
        },
        shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieCurlChainUntilContact.ICollider => ({ shape, frame }),
        ),
        start,
      ).joints;
    }
    return {
      primitives: [
        {
          channels: [`${props.side}Hand`],
          from,
          to,
          prepare: solve,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
            before?: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionHumanPosture => {
            const share: number = AutoMovieEngineMotionStack.weight(
              influence,
              seconds,
            );
            if (share === 0) return posture;
            if (target === undefined && before !== undefined) solve(before);
            if (target === undefined) return posture;
            const joints: IAutoMovieMotionHumanPosture["joints"] = {
              ...posture.joints,
            };
            for (const bone of digits)
              if (target[bone] !== undefined)
                joints[bone] = blendHumanJoint(
                  context.body,
                  bone,
                  joints[bone] ?? [0, 0, 0],
                  target[bone]!,
                  share,
                );
            return { ...posture, joints };
          },
        },
      ],
      modifiers: [],
      events: [
        { name: "gripClosed", share: closed / props.phases.duration },
        ...(props.until === undefined
          ? []
          : [{ name: "gripOpen", share: opened / props.phases.duration }]),
      ],
      claims: [],
      defaults: uses,
    };
  }

  /**
   * Turns a named hand orientation (where the fingers point, where the palm
   * faces) into the hand's rotation from its rest.
   *
   * Use it when a law needs a hand rotation to pass as a goal's or a frame
   * target's rotation, instead of building a quaternion: "fingers ahead, palm
   * down" for a hand laid on a table, "fingers up, palm forward" for a stop
   * sign. For a hand whose rotation follows a prop's site, take the rotation
   * from that site's frame instead.
   *
   * Inputs: `facing.fingers` and `facing.palm`, each a direction
   * (`IAutoMovieMotionHumanHand.Direction`): an axis name (`out`, away from
   * the midline on this hand's side, `in`, `up`, `down`, `forward`, `back`),
   * a share of the way between two axes, or explicit `out`/`up`/`forward`
   * components with their source. They are read with the performer facing
   * +Z (+X its left, +Y up), so one facing serves both hands; compose the
   * performer's heading yaw on the result. The palm's direction is made
   * square to the fingers' (its component along them is removed), so a palm
   * named only roughly across the fingers still gives one rotation.
   *
   * Result: the rotation from the hand's rest (left fingers +X, right fingers
   * −X, both palms −Y), the form an arm goal's `rotation` takes. Pure; skill
   * and seed change nothing.
   *
   * @param props The hand and the facing.
   * @returns The rotation from rest, floor frame.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `facing` where the
   *   fingers and the palm are named along one line: name a palm direction
   *   across the fingers'.
   */
  export function facing(
    props: IAutoMovieMotionHumanHand.IFacingProps,
  ): IAutoMovieQuaternion {
    const fingers: IAutoMovieVector3 = HumanHand.direction(
      props.side,
      0,
      props.facing.fingers,
    );
    const palm: IAutoMovieVector3 = HumanHand.direction(
      props.side,
      0,
      props.facing.palm,
    );
    if (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.cross(
          AutoMovieEngineVector3.normalize(fingers),
          AutoMovieEngineVector3.normalize(palm),
        ),
      ) < PARALLEL
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "facing",
        value: `${JSON.stringify(props.facing.fingers)} / ${JSON.stringify(props.facing.palm)}`,
        reason: "the fingers and the palm are named along one line, which leaves the hand's turn about it unstated",
        fix: "name a palm direction across the fingers' direction",
      });
    return HumanHand.rotation(props.side, { fingers, palm });
  }

  /**
   * A digit tip pressed down by a travel along the target's −Y while the arm
   * holds its hover.
   *
   * Refuses with `reach` (axis `target`) where the hover lies beyond the arm.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the digit, the target, the travel and
   *   the instants.
   * @returns The part.
   */
  export function press<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IPress<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.press", "L32", [context, props]);
  }

  /**
   * The digits assigned to a sequence of notes by dynamic programming over a
   * cost of span, crossing and wrist travel (Parncutt et al. 1997), ties
   * broken by digit index, so the assignment is deterministic.
   *
   * @param context The occurrence's context.
   * @param props The hand and the notes.
   * @returns One assignment per note, in note order.
   */
  export function fingering(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanHand.IFingering,
  ): readonly IAutoMovieMotionHumanHand.IAssignment[] {
    return pendingAuthoringMember("AutoMovieMotionHumanHand.fingering", "L32", [context, props]);
  }
}

/* The sine below which the fingers' and the palm's directions are one line. */
const PARALLEL: number = 1e-6;

/* A shape's ramp as a share of its window: the phases' default influence ramp. */
const RAMP: number = 0.1;

/* The four fingers a shape's curl flexes; the thumb keeps the shape's angles. */
const FINGERS: readonly ["Index", "Middle", "Ring", "Little"] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/* Every digit of a hand, in closing order. */
const DIGITS: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Index",
  "Middle",
  "Ring",
  "Little",
  "Thumb",
];

/*
 * The prop a site belongs to; none for the acting performer or another
 * performer, whose sites carry no solid a closure reads.
 */
function propOf(
  context: IAutoMovieMotionHumanActionContext,
  entity: string | undefined,
): IAutoMovieMotionHumanPropReader | undefined {
  if (entity === undefined || entity === context.subject) return undefined;
  try {
    return context.prop(entity);
  } catch {
    return undefined;
  }
}

/* A numeric default's value for this occurrence, its use recorded. */
function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  // Every key read here holds a number; only the recourse ladder holds a list.
  return typeof valued.value === "number" ? valued.value : 0;
}