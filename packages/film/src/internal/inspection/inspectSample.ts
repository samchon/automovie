import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieFilmView,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { filmQueries } from "../binding/filmQueries";
import type { ICameraSample } from "../camera/ICameraSample";
import { axialDepth } from "../camera/axialDepth";
import { blurDiameter } from "../camera/blurDiameter";
import { picturePoint } from "../camera/picturePoint";
import { regionPoints } from "../camera/regionPoints";
import { judgeExposure } from "../exposure/judgeExposure";
import type { IShotReader } from "../reader/IShotReader";
import { candidates } from "../reader/candidates";
import { sweepStagedCamera } from "../staged/sweepStagedCamera";

/**
 * Decide one check at one instant.
 *
 * A body of a staging that stands in the way is named by its link, `body/link`.
 */
export function inspectSample(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  check: IAutoMovieCompilerFilm.ICheck,
  reader: IShotReader,
  instant: Pick<IAutoMovieCompilerFilm.ISample, "filmSecond" | "productionSecond" | "origin">,
): IAutoMovieCompilerFilm.ISample {
  const { filmSecond, productionSecond, origin } = instant;
  const result: ReturnType<typeof reader.read> = reader.read(
    filmSecond,
    origin.type === "terminal" ? "left" : undefined,
  );
  const sample: IAutoMovieCompilerFilm.ISample = {
    ...instant,
    result: "undecided",
    blocker: null,
    sweep: null,
  };
  if (!result.value) return sample;
  const view: IAutoMovieFilmView = result.value;
  const { shot } = reader.binding;
  if (check.check === "exposure")
    return { ...sample, ...judgeExposure(check, productionSecond ?? filmSecond) };
  const region: typeof shot.subjects[number] | undefined = shot.subjects.find(
    (item): boolean => item.id === check.target,
  );
  const { staged } = reader;
  const seen: ICameraSample = staged
    ? { filmSecond, staged: view.staged!.sample, features: staged.features }
    : view.performance;
  const points: IAutoMovieVector3[] | null = check.check === "clearance"
    ? [view.camera.position]
    : region
      ? regionPoints(reader.inputs, seen, region.id)
      : null;
  if (!points?.length) return sample;
  if (check.check === "focus") {
    for (const point of points) {
      const blur: number | null = blurDiameter(
        view,
        axialDepth(view.camera, point),
      );
      if (blur === null) return sample;
      if (blur > view.settings.circleOfConfusion)
        return { ...sample, result: "violated" };
    }
    return { ...sample, result: "passed" };
  }
  if (check.check === "framing") {
    for (const point of points) {
      const screen: IAutoMovieVector2 | null = picturePoint(view, point);
      if (!screen) return { ...sample, result: "violated" };
      for (
        const zone of
        [{ left: 0, top: 0, right: 1, bottom: 1 }, region?.hard, region?.dead]
      )
        if (
          zone &&
          (screen.x < zone.left ||
          screen.x > zone.right ||
          screen.y < zone.top ||
          screen.y > zone.bottom)
        )
          return { ...sample, result: "violated" };
    }
    return { ...sample, result: "passed" };
  }
  // Distances are measured to the simplified shapes only, so a check of what is
  // displayed stays undecided and its finding names the proxy as the way out.
  if (check.representation !== "proxy" || (staged &&
    !staged.links))
    return sample;
  const time: number = productionSecond ?? filmSecond;
  function excepts(blocker: string): boolean {
    return check.check === "visibility" && !!check.occlusions?.some((
      allow,
    ): boolean =>
      allow.blocker === blocker && !!allow.reason.trim() && time >= allow.interval[0] && time < allow.interval[1]);
  }
  const target: string | undefined = check.check === "visibility"
    ? region?.performer
    : undefined;
  const from: IAutoMovieVector3 = view.camera.position;
  const radius: number = check.check === "visibility"
    ? 0
    : shot.clearance.radius;
  let exception: string | null = null;
  let sweep: IAutoMovieCompilerFilm.ISweep | null = null;
  for (const point of points) {
    const shapes: IAutoMovieEnvironmentCollisionShape[] = candidates(
      reader.obstacles,
      from,
      point,
      radius,
      view.performance.shapes,
      target,
    );
    for (const shape of shapes) {
      const hit: ReturnType<typeof queries.check> = queries.check(request, {
        from,
        to: point,
        radius,
        shapes: [shape],
      });
      if (!hit.success) return sample;
      sweep = hit.value;
      if (sweep.type === "uncertain")
        return { ...sample, sweep, blocker: shape.id };
      if (sweep.type === "clear") continue;
      if (excepts(shape.id)) {
        exception = shape.id;
        continue;
      }
      return { ...sample, result: "violated", blocker: shape.id, sweep };
    }
    if (!staged) continue;
    const allowed: Set<string> = new Set();
    for (;;) {
      sweep = sweepStagedCamera(staged.links!, view.staged!.sample, {
        from, to: point, ball: check.check === "visibility" ? "sight" : "camera", allowed,
        excluded: target === undefined ? -1 : (staged.names.bodies.get(target) ?? -1),
      });
      if (sweep.type === "clear") break;
      if (sweep.type === "uncertain") return { ...sample, sweep };
      if (!excepts(sweep.obstacle))
        return { ...sample, result: "violated", blocker: sweep.obstacle, sweep };
      exception = sweep.obstacle;
      allowed.add(sweep.obstacle);
    }
  }
  if (check.check === "clearance")
    for (const push of reader.pushes) {
      if (push.second > filmSecond) break;
      sweep = push.sweep;
    }
  return {
    ...sample,
    result: exception ? "excepted" : "passed",
    blocker: exception,
    sweep,
  };
}
