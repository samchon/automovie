import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieEnvironmentWay,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { pathNode } from "../path-tree/pathNode";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentFrame } from "./environmentFrame";
import { modelControlNames } from "./modelControlNames";
import { resolveModelControls } from "./resolveModelControls";
import { routeLink } from "./routeLink";
import { routeSites } from "./routeSites";
import { wayWidth } from "./wayWidth";

/**
 * Join two places by a way of a placed model. The joints that open it make the model a
 * fixture, by which the motion says when one can pass.
 *
 * @param anchors The frames in the model's space that a point may name.
 * @param spaceId The space of the model itself.
 */
export function environmentWay(
  builder: IEnvironmentBuilder, entry: string, way: IAutoMovieEnvironmentWay, frame: IAutoMovieRigidTransform,
  model: IEnvironmentInput.IModel, anchors: ReadonlyMap<string, IAutoMovieRigidTransform>, spaceId: string,
): void {
  const { qualify, report, state } = builder;
  const at = ["entries", entry, "content", "ways", way.id];
  const { direction } = way;
  const contacts = way.support === "holds"
    ? new Set(model.scene.affordances?.map((site) => site.id))
    : undefined;
  const points = way.points.flatMap(
    (point, i): { place: IAutoMovieVector3; site: string | null }[] => {
      if (typeof point !== "string") return [{ place: point, site: null }];
      const own = anchors.get(point);
      if (own && (!contacts || contacts.has(point))) return [{ place: own.position, site: point }];
      report(
        new EnvironmentFault(
          [...at, "points", i],
          "Missing site " + point + (contacts ? ", which leaves the hold sequence incomplete" : ", which is left out"),
          { kind: "alternatives", values: [...(contacts ?? anchors.keys())] },
        ),
      );
      return [];
    },
  );
  if (contacts && points.length !== way.points.length) return;
  const width: number | null = way.width ?? wayWidth(points, model);
  if (width === null)
    throw new EnvironmentFault([...at, "width"], "Expected a width, or a point at a site with an area");
  if (width <= 0)
    throw new EnvironmentFault([...at, "width"], "Expected positive width");
  if (way.height !== undefined && way.height <= 0)
    report(new EnvironmentFault([...at, "height"], "Expected positive height"));
  const height: number | null = way.height !== undefined && way.height > 0
    ? way.height
    : null;
  const toWorld = preparePoint(frame);
  const line: readonly IAutoMovieVector3[] = points.map(({ place }) =>
    toWorld(place),
  );
  const key: string = qualify([entry, way.id]);
  const sections = line.slice(1).flatMap(
    (end, i): IAutoMovieEnvironmentRouteGraph.ISection[] => {
      const start: IAutoMovieVector3 = line[i]!;
      if (start.x === end.x && start.y === end.y && start.z === end.z)
        return [];
      const fromSite: string | null = points[i]!.site;
      const toSite: string | null = points[i + 1]!.site;
      const sites = contacts ? routeSites(
        fromSite === null ? null : [entry, fromSite],
        toSite === null ? null : [entry, toSite],
      ) : [];
      return [
        {
          kind: start.y === end.y ? "level" : "grade",
          points: [start, end],
          spaceId,
          surfaceId: null,
          width,
          height,
          availableStart: null,
          ...(way.support !== undefined && { support: way.support }),
          ...(sites.length ? { sites } : {}),
        },
      ];
    },
  );
  if (!sections.length)
    throw new EnvironmentFault([...at, "points"], "Expected a way of some length");
  const portal = (
    side: "from" | "to",
  ): IAutoMovieEnvironmentRouteGraph.IPortal => {
    const path = way[side];
    const landing = qualify(path);
    builder.attempt([...at, side], () => builder.anchor(path));
    const [start, end] = side === "from"
      ? sections[0]!.points
      : sections.at(-1)!.points;
    return {
      id: key + "/" + side,
      // A non-floor way alone does not join its two sites by a walkable floor.
      spaceId: builder.landings.get(landing) ?? ((way.support ?? "floor") === "floor" ? spaceId : landing),
      kind: "landing",
      width,
      height,
      frame: environmentFrame(
        side === "from" ? start : end,
        atan2Binary64(end.x - start.x, end.z - start.z) * 180 / Math.PI,
      ),
    };
  };
  const { jointIds, missing } = resolveModelControls(model, way.joints);
  for (const { index, name } of missing)
    report(new EnvironmentFault([...at, "joints", index], "Missing joint " + name,
      { kind: "alternatives", values: modelControlNames(model) }));
  if (jointIds.length) pathNode(state.fixtures, [entry, way.id]).value =
    { id: key, entryId: qualify([entry]), frame, jointIds, stops: null };
  routeLink(
    state,
    key,
    portal("from"),
    portal("to"),
    sections,
    direction,
    jointIds.length ? key : null,
  );
}
