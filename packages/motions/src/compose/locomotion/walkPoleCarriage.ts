import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareResolveHumanTrunk } from "../internal/resolveHumanTrunk";
import { prepareHumanGripFingers } from "../internal/humanGripFingers";
import { walkPoleFrame } from "./walkPoleFrame";
import { walkPoleFramePlant } from "./walkPoleFrame";
import { walkPoleFrameNeutral } from "./walkPoleFrame";
import { preparePlaceWalkPoleFrame } from "./walkPoleFrame";
import { walkPoleFrameWrite } from "./walkPoleFrame";
import type { IWalkPoleFramePole } from "./walkPoleFrame";
import type { IWalkPoleFramePlant } from "./walkPoleFrame";
import type { IWalkPoleFrameHand } from "./walkPoleFrame";
import { WALK_FOOT_CLEARANCE } from "./walkFoot";
import type { IWalkPoleFrameGoal } from "./walkPoleFrame";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/*
 * A long held prop carried along a walk or a run: a prop held in one hand or
 * two whose end lies farther from the carrying grip than the hand hangs above
 * the floor at rest would drag that end if it hung with the swinging hand, so
 * the arms hold it still against the body, its end raised ahead.
 *
 * As a vaulter carries a pole (Coaches Insider, "Pole carry and drop"): the
 * carrying (top) hand at the hip, the forearm forward, and the pole "at 70
 * degrees from a long approach, almost at vertical" (`CARRY`), across the body
 * to the lower hand ahead of the trunk's middle. The prop's roll about its line
 * is the one that keeps the arms at their ease (`walkPoleFrame`).
 *
 * A walk cut into an action that plants the prop (a run into a vault,
 * `IHumanActionContext.cut`) lowers it continuously from the start to the cut,
 * the tip falling "the moment the vaulter moves", gradually: the lower hand is
 * the fulcrum, and the top hand rises past the ribs, the shoulder and the face
 * as the pole turns about it, down to the elevation the plant takes from the
 * overhead grip (the vault's `high`) and ahead along the run, never lower than
 * keeps the end a swinging toe's clearance off the floor
 * (`walkFoot.CLEARANCE`). One hand turns the prop about its own grip.
 */

/*
 * The carried prop's elevation above the horizontal at the run's start,
 * degrees: a long approach's carry (Coaches Insider, "Pole carry and drop").
 */
export const WALK_POLE_CARRIAGE_CARRY: number = 70;

/*
 * A carried prop, its hands and its line in the heading's frame from the
 * root.
 */
export interface IWalkPoleCarriageHold {
  /*
   * The prop and its holding hands.
   */
  pole: IWalkPoleFramePole;

  /*
   * Each arm's shoulder joint, metres.
   */
  shoulders: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /*
   * The fulcrum: the lower hand's grip, or the only hand's, metres.
   */
  fulcrum: IAutoMovieVector3;

  /*
   * The way across the body the carried line leans, degrees from ahead toward
   * the trunk's middle.
   */
  across: number;

  /*
   * The lowering to the next action's plant; none when the walk is not cut
   * into one.
   */
  drop?: IWalkPoleCarriageDrop;
}

/*
 * The lowering of a carried prop to a plant.
 */
export interface IWalkPoleCarriageDrop {
  /*
   * The walk's second the cut falls at.
   */
  time: number;

  /*
   * The elevation by the cut, degrees: the plant's, below the horizontal.
   */
  elevation: number;
}

/*
 * A right angle, degrees: the carrying elbow's flexion, the forearm forward.
 */
const RIGHT: number = 90;

/*
 * The props carried long as the action enters.
 * Parameter context: The action's context.
 * Parameter events: The walk's events, as shares of its duration.
 * Parameter duration: The walk's seconds.
 * Returns: The carried props; none when no hand holds a prop whose end would
 * reach the floor hanging.
 */
