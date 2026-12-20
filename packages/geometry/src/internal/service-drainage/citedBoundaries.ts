import type { IAutoMovieBuiltBoundary } from "@automovie/interface";

import type { ICitedBoundariesProps } from "./ICitedBoundariesProps";

/**
 * Resolve cited boundary ids, reporting unknown, duplicated and foreign ones.
 */
export function citedBoundaries(props: ICitedBoundariesProps): Set<string> {
  const resolved: Set<string> = new Set<string>();
  props.cited.forEach((id: string, at: number): void => {
    const where: string = `${props.path}[${at}]`;
    const boundary: IAutoMovieBuiltBoundary | undefined =
      props.boundaries.get(id);
    if (boundary === undefined) {
      props.out.push(
        "type",
        where,
        `${props.label} "${id}" does not resolve`,
        id,
      );
      return;
    }
    if (resolved.has(id))
      props.out.push(
        "type",
        where,
        `${props.label} "${id}" is declared twice`,
        id,
      );
    resolved.add(id);
    if (!boundary.spaces.includes(props.zoneSpace))
      props.out.push(
        "type",
        where,
        `${props.label} "${id}" does not bound zone space "${props.zoneSpace}"`,
        boundary.spaces,
      );
  });
  return resolved;
}
