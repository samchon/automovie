import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetSurface,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEffectorPelvis,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { planHangBraced } from "../locomotion/hangBraced";
import type {
  HangBracedLimb,
  IHangBracedHold,
  IHangBracedStance,
} from "../locomotion/hangBraced";
import { planSupport } from "../locomotion/support";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type { IHumanPlan } from "../prepared/IHumanPlan";

/*
 * A hang's plan: its stances' holds staged by name and solved by the support
 * law, or in closed form for a rigid frame braced by both hands and both feet.
 */
export function planHumanHang(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
): IHumanPlan {
  if (props.stances.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stances",
      value: 0,
      reason: "a hang needs a stance to hang in",
      fix: "give at least one stance with its holds",
    });
  // Each hold's place is staged under its own name, read by the frame owner,
  // so a rung, a rail, a branch (an affordance) or a point offset from one is
  // aimed at like a named contact point; its outward normal is +Y.
  const staged: Record<string, IAutoMovieMotionFrameTarget> = {};
  let opened: number = 0;
  const stances: IAutoMovieMotionHumanSupport.IStance[] = props.stances.map(
    (
      stance: IAutoMovieMotionHumanBase.IHangStance<string>,
      i: number,
    ): IAutoMovieMotionHumanSupport.IStance => {
      const at: number = props.phases.at(stance.at);
      if (!(at > opened))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `stances[${i}].at`,
          value: stance.at,
          feasible: {
            kind: "range",
            minimum: opened,
            maximum: null,
            unit: "s",
            open: "minimum",
          },
          reason: `"${stance.at}" falls at ${at.toFixed(3)} s, not after ${opened.toFixed(3)} s`,
          fix: "order the stances by their instants",
        });
      if (stance.holds.length === 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `stances[${i}].holds`,
          value: 0,
          reason: "a stance bears on nothing",
          fix: "give each stance at least one hold",
        });
      const seconds: number = at - opened;
      opened = at;
      return {
        contacts: stance.holds.map(
          (
            hold: IAutoMovieMotionHumanBase.IHold,
            j: number,
          ): IAutoMovieMotionHumanSupport.IContact =>
            held(context, hold, `stances[${i}].holds[${j}].target`, staged),
        ),
        seconds,
        event: stance.at,
        ...(stance.free === undefined
          ? {}
          : { free: stance.free.map(holdPart) }),
        ...(stance.prefer === undefined ? {} : { prefer: stance.prefer }),
        ...(stance.turn === undefined ? {} : { turn: stance.turn }),
      };
    },
  );
  // A rigid frame braced by both hands and both feet in every stance is
  // planned in closed form; any other hang by the support law's keys.
  if (props.braced === true) {
    const braced: IHangBracedStance[] | null = bracedStances(
      context,
      props,
      staged,
    );
    if (braced !== null)
      return frictional(
        context,
        props,
        planHangBraced(context, props.phases.clock, braced),
      );
  }
  // The last stance holds to the phases' end as one more stance on the same
  // holds, so the support law's own clock lasts the phases.
  const rest: number = props.phases.duration - opened;
  const last: IAutoMovieMotionHumanSupport.IStance = stances.at(-1)!;
  return frictional(
    context,
    props,
    planSupport(
      {
        ...context,
        aim: (
          target: IAutoMovieMotionTarget,
          seconds: number,
        ): IAutoMovieMotionHumanPerformanceAim.IResult => {
          if (target.kind !== "prop") return context.aim(target, seconds);
          const place: IAutoMovieMotionFrameTarget | undefined =
            staged[target.point];
          if (place === undefined) return context.aim(target, seconds);
          const frame: IAutoMovieRigidTransform =
            AutoMovieMotionHumanFrame.at(context, {
              target: place,
              seconds: seconds - context.start,
            });
          return {
            point: frame.position,
            normal: AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              UP,
            ),
          };
        },
        params: {
          stances:
            rest > 0
              ? [
                  ...stances,
                  {
                    contacts: last.contacts.map(
                      (
                        contact: IAutoMovieMotionHumanSupport.IContact,
                      ): IAutoMovieMotionHumanSupport.IContact => ({
                        part: contact.part,
                        target: contact.target,
                        kind: contact.kind,
                      }),
                    ),
                    seconds: rest,
                    event: HELD,
                    ...(last.prefer === undefined
                      ? {}
                      : { prefer: last.prefer }),
                    ...(last.turn === undefined ? {} : { turn: last.turn }),
                  },
                ]
              : stances,
        },
      },
      undefined,
      props.braced === true,
    ),
  );
}

