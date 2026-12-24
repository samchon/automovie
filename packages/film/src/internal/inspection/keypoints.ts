import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmView,
  IAutoMoviePerformanceReader,
  IAutoMoviePoseKeypoint,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { crop } from "./crop";
import { projectPoint } from "./projectPoint";
import { stagedKeypoints } from "./stagedKeypoints";

/**
 * Project every joint the view holds of one performer, under its full path. Those of a
 * body of a staging are its links.
 */
export function keypoints(
  view: IAutoMovieFilmView, performer: string, window?: IAutoMovieDeliveryCrop,
): ReturnType<IAutoMovieCompilerFilm["keypoints"]> {
  if (view.staged)
    return stagedKeypoints(view, view.staged.motion, view.staged.sample, performer, window);
  const checked: ReturnType<typeof crop> = crop(window);
  if (!checked.success) return checked;
  const target: IAutoMoviePerformanceReader.ISubject | undefined =
    view.performance.performers.find(
      (subject: IAutoMoviePerformanceReader.ISubject): boolean => subject.id === performer,
    );
  if (!target) return refuse("film.keypoints", "framing", ["performer"], performer, "A performer in the film view",
    "No such performer is present.", "Choose a performer from the prepared sample.");
  const project: ReturnType<typeof projectPoint> = projectPoint(
    view,
    checked.value.crop,
  );
  const result: IAutoMoviePoseKeypoint[] = [];
  const emitted: Set<string> = new Set();
  for (const frame of target.frames) {
    if (frame.type !== "joint") continue;
    const joint: string = frame.path.join("/");
    if (emitted.has(joint)) continue;
    emitted.add(joint);
    result.push({
      joint,
      ...(Object.hasOwn(AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX, joint) ? { bone: joint as AutoMovieHumanoidBone } : {}),
      ...project(frame.world.translation),
    });
  }
  if (!result.length) return refuse("film.keypoints", "framing", ["performer"], performer, "A performer with joints",
    "The view holds no joint of this performer, so it has no pose hint.", "Choose a performer whose model declares a skeleton.");
  return { success: true, value: result };
}
