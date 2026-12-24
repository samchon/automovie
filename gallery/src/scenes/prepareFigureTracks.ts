import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";

import type { SceneTrack } from "./SceneTrack";

/**
 * Bind every figure in a `SceneTrack` to the shared `@automovie/geometry`
 * articulated track playback evaluator.
 *
 * Explicit per-bone axes/constraints on `SceneTrack.IFigure.bones` take
 * precedence; bones that omit a constraint resolve canonical humanoid joint
 * constraints from `@automovie/geometry`.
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
    const reflected: boolean = figure.reflected ?? true;
    const boneMeta = new Map<string, SceneTrack.IFigure["bones"][number]>();
    for (const entry of figure.bones) boneMeta.set(entry.bone, entry);
    const rowByBone = new Map<string, number>();
    const plants: Map<string, Plants> = new Map();
    for (const { bone, start, end, carrier } of figure.plants ?? []) {
      const windows: Plants = plants.get(bone) ?? [];
      windows.push({ start, end, ...(carrier === undefined ? {} : { carrier: entryOf(carrier) }) });
      plants.set(bone, windows);
    }
    for (let i: number = 0; i < order.length; ++i) rowByBone.set(order[i]!, offset + i);
    for (let i: number = 0; i < order.length; ++i) {
      const bone: string = order[i]!;
      const meta = boneMeta.get(bone);
      const parentName: string | null = meta?.parent ?? null;
      const parent: number = parentName !== null ? (rowByBone.get(parentName) ?? -1) : -1;
      const fallback =
        meta?.constraint === undefined
          ? AutoMovieGeometryKinematicsOperations.canonicalHumanoidPlaybackJoint(bone)
          : undefined;
      specs.push({
        parent,
        plants: plants.get(bone),
        axes: meta?.axes ?? fallback?.axes,
        constraint: meta?.constraint !== undefined ? meta.constraint : fallback?.constraint,
        restRotation: meta?.restRotation,
        reflected,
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
