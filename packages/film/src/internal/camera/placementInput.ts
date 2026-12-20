import type { IAutoMovieFilmView, IAutoMoviePerformanceReader, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IPlacement } from "./IPlacement";
import type { frameInputs } from "./frameInputs";
import { regionPoints } from "./regionPoints";
import { targetPoint } from "./targetPoint";

export function placementInput(
  placement: IBinding["shot"]["placement"],
  inputs: ReturnType<typeof frameInputs>,
  sample: IAutoMoviePerformanceReader.ISample,
  projection: IAutoMovieFilmView.IProjection,
  second: number,
  parent: IAutoMovieRigidTransform | null,
): IPlacement | null {
  let group: IPlacement["group"] = null;
  if (placement.type === "single") {
    const points: IAutoMovieVector3[] | null = regionPoints(inputs, sample, placement.region);
    if (!points) return null;
    const { bearing, point, top, bottom } = placement;
    return {
      origin: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, parent: null, aim: null,
      group: { projection, points, single: { bearing, point, top, bottom } },
    };
  }
  if (placement.type === "group") {
    const points: IAutoMovieVector3[] = [];
    for (const region of placement.regions) {
      const selected: IAutoMovieVector3[] | null = regionPoints(inputs, sample, region);
      if (!selected) return null;
      points.push(...selected);
    }
    group = { points, projection };
    if (!("type" in placement.orientation)) return {
      origin: { position: { x: 0, y: 0, z: 0 }, rotation: placement.orientation }, group, parent: null, aim: null,
    };
    placement = placement.orientation;
  }
  if (placement.type !== "aim" && placement.type !== "fixed" && placement.type !== "path") return null;
  const base: Extract<IBinding["shot"]["placement"], { type: "fixed" | "path" }> =
    placement.type === "aim" ? placement.origin : placement;
  const origin: IAutoMovieRigidTransform | null = base.type === "fixed" ? base.frame : inputs.paths.get(base)?.(second) ?? null;
  if (!origin) return null;
  if (placement.type !== "aim") return { origin, parent, group, aim: null };
  const point: IAutoMovieVector3 | null = targetPoint(inputs, sample, placement.target, second);
  return point ? { origin, parent, group, aim: { point, track: placement.track, up: placement.up } } : null;
}
