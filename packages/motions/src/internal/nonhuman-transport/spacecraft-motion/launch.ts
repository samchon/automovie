import {
  AutoMovieCoreMotionOrbit,
  AutoMovieCoreQuaternion,
} from "@automovie/core";

import type { AutoMovieMotionSpacecraft } from "../../../primitives/entity/aircraft/AutoMovieMotionSpacecraft";
import type { ISpacecraftResult } from "./ISpacecraftResult";
import { bindSpacecraftCourse } from "./bindSpacecraftCourse";

/**
 * Stage a launch and gravity turn from a level pad.
 *
 * @see AutoMovieCoreMotionOrbit.ascend
 */
export function launch<Link extends string>(
  props: AutoMovieMotionSpacecraft.ILaunch<Link>,
): ISpacecraftResult<Link> {
  const course: ReturnType<typeof AutoMovieCoreMotionOrbit.ascend> =
    AutoMovieCoreMotionOrbit.ascend(props.course);
  const { heading, pad, start } = props.course;
  return bindSpacecraftCourse(
    props.entity,
    course,
    { point: pad, filmTime: start },
    () =>
      AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        heading % 360,
      ),
  );
}
