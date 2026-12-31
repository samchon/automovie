import type {
  AutoMovieCompilerSide,
  IAutoMovieFilmView,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICameraSample } from "../camera/ICameraSample";
import { preparePicturePoint } from "../camera/preparePicturePoint";
import { regionCentre } from "../camera/regionCentre";
import { regionPoints } from "../camera/regionPoints";
import type { ICutView } from "./ICutView";
import type { IShotReader } from "./IShotReader";

/** Read the camera and the subjects of a shot at one side of a cut. */
export function cutView(
  {
    camera,
    inputs,
    staged,
    follow,
  }: Pick<IShotReader, "camera" | "inputs" | "staged" | "follow">,
  second: number,
  side?: AutoMovieCompilerSide,
): ICutView {
  const view: Pick<IAutoMovieFilmView, "camera" | "projection"> | null =
    camera(second, side).value;
  const project: ((point: IAutoMovieVector3) => IAutoMovieVector2 | null) | null =
    view ? preparePicturePoint(view) : null;
  const sample: ICameraSample =
    follow?.(second, side) ?? staged.follow(second, side);
  function subject(id: string): ICutView.ISubject | null {
    const points: readonly IAutoMovieVector3[] | null = regionPoints(
      inputs,
      sample,
      id,
    );
    if (!project || !points || points.length === 0) return null;
    const first: IAutoMovieVector2 | null = project(points[0]!);
    if (!first) return null;
    let left: number = first.x;
    let right: number = first.x;
    let top: number = first.y;
    let bottom: number = first.y;
    for (let i: number = 1; i < points.length; ++i) {
      const seen: IAutoMovieVector2 | null = project(points[i]!);
      if (!seen) return null;
      if (seen.x < left) left = seen.x;
      if (seen.x > right) right = seen.x;
      if (seen.y < top) top = seen.y;
      if (seen.y > bottom) bottom = seen.y;
    }
    return {
      centre: regionCentre(points)!,
      left,
      right,
      height: bottom - top,
    };
  }
  return {
    camera: view?.camera.position ?? null,
    tolerance: staged.tolerance.distance,
    subjects: new Map([...inputs.regions.keys()].map((id) => [id, subject(id)])),
  };
}
