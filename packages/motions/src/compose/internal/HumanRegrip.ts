import {
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanGrasp } from "../../handling/internal/HumanGrasp";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";

/*
 * The in-hand solver behind `AutoMovieMotionHumanCustody.regrip`: a held prop
 * twisted with the hand about one of its own axes, shifted in a still hand to
 * the grip another of its sites takes, or rolled across the fingers.
 *
 * Every motion is a pure function of its progress in [0, 1], minimum-jerk
 * (Flash and Hogan 1985): a twist turns the hand and the prop rigidly about the
 * axis line by the angle times the progress; a shift or a roll moves the prop
 * in the hand's frame from where the grip stored it to its end, its origin on a
 * straight line and its rotation along the shortest arc, as the grip window's
 * in-hand displacement (`IAutoMovieMotionHumanContactWindow.inHand`).
 */
export namespace HumanRegrip {
  /*
   * The hand's frame and the arm goal that keeps it still, read at the
   * action's entry.
   */
  export function still(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
  ): IStill {
    const placed: IAutoMovieResolvedBone = poseBones(
      context.body,
      context.entry.pose,
      undefined,
      new Set<AutoMovieHumanoidBone>([`${side}Hand`]),
    ).get(`${side}Hand`)!;
    const hand: IAutoMovieRigidTransform = {
      position: placed.worldPosition,
      rotation: placed.worldRotation,
    };
    const held: IAutoMovieMotionHumanPosture = context.entry.posture;
    const goal: IAutoMovieHumanLimbGoal = {
      ...(held.limbs[`${side}Arm`] ?? {
        bend: AutoMovieEngineVector3.add(hand.position, { x: 0, y: -1, z: 0 }),
      }),
      point: hand.position,
      rotation: hand.rotation,
    };
    return { hand, goal };
  }

  /*
   * A twist's arm goal at a progress: the hand turned rigidly about the axis
   * line of the prop's site `axis` (its +X), right-handed, by `angle` degrees
   * times the minimum-jerk progress. The axis point is the goal's contact, so
   * where the wrist cannot meet the rotation the axis stays put and the
   * rotation gives way.
   *
   * Throws an `affordance` refusal on `move.axis` for a site the prop lacks.
   */
  export function twist(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
    prop: string,
    axis: string,
    angle: number,
  ): (progress: number) => IAutoMovieHumanLimbGoal {
    const { hand, goal } = still(context, side);
    const read: IAutoMovieMotionHumanProp = context.prop(prop).prop;
    const frame: IAutoMovieRigidTransform = context
      .prop(prop)
      .frame(context.start);
    const found: ILine = line(read, frame, axis);
    // The goal turns about a world line: the preceding grasp's elbow choice
    // and joint reference would compete with the rotation that keeps it.
    const {
      reference: _reference,
      elbow: _elbow,
      on: _on,
      clearanceOn: _clearanceOn,
      ...twisting
    }: IAutoMovieHumanLimbGoal = goal;
    const contact: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hand.rotation),
      AutoMovieEngineVector3.subtract(found.pivot, hand.position),
    );
    const orbit: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hand.position,
      found.pivot,
    );
    const turning: ReturnType<
      typeof AutoMovieEngineQuaternion.prepareAxisAngle
    > = AutoMovieEngineQuaternion.prepareAxisAngle(found.direction);
    return (progress: number): IAutoMovieHumanLimbGoal => {
      const turn: IAutoMovieQuaternion = turning(angle * shape(progress));
      return {
        ...twisting,
        contact,
        point: AutoMovieEngineVector3.add(
          found.pivot,
          AutoMovieEngineQuaternion.rotateVector(turn, orbit),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(turn, hand.rotation),
        ),
      };
    };
  }

  /*
   * A shift's or a roll's in-hand displacement at a progress: the rigid
   * displacement d in the hand's frame that, composed before the offset the
   * grip stored (R_d p + t_d, R_d R), carries the prop from where it is held to
   * its end. A shift ends where a grip of the site `site` would hold it
   * (`HumanGrasp`); a roll carries it from the forefinger's pad to the little
   * finger's across the relaxed hand, turning about the palm's normal by that
   * distance over the radius of the site's cylinder.
   *
   * Throws an `affordance` refusal on `move.site` for a site the prop lacks,
   * and a `parameter` refusal on `move.site` for a rolled site with no radius.
   */
  export function inHand(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
    prop: string,
    move: IInHand,
  ): (progress: number) => IAutoMovieMotionHumanContactWindow.IInHandResult {
    const { hand } = still(context, side);
    const read: IAutoMovieMotionHumanProp = context.prop(prop).prop;
    const frame: IAutoMovieRigidTransform = context
      .prop(prop)
      .frame(context.start);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      hand.rotation,
    );
    const socket: IAutoMovieVector3 = HumanHand.offset(
      context.body,
      side,
      "grip",
    ).point;
    // Held props ride the grip socket with the wrist's rotation: both ends are
    // expressed in that frame, so the displacement turns about the same origin
    // as the hold.
    const start: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.subtract(
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(frame.position, hand.position),
        ),
        socket,
      ),
      rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
    };
    const end: IAutoMovieRigidTransform =
      move.type === "shift"
        ? shifted(context, side, read, frame, move.site, socket)
        : rolled(context, side, read, move.site, start);
    const arc: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        end.rotation,
        AutoMovieEngineQuaternion.inverse(start.rotation),
      ),
    );
    const turning: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
      AutoMovieEngineQuaternion.prepareSlerp(
        AutoMovieEngineQuaternion.identity(),
        arc,
      );
    return (
      progress: number,
    ): IAutoMovieMotionHumanContactWindow.IInHandResult => {
      const s: number = shape(progress);
      const rotation: IAutoMovieQuaternion = turning(s);
      return {
        position: AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.lerp(start.position, end.position, s),
          AutoMovieEngineQuaternion.rotateVector(rotation, start.position),
        ),
        rotation,
      };
    };
  }

  /*
   * The arm goal and hand frame a still hand keeps.
   */
  export interface IStill {
    hand: IAutoMovieRigidTransform;
    goal: IAutoMovieHumanLimbGoal;
  }

  /*
   * An in-hand move: a shift to a site's grip or a roll across the fingers.
   */
  export interface IInHand {
    type: "shift" | "roll";
    site: string;
  }
}

