import type {
  IAutoMovieFrameReference,
  IAutoMovieShotRegion,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { focusMarks } from "./focusMarks";
import { placementStations } from "./placementStations";
import { rail } from "./rail";

/**
 * Gather the frames, environment targets and rails that a shot reads.
 *
 * @param origin Film second at which the shot clock reads zero.
 * @returns The rails, frames and environment targets by the declared object,
 *   and the frames and environment targets of each region.
 */
export function frameInputs(
  shot: Pick<IBinding["shot"], "subjects" | "placement" | "focus" | "clearance">,
  origin: number = 0,
): {
  readonly paths: ReadonlyMap<object, ReturnType<typeof rail>>;
  readonly regions: ReadonlyMap<string, readonly IAutoMovieFrameReference[]>;
  readonly environmentTargets?: ReadonlyMap<
    string,
    readonly IAutoMovieShotRegion.IEnvironmentTarget[]
  >;
  readonly frames: ReadonlyMap<object, IAutoMovieFrameReference>;
} {
  const paths: Map<object, ReturnType<typeof rail>> = new Map();
  const regions: Map<string, readonly IAutoMovieFrameReference[]> = new Map();
  const environmentTargets: Map<
    string,
    readonly IAutoMovieShotRegion.IEnvironmentTarget[]
  > = new Map();
  const frames: Map<object, IAutoMovieFrameReference> = new Map();
  for (const region of shot.subjects) {
    // The first region of a repeated id is the one that counts.
    if (regions.has(region.id)) continue;
    regions.set(region.id, region.frames);
    if (region.environment?.length)
      environmentTargets.set(region.id, region.environment);
    for (const frame of region.frames) frames.set(frame, frame);
  }
  function target(value: ReturnType<typeof focusMarks>[number]): void {
    if (value.type === "path") paths.set(value, rail(value, origin));
    else if (value.type === "frame") frames.set(value, value.frame);
  }
  for (const placement of placementStations(shot.placement)) {
    const camera: typeof placement | null = placement.type === "group"
      ? "type" in placement.orientation
        ? placement.orientation
        : null
      : placement;
    if (camera?.type === "path") paths.set(camera, rail(camera, origin));
    if (camera?.type === "aim") {
      if (camera.origin.type === "path")
        paths.set(camera.origin, rail(camera.origin, origin));
      target(camera.target);
    }
  }
  for (const mark of focusMarks(shot.focus)) target(mark);
  if (shot.clearance.type === "push" && shot.clearance.safe.type !== "anchor")
    target(shot.clearance.safe);
  return { paths, regions, environmentTargets, frames };
}
