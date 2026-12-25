import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedLink,
  IAutoMovieRig,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
} from "@automovie/interface";

import type { IRigLayout } from "./IRigLayout";
import type { IRigNames } from "./IRigNames";
import { groupRigNumbers } from "./groupRigNumbers";

/**
 * Write the links and coordinates of a rig in the order of its links.
 *
 * A ball gives the coordinates `x`, `y` and `twist`. What narrows a range is still open.
 *
 * @param order Numbers of the declared links, or `null` when the joints make no tree. The
 *   order of the rig then serves the checks that need none.
 * @reference Drake a09e1934 `multibody/topology/spanning_forest.cc` lines 314-359, `AssignCoordinates` (BSD-3-Clause), method.
 */
export function layRigOut(
  rig: IAutoMovieRig,
  names: IRigNames,
  order: readonly number[] | null,
): IRigLayout {
  const listed: readonly number[] = order ??
    rig.links.map((
    _,
    link: number,
  ): number => link);
  const leading: number[] = rig.links.map((): number => -1);
  rig.joints?.forEach(({ child }, index: number): void => {
    const found = names.frames.get(child);
    if (found?.kind === "link" && leading[found.index]! < 0)
      leading[found.index] = index;
  });
  const places: number[] = rig.links.map((): number => -1);
  listed.forEach((link: number, place: number): void => {
    places[link] = place;
  });
  const links: { -readonly [Key in keyof IAutoMovieResolvedLink]: IAutoMovieResolvedLink[Key] }[] = [];
  const coordinates: IAutoMovieResolvedCoordinate[] = [];
  const freedoms: (IAutoMovieRigFreedom | null)[] = [];
  for (const [place, link] of listed.entries()) {
    const joint: number = leading[link]!;
    const declared: IAutoMovieRigJoint | undefined = rig.joints?.[joint];
    const parent = declared && names.frames.get(declared.parent);
    const first: number = coordinates.length;
    const add = (
      axis: string,
      motion: IAutoMovieResolvedCoordinate["motion"],
      freedom: IAutoMovieRigFreedom
    ): void => {
      freedoms.push(freedom);
      coordinates.push({
        of: declared!.id,
        axis,
        link: place,
        motion,
        unit: motion === "slide" ? "m" : "deg",
        least: freedom.range?.least ?? -Infinity,
        most: freedom.range?.most ?? Infinity,
        rest: freedom.rest,
        by: null,
      });
    };
    if (declared?.motion.type === "axes")
      for (
      const axis of
      declared.motion.axes
    )
      add(axis.id, axis.motion, axis);
    if (declared?.motion.type === "ball") {
      add("x", "swing-x", declared.motion.x);
      add("y", "swing-y", declared.motion.y);
      add("twist", "twist", declared.motion.twist);
    }
    const count: number = coordinates.length - first;
    links.push({
      id: rig.links[link]!.id,
      parent: parent?.kind === "link" ? places[parent.index]! : -1,
      last: place,
      joint,
      first: count > 0 ? first : -1,
      count,
    });
  }
  if (order !== null) for (
    let place: number = links.length -
    1;
    place > 0;
    --place
  ) {
    const { parent, last } = links[place]!;
    links[parent]!.last = Math.max(links[parent]!.last, last);
  }
  for (const { id, unit, range, rest } of rig.channels ?? []) {
    freedoms.push(null);
    coordinates.push({
      of: id,
      axis: null,
      link: -1,
      motion: "channel",
      unit,
      least: range?.least ?? -Infinity,
      most: range?.most ?? Infinity,
      rest,
      by: null,
    });
  }
  return {
    rig,
    names,
    whole: order !== null,
    links,
    places,
    coordinates,
    numbers: groupRigNumbers(coordinates),
    freedoms,
  };
}