/*
 * Minimum-jerk progress, held at its ends outside [0, 1].
 */
function shape(progress: number): number {
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    Math.min(1, Math.max(0, progress)),
  );
}

/*
 * Where a grip of another site would hold the prop, in the grip frame.
 */
function shifted(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: IAutoMovieMotionHumanProp,
  frame: IAutoMovieRigidTransform,
  id: string,
  socket: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  site(prop, id);
  const wrist: IAutoMovieMotionHumanHand.IWrist = HumanGrasp.hand(
    context.body,
    side,
    HumanGrasp.at(prop, id, frame),
  );
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    wrist.rotation,
  );
  return {
    position: AutoMovieEngineVector3.subtract(
      AutoMovieEngineQuaternion.rotateVector(
        back,
        AutoMovieEngineVector3.subtract(frame.position, wrist.point),
      ),
      socket,
    ),
    rotation: AutoMovieEngineQuaternion.multiply(back, frame.rotation),
  };
}

/*
 * Where a roll across the fingers leaves the prop, in the grip frame: carried
 * from the forefinger's pad to the little finger's, turned about the palm's
 * normal by that distance over the rolled site's radius (rolling without
 * slipping).
 */
function rolled(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: IAutoMovieMotionHumanProp,
  id: string,
  start: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const affordance: IAutoMovieAffordance = site(prop, id);
  if (affordance.radius === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "move.site",
      value: id,
      reason: `${prop.subject}'s ${id} has no radius to roll on`,
      fix: "roll the prop on a round site that states its radius",
    });
  const from: IAutoMovieVector3 = HumanHand.offset(
    context.body,
    side,
    "indexPad",
    "relaxed",
  ).point;
  const to: IAutoMovieVector3 = HumanHand.offset(
    context.body,
    side,
    "littlePad",
    "relaxed",
  ).point;
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
  const palm: IAutoMovieVector3 =
    context.body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"]
      .normal;
  const roll: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    palm,
    (AutoMovieEngineVector3.length(across) / affordance.radius) *
      (180 / Math.PI),
  );
  return {
    position: AutoMovieEngineVector3.add(start.position, across),
    rotation: AutoMovieEngineQuaternion.multiply(roll, start.rotation),
  };
}

/*
 * A site of the prop, refused with the sites it has when absent.
 */
function site(
  prop: IAutoMovieMotionHumanProp,
  id: string,
): IAutoMovieAffordance {
  const found: IAutoMovieAffordance | undefined = (prop.affordances ?? []).find(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "move",
      value: id,
      feasible: {
        kind: "alternatives",
        values: (prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `${prop.subject} has no site ${id}`,
      fix: "name a site the prop declares",
    });
  return found;
}

/*
 * A site's +X line in the world: a pivot on it and its direction.
 */
interface ILine {
  pivot: IAutoMovieVector3;
  direction: IAutoMovieVector3;
}

/*
 * The site's +X line in the world. Any point on the line gives the same turn;
 * the pivot is the midpoint of the prop's extent projected on the line, so an
 * orientation error has the shortest largest lever to either end.
 */
function line(
  prop: IAutoMovieMotionHumanProp,
  frame: IAutoMovieRigidTransform,
  id: string,
): ILine {
  const affordance: IAutoMovieAffordance = site(prop, id);
  const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      affordance.frame.rotation,
    ),
    { x: 1, y: 0, z: 0 },
  );
  let low: number = 0;
  let high: number = 0;
  if (prop.shapes !== undefined && prop.shapes.length !== 0) {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      affordance.frame.rotation,
    );
    const relative: IAutoMovieRigidTransform = {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.scale(affordance.frame.translation, -1),
      ),
      rotation: inverse,
    };
    for (const shape of prop.shapes) {
      const bounds: ReturnType<
        typeof AutoMovieEnginePhysics.physicalShapeBounds
      > = AutoMovieEnginePhysics.physicalShapeBounds(relative, shape);
      low = Math.min(low, bounds.min.x);
      high = Math.max(high, bounds.max.x);
    }
  }
  return {
    pivot: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          affordance.frame.translation,
        ),
      ),
      AutoMovieEngineVector3.scale(direction, (low + high) / 2),
    ),
    direction,
  };
}
