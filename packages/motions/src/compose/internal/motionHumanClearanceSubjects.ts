import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanClearanceOwn,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanColliders } from "../../posture/internal/HumanColliders";

/*
 * The colliders of a clearance subject other than the performer's own body,
 * placed in the world at a film second: another performer's body as the
 * performance places it, a prop's shapes at its frame there, and the scene's
 * obstacles as prisms of their footprints between their bottom and top,
 * placed where a moving one is. `AutoMovieMotionHumanClearance.query` measures
 * against them; `AutoMovieMotionHumanReach.arm`'s `keep` lays them on an arm's
 * goals.
 */
export namespace motionHumanClearanceSubjects {
  /*
   * A subject's colliders as the arm planner takes them: a performer's
   * segments among the other bodies (`IAutoMovieHumanLimbGoal.clear`), a
   * prop's shapes and the obstacles' prisms among what no human body carries
   * (`IAutoMovieHumanLimbGoal.clearExternal`).
   */
  export interface ILaid {
    clear: readonly IAutoMovieMotionHumanColliders.IPlaced[];
    external: readonly IAutoMovieMotionHumanColliders.IExternal[];
  }

  /*
   * A subject's colliders at a film second, for a distance reading.
   * Parameter context: The occurrence's context.
   * Parameter subject: The subject, not the performer's own body.
   * Parameter film: The film second.
   * Returns: The framed colliders.
   * Refuses with `participant` (axis `subjects`) for an entity with no
   * colliders the performance places.
   */
  export function framed(
    context: IAutoMovieMotionHumanActionContext,
    subject: Exclude<
      IAutoMovieMotionHumanClearance.ISubject,
      IAutoMovieMotionHumanClearanceOwn
    >,
    film: number,
  ): readonly IAutoMovieMotionHumanColliders.IFramed[] {
    const laid: ILaid = lay(context, subject, film);
    return laid.external.length === 0
      ? laid.clear
      : [...laid.clear, ...laid.external];
  }

  /*
   * A subject's colliders at a film second, split as the arm planner takes
   * them.
   * Parameter context: The occurrence's context.
   * Parameter subject: The subject, not the performer's own body.
   * Parameter film: The film second.
   * Returns: The performer segments and the external shapes.
   * Refuses as `framed`.
   */
  export function lay(
    context: IAutoMovieMotionHumanActionContext,
    subject: Exclude<
      IAutoMovieMotionHumanClearance.ISubject,
      IAutoMovieMotionHumanClearanceOwn
    >,
    film: number,
  ): ILaid {
    if (subject.type === "obstacles")
      return { clear: [], external: obstacles(context.obstacles(), film) };
    return entity(
      context,
      subject.type === "entity" ? subject.entity : subject.subject,
      film,
    );
  }

  /*
   * An arm's kept subjects laid on its goals (`IAutoMovieMotionHumanReach.IArm`'s
   * `keep`): the goal read at a second gains the subjects' performer segments
   * in its `clear`, their other shapes in its `clearExternal` and the kept
   * clearance, so the planner holds the arm that far out of them. The
   * subjects are placed once per second, and every goal read then shares the
   * same sets, so the planner's grown sets (`humanLimbGoalClear`) are built
   * once per second, never per goal.
   * Parameter context: The occurrence's context.
   * Parameter keep: The kept subjects and clearance.
   * Returns: The goal at a second with the subjects laid on it.
   * Refuses as `framed`, when a goal is first read at a second.
   */
  export function keeper(
    context: IAutoMovieMotionHumanActionContext,
    keep: IAutoMovieMotionHumanReach.IKeep,
  ): (goal: IAutoMovieHumanLimbGoal, seconds: number) => IAutoMovieHumanLimbGoal {
    const placed: Map<number, ILaid> = new Map();
    function at(seconds: number): ILaid {
      let laid: ILaid | undefined = placed.get(seconds);
      if (laid === undefined) {
        const film: number = context.start + seconds;
        const each: readonly ILaid[] = keep.subjects.map(
          (
            subject: IAutoMovieMotionHumanReach.IKeep["subjects"][number],
          ): ILaid => lay(context, subject, film),
        );
        laid = {
          clear: each.flatMap(
            (one: ILaid): readonly IAutoMovieMotionHumanColliders.IPlaced[] =>
              one.clear,
          ),
          external: each.flatMap(
            (one: ILaid): readonly IAutoMovieMotionHumanColliders.IExternal[] =>
              one.external,
          ),
        };
        placed.set(seconds, laid);
      }
      return laid;
    }
    return (
      goal: IAutoMovieHumanLimbGoal,
      seconds: number,
    ): IAutoMovieHumanLimbGoal => {
      const laid: ILaid = at(seconds);
      return {
        ...goal,
        ...(laid.clear.length === 0
          ? {}
          : {
              clear:
                goal.clear === undefined
                  ? laid.clear
                  : [...goal.clear, ...laid.clear],
            }),
        ...(laid.external.length === 0
          ? {}
          : {
              clearExternal:
                goal.clearExternal === undefined
                  ? laid.external
                  : [...goal.clearExternal, ...laid.external],
            }),
        ...(keep.clearance === undefined
          ? {}
          : { clearance: Math.max(goal.clearance ?? 0, keep.clearance) }),
      };
    };
  }
}

