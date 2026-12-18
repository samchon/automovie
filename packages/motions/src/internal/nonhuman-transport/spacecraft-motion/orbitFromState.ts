import { AutoMovieCoreMotionOrbit } from "@automovie/core";

import type { AutoMovieMotionSpacecraft } from "../../../primitives/entity/aircraft/AutoMovieMotionSpacecraft";
import type { ISpacecraftResult } from "./ISpacecraftResult";
import { orbit } from "./orbit";

/**
 * Stage an orbital coast from an authored position and velocity.
 *
 * @see AutoMovieCoreMotionOrbit.prepareElements
 */
export function orbitFromState<Link extends string>(
  props: AutoMovieMotionSpacecraft.IStateOrbit<Link>,
): ISpacecraftResult<Link> {
  const { entity, epoch, mu, state }: AutoMovieMotionSpacecraft.IStateOrbit<Link> = props;
  const readElements: ReturnType<typeof AutoMovieCoreMotionOrbit.prepareElements> =
    AutoMovieCoreMotionOrbit.prepareElements(mu);
  const elements: ReturnType<typeof readElements> = readElements(state);
  if (!elements.success)
    return {
      ...elements, value: null, errors: elements.errors.map((error) => ({
        ...error, location: { subject: entity.id, filmTime: epoch, point: state.position, ...error.location },
      })),
    };
  const course = orbit({
    entity,
    course: { epoch, mu, elements: elements.value },
  });
  return {
    ...course,
    warnings: [...(elements.warnings ?? []), ...(course.warnings ?? [])],
  };
}