/*
 * A hang's hold as the support law's contact: its part, its place staged under
 * a name of its own on the entity that owns the site, and how it touches. A
 * hold bears on another entity's site; the performer's own body is no hold.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  hold: IAutoMovieMotionHumanBase.IHold,
  axis: string,
  staged: Record<string, IAutoMovieMotionFrameTarget>,
): IAutoMovieMotionHumanSupport.IContact {
  const kind: "grip" | "bear" =
    hold.kind ?? (hold.effector.type === "hand" ? "grip" : "bear");
  const target: IAutoMovieMotionHumanBase.IHoldTarget = hold.target;
  const anchor: HoldAnchor = holdAnchor(target);
  // The floor under a point, or a frame offset from it (an inclined plate),
  // is a fixed world point with its normal, read once.
  if (anchor.type === "surface") {
    const ground: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target, seconds: 0 },
    );
    return {
      part: holdPart(hold.effector),
      target: {
        kind: "point",
        frame: "world",
        at: ground.position,
        normal: AutoMovieEngineQuaternion.rotateVector(ground.rotation, UP),
      },
      kind,
      ...(hold.step === true ? { step: true } : {}),
    };
  }
  if (anchor.entity === undefined || anchor.entity === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: anchor.site,
      reason: "a hang's hold names a site of the performer's own body",
      fix: "name the entity whose rung, rail, branch or rope the hold takes",
    });
  const name: string = stagedName(anchor.site, target);
  staged[name] = target;
  return {
    part: holdPart(hold.effector),
    target: { kind: "prop", subject: anchor.entity, point: name },
    kind,
    ...(hold.step === true ? { step: true } : {}),
  };
}

/*
 * A braced hang's stances for the closed-form solver: each limb's hold read
 * once at the action's start (a braced frame is fixed), or null when a stance
 * does not hold both hands and both feet.
 */
function bracedStances(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  staged: Readonly<Record<string, IAutoMovieMotionFrameTarget>>,
): IHangBracedStance[] | null {
  const out: IHangBracedStance[] = [];
  for (const stance of props.stances) {
    const holds: Partial<Record<HangBracedLimb, IHangBracedHold>> = {};
    for (const hold of stance.holds) {
      if (hold.effector.type !== "hand" && hold.effector.type !== "foot")
        return null;
      const limb: HangBracedLimb = `${hold.effector.side}${hold.effector.type === "hand" ? "Hand" : "Foot"}`;
      const anchor: HoldAnchor = holdAnchor(hold.target);
      const name: string | undefined =
        anchor.type === "site"
          ? stagedName(anchor.site, hold.target)
          : undefined;
      const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        {
          target:
            name === undefined
              ? hold.target
              : (staged[name] ?? hold.target),
          seconds: 0,
        },
      );
      holds[limb] = {
        point: frame.position,
        normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP),
        along: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 1,
          y: 0,
          z: 0,
        }),
        floor: hold.target.type === "surface",
        support:
          anchor.type === "surface"
            ? { kind: "ground" }
            : { kind: "prop", subject: anchor.entity!, point: name! },
      };
    }
    if (
      holds.leftHand === undefined ||
      holds.rightHand === undefined ||
      holds.leftFoot === undefined ||
      holds.rightFoot === undefined
    )
      return null;
    out.push({
      seconds: props.phases.at(stance.at),
      holds: {
        leftHand: holds.leftHand,
        rightHand: holds.rightHand,
        leftFoot: holds.leftFoot,
        rightFoot: holds.rightFoot,
      },
    });
  }
  return out;
}

/*
 * A hold place's staged name: the site id, with an offset's translation for a
 * point offset from it, so one place keeps one name from stance to stance.
 */
function stagedName(
  site: string,
  place: IAutoMovieMotionHumanBase.IHoldTarget,
): string {
  if (place.type !== "offset") return site;
  const at: IAutoMovieVector3 = place.transform.position;
  return `${site}@${at.x},${at.y},${at.z}:${place.axes ?? "of"}`;
}

type HoldAnchor =
  | IAutoMovieMotionFrameTargetSite
  | IAutoMovieMotionFrameTargetSurface;

function holdAnchor(target: IAutoMovieMotionHumanBase.IHoldTarget): HoldAnchor {
  return target.type === "offset" ? target.of : target;
}

/*
 * The support law's part for a hold's effector.
 */
function holdPart(
  effector: IAutoMovieMotionHumanBase.IHoldEffector,
): IAutoMovieMotionHumanSupport.Part {
  return effector.type === "pelvis"
    ? "seat"
    : HOLD_PARTS[effector.type][effector.side];
}

/*
 * Each sided hold effector's support part, by side.
 */
