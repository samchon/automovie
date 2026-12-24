import type {
  IAutoMovieFilmView,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { ICameraSample } from "./ICameraSample";
import type { IFramePlacement } from "./IFramePlacement";
import type { frameInputs } from "./frameInputs";
import type { placementStations } from "./placementStations";
import { regionPoints } from "./regionPoints";
import { targetPoint } from "./targetPoint";

export function placementInput(
  placement: ReturnType<typeof placementStations>[number],
  inputs: ReturnType<typeof frameInputs>,
  sample: ICameraSample,
  projection: IAutoMovieFilmView.IProjection,
  parent: IAutoMovieRigidTransform | null,
): IFramePlacement | null {
  let group: IFramePlacement["group"] = null;
  if (placement.type === "group") {
    const points: IAutoMovieVector3[] = [];
    for (const region of placement.regions) {
      const selected: IAutoMovieVector3[] | null = regionPoints(
        inputs,
        sample,
        region,
      );
      if (!selected) return null;
      points.push(...selected);
    }
    group = { points, projection };
    if (!("type" in placement.orientation)) return {
      type: "frame", origin: { position: { x: 0, y: 0, z: 0 }, rotation: placement.orientation }, group, parent: null, aim: null,
    };
    placement = placement.orientation;
  }
  if (
    placement.type !== "aim" &&
    placement.type !== "fixed" &&
    placement.type !== "path"
  )
    return null;
  const base: Extract<IBinding["shot"]["placement"], { type: "fixed" | "path" }> =
    placement.type === "aim" ? placement.origin : placement;
  const origin: IAutoMovieRigidTransform | null = base.type === "fixed"
    ? base.frame
    : (inputs.paths.get(base)?.(sample.filmSecond, sample.side) ?? null);
  if (!origin) return null;
  if (placement.type !== "aim")
    return { type: "frame", origin, parent, group, aim: null };
  const point: IAutoMovieVector3 | null = targetPoint(
    inputs,
    sample,
    placement.target,
  );
  return point
    ? {
        type: "frame",
        origin,
        parent,
        group,
        aim: { point, track: placement.track, up: placement.up },
      }
    : null;
}
