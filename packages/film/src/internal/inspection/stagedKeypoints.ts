import type {
  IAutoMovieCompilerFilm,
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmView,
  IAutoMoviePoseKeypoint,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import { refuse } from "../diagnostics/refuse";
import { crop } from "./crop";
import { projectPoint } from "./projectPoint";

/**
 * Project the origin of every link of one body of a staging, under the id of the
 * link and in the order of its rig.
 */
export function stagedKeypoints(
  view: Pick<IAutoMovieFilmView, "camera" | "projection">,
  { bodies }: Pick<IAutoMovieStagedMotion, "bodies">,
  sample: Pick<IAutoMovieStagedSample, "bodies" | "second">,
  id: string,
  window?: IAutoMovieDeliveryCrop,
): ReturnType<IAutoMovieCompilerFilm["keypoints"]> {
  const checked: ReturnType<typeof crop> = crop(window);
  if (!checked.success) return checked;
  const number: number = bodies.findIndex((body): boolean => body.id === id);
  const state: IAutoMovieStagedSampleBody | undefined = sample.bodies[number];
  if (state?.type !== "present") return refuse("film.keypoints", "framing", ["performer"], id, "A body in the film view",
    state ? `The body does not exist at ${sample.second} s.` : `The staging has no such body. It has ${bodies.map((body): string => body.id).join(", ") || "none"}.`,
    "Choose a body that exists at this second.");
  const project: ReturnType<typeof projectPoint> = projectPoint(
    view,
    checked.value.crop,
  );
  return { success: true, value: bodies[number]!.rig.links.map((
    link,
    i,
  ): IAutoMoviePoseKeypoint =>
    ({
      joint: link.id,
      ...project(AutoMovieKinematicsStagedSampling.linkFrame(state, i).position),
    })),
  ...(checked.warnings ? { warnings: checked.warnings } : {}) };
}