export function prepareWalkPoleCarriage(
  context: Pick<
    IAutoMovieMotionHumanActionContext,
    "body" | "entry" | "prop" | "cut"
  >,
  events: readonly IAutoMovieMotionEvent[],
  duration: number,
): IWalkPoleCarriageHold[] {
  const out: IWalkPoleCarriageHold[] = [];
  const { left, right }: IAutoMovieMotionHumanActionContext["entry"]["holds"] =
    context.entry.holds;
  for (const prop of [right, left === right ? undefined : left]) {
    if (prop === undefined) continue;
    const plant: IAutoMovieMotionHumanActionContext.ICut["plant"] =
      context.cut?.plant?.prop === prop ? context.cut.plant : undefined;
    const pole: IWalkPoleFramePole | undefined = walkPoleFrame(
      context,
      prop,
      plant?.end ?? "tip",
    );
    if (pole === undefined) continue;
    const carrying: AutoMovieHumanSide = pole.hands[0]!.side;
    const ofLeft: boolean = carrying === "left";
    const wrist: "leftHand" | "rightHand" = ofLeft ? "leftHand" : "rightHand";
    // The carrying hand's height above the floor hanging at rest, where
    // the walk's swing carries it.
    const hanging: number =
      context.body.rest[AutoMovieEngineBoneIndex[wrist]]!.y -
      context.body.rest[
        ofLeft
          ? AutoMovieEngineBoneIndex.leftFoot
          : AutoMovieEngineBoneIndex.rightFoot
      ]!.y +
      context.body.measure.ankleHeight;
    if (pole.length <= hanging) continue;

    // The carrying arm at the hip: the upper arm hanging, the elbow a
    // right angle so the forearm points ahead; the shoulders on the
    // entry's trunk.
    const heading: IAutoMovieQuaternion = humanFrameTurn(
      context.entry.posture.yaw,
    );
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const local: (point: IAutoMovieVector3) => IAutoMovieVector3 = prepareLocal(
      heading,
      root,
    );
    const bones: IAutoMovieResolvedBones = prepareResolveHumanTrunk(
      context.body,
      ["leftUpperArm", "rightUpperArm", wrist],
    )(context.entry.posture, {
      ...context.entry.posture.joints,
      ...(ofLeft
        ? {
            leftUpperArm: [0, 0, 0],
            leftLowerArm: [RIGHT, 0, 0],
            leftHand: [0, 0, 0],
          }
        : {
            rightUpperArm: [0, 0, 0],
            rightLowerArm: [RIGHT, 0, 0],
            rightHand: [0, 0, 0],
          }),
    });
    const hand: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[wrist]]!;
    const grip: IAutoMovieVector3 = local(
      AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          hand.worldRotation,
          pole.hands[0]!.socket,
        ),
      ),
    );
    const shoulders: IWalkPoleCarriageHold["shoulders"] = {
      left: local(bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition),
      right: local(
        bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
      ),
    };

    // The lower hand ahead of the trunk's middle, as far across as its
    // grip's distance along the line reaches at the carry.
    const level: number =
      pole.fulcrum * Math.cos(radians(WALK_POLE_CARRIAGE_CARRY));
    const across: number =
      level > 0 ? degrees(Math.asin(Math.min(1, Math.abs(grip.x) / level))) : 0;
    const fulcrum: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      grip,
      AutoMovieEngineVector3.scale(
        prepareLine(carrying)(WALK_POLE_CARRIAGE_CARRY, across),
        pole.fulcrum,
      ),
    );

    // The plant's elevation: the vault's straight top arm at the grip's
    // neutral angle to the pole, its end on the floor
    // (`walkPoleFrame.plant`).
    const time: number | undefined =
      plant === undefined ? undefined : cutAt(context.cut!, events, duration);
    const planted: IWalkPoleFramePlant | undefined =
      plant === undefined
        ? undefined
        : walkPoleFramePlant(
            root.y + (ofLeft ? shoulders.left : shoulders.right).y,
            context.body.measure.upperArm + context.body.measure.forearm,
            pole.length,
            walkPoleFrameNeutral(pole),
            plant.lean,
          );
    out.push({
      pole,
      shoulders,
      fulcrum,
      across,
      ...(time === undefined || planted === undefined
        ? {}
        : { drop: { time, elevation: planted.pole } }),
    });
  }
  return out;
}

/*
 * The grip windows by which the walk takes each carried prop over for the
 * whole action, the carrying hand's first so it carries and the other
 * steadies (`HumanPerformanceHold`): a hand the action drives is not carried
 * with the trunk by the performance (`HumanSegment.drives`), and a driven
 * held hand must take its prop over
 * (`IAutoMovieMotionHumanActionPlan.hands`).
 * Parameter holds: The carried props.
 * Returns: One grip window per holding hand, over the whole action.
 */
export function walkPoleCarriageGrips(
  holds: readonly IWalkPoleCarriageHold[],
): IAutoMovieMotionHumanContactWindow[] {
  return holds.flatMap(
    (hold: IWalkPoleCarriageHold): IAutoMovieMotionHumanContactWindow[] =>
      hold.pole.hands.map(
        (hand: IWalkPoleFrameHand): IAutoMovieMotionHumanContactWindow => ({
          part: hand.side === "left" ? "leftHand" : "rightHand",
          kind: "grip",
          start: 0,
          end: 1,
          support: { kind: "prop", subject: hold.pole.prop },
        }),
      ),
  );
}

/*
 * The holds the walk keeps: each carried prop stays in its hands with the
 * fingers they entered with, from the walk's start, so an action cut into the
 * walk at any second (a vault out of its run) enters with the prop held, as a
 * draw from a carrier leaves its prop held (`drawFromCarrier`).
 * Parameter context: The action's context.
 * Parameter holds: The carried props.
 * Returns: One hold per holding hand, from the action's start.
 */
export function walkPoleCarriageKept(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  holds: readonly IWalkPoleCarriageHold[],
): IAutoMovieMotionPropHold[] {
  return holds.flatMap(
    (hold: IWalkPoleCarriageHold): IAutoMovieMotionPropHold[] =>
      hold.pole.hands.map(
        (hand: IWalkPoleFrameHand): IAutoMovieMotionPropHold => ({
          side: hand.side,
          prop: hold.pole.prop,
          start: 0,
          fingers: prepareHumanGripFingers(hand.side)(context.entry.pose),
        }),
      ),
  );
}

