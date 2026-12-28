import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieFilmView,
  IAutoMovieStagedSample,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAxialDepth } from "../camera/axialDepth";
import { blurDiameter } from "../camera/blurDiameter";
import { preparePicturePoint } from "../camera/picturePoint";
import { pixelSize } from "../camera/pixelSize";
import { regionPoints } from "../camera/regionPoints";
import { judgeExposure } from "../exposure/judgeExposure";
import type { prepareExposureLookup } from "../exposure/prepareExposureLookup";
import type { IShotReader } from "../reader/IShotReader";
import type { ICameraLinks } from "../staged/ICameraLinks";
import { namedBodies } from "../staged/namedBodies";
import { prepareCameraSweep } from "../staged/prepareCameraSweep";

/**
 * Decide one check at one instant.
 *
 * Distances are measured to the solids that stand for the bodies in contact, since
 * these follow the drawn surface as closely as a camera has to keep off it, and to loose
 * parts, such as a curtain or hair, where their points are at that instant.
 *
 * What stands in the way is named by its link or loose part, `body/link`, and a thing of
 * the environment by its own id.
 */
export function inspectSample(
  check: IAutoMovieCompilerFilm.ICheck,
  reader: IShotReader,
  instant: Pick<IAutoMovieCompilerFilm.ISample, "filmSecond" | "productionSecond" | "origin">,
  exposureLookup?: ReturnType<typeof prepareExposureLookup>,
): IAutoMovieCompilerFilm.ISample {
  const { filmSecond, productionSecond, origin } = instant;
  const side: AutoMovieCompilerSide = origin.type === "terminal"
    ? "left"
    : "right";
  const result: ReturnType<typeof reader.read> = reader.read(filmSecond, side);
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
    return {
      ...sample,
      ...judgeExposure(check, productionSecond ?? filmSecond, exposureLookup),
    };
  const region: typeof shot.subjects[number] | undefined = shot.subjects.find(
    (item): boolean => item.id === check.target,
  );
  const { staged } = reader;
  const bodies: IAutoMovieStagedSample = view.staged.sample;
  const points: IAutoMovieVector3[] | null = check.check === "clearance"
    ? [view.camera.position]
    : region
      ? regionPoints(reader.inputs, staged.follow(filmSecond, side), region.id)
      : null;
  if (!points?.length) return sample;
  if (check.check === "focus") {
    const depthOf = prepareAxialDepth(view.camera);
    for (const point of points) {
      const blur: number | null = blurDiameter(view, depthOf(point));
      if (blur === null) return sample;
      if (blur > view.settings.circleOfConfusion)
        return { ...sample, result: "violated" };
    }
    return { ...sample, result: "passed" };
  }
  if (check.check === "accuracy") {
    if (!check.accuracy) return sample;
    const { height, pixels } = check.accuracy;
    // Nothing behind the camera shows an error.
    const depthOf = prepareAxialDepth(view.camera);
    let seen: boolean = false;
    for (const point of points) {
      const depth: number = depthOf(point);
      if (
        depth > 0 &&
        staged.tolerance.distance > pixels * pixelSize(view, height, depth)
      ) {
        seen = true;
        break;
      }
    }
    return { ...sample, result: seen ? "violated" : "passed" };
  }
  if (check.check === "framing") {
    const project = preparePicturePoint(view);
    const hardZone = region?.hard;
    const deadZone = region?.dead;
    let framed: number = 0;
    let passed: boolean = true;
    for (const point of points) {
      // A point behind the camera has no place in the picture.
      const screen: IAutoMovieVector2 | null = project(point);
      const inside: boolean =
        screen !== null &&
        screen.x >= 0 &&
        screen.x <= 1 &&
        screen.y >= 0 &&
        screen.y <= 1;
      const hard: boolean =
        screen !== null &&
        (!hardZone ||
          (screen.x >= hardZone.left &&
            screen.x <= hardZone.right &&
            screen.y >= hardZone.top &&
            screen.y <= hardZone.bottom));
      const dead: boolean =
        screen !== null &&
        (!deadZone ||
          (screen.x >= deadZone.left &&
            screen.x <= deadZone.right &&
            screen.y >= deadZone.top &&
            screen.y <= deadZone.bottom));
      if (inside) ++framed;
      passed &&= inside && hard && dead;
    }
    return {
      ...sample,
      result: passed ? "passed" : "violated",
      framed: framed / points.length,
    };
  }
  const links: ICameraLinks | null = staged.links().value;
  if (!links) return sample;
  // The points of a region are looked at past the same places of the bodies.
  const past: ReturnType<typeof prepareCameraSweep> = prepareCameraSweep(
    links,
    bodies,
  );
  const time: number = productionSecond ?? filmSecond;
  function excepts(blocker: string): boolean {
    return check.check === "visibility" && !!check.occlusions?.some((
      allow,
    ): boolean =>
      allow.blocker === blocker && !!allow.reason.trim() && time >= allow.interval[0] && time < allow.interval[1]);
  }
  // What is looked at does not hide itself.
  const excluded: ReadonlySet<number> = new Set(
    [...namedBodies(check.check === "visibility" ? region?.frames : undefined)]
      .flatMap((id) => staged.names.bodies.get(id) ?? []),
  );
  let exception: string | null = null;
  let sweep: IAutoMovieCompilerFilm.ISweep | null = null;
  const allowed: Set<string> = new Set();
  for (const point of points)
    for (;;) {
      sweep = past({
        from: view.camera.position, to: point, ball: check.check === "visibility" ? "sight" : "camera", allowed, excluded,
      });
      if (sweep.type === "clear") break;
      if (!excepts(sweep.obstacle))
        return { ...sample, result: "violated", blocker: sweep.obstacle, sweep };
      exception = sweep.obstacle;
      allowed.add(sweep.obstacle);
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
