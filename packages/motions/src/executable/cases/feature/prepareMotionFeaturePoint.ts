import { AutoMovieCoreBoneIndex, AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieVector3,
} from "@automovie/interface";

import { upward } from "../../../internal/human-performance-reading/display/bind-display-site/upward";
import { formatHumanRefusal } from "../../../internal/human-refusal-diagnostics/formatHumanRefusal";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/** A point read at a film second, or why the film does not show it. */
export type MotionFeaturePlace =
  | {
      /** World metres. */
      point: IAutoMovieVector3;
      /** The outward normal of its surface; none for a joint or a bare point. */
      normal?: IAutoMovieVector3;
    }
  | string;

/**
 * Prepare a reader of one point of the displayed film.
 *
 * @param film The played film.
 * @param place The point.
 * @returns Its reader from film seconds.
 */
export function prepareMotionFeaturePoint(
  film: IAutoMovieMotionHumanPerformance.IView,
  place: IMotionFeaturePoint,
): (t: number) => MotionFeaturePlace {
  if (place.type === "world") {
    const fixed: MotionFeaturePlace = {
      point: place.point,
      ...(place.normal === undefined ? {} : { normal: place.normal }),
    };
    return (): MotionFeaturePlace => fixed;
  }
  if (place.type === "site") {
    if (film.site === undefined)
      return (): MotionFeaturePlace => "the film poses no prop sites";
    const site: ReturnType<NonNullable<typeof film.site>> = film.site(
      place.prop,
      place.site,
    );
    return (t: number): MotionFeaturePlace => {
      const frame: ReturnType<typeof site> = site(t);
      return frame.success
        ? { point: frame.value.position, normal: upward(frame.value.rotation) }
        : `${place.prop} shows no site "${place.site}": ${formatHumanRefusal(frame.errors[0]!)}`;
    };
  }
  const person: IAutoMovieMotionHumanPerformer | undefined =
    place.subject === undefined
      ? film.performers[0]
      : film.performers.find(({ subject }) => subject === place.subject);
  if (person === undefined)
    return (): MotionFeaturePlace => `nobody is named "${place.subject}"`;
  if (place.type === "root") {
    const posture: ReturnType<typeof film.posture> = film.posture(
      person.subject,
    );
    return (t: number): MotionFeaturePlace => ({ point: posture(t).root });
  }
  const bones: ReturnType<typeof film.bones> = film.bones(person.subject);
  if (place.type === "joint") {
    const joint: number = AutoMovieCoreBoneIndex[place.bone];
    return (t: number): MotionFeaturePlace => {
      const bone: ReturnType<typeof bones>[number] = bones(t)[joint];
      return bone === undefined
        ? `the body has no bone "${place.bone}"`
        : { point: bone.worldPosition };
    };
  }
  const surface: IAutoMovieHumanoidSurfaces.IFrame =
    place.type === "region"
      ? person.body.surfaces.regions[place.region]
      : person.body.surfaces.sockets[place.socket];
  const read: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    surface,
  );
  const carrier: number = AutoMovieCoreBoneIndex[surface.bone];
  return (t: number): MotionFeaturePlace => read(bones(t)[carrier]!);
}