/*
 * The posture with each holding hand's goal at a second of the walk: the
 * line's elevation then (`CARRY`, lowered to a plant by the cut, never so low
 * the end nears the floor), turned about the fulcrum and from across the body
 * to straight ahead, placed by the holds and carried by the root and the
 * heading.
 * Parameter body: The body.
 * Parameter holds: The carried props.
 * Returns: The posture with those hands' goals, read at the walk's posture and
 * its second.
 */
export function prepareWalkPoleCarriageWrite(
  body: IAutoMovieMotionHumanBody,
  holds: readonly IWalkPoleCarriageHold[],
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  if (holds.length === 0)
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => posture;
  const leftBend: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, "left");
  const rightBend: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, "right");
  const carried: readonly ICarried[] = holds.map(prepareCarried);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture =>
    carried.reduce(
      (
        written: IAutoMovieMotionHumanPosture,
        goals: ICarried,
      ): IAutoMovieMotionHumanPosture =>
        walkPoleFrameWrite(
          written,
          goals(posture, t),
          (side: AutoMovieHumanSide): IAutoMovieVector3 =>
            (side === "left" ? leftBend : rightBend)(posture),
        ),
      posture,
    );
}

/*
 * A carried prop's hands' goals at the walk's posture and its second.
 */
type ICarried = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IWalkPoleFrameGoal[];

/*
 * A carried prop's hands' goals.
 */
function prepareCarried({
  pole,
  shoulders,
  fulcrum,
  across,
  drop,
}: IWalkPoleCarriageHold): ICarried {
  const line: ReturnType<typeof prepareLine> = prepareLine(pole.hands[0]!.side);
  const place: ReturnType<typeof preparePlaceWalkPoleFrame> =
    preparePlaceWalkPoleFrame(pole);
  const reach: number = pole.length - pole.fulcrum;
  const lowered: number =
    (drop?.elevation ?? WALK_POLE_CARRIAGE_CARRY) - WALK_POLE_CARRIAGE_CARRY;
  const ratioAt: (t: number) => number =
    drop === undefined ? (): number => 0 : prepareDropped(drop.time);
  return (
    { root, yaw }: IAutoMovieMotionHumanPosture,
    t: number,
  ): IWalkPoleFrameGoal[] => {
    const heading: IAutoMovieQuaternion = humanFrameTurn(yaw);
    function world(local: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        root,
        AutoMovieEngineQuaternion.rotateVector(heading, local),
      );
    }
    const ratio: number = ratioAt(t);
    const floor: number = degrees(
      Math.asin(
        Math.max(
          -1,
          Math.min(1, (WALK_FOOT_CLEARANCE - root.y - fulcrum.y) / reach),
        ),
      ),
    );
    const along: IAutoMovieVector3 = line(
      Math.max(floor, WALK_POLE_CARRIAGE_CARRY + lowered * ratio),
      across * (1 - ratio),
    );
    return place(
      world(
        AutoMovieEngineVector3.subtract(
          fulcrum,
          AutoMovieEngineVector3.scale(along, pole.fulcrum),
        ),
      ),
      AutoMovieEngineQuaternion.rotateVector(heading, along),
      (side: AutoMovieHumanSide): IAutoMovieVector3 =>
        world(side === "left" ? shoulders.left : shoulders.right),
    );
  };
}

/*
 * How far a prop is lowered to a plant at a second.
 */
function prepareDropped(time: number): (t: number) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(time > 0 ? Math.min(1, Math.max(0, t / time)) : 1);
}

/*
 * A world point in a heading's frame from a root.
 */
function prepareLocal(
  heading: IAutoMovieQuaternion,
  root: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(heading);
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, root),
    );
}

/*
 * The walk's second of a cut at its own event or share, or undefined when the
 * event is not the walk's.
 */
function cutAt(
  cut: IAutoMovieMotionHumanActionContext.ICut,
  events: readonly IAutoMovieMotionEvent[],
  duration: number,
): number | undefined {
  if (cut.ratio !== undefined) return cut.ratio * duration;
  const found: IAutoMovieMotionEvent | undefined = events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === cut.event,
  );
  return found === undefined ? undefined : found.ratio * duration;
}

/*
 * The unit line at an elevation, leaning `across` degrees from ahead toward
 * the trunk's middle from the carrying side, in the heading's frame.
 */
function prepareLine(
  carrying: AutoMovieHumanSide,
): (elevation: number, across: number) => IAutoMovieVector3 {
  // The trunk's middle from the right side is toward +X (the left).
  const inward: number = carrying === "right" ? 1 : -1;
  return (elevation: number, across: number): IAutoMovieVector3 => {
    const level: number = Math.cos(radians(elevation));
    return {
      x: inward * level * Math.sin(radians(across)),
      y: Math.sin(radians(elevation)),
      z: level * Math.cos(radians(across)),
    };
  };
}

/*
 * Degrees to radians.
 */
function radians(angle: number): number {
  return (angle * Math.PI) / 180;
}

/*
 * Radians to degrees.
 */
function degrees(angle: number): number {
  return (angle * 180) / Math.PI;
}
