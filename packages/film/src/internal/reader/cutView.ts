import type {
  AutoMovieCompilerSide,
  IAutoMovieFilmView,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICameraSample } from "../camera/ICameraSample";
import { picturePoint } from "../camera/picturePoint";
import { regionCentre } from "../camera/regionCentre";
import { regionPoints } from "../camera/regionPoints";
import type { ICutView } from "./ICutView";
import type { IShotReader } from "./IShotReader";

/** Read the camera and the subjects of a shot at one side of a cut. */
export function cutView(
  { camera, inputs, staged }: Pick<IShotReader, "camera" | "inputs" | "staged">,
  second: number,
  side?: AutoMovieCompilerSide,
): ICutView {
  const view: Pick<IAutoMovieFilmView, "camera" | "projection"> | null =
    camera(second, side).value;
  const sample: ICameraSample = staged.follow(second, side);
  function subject(id: string): ICutView.ISubject | null {
    const points: readonly IAutoMovieVector3[] | null = regionPoints(
      inputs,
      sample,
      id,
    );
    if (!view || !points) return null;
    const seen: readonly IAutoMovieVector2[] = points.flatMap((
      point,
    ) => picturePoint(view, point) ?? []);
    if (seen.length < points.length) return null;
    const across: readonly number[] = seen.map(({ x }): number => x);
    const down: readonly number[] = seen.map(({ y }): number => y);
    return {
      centre: regionCentre(points)!,
      left: Math.min(...across),
      right: Math.max(...across),
      height: Math.max(...down) - Math.min(...down),
    };
  }
  return {
    camera: view?.camera.position ?? null,
    tolerance: staged.tolerance.distance,
    subjects: new Map([...inputs.regions.keys()].map((id) => [id, subject(id)])),
  };
}
