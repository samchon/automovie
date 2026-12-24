import type {
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { focusMarks } from "./focusMarks";
import { placementStations } from "./placementStations";
import { rail } from "./rail";

/**
 * Gather the features and rails that a shot reads.
 *
 * @param origin Film second at which the shot clock reads zero.
 */
export function frameInputs(
  shot: Pick<IBinding["shot"], "subjects" | "placement" | "focus" | "clearance">,
  origin: number = 0,
): {
  readonly frames: IAutoMoviePerformanceReader.IFrameRequest[];
  readonly paths: ReadonlyMap<object, ReturnType<typeof rail>>;
  readonly regions: ReadonlyMap<string, readonly object[]>;
  readonly points: ReadonlyMap<object, { frame: IAutoMoviePerformanceReader.IFrameRequest; offset?: IAutoMovieVector3 }>;
} {
  const frames: IAutoMoviePerformanceReader.IFrameRequest[] = [];
  const paths: Map<object, ReturnType<typeof rail>> = new Map();
  const regions: Map<string, object[]> = new Map();
  const points: Map<object, { frame: IAutoMoviePerformanceReader.IFrameRequest; offset?: IAutoMovieVector3 }> = new Map();
  function add(
    key: object,
    frame: IAutoMoviePerformanceReader.IFrameRequest,
    offset?: IAutoMovieVector3,
  ): void {
    points.set(key, offset ? { frame, offset } : { frame });
    frames.push(frame);
  }
  for (const region of shot.subjects) {
    // The first region of a repeated id is the one that counts.
    if (regions.has(region.id)) continue;
    const keys: object[] = [];
    const performer: string = region.performer;
    for (const joint of region.joints ?? []) {
      const frame: IAutoMoviePerformanceReader.IFrameRequest = {
        type: "joint",
        performer,
        path: [joint],
      };
      add(frame, frame);
      keys.push(frame);
    }
    for (const target of region.frames ?? []) {
      const { offset, ...frame } = target;
      add(target, { ...frame, performer }, offset);
      keys.push(target);
    }
    regions.set(region.id, keys);
  }
  function target(value: ReturnType<typeof focusMarks>[number]): void {
    if (value.type === "path") paths.set(value, rail(value, origin));
    else if (value.type === "joint")
      add(value, { type: "joint", performer: value.performer, path: [value.joint] });
    else if (value.type !== "distance" && value.type !== "point") {
      const { offset, ...frame } = value;
      add(value, frame, offset);
    }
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
  return { frames, paths, regions, points };
}
