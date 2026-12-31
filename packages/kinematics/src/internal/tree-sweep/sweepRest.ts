import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { sweepFrames } from "./sweepFrames";

/** Read joint laws alone to place the chains of ends whose rest has been left unstated. */
export function sweepRest(
  rig: IAutoMovieRig,
  wanted: ReadonlySet<string>,
): ReadonlyMap<string, IAutoMovieRigidTransform> | null {
  if (!rig.links.length || rig.couplings?.length) return null;
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport(
    "AutoMovieKinematicsTreeSweep.rest",
  );
  const { layout, coordinates } = AutoMovieGeometryRigReadingOperations.readRigLaws(rig, report);
  if (report.errors.length) return null;
  const { links } = layout;
  const skip = new Uint8Array(links.length).fill(1);
  const asked: number[] = [];
  for (const [number, link] of links.entries()) {
    if (!wanted.has(link.id)) continue;
    asked.push(number);
    for (let i: number = number; i >= 0 && skip[i]; i = links[i]!.parent)
      skip[i] = 0;
  }
  const { frames } = sweepFrames(
    { rig, links, coordinates },
    {
      body: 0,
      root: AutoMovieGeometryRigReadingOperations.IDENTITY,
      values: Float64Array.from(coordinates, (one) => one.rest),
      velocity: null,
      rates: null,
    },
    skip,
    false,
    false,
  );
  const placed = new Map<string, IAutoMovieRigidTransform>();
  for (const number of asked) {
    const at = (offset: number): number => frames[number * 7 + offset]!;
    placed.set(links[number]!.id, {
      position: { x: at(0), y: at(1), z: at(2) },
      rotation: { x: at(3), y: at(4), z: at(5), w: at(6) },
    });
  }
  return placed;
}
