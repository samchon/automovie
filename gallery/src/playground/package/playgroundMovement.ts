import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";
import { playgroundEntityPlan } from "./playgroundEntityPlan";

/**
 * Play a declared movement once and give each of its subjects its frame reader.
 *
 * A rig that the movement moves is drawn as the subject of its model's name. Bodies
 * without a rig, such as the members of a flock, go to the subjects in their order. A
 * subject that nothing moves stands where it is placed.
 *
 * @param declared The movement and its subjects.
 * @param members The placed object of each subject, where there is one.
 * @param end The end of the study in seconds.
 * @param compiler The session that holds the placed models.
 * @returns A plan for each member, and the findings, each at the subject it is about.
 */
export function playgroundMovement(
  declared: IPlaygroundComposition.IMovement,
  members: readonly (playgroundMovement.IMember | undefined)[],
  end: number,
  compiler: AutoMovieCompiler,
): playgroundMovement.IPrepared {
  const { name, subjects, movement, mounts } = declared;
  const moved: ReturnType<typeof playMovement> = playMovement(movement, {
    roots: members.flatMap((member) => member === undefined ? [] : [member.model.declaration]),
    compiler,
  });
  const errors: IAutoMovieError[] = moved.success ? [] : moved.errors.map(locate);
  const warnings: IAutoMovieError[] = (moved.warnings ?? []).map(locate);
  const bodies: readonly IAutoMovieMotionMoved.IBody[] = moved.value?.bodies ?? [];
  const rigged: ReadonlyMap<string, IAutoMovieMotionMoved.IBody> = new Map(
    bodies.flatMap((body) => body.entity === undefined ? [] : [[body.entity.id, body] as const]),
  );
  const loose: readonly IAutoMovieMotionMoved.IBody[] = bodies.filter(({ entity }) => entity === undefined);
  const plans = members.map((member, index): playgroundEntityPlan.IPlan | null => {
    if (member === undefined) return null;
    const { object, model } = member;
    const { subject } = object;
    const placed = playgroundEntityPlan.still({ root: playgroundEntityPlan.placement(object), parts: [] }, end);
    const body: IAutoMovieMotionMoved.IBody | undefined = rigged.get(subject) ?? loose[index];
    if (body === undefined) {
      if (moved.success)
        errors.push(PlaygroundConstraintRefusal.finding(
          subject, "entityMotion.movements.subjects", subject,
          `${name} moves nothing for ${subject}.`,
          "Name the subjects that the movement moves, in its order.",
        ));
      return placed;
    }
    const { entity, ...pose } = body;
    if (entity === undefined) return fromRoot(body, mounts?.[index]);
    const drawn = playgroundEntityPlan.bind(model, { ...pose, entity }, compiler);
    warnings.push(...(drawn.warnings ?? []).map(locate));
    if (!drawn.success) {
      errors.push(...drawn.errors.map((error) => locate(PlaygroundConstraintRefusal.placed(error, subject))));
      return placed;
    }
    // What is left of a movement that failed may be one frame.
    return !moved.success && drawn.value.start >= end
      ? playgroundEntityPlan.still(drawn.value.at(drawn.value.start), end)
      : drawn.value;
  });
  return { plans, errors, warnings };

  /** Name the subject, the motion and the place a finding is about. */
  function locate(finding: IAutoMovieError): IAutoMovieError {
    const path: string = "path" in finding && typeof finding.path === "string" ? finding.path : "";
    const subject: string = finding.location?.subject ?? movedModel(movement, path) ?? subjects[0] ?? "composition";
    if (finding.domain === "motion")
      return {
        ...finding,
        performer: finding.performer || subject,
        location: { subject, act: name, ...finding.location },
      };
    if (finding.domain !== "constraint" && finding.domain !== "compiler")
      return PlaygroundConstraintRefusal.placed(finding, subject);
    const object = members.find((member) => member?.object.subject === subject)?.object;
    return {
      ...finding,
      location: {
        subject,
        act: name,
        ...(object === undefined ? {} : { point: playgroundEntityPlan.placement(object).position }),
        ...finding.location,
      },
    };
  }
}

export namespace playgroundMovement {
  /** A placed object paired with the model its producer built. */
  export interface IMember {
    object: IPlaygroundComposition.IObject;
    model: SceneArchetype.Model;
  }

  /** The displayed plans of a movement's members. */
  export interface IPrepared {
    /** The plan of each member in order, null for one that is not placed. */
    plans: readonly (playgroundEntityPlan.IPlan | null)[];
    errors: readonly IAutoMovieError[];
    warnings: readonly IAutoMovieError[];
  }
}

/** The model that a finding of a movement is about: that of the leader its path leads to, else the moved one. */
function movedModel(movement: IAutoMovieMotionMovement, path: string): string | undefined {
  let source: IAutoMovieMotionMovement = movement;
  for (
    let leader: string = "move.guide.leader";
    path.startsWith(leader) && source.type === "vehicle" && source.guide.type === "leader";
    leader += ".guide.leader"
  )
    source = source.guide.leader;
  switch (source.type) {
    case "entity":
      return source.model?.id;
    case "vehicle":
    case "legged":
    case "leggedPose":
    case "leggedAct":
      return source.model.id;
    default:
      return undefined;
  }
}

/** Read a body without a rig as the root of its model. */
function fromRoot(
  body: IAutoMovieMotionMoved.IBody,
  mount?: IAutoMovieRigidTransform,
): playgroundEntityPlan.IPlan {
  return {
    start: body.start,
    end: body.end,
    instants: body.instants,
    at: (seconds: number): playgroundEntityPlan.ISample => {
      const { root } = body.pose(seconds);
      return {
        root: mount === undefined ? root : AutoMovieGeometryRigidTransform.prepareCompose(root)(mount),
        parts: [],
      };
    },
  };
}