const HOLD_PARTS: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanBase.IHoldEffector["type"], "pelvis">,
    Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanSupport.Part>>
  >
> = {
  hand: { left: "leftHand", right: "rightHand" },
  foot: { left: "leftFoot", right: "rightFoot" },
  knee: { left: "leftKnee", right: "rightKnee" },
};

/*
 * The event of the stance that holds a hang's last holds to the phases' end.
 */
const HELD: string = "held";

/*
 * A site frame's outward axis.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * A hang plan checked against its holds' friction cones: every window of a
 * hold that states a friction, while it bears before any grip takes the body,
 * is read at its middle, and the line from the effector to the hips there must
 * lean off the hold's outward normal by no more than `atan(friction)`.
 * Parameter context: The act's context.
 * Parameter props: The hang.
 * Parameter plan: The planned hang.
 * Returns: The same plan.
 * When a hold leans outside its friction cone.
 */
function frictional(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  plan: IHumanPlan,
): IHumanPlan {
  const rubbing: IRubbing[] = props.stances.flatMap(
    (stance: IAutoMovieMotionHumanBase.IHangStance<string>, i: number) =>
      stance.holds.flatMap(
        (hold: IAutoMovieMotionHumanBase.IHold, j: number) =>
          hold.friction === undefined
            ? []
            : [
                {
                  at: props.phases.at(stance.at),
                  hold,
                  axis: `stances[${i}].holds[${j}].friction`,
                },
              ],
      ),
  );
  if (rubbing.length === 0) return plan;
  // Once a grip holds the body, the line to the hips is no longer the bearing
  // effector's force.
  const gripped: number = Math.min(
    1,
    ...plan.contacts
      .filter(
        (w: IAutoMovieMotionHumanContactWindow): boolean => w.kind === "grip",
      )
      .map((w: IAutoMovieMotionHumanContactWindow): number => w.from),
  );
  for (const window of plan.contacts) {
    if (window.kind === "grip" || window.from >= gripped) continue;
    const middle: number =
      ((window.from + Math.min(window.to, gripped)) / 2) * plan.duration;
    // The rubbing hold this window bears: its part's, stanced nearest.
    const own: IRubbing | undefined = rubbing
      .filter(
        (r: IRubbing): boolean =>
          holdPart(r.hold.effector) === window.part,
      )
      .sort(
        (a: IRubbing, b: IRubbing): number =>
          Math.abs(a.at - middle) - Math.abs(b.at - middle),
      )[0];
    // A seat bears the pelvis itself: no limb leans off its normal.
    if (own === undefined || own.hold.effector.type === "pelvis") continue;
    const effector: Exclude<
      IAutoMovieMotionHumanBase.IHoldEffector,
      IAutoMovieMotionHumanEffectorPelvis
    > = own.hold.effector;
    const bones: IAutoMovieResolvedBones = poseBones(
      context.body,
      resolveHumanPosture(context.body, plan.posture(middle)).pose,
    );
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
      bones[AutoMovieEngineBoneIndex[FRICTION_BONES[effector.type][effector.side]]]!.worldPosition,
    );
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: own.hold.target, seconds: middle },
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      UP,
    );
    const along: number = AutoMovieEngineVector3.dot(line, normal);
    const across: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        line,
        AutoMovieEngineVector3.scale(normal, along),
      ),
    );
    const lean: number = (Math.atan2(across, along) * 180) / Math.PI;
    if (along <= 0 || across / along > own.hold.friction!)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: own.axis,
        value: own.hold.friction!,
        feasible: {
          kind: "range",
          minimum: across / Math.max(along, Number.MIN_VALUE),
          maximum: null,
          unit: "",
        },
        reason: `the ${window.part} leans ${lean.toFixed(1)} degrees off its hold's normal, outside its friction cone of ${((Math.atan(own.hold.friction!) * 180) / Math.PI).toFixed(1)} degrees`,
        fix: "set the hold nearer under the hips, or bear on a rougher surface",
      });
  }
  return plan;
}

/*
 * The bone each hold effector bears through for its friction cone: the toes'
 * joint of a foot, the shin of a knee, the hand.
 */
const FRICTION_BONES: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanBase.IHoldEffector["type"], "pelvis">,
    Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidBone>>
  >
> = {
  foot: { left: "leftToes", right: "rightToes" },
  knee: { left: "leftLowerLeg", right: "rightLowerLeg" },
  hand: { left: "leftHand", right: "rightHand" },
};

/*
 * A hold whose friction lets it rub along its rail: the second its stance
 * takes it, the hold, and the axis it slides along.
 */
interface IRubbing {
  at: number;
  hold: IAutoMovieMotionHumanBase.IHold;
  axis: string;
}
