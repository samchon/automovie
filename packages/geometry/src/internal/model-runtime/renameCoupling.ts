import type { IAutoMovieRigCoupling } from "@automovie/interface";

import { mapCoupling } from "./mapCoupling";

/**
 * The same coupling with other names.
 *
 * @param name The new name of a joint, share, channel, link or site.
 * @param id The new id of the coupling itself.
 * @param coordinateName Resolves coordinates independently of link names.
 * @param axisOf The axis that an old name stands for by itself, if any.
 */
export function renameCoupling(
  row: IAutoMovieRigCoupling,
  name: (id: string) => string,
  id: string,
  coordinateName: (id: string) => string = name,
  axisOf?: (id: string) => string | undefined,
): IAutoMovieRigCoupling {
  return mapCoupling(row, id, name, (coordinate) => {
    const axis: string | undefined = coordinate.axis ?? axisOf?.(coordinate.of);
    return {
      ...coordinate,
      of: coordinateName(coordinate.of),
      ...(axis !== undefined && { axis }),
    };
  });
}
