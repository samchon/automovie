import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanColliders } from "../posture/internal/HumanColliders";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Clearance between body parts and what they must not pass through: signed
 * distances on a posture, each against the part's own collider (exact convex
 * distance, Gilbert, Johnson and Keerthi 1988), and a margin kept over a
 * window by the least change of the parts' free joints.
 */
export namespace AutoMovieMotionHumanClearance {
  /**
   * Signed distances between named parts and subjects on a posture; negative
   * inside.
   *
   * A part is every collider segment its bone carries on the performer's own
   * body, posed by the posture. A subject's colliders are read at the second:
   * the performer's own bones on the same posture (the part's own bone left
   * out); another performer's body as the performance places it; a prop's
   * shapes at its frame there; the scene's obstacles as prisms of their
   * footprints between their bottom and top, placed where a moving one is. Each
   * distance is the least exact convex distance over every pair of the part's
   * and the subject's shapes (`AutoMovieEnginePhysics.physicalShapePairDistance`),
   * so a part inside a subject reads how deep it lies. The distances are listed
   * part by part, each part's subjects in the order given.
   *
   * Refuses with `parameter` (axis `parts`) for a part whose bone carries no
   * collider, and with `participant` (axis `subjects`) for an entity with no
   * colliders the performance can place.
   *
   * @param context The occurrence's context.
   * @param props The parts, the subjects, the posture and the second.
   * @returns One distance per part and subject, metres.
   */
  export function query(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanClearance.IQuery,
  ): readonly IAutoMovieMotionHumanClearance.IDistance[] {
    const own: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliders.placed(
        context.body,
        poseBones(
          context.body,
          resolveHumanPosture(context.body, props.posture),
          undefined,
          HumanColliders.bones(context.body),
        ),
      );
    const film: number = context.start + props.seconds;
    const subjects: readonly (readonly IAutoMovieMotionHumanColliders.IFramed[])[] =
      props.subjects.map(
        (
          subject: IAutoMovieMotionHumanClearance.Subject,
        ): readonly IAutoMovieMotionHumanColliders.IFramed[] =>
          subject.type === "own"
            ? []
            : subject.type === "obstacles"
              ? obstacles(context.obstacles(), film)
              : entity(
                  context,
                  subject.type === "entity" ? subject.entity : subject.subject,
                  film,
                ),
      );
    const distances: IAutoMovieMotionHumanClearance.IDistance[] = [];
    for (const part of props.parts) {
      const segments: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
        own.filter(
          (placed: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            placed.bone === part,
        );
      if (segments.length === 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "parts",
          value: part,
          reason: `the ${part} carries no collider on this body, so it has no distance to measure`,
          fix: "name a bone that carries a collider segment",
        });
      props.subjects.forEach(
        (subject: IAutoMovieMotionHumanClearance.Subject, i: number): void => {
          const bones: readonly AutoMovieHumanoidBone[] =
            subject.type === "own" ? subject.bones : [];
          const others: readonly IAutoMovieMotionHumanColliders.IFramed[] =
            subject.type === "own"
              ? own.filter(
                  (placed: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
                    placed.bone !== part && bones.includes(placed.bone),
                )
              : subjects[i]!;
          distances.push({
            part,
            subject,
            distance: least(segments, others),
          });
        },
      );
    }
    return distances;
  }

  /**
   * Parts kept at least a margin from subjects over a window: a `clear`-stage
   * modifier moving only the parts' free joints, by the least change that
   * restores the margin (`clearance.margin`, or `clearance.partner` for a
   * performer).
   *
   * Refuses with `reach` (axis `parts`) when no pose within the joint limits
   * keeps the margin while the act's contacts hold.
   *
   * @param context The occurrence's context.
   * @param props The phases, the parts, the subjects, the margin and the window.
   * @returns The part.
   */
  export function keep<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanClearance.IKeep<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanClearance.keep", "L39", [context, props]);
  }
}

/*
 * The least signed distance between two sets of framed shapes, metres;
 * Infinity when either holds none.
 */
function least(
  a: readonly IAutoMovieMotionHumanColliders.IFramed[],
  b: readonly IAutoMovieMotionHumanColliders.IFramed[],
): number {
  let best: number = Infinity;
  for (const p of a)
    for (const shape of p.shapes)
      for (const q of b)
        for (const other of q.shapes)
          best = Math.min(
            best,
            AutoMovieEnginePhysics.physicalShapePairDistance(
              p.pose,
              shape,
              q.pose,
              other,
            ),
          );
  return best;
}

/*
 * Another entity's colliders at a film second: a performer's posed body, or a
 * prop's shapes at its frame. Refused for an entity with none.
 */
function entity(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
  film: number,
): readonly IAutoMovieMotionHumanColliders.IFramed[] {
  const performer: IAutoMovieMotionHumanPerformerReader | undefined =
    performerOf(context, id);
  if (performer !== undefined)
    return HumanColliders.placed(
      performer.body,
      performer.bones(film, HumanColliders.bones(performer.body)),
    );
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
  return [{ pose: snapshot?.frame ?? prop.frame(film), shapes }];
}

/*
 * The scene's obstacles as convex prisms in the world at a film second: each
 * footprint's corners at its bottom and its top, placed by its motion when it
 * moves.
 */
function obstacles(
  scene: readonly IAutoMovieMotionHumanObstacle[],
  film: number,
): readonly IAutoMovieMotionHumanColliders.IFramed[] {
  return scene.map(
    (
      obstacle: IAutoMovieMotionHumanObstacle,
    ): IAutoMovieMotionHumanColliders.IFramed => {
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
