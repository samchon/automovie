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
 * Precomputed per-check inspection invariants hoisted out of the per-sample
 * loop by `inspectFilm` (exposure frame index, target region and excluded
 * body indices).
 */
export interface IPreparedInspectionContext {
  readonly exposureLookup?: ReturnType<typeof prepareExposureLookup>;
  readonly region?: IShotReader["binding"]["shot"]["subjects"][number];
  readonly excluded?: ReadonlySet<number>;
}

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
  prepared?: IPreparedInspectionContext,
): IAutoMovieCompilerFilm.ISample {
  const { filmSecond, productionSecond, origin } = instant;
  const side: AutoMovieCompilerSide = origin.type === "terminal"
    ? "left"
    : "right";
  const sample: IAutoMovieCompilerFilm.ISample = {
    ...instant,
    result: "undecided",
    blocker: null,
    sweep: null,
  };
  const { shot } = reader.binding;
  const { staged } = reader;
  const region: typeof shot.subjects[number] | undefined =
    prepared !== undefined
      ? prepared.region
      : shot.subjects.find((item): boolean => item.id === check.target);

  // Framing, accuracy and exposure only need the camera & projection (never full
  // scene bodies, flames, practical lights or graphics). Fall back to `read`
  // when a test reader omits `camera`.
  if (
    check.check === "exposure" ||
    check.check === "framing" ||
    check.check === "accuracy"
  ) {
    const camResult: Pick<
      ReturnType<IShotReader["camera"]>,
      "value"
    > =
      typeof reader.camera === "function"
        ? reader.camera(filmSecond, side)
        : reader.read(filmSecond, side);
    if (!camResult.value) return sample;
    const camView: Pick<IAutoMovieFilmView, "camera" | "projection"> =
      camResult.value;
    if (check.check === "exposure")
      return {
        ...sample,
        ...judgeExposure(
          check,
          productionSecond ?? filmSecond,
          prepared?.exposureLookup,
        ),
      };
    const points: IAutoMovieVector3[] | null = region
      ? regionPoints(reader.inputs, staged.follow(filmSecond, side), region.id)
      : null;
    if (!points?.length) return sample;
    if (check.check === "accuracy") {
      if (!check.accuracy) return sample;
      const { height, pixels } = check.accuracy;
      // Nothing behind the camera shows an error.
      const depthOf = prepareAxialDepth(camView.camera);
      let seen: boolean = false;
      for (const point of points) {
        const depth: number = depthOf(point);
        if (
          depth > 0 &&
          staged.tolerance.distance > pixels * pixelSize(camView, height, depth)
        ) {
          seen = true;
          break;
        }
      }
      return { ...sample, result: seen ? "violated" : "passed" };
    }
    const project = preparePicturePoint(camView);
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

  const result: ReturnType<typeof reader.read> = reader.read(filmSecond, side);
  if (!result.value) return sample;
  const view: IAutoMovieFilmView = result.value;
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
  const links: ICameraLinks | null = staged.links().value;
  if (!links) return sample;
  // The points of a region are looked at past the same places of the bodies.
  const past: ReturnType<typeof prepareCameraSweep> = prepareCameraSweep(
    links,
    bodies,
  );
  const time: number = productionSecond ?? filmSecond;
  let activeExcepted: Set<string> | null = null;
  if (check.check === "visibility" && check.occlusions?.length) {
    for (const allow of check.occlusions) {
      if (
        allow.reason.trim() !== "" &&
        time >= allow.interval[0] &&
        time < allow.interval[1]
      ) {
        activeExcepted ??= new Set();
        activeExcepted.add(allow.blocker);
      }
    }
  }
  // What is looked at does not hide itself.
  const excluded: ReadonlySet<number> =
    prepared?.excluded ??
    new Set(
      [...namedBodies(check.check === "visibility" ? region?.frames : undefined)]
        .flatMap((id) => staged.names.bodies.get(id) ?? []),
    );
  const ball: "camera" | "sight" =
    check.check === "visibility" ? "sight" : "camera";
  let exception: string | null = null;
  let sweep: IAutoMovieCompilerFilm.ISweep | null = null;
  for (const point of points) {
    // First sweep detects whether any obstacle (excepted or not) blocks the ray.
    // If an active exception is hit, a single second sweep with all active
    // exceptions allowed checks whether any unexcepted blocker lies behind it,
    // capping sweeps at <= 2 per point instead of k + 1.
    const first: IAutoMovieCompilerFilm.ISweep = past({
      from: view.camera.position,
      to: point,
      ball,
      excluded,
    });
    sweep = first;
    if (first.type === "clear") continue;
    if (!activeExcepted?.has(first.obstacle))
      return { ...sample, result: "violated", blocker: first.obstacle, sweep: first };
    exception = first.obstacle;
    const behind: IAutoMovieCompilerFilm.ISweep = past({
      from: view.camera.position,
      to: point,
      ball,
      allowed: activeExcepted,
      excluded,
    });
    sweep = behind;
    if (behind.type !== "clear")
      return {
        ...sample,
        result: "violated",
        blocker: behind.obstacle,
        sweep: behind,
      };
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
