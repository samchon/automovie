import { AutoMovieGeometryProductionModelOperations } from "@automovie/geometry";
import type { IAutoMovieModel } from "@automovie/interface";

/** Every joint of a placed model that playback addresses, with its kind. */
export function listPlacementJoints(
  model: IAutoMovieModel | undefined,
): { name: string; kind: string }[] {
  if (!model?.rig) return [];
  return [
    {
      name: AutoMovieGeometryProductionModelOperations.motionRootNodeId,
      kind: "root",
    },
    ...model.rig.rig.links.map(({ id }) => ({ name: id, kind: "link" })),
  ];
}
