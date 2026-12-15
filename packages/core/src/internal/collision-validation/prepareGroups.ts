import type {
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieCoreFraming } from "../../film/camera/AutoMovieCoreFraming";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { ICollisionGroup } from "./ICollisionGroup";
import type { IPreparedPart } from "./IPreparedPart";
import { preparePart } from "./preparePart";

/**
 * Prepare one reusable envelope per admitted leaf and group.
 */
export function prepareGroups(
  parts: readonly IAutoMovieSceneCollision.IPart[],
  refine: boolean,
  unbounded: string[],
  proxyParts: string[],
  internal: Map<string, IAutoMovieSceneCollision.IGroup>,
): ICollisionGroup[] {
  const byGroup: Map<string, IPreparedPart[]> = new Map();
  const ids: Set<string> = new Set();
  for (const part of parts) {
    if (ids.has(part.id))
      throw new Error("Scene collision parts need distinct paths");
    ids.add(part.id);
    if (part.region !== undefined && part.group === undefined)
      throw new Error("Scene collision regions need a managed group");

    const group: IAutoMovieSceneCollision.IGroup | undefined = part.group;
    const id: string =
      group === undefined ? `part\0${part.id}` : `${group.kind}\0${group.id}`;
    if (group !== undefined && !internal.has(id))
      internal.set(id, { ...group });

    if (part.geometry?.kind === "shape" && part.geometry.basis === "proxy")
      proxyParts.push(part.id);
    const prepared: IPreparedPart | null = preparePart(part);
    if (prepared === null) {
      unbounded.push(part.id);
      continue;
    }
    const current: IPreparedPart[] | undefined = byGroup.get(id);
    if (current === undefined) byGroup.set(id, [prepared]);
    else current.push(prepared);
  }

  return Array.from(
    byGroup,
    ([id, group]: [string, IPreparedPart[]]): ICollisionGroup => {
      if (group.length === 1)
        return {
          id,
          bounds: group[0]!.bounds,
          parts: group,
          regions: refine ? undefined : null,
        };
      group.sort((a: IPreparedPart, b: IPreparedPart): number =>
        compareCodeUnits(a.source.id, b.source.id),
      );
      const bounds: IAutoMovieSubjectBox = AutoMovieCoreFraming.unionSubjectBoxes(
        group.map((part: IPreparedPart): IAutoMovieSubjectBox => part.bounds),
      )!;
      return {
        id,
        bounds,
        parts: group,
        regions: refine ? undefined : null,
      };
    },
  ).sort(
    (a: ICollisionGroup, b: ICollisionGroup): number =>
      a.bounds.min.x - b.bounds.min.x ||
      compareCodeUnits(a.id, b.id),
  );
}
