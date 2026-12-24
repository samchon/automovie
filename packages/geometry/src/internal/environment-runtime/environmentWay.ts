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
import { routeLink } from "./routeLink";

/**
 * Join two places by a way of a placed model. The joints that open it make the model a
 * fixture, by which the motion says when one can pass.
 *
 * @param spaceId The space of the model itself.
 */
export function environmentWay(
  builder: IEnvironmentBuilder, entry: string, way: IAutoMovieEnvironmentWay, frame: IAutoMovieRigidTransform,
  model: IEnvironmentInput.IModel, spaceId: string,
): void {
  const { qualify, report, state } = builder;
  const at = ["entries", entry, "content", "ways", way.id];
  const { width, direction } = way;
  if (width <= 0) throw new EnvironmentFault([...at, "width"], "Expected positive width");
  if (way.height !== undefined && way.height <= 0)
    report(new EnvironmentFault([...at, "height"], "Expected positive height"));
  const height: number | null = way.height !== undefined && way.height > 0
    ? way.height
    : null;
  const line: readonly IAutoMovieVector3[] = way.points.map(preparePoint(frame));
  const key: string = qualify([entry, way.id]);
  const sections = line.slice(1).flatMap((end, i): IAutoMovieEnvironmentRouteGraph.ISection[] => {
    const start: IAutoMovieVector3 = line[i]!;
    return start.x === end.x && start.y === end.y && start.z === end.z
      ? []
      : [{ kind: start.y === end.y ? "level" : "grade", points: [start, end], spaceId, surfaceId: null, width, height,
          availableStart: null }];
  });
  if (!sections.length) throw new EnvironmentFault([...at, "points"], "Expected a way of some length");
  const portal = (side: "from" | "to"): IAutoMovieEnvironmentRouteGraph.IPortal => {
    const path = way[side];
    builder.attempt([...at, side], () => builder.anchor(path));
    const [start, end] = side === "from" ? sections[0]!.points : sections.at(-1)!.points;
    return { id: key + "/" + side, spaceId: builder.landings.get(qualify(path)) ?? spaceId, kind: "landing", width, height,
      frame: environmentFrame(side === "from" ? start : end, atan2Binary64(end.x - start.x, end.z - start.z) * 180 / Math.PI) };
  };
  const jointIds: string[] = model.joints.flatMap(({ id }) => way.joints?.includes(id) ? [id] : []);
  for (const [i, id] of (way.joints ?? []).entries()) if (!jointIds.includes(id))
    report(new EnvironmentFault([...at, "joints", i], "Missing joint " + id,
      { kind: "alternatives", values: model.joints.map((joint) => joint.id) }));
  if (jointIds.length) pathNode(state.fixtures, [entry, way.id]).value =
    { id: key, entryId: qualify([entry]), frame, jointIds, stops: null };
  routeLink(state, key, portal("from"), portal("to"), sections, direction, jointIds.length ? key : null);
}
