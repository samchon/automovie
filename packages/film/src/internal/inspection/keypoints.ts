import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieCompilerFilm, IAutoMovieDeliveryCrop, IAutoMovieFilmView,
  IAutoMoviePerformanceReader, IAutoMoviePoseKeypoint, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { crop } from "./crop";

/** Project every joint the view holds of one performer, under its full path. */
export function keypoints(
  view: IAutoMovieFilmView, performer: string, window?: IAutoMovieDeliveryCrop,
): ReturnType<IAutoMovieCompilerFilm["keypoints"]> {
  const checked: ReturnType<typeof crop> = crop(window);
  if (!checked.success) return checked;
  const target: IAutoMoviePerformanceReader.ISubject | undefined =
    view.performance.performers.find((subject: IAutoMoviePerformanceReader.ISubject): boolean => subject.id === performer);
  if (!target) return refuse("film.keypoints", "framing", ["performer"], performer, "A performer in the film view",
    "No such performer is present.", "Choose a performer from the prepared sample.");
  const { left, right, bottom, top } = checked.value.crop;
  const p: IAutoMovieFilmView.IProjection = view.projection;
  const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(view.camera.rotation);
  const result: IAutoMoviePoseKeypoint[] = [];
  const emitted: Set<string> = new Set();
  for (const frame of target.frames) {
    if (frame.type !== "joint") continue;
    const joint: string = frame.path.join("/");
    if (emitted.has(joint)) continue;
    emitted.add(joint);
    const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(inverse,
      AutoMovieGeometryVector3.subtract(frame.world.translation, view.camera.position));
    const depth: number = -local.z;
    const x: number = depth > 0 ? ((local.x * (p.near / depth) - p.left) / (p.right - p.left) - left) / (right - left) : NaN;
    const y: number = depth > 0 ? ((p.top - local.y * (p.near / depth)) / (p.top - p.bottom) - top) / (bottom - top) : NaN;
    result.push({
      // @todo `IAutoMoviePoseKeypoint.bone` is typed as a human bone. Once it
      // carries the joint path of any rig, the path replaces this name. The
      // record of points and lines of each hint format then selects from it.
      bone: joint as IAutoMoviePoseKeypoint["bone"],
      x, y, inFrame: depth >= p.near && depth <= p.far && x >= 0 && x <= 1 && y >= 0 && y <= 1,
    });
  }
  if (!result.length) return refuse("film.keypoints", "framing", ["performer"], performer, "A performer with joints",
    "The view holds no joint of this performer, so it has no pose hint.", "Choose a performer whose model declares a skeleton.");
  return { success: true, value: result };
}
