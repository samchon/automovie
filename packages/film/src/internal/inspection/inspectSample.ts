import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieFilmView,
  IAutoMovieStagedSample,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { blurDiameter } from "../camera/blurDiameter";
import { mirrorPicturePoint } from "../camera/mirrorPicturePoint";
import { pixelSize } from "../camera/pixelSize";
import { prepareAxialDepth } from "../camera/prepareAxialDepth";
import { preparePicturePoint } from "../camera/preparePicturePoint";
import { regionPoints } from "../camera/regionPoints";
import type { IFindings } from "../diagnostics/IFindings";
import { gather } from "../diagnostics/gather";
import { judgeExposure } from "../exposure/judgeExposure";
import type { IShotReader } from "../reader/IShotReader";
import type { ICameraLinks } from "../staged/ICameraLinks";
import { namedBodies } from "../staged/namedBodies";
import { prepareCameraSweep } from "../staged/prepareCameraSweep";
import type { IPreparedInspectionContext } from "./IPreparedInspectionContext";

function occurrence(finding: IAutoMovieCompilerFinding): readonly unknown[] {
  return [
    finding.producer, finding.severity, finding.kind, finding.path,
    finding.segments, finding.sources, finding.iterations, finding.reason,
    finding.causes?.map(occurrence),
  ];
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
  found?: IFindings,
  seenFindings?: Set<string>,
): IAutoMovieCompilerFilm.ISample {
  const collectRead = <T>(
    readResult: Parameters<typeof gather<T>>[1],
  ): T | null => {
    if (found === undefined) return readResult.value;
    const local: IFindings = { errors: [], warnings: [] };
    const value: T | null = gather(local, readResult);
    // Repeated samples observe the same ordered occurrences. Two equal
    // findings in a single read still count as two.
    for (const group of ["errors", "warnings"] as const) {
      if (!local[group].length) continue;
      const counts: Map<string, number> = new Map();
      for (const item of local[group]) {
        const key: string = JSON.stringify([group, occurrence(item)]);
        const index: number = counts.get(key) ?? 0;
        counts.set(key, index + 1);
        const id: string = index + ":" + key;
        if (seenFindings?.has(id)) continue;
        seenFindings?.add(id);
        found[group].push(item);
      }
    }
    return value;
  };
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
    const camResult =
      typeof reader.camera === "function"
        ? reader.camera(filmSecond, side)
        : reader.read(filmSecond, side);
    const camView: Pick<IAutoMovieFilmView, "camera" | "projection"> | null =
      collectRead(camResult);
    if (!camView) return sample;
    if (check.check === "exposure")
      return {
        ...sample,
        ...judgeExposure(
          check,
          productionSecond ?? filmSecond,
          prepared?.exposureLookup,
        ),
      };
    const followSample = reader.follow?.(filmSecond, side) ?? staged.follow(filmSecond, side);
    const points: IAutoMovieVector3[] | null = region
      ? regionPoints(reader.inputs, followSample, region.id)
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
    const project = check.mirror === undefined ? preparePicturePoint(camView) : null;
    const hardZone = region?.hard;
    const deadZone = region?.dead;
    let framed: number = 0;
    let passed: boolean = true;
    for (const point of points) {
      // A point behind the camera (or unreflected in the mirror) has no place in the picture.
      const screen: IAutoMovieVector2 | null =
        check.mirror !== undefined
          ? (() => {
              const reflected = mirrorPicturePoint(camView, check.mirror, point);
              return reflected.visible ? reflected.picture : null;
            })()
          : project!(point);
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

  if (check.check === "focus") {
    const narrow = reader.focusSample?.(filmSecond, side);
    const view = narrow
      ? collectRead<IShotReader.IFocus>(narrow)
      : collectRead<IAutoMovieFilmView>(reader.read(filmSecond, side));
    if (!view || !region) return sample;
    const followed = "followed" in view
      ? view.followed
      : reader.follow?.(filmSecond, side) ?? staged.follow(filmSecond, side);
    const points = regionPoints(reader.inputs, followed, region.id);
    if (!points?.length) return sample;
    const depthOf = prepareAxialDepth(view.camera);
    for (const point of points) {
      const blur: number | null = blurDiameter(view, depthOf(point));
      if (blur === null) return sample;
      if (blur > view.settings.circleOfConfusion)
        return { ...sample, result: "violated" };
    }
    return { ...sample, result: "passed" };
  }
  const receipt: NonNullable<Parameters<IShotReader["read"]>[2]> = {};
  const result: ReturnType<typeof reader.read> = reader.read(filmSecond, side, receipt);
  const view: IAutoMovieFilmView | null = collectRead(result);
  if (!view) return sample;
  const bodies: IAutoMovieStagedSample = view.staged.sample;
  const followSample =
    check.check === "clearance"
      ? null
      : (reader.follow?.(filmSecond, side) ?? staged.follow(filmSecond, side));
  const points: IAutoMovieVector3[] | null = check.check === "clearance"
    ? [view.camera.position]
    : region && followSample !== null
      ? regionPoints(reader.inputs, followSample, region.id)
      : null;
  if (!points?.length) return sample;
  const links: ICameraLinks | null = staged.links(filmSecond, side).value;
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
        (side === "left"
          ? time > allow.interval[0] && time <= allow.interval[1]
          : time >= allow.interval[0] && time < allow.interval[1])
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
  const mirror: IAutoMovieCompilerFilm.IMirror | undefined =
    check.check === "visibility" ? check.mirror : undefined;
  const mirrorBody: number | undefined =
    mirror?.surfaceId === undefined
      ? undefined
      : staged.names.bodies.get(mirror.surfaceId);
  const sweepExcluded: ReadonlySet<number> =
    mirrorBody !== undefined
      ? new Set([...excluded, mirrorBody])
      : excluded;
  const mirrorSurfaceAllowed: ReadonlySet<string> | undefined =
    mirror?.surfaceId !== undefined ? new Set([mirror.surfaceId]) : undefined;
  const combinedAllowed: ReadonlySet<string> | undefined =
    activeExcepted !== null && mirrorSurfaceAllowed !== undefined
      ? new Set([...activeExcepted, ...mirrorSurfaceAllowed])
      : (activeExcepted ?? mirrorSurfaceAllowed);
  let exception: string | null = null;
  let sweep: IAutoMovieCompilerFilm.ISweep | null = null;
  function sweepLeg(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): IAutoMovieCompilerFilm.ISample | null {
    // First sweep detects whether any obstacle (excepted or not) blocks the ray.
    // If an active exception is hit, a single second sweep with all active
    // exceptions allowed checks whether any unexcepted blocker lies behind it,
    // capping sweeps at <= 2 per leg instead of k + 1.
    const first: IAutoMovieCompilerFilm.ISweep = past({
      from,
      to,
      ball,
      excluded: sweepExcluded,
      ...(mirrorSurfaceAllowed === undefined ? {} : { allowed: mirrorSurfaceAllowed }),
    });
    sweep = first;
    if (first.type === "clear") return null;
    if (!activeExcepted?.has(first.obstacle))
      return { ...sample, result: "violated", blocker: first.obstacle, sweep: first };
    exception = first.obstacle;
    const behind: IAutoMovieCompilerFilm.ISweep = past({
      from,
      to,
      ball,
      ...(combinedAllowed === undefined ? {} : { allowed: combinedAllowed }),
      excluded: sweepExcluded,
    });
    sweep = behind;
    if (behind.type !== "clear")
      return {
        ...sample,
        result: "violated",
        blocker: behind.obstacle,
        sweep: behind,
      };
    return null;
  }
  for (const point of points) {
    if (mirror !== undefined) {
      const reflected = mirrorPicturePoint(view, mirror, point);
      if (!reflected.visible) {
        return {
          ...sample,
          result: "violated",
          blocker: mirror.surfaceId ?? `mirror:${reflected.reason}`,
          sweep: null,
        };
      }
      const toMirror = sweepLeg(view.camera.position, reflected.mirrorHit);
      if (toMirror !== null) return toMirror;
      const fromMirror = sweepLeg(reflected.mirrorHit, point);
      if (fromMirror !== null) return fromMirror;
      continue;
    }
    const direct = sweepLeg(view.camera.position, point);
    if (direct !== null) return direct;
  }
  if (check.check === "clearance") {
    const push = "push" in receipt ? receipt.push : reader.pushAt(filmSecond, side);
    if (push !== undefined) sweep = push.sweep;
  }
  return {
    ...sample,
    result: exception ? "excepted" : "passed",
    blocker: exception,
    sweep,
  };
}
