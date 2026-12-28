import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { inverse } from "../rotation/quaternion/inverse";
import type { IEnvironmentState } from "./IEnvironmentState";

export function routeLink(
  state: IEnvironmentState, connectorId: string, from: IAutoMovieEnvironmentRouteGraph.IPortal,
  to: IAutoMovieEnvironmentRouteGraph.IPortal, sections: readonly IAutoMovieEnvironmentRouteGraph.ISection[],
  direction: "from-to" | "to-from" | "both" = "both", fixtureId: string | null = null,
  upTurn?: IAutoMovieQuaternion,
): void {
  let length: number = 0;
  for (const { points } of sections) for (
    let i: number = 1;
    i < points.length;
    ++i
  ) {
    const a = points[i - 1]!;
    const b = points[i]!;
    length += hypotBinary64(a.x - b.x, a.y - b.y, a.z - b.z);
  }
  // Cumulative route section length can overflow to Infinity.
  if (!sections.length || length === Infinity)
    throw new RangeError("Invalid route section");
  for (const portal of [from, to])
    if (!state.portals.includes(portal)) state.portals.push(portal);
  if (direction !== "to-from")
    state.links.push({
      connectorId,
      from: from.id,
      to: to.id,
      length,
      sections,
      fixtureId,
      ...(upTurn ? { upTurn } : {}),
    });
  if (direction !== "from-to") state.links.push({
    connectorId,
    from: to.id,
    to: from.id,
    length,
    fixtureId,
    ...(upTurn ? { upTurn: inverse(upTurn) } : {}),
    sections: [...sections].reverse().map((
      section,
    ) => {
      const reversed: IAutoMovieVector3[] = [...section.points].reverse();
      return {
        ...section,
        points: [reversed[0]!, reversed[1]!, ...reversed.slice(2)],
        ...(section.sites ? { sites: [...section.sites].reverse() } : {}),
      };
    }),
  });
}
