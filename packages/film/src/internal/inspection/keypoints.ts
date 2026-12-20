import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, IAutoMovieCompilerFilm, IAutoMovieDeliveryCrop, IAutoMovieFilmView,
  IAutoMoviePerformanceReader, IAutoMoviePoseKeypoint, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { crop } from "./crop";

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
    const bone: string = frame.path[frame.path.length - 1]!;
    if (!isBone(bone) || emitted.has(bone)) continue;
    emitted.add(bone);
    const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(inverse,
      AutoMovieGeometryVector3.subtract(frame.world.translation, view.camera.position));
    const depth: number = -local.z;
    const x: number = depth > 0 ? ((local.x * (p.near / depth) - p.left) / (p.right - p.left) - left) / (right - left) : NaN;
    const y: number = depth > 0 ? ((p.top - local.y * (p.near / depth)) / (p.top - p.bottom) - top) / (bottom - top) : NaN;
    result.push({ bone, x, y, inFrame: depth >= p.near && depth <= p.far && x >= 0 && x <= 1 && y >= 0 && y <= 1 });
  }
  return { success: true, value: result };

  function isBone(name: string): name is AutoMovieHumanoidBone {
    return /^(?:hips|spine|chest|upperChest|neck|head|jaw|(?:left|right)(?:Eye|Shoulder|UpperArm|LowerArm|Hand|UpperLeg|LowerLeg|Foot|Toes|Thumb(?:Metacarpal|Proximal|Distal)|(?:Index|Middle|Ring|Little)(?:Proximal|Intermediate|Distal)))$/u.test(name);
  }
}