/*
 * Another entity's colliders at a film second: a performer's posed body, or a
 * prop's shapes at its frame, one external segment per shape. Refused for an
 * entity with none.
 */
function entity(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
  film: number,
): motionHumanClearanceSubjects.ILaid {
  const performer: IAutoMovieMotionHumanPerformerReader | undefined =
    performerOf(context, id);
  if (performer !== undefined)
    return {
      clear: HumanColliders.placed(
        performer.body,
        performer.bones(film, HumanColliders.bones(performer.body)),
      ),
      external: [],
    };
  const prop: IAutoMovieMotionHumanPropReader | undefined = propOf(context, id);
  const snapshot: IAutoMovieMotionHumanPropReader.ISnapshot | undefined =
    prop?.snapshot?.(film);
  const shapes: readonly IAutoMoviePhysicalShape[] | undefined =
    snapshot?.posed.shapes ?? prop?.prop.shapes;
  if (prop === undefined || shapes === undefined || shapes.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "subjects",
      value: id,
      reason: `${id} has no colliders the performance places, so no clearance to it can be measured`,
      fix: "name a performer, or a prop that declares collider shapes",
    });
  const pose: IAutoMovieRigidTransform = snapshot?.frame ?? prop.frame(film);
  return {
    clear: [],
    external: shapes.map(
      (
        shape: IAutoMoviePhysicalShape,
      ): IAutoMovieMotionHumanColliders.IExternal => ({
        subject: id,
        part: shape.id,
        pose,
        shapes: [shape],
      }),
    ),
  };
}

/*
 * The scene's obstacles as convex prisms in the world at a film second: each
 * footprint's corners at its bottom and its top, placed by its motion when it
 * moves. An obstacle is a wall, a counter or a parked car: hard all through.
 */
function obstacles(
  scene: readonly IAutoMovieMotionHumanObstacle[],
  film: number,
): readonly IAutoMovieMotionHumanColliders.IExternal[] {
  return scene.map(
    (
      obstacle: IAutoMovieMotionHumanObstacle,
    ): IAutoMovieMotionHumanColliders.IExternal => {
      const moved: IAutoMovieMotionHumanObstacle.IMotionResult | undefined =
        obstacle.motion?.(film);
      const pose: IAutoMovieRigidTransform =
        moved === undefined
          ? { position: ORIGIN, rotation: AutoMovieEngineQuaternion.identity() }
          : {
              position: moved.position,
              rotation: yawed(moved.yaw),
            };
      const points: IAutoMovieVector3[] = [
        ...obstacle.footprint.map(
          (corner: IAutoMovieVector3): IAutoMovieVector3 => ({
            x: corner.x,
            y: obstacle.bottom,
            z: corner.z,
          }),
        ),
        ...obstacle.footprint.map(
          (corner: IAutoMovieVector3): IAutoMovieVector3 => ({
            x: corner.x,
            y: obstacle.top,
            z: corner.z,
          }),
        ),
      ];
      return {
        subject: obstacle.subject,
        part: "prism",
        pose,
        shapes: [
          {
            id: obstacle.subject,
            material: "obstacle",
            transform: {
              position: ORIGIN,
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            kind: "hull",
            points,
          },
        ],
        rigid: true,
      };
    },
  );
}

/*
 * The world origin.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * A turn about world +Y, degrees.
 */
function yawed(degrees: number): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, degrees);
}

/*
 * A performer the context reads, or none for an id it does not know as one.
 */
function performerOf(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): IAutoMovieMotionHumanPerformerReader | undefined {
  try {
    return context.performer(id);
  } catch {
    return undefined;
  }
}

/*
 * A prop the context reads, or none for an id the performance does not place.
 */
function propOf(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): IAutoMovieMotionHumanPropReader | undefined {
  try {
    return context.prop(id);
  } catch {
    return undefined;
  }
}
