import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmView,
  IAutoMoviePoseKeypoint,
  IAutoMoviePoseKeypointActor,
  IAutoMovieResult,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import { crop } from "./crop";
import { projectPoint } from "./projectPoint";

/**
 * Project every present body of one compiled film view in a single linear
 * traversal, validating the delivery crop and inverting the camera orientation
 * once on first demand.
 *
 * Preserves rig link order, public body IDs, and per-crop warnings without
 * sharing projections across views, crops or cameras.
 */
export function viewKeypoints(
  view: Pick<IAutoMovieFilmView, "camera" | "projection" | "staged">,
  window?: IAutoMovieDeliveryCrop,
  preparedCrop?: ReturnType<typeof crop>,
): IAutoMovieResult<
  IAutoMoviePoseKeypointActor[],
  IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>,
  null
> {
  const { bodies } = view.staged.motion;
  const sampleBodies: readonly IAutoMovieStagedSampleBody[] =
    view.staged.sample.bodies;
  const actors: IAutoMoviePoseKeypointActor[] = [];
  let checked: ReturnType<typeof crop> | undefined = preparedCrop;
  let project: ReturnType<typeof projectPoint> | undefined;

  for (let body: number = 0; body < bodies.length; ++body) {
    const state: IAutoMovieStagedSampleBody | undefined = sampleBodies[body];
    if (state?.type !== "present") continue;
    checked ??= crop(window);
    if (!checked.success) return checked;
    project ??= projectPoint(view, checked.value.crop);
    const { id: node, rig } = bodies[body]!;
    const keypoints: IAutoMoviePoseKeypoint[] = new Array(rig.links.length);
    for (let i: number = 0; i < rig.links.length; ++i) {
      keypoints[i] = {
        joint: rig.links[i]!.id,
        ...project(AutoMovieKinematicsStagedSampling.linkFrame(state, i).position),
      };
    }
    actors.push({ node, keypoints });
  }
  return {
    success: true,
    value: actors,
    ...(actors.length > 0 && checked?.success && checked.warnings?.length
      ? { warnings: checked.warnings }
      : {}),
  };
}
