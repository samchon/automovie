import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieModelPart,
  IAutoMovieMotionEntityPlan,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";

/** The displayed motion of one placed object. */
export namespace playgroundEntityPlan {
  /** The prepared motion and its model-local articulated parts. */
  export interface IPlan {
    start: number;
    end: number;
    instants: readonly IAutoMovieMotionEntityPlan.IInstant[];
    /** Findings produced while preparing the shown entity motion. */
    errors?: readonly IAutoMovieError[];
    warnings?: readonly IAutoMovieError[];
    /** A displayed fallback that no motion moves. */
    unrealized?: true;
    at: (seconds: number) => ISample;

    /** The angle of each joint about one axis, degrees with every whole turn. Absent without such a joint. */
    turns?: (seconds: number) => Readonly<Record<string, number>>;
  }

  /** The root in the world and each driven part relative to the model. */
  export interface ISample {
    root: IAutoMovieRigidTransform;
    parts: readonly IAutoMovieModelPart[];
  }

  /** A staged object's rigid root placement. */
  export function placement(object: Pick<IPlaygroundComposition.IObject, "x" | "y" | "z" | "yaw" | "rotation">): IAutoMovieRigidTransform {
    return {
      position: { x: object.x, y: object.y ?? 0, z: object.z },
      rotation: object.rotation ?? yaw(object.yaw),
    };
  }

  /** Hold one frame through the study. */
  export function still(frame: ISample, end: number): IPlan {
    return { start: 0, end, instants: [], unrealized: true, at: () => frame };
  }

  /** Prepare the named display channels of a moved rig. */
  export function bind<Link extends string>(
    model: SceneArchetype.Model,
    plan: IAutoMovieMotionEntityPlan<Link>,
    compiler: AutoMovieCompiler,
  ): IAutoMovieResult<IPlan, IAutoMovieConstraintError, null> {
    const prepared = compiler.motion.query.prepareEntityDraw(model, plan);
    if (!prepared.success) return prepared;
    const reader = prepared.value;
    const driven: ReadonlySet<string> = new Set(reader.drivenParts);
    const turning: readonly Link[] = plan.entity.rig.bones
      .filter(({ joint }) => joint.type === "revolute" || joint.type === "continuous")
      .map(({ bone }) => bone);
    const value: IPlan = {
      ...(turning.length === 0 ? {} : {
        turns: (seconds: number): Record<string, number> => {
          const { travels } = plan.pose(seconds);
          // A joint that the pose leaves out stands at rest.
          return Object.fromEntries(turning.map((link): [string, number] => [link, travels[link] ?? 0]));
        },
      }),
      start: reader.start,
      end: reader.end,
      instants: reader.instants,
      at: (seconds: number): ISample => {
        const sampled = reader.read(seconds);
        if (!sampled.success)
          throw new Error(sampled.errors.map((error) => error.reason).join("\n"));
        return {
          root: sampled.value.root,
          parts: driven.size === 0
            ? []
            : sampled.value.parts.filter((part) => driven.has(part.id)),
        };
      },
    };
    return { ...prepared, value };
  }

  const yaw = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
}
