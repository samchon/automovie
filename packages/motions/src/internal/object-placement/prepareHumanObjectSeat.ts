import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanSeated,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { prepareHumanObjectFrame } from "./prepareHumanObjectFrame";

/** Prepare the seat's world frame and its declared foot and hand supports. */
export function prepareHumanObjectSeat(
  model: IAutoMovieMotionHumanObject.IModel,
  id?: string,
  carrier?: string,
): (
  placement: IAutoMovieMotionHumanObject.IPlacement,
) => IAutoMovieMotionHumanSeated.ISeat {
  const seats: IAutoMovieAffordance[] = (model.affordances ?? []).filter(
    (affordance: IAutoMovieAffordance): boolean => affordance.kind === "seat",
  );
  const found: IAutoMovieAffordance | undefined =
    id === undefined
      ? seats.length === 1
        ? seats[0]
        : undefined
      : seats.find(
          (affordance: IAutoMovieAffordance): boolean => affordance.id === id,
        );
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "seat",
      value: id,
      feasible: {
        kind: "alternatives",
        values: seats.map(
          (affordance: IAutoMovieAffordance): string => affordance.id,
        ),
      },
      reason:
        id !== undefined
          ? `the object has no seat named ${id}`
          : seats.length === 0
            ? "the object declares no seat"
            : `the object has ${seats.length} seats, and none is named`,
      fix: "name one of the object's seats, or sit on an object that has one",
    });
  const footrests: (world: IAutoMovieRigidTransform) => IHumanSeatDeclaredSupport =
    prepareHumanSeatDeclaredSupport(model.affordances ?? [], found, "footrests");
  const handholds: (world: IAutoMovieRigidTransform) => IHumanSeatDeclaredSupport =
    prepareHumanSeatDeclaredSupport(model.affordances ?? [], found, "handholds");
  const frame: ReturnType<typeof prepareHumanObjectFrame> = prepareHumanObjectFrame();
  return (
    placement: IAutoMovieMotionHumanObject.IPlacement,
  ): IAutoMovieMotionHumanSeated.ISeat => {
    const world: IAutoMovieRigidTransform = frame(placement);
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(world.rotation, found.frame.rotation),
      { x: 0, y: 0, z: 1 },
    );
    const rests: IHumanSeatDeclaredSupport = footrests(world);
    const holds: IHumanSeatDeclaredSupport = handholds(world);
    return {
      at: AutoMovieEngineVector3.add(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(
          world.rotation,
          found.frame.translation,
        ),
      ),
      yaw: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
      ...readHumanObjectSeatTilt(
        AutoMovieEngineQuaternion.multiply(
          world.rotation,
          found.frame.rotation,
        ),
      ),
      ...(found.depth === undefined ? {} : { depth: found.depth }),
      ...(found.back === undefined ? {} : { back: found.back }),
      ...(found.workingSeat === undefined
        ? {}
        : { workingSeat: found.workingSeat }),
      ...(found.astride === undefined ? {} : { astride: found.astride }),
      ...(found.mount === undefined ? {} : { mount: found.mount }),
      ...(rests.at.left === undefined && rests.at.right === undefined
        ? {}
        : {
            footrests: rests.at,
            ...(carrier === undefined ? {} : { footrestPoints: rests.ids }),
          }),
      ...(holds.at.left === undefined && holds.at.right === undefined
        ? {}
        : {
            handholds: holds.frames,
            ...(carrier === undefined ? {} : { handholdPoints: holds.ids }),
          }),
      ...(carrier === undefined ? {} : { carrier, point: found.id }),
    };
  };
}

/**
 * The affordances a seat names for its sitter's sides, placed in the world:
 * where its feet rest (`IAutoMovieAffordance.footrests`) or what its hands
 * hold (`IAutoMovieAffordance.handholds`), each of any kind. A seat states
 * its own: one that names none rests the feet and holds the hands on
 * nothing of the object, and whether a leg or an arm reaches what it names
 * is the sitting law's to judge on the body that sits.
 * Throws: A refusal when the seat names an id the object does not have,
 * listing the ids it has.
 */
