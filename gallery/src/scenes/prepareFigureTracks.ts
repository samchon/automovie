import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";

import type { SceneTrack } from "./SceneTrack";

/**
 * Bind every figure in a `SceneTrack` to the shared `@automovie/geometry`
 * articulated track playback evaluator.
 *
 * Each bone turns between two stored frames within the joint that its figure
 * records. A bone without a recorded joint is free, whatever its name.
 */
export function prepareFigureTracks(
  figures: readonly SceneTrack.IFigure[],
  orders: readonly string[][],
  values: SceneTrack.Values,
  width: number,
  first: number,
  count: number,
  entrySize: number,
  scale: number,
  clock: Pick<SceneTrack.ITrack, "fps" | "frames" | "duration">,
): AutoMovieGeometryKinematicsOperations.ISkeletonTrackPlayback {
  const specs: AutoMovieGeometryKinematicsOperations.IPlaybackJointSpec[] = [];
  const starts: readonly number[] = orders.map((_order: readonly string[], group: number): number =>
    orders.slice(0, group).reduce((sum: number, order: readonly string[]): number => sum + order.length, 0));
  type Plants = NonNullable<AutoMovieGeometryKinematicsOperations.IPlaybackJointSpec["plants"]>[number][];
  let offset: number = 0;
  for (const [group, figure] of figures.entries()) {
    const order: readonly string[] = orders[group]!;
    const recorded: Map<string, SceneTrack.IBone> = new Map();
    for (const entry of figure.bones) recorded.set(entry.bone, entry);
    const rowByBone = new Map<string, number>();
    const plants: Map<string, Plants> = new Map();
    for (const { bone, start, end, carrier } of figure.plants ?? []) {
      const windows: Plants = plants.get(bone) ?? [];
      windows.push({ start, end, ...(carrier === undefined ? {} : { carrier: entryOf(carrier) }) });
      plants.set(bone, windows);
    }
    for (let i: number = 0; i < order.length; ++i) rowByBone.set(order[i]!, offset + i);
    for (const bone of order) {
      const entry: SceneTrack.IBone | undefined = recorded.get(bone);
      const parent: string | null = entry?.parent ?? null;
      specs.push({
        parent: parent === null ? -1 : (rowByBone.get(parent) ?? -1),
        plants: plants.get(bone),
        axes: entry?.axes,
        constraint: entry?.constraint,
        restRotation: entry?.restRotation,
        reflected: figure.reflected,
      });
    }
    offset += order.length;
  }
  function entryOf({ group, bone }: { readonly group: number; readonly bone: string }): number {
    const index: number = orders[group]?.indexOf(bone) ?? -1;
    if (index < 0) throw new Error(`The track holds no entry ${bone} in group ${group} to carry a part.`);
    return starts[group]! + index;
  }
  return AutoMovieGeometryKinematicsOperations.prepareSkeletonTrackPlayback(
    specs,
    values,
    width,
    first,
    count,
    entrySize,
    scale,
    undefined,
    clock,
  );
}
