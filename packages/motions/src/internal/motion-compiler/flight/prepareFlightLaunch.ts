import { AutoMovieCoreGravity, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { prepareFlightCourse } from "./prepareFlightCourse";

/**
 * The velocity a launch gives the body as its flight opens.
 *
 * - A velocity is the velocity.
 * - A course's velocity follows {@link prepareFlightCourse}, with the push's
 *   `lead`.
 * - A carried body keeps the velocity it has, plus the push turned into the
 *   carrying site's frame at release.
 * - A rebound returns the `keep` share of the height the body fell from,
 *   `v²/(2g)` of its arrival, plus `push`, up to `apex`: Jaques (2008)'s
 *   restitution read as energy.
 * - An impulse adds `J / m` (Newton's second law in impulse form).
 *
 * @param incoming The body's velocity as the flight opens, before the launch.
 * @param release The action second the flight opens, to read a carrying site.
 * @param path The launch's axis in the authoring tree, for refusals.
 */
export function prepareFlightLaunch(
  context: IAutoMovieMotionHumanActionContext,
  launch: IAutoMovieMotionHumanFlight.ILaunch,
  lead: number,
  incoming: IAutoMovieVector3,
  release: number,
  path: string,
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
  if (!("type" in launch)) return { success: true, value: { ...launch } };
  switch (launch.type) {
    case "course": {
      const course: ReturnType<typeof prepareFlightCourse> =
        prepareFlightCourse(context, launch, path);
      return course.success ? { ...course, value: course.value.velocity(lead) } : course;
    }
    case "carried": {
      if (launch.by === undefined)
        return {
          success: true,
          value: AutoMovieCoreVector3.add(incoming, launch.push ?? { x: 0, y: 0, z: 0 }),
        };
      const site = prepareReferenceFrameAt(context, { target: launch.by })(release);
      if (!site.success) return site;
      return {
        ...site,
        value: AutoMovieCoreVector3.add(
          incoming,
          launch.push === undefined
            ? { x: 0, y: 0, z: 0 }
            : AutoMovieCoreQuaternion.rotateVector(site.value.rotation, launch.push),
        ),
      };
    }
    case "rebound": {
      const g: number = AutoMovieCoreGravity.STANDARD;
      for (const [axis, value, minimum, maximum, open] of [
        ["keep", launch.keep, 0, 1, "minimum"],
        ["push", launch.push, 0, null, "minimum"],
        ["apex", launch.apex, 0, launch.keep === 1 ? null : launch.push / (1 - launch.keep), "minimum"],
      ] as const) {
        const admitted = admitHumanNumericRange(`${path}.${axis}`, value, {
          kind: "range", minimum, maximum, unit: axis === "keep" ? "" : "m", open,
        });
        if (!admitted.success) return admitted;
      }
      const fell: number = incoming.y < 0 ? (incoming.y * incoming.y) / (2 * g) : 0;
      const height: number = Math.min(launch.apex, launch.keep * fell + launch.push);
      return {
        success: true,
        value: { x: incoming.x, y: Math.sqrt(2 * g * height), z: incoming.z },
      };
    }
    case "impulse":
      if (launch.at !== undefined)
        return refuseHumanMotion({
          kind: "parameter",
          axis: `${path}.at`,
          value: undefined,
          reason: "the compiler has no service yet that turns a body by an impulse off its centre of mass",
          fix: "apply the impulse at the centre of mass",
        }, context.offset + release);
      return {
        success: true,
        value: AutoMovieCoreVector3.add(
          incoming,
          AutoMovieCoreVector3.scale(launch.impulse, 1 / context.body.massModel.mass),
        ),
      };
  }
}