function prepareHumanSeatDeclaredSupport(
  affordances: readonly IAutoMovieAffordance[],
  seat: IAutoMovieAffordance,
  field: "footrests" | "handholds",
): (world: IAutoMovieRigidTransform) => IHumanSeatDeclaredSupport {
  const names: Partial<Record<AutoMovieHumanSide, string>> =
    (field === "footrests" ? seat.footrests : seat.handholds) ?? {};
  const left: IHumanSeatNamedSupport | undefined = prepareHumanSeatNamedSupport(
    affordances,
    seat,
    field,
    "left",
    names.left,
  );
  const right: IHumanSeatNamedSupport | undefined = prepareHumanSeatNamedSupport(
    affordances,
    seat,
    field,
    "right",
    names.right,
  );
  return (world: IAutoMovieRigidTransform): IHumanSeatDeclaredSupport => {
    const l: IAutoMovieMotionHumanSeated.IHandhold | undefined =
      left?.frame(world);
    const r: IAutoMovieMotionHumanSeated.IHandhold | undefined =
      right?.frame(world);
    return {
      at: {
        ...(l === undefined ? {} : { left: l.position }),
        ...(r === undefined ? {} : { right: r.position }),
      },
      ids: {
        ...(left === undefined ? {} : { left: left.id }),
        ...(right === undefined ? {} : { right: right.id }),
      },
      frames: {
        ...(l === undefined ? {} : { left: l }),
        ...(r === undefined ? {} : { right: r }),
      },
    };
  };
}

/**
 * One affordance a seat names for a side of its sitter, resolved once; none
 * where it names none.
 */
function prepareHumanSeatNamedSupport(
  affordances: readonly IAutoMovieAffordance[],
  seat: IAutoMovieAffordance,
  field: "footrests" | "handholds",
  side: AutoMovieHumanSide,
  id: string | undefined,
): IHumanSeatNamedSupport | undefined {
  if (id === undefined) return undefined;
  const named: IAutoMovieAffordance | undefined = affordances.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === id,
  );
  if (named === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: field,
      value: id,
      feasible: {
        kind: "alternatives",
        values: affordances.map(
          (affordance: IAutoMovieAffordance): string => affordance.id,
        ),
      },
      reason: `the seat ${seat.id} names ${id} for its sitter's ${side} ${field === "footrests" ? "foot" : "hand"}, and the object has no such affordance`,
      fix: "name one of the object's affordances, or give the object the one it names",
    });
  return {
    id: named.id,
    frame: (
      world: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanSeated.IHandhold => ({
      position: AutoMovieEngineVector3.add(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(
          world.rotation,
          named.frame.translation,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        world.rotation,
        named.frame.rotation,
      ),
      ...(named.aperture === undefined
        ? {}
        : { aperture: named.aperture }),
    }),
  };
}

/**
 * One affordance a seat names for a side of its sitter.
 */
interface IHumanSeatNamedSupport {
  /**
   * Its id.
   */
  id: string;

  /**
   * Its frame in the world, where the object is.
   */
  frame: (
    world: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanSeated.IHandhold;
}

/**
 * The affordances a seat names for its sitter's sides: where each is placed,
 * which affordance it is and its world frame.
 */
interface IHumanSeatDeclaredSupport {
  /**
   * Each named affordance's point in the world.
   */
  at: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>;

  /**
   * Each named affordance's id.
   */
  ids: Partial<Record<AutoMovieHumanSide, string>>;

  /**
   * Each named affordance's frame in the world and the width across its grip.
   */
  frames: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanSeated.IHandhold>
  >;
}

/**
 * The alternatives of `TiltedResult`'s site.
 */
type AutoMovieHumanSeatTiltAxis = "pitch" | "roll";

/**
 * A seat's pitch and roll in the world, as a posture's, when the seat is not
 * level.
 * Parameter rotation: The seat's world rotation.
 * Returns: The tilt, empty for a level seat.
 */
function readHumanObjectSeatTilt(
  rotation: IAutoMovieQuaternion,
): Pick<IAutoMovieMotionHumanSeated.ISeat, AutoMovieHumanSeatTiltAxis> {
  const angles: ReturnType<typeof humanPostureHeadingAngles> =
    humanPostureHeadingAngles(rotation);
  return Math.abs(angles.pitch) < 1e-6 && Math.abs(angles.roll) < 1e-6
    ? {}
    : { pitch: angles.pitch, roll: angles.roll };
}
