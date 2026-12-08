import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionPropMount,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A prop set on a contact at a share of the work, refused when the contact
 * does not exist: a socket, or a working point such as a fork's face, which
 * the prop then rides as it rides a socket.
 * Parameter context: The action's context.
 * Parameter mount: The prop and the socket.
 * Parameter onto: The socket's prop.
 * Parameter ratio: The share of the work it is set at.
 * Returns: The mount.
 * When the socket is not on `onto`.
 */
export function prepareHeldStrokeMount(
  context: IAutoMovieMotionHumanActionContext<object>,
  mount: IAutoMovieMotionHumanHeldWork.IMount,
  onto: string,
  ratio: number,
): IAutoMovieMotionPropMount {
  const sites: readonly IAutoMovieAffordance[] =
    context.prop(onto).prop.affordances ?? [];
  if (!sites.some((a: IAutoMovieAffordance): boolean => a.id === mount.point))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "point",
      value: mount.point,
      feasible: {
        kind: "alternatives",
        values: sites.map((a: IAutoMovieAffordance): string => a.id),
      },
      reason: `${onto} has no contact called ${mount.point}`,
      fix: "name a contact the receiving prop declares",
    });
  return { prop: mount.prop, onto, point: mount.point, start: ratio };
}
