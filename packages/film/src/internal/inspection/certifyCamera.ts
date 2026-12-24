import type {
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerVerdict,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

import type { filmQueries } from "../binding/filmQueries";
import { displayTime } from "../edit-clock/displayTime";
import type { IShotReader } from "../reader/IShotReader";
import { candidates } from "../reader/candidates";
import type { ICameraLeg } from "./ICameraLeg";
import { cameraLegs } from "./cameraLegs";
import { certifyLegs } from "./certifyLegs";
import { certifyStagedShot } from "./certifyStagedShot";

export function certifyCamera(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  reader: IShotReader,
  start: number,
  end: number,
  terminal: boolean,
  evidence: IAutoMoviePerformanceReader.IEvidence[],
): IAutoMovieCompilerVerdict {
  if (reader.staged)
    return certifyStagedShot(reader, start, end, terminal, evidence);
  const { binding } = reader;
  const { query } = request.motion;
  const { shot } = binding;
  const placement: typeof shot.placement = shot.placement.type === "aim"
    ? shot.placement.origin
    : shot.placement;
  const radius: number = shot.clearance.radius;
  const unknown: IAutoMovieCompilerVerdict = {
    type: "undecided",
    representation: "proxy",
    reason: "A required bound, shape or continuous camera law is unavailable.",
  };
  // @todo The performance reader bounds the speed of whole shapes, not of the
  // features a camera frames or is attached to. Once it bounds those, the speed
  // of every placement follows and only the push stays undecided.
  if (
    shot.clearance.type === "push" ||
    (shot.solve.type !== "hold" &&
    placement.type !== "fixed" &&
    placement.type !== "path")
  )
    return unknown;
  function camera(t: number): IAutoMovieVector3 | undefined {
    return reader.read(
      t,
      t === end ? "left" : undefined,
    ).value?.camera.position;
  }
  const travel: readonly ICameraLeg[] | null = placement.type === "path" && shot.solve.type !== "hold"
    ? cameraLegs(
        placement,
        displayTime(binding.range.start),
        start,
        end,
        terminal,
      )
    : [];
  if (!travel) return unknown;
  // A camera that stays at one distance of its path stands as still as a fixed one.
  const still: boolean = placement.type !== "path" || shot.solve.type === "hold" ||
    (travel.length > 0 &&
      travel.every(({ rest }): boolean => rest !== null && rest === travel[0]!.rest));
  const fixed: IAutoMovieVector3 | undefined = still
    ? camera(start)
    : undefined;
  if (still && !fixed) return unknown;
  // The path gives the place on either side of a jump. The view says whether the
  // camera exists at all at that instant.
  const legs: readonly ICameraLeg[] = fixed
    ? [
        {
          start,
          end,
          rest: null,
          at: (): IAutoMovieVector3 => fixed,
          way: null,
          slack: 0,
        },
      ]
    : travel.map(
        (leg): ICameraLeg => ({
          ...leg,
          at: (t: number): IAutoMovieVector3 | null =>
            camera(t) ? leg.at(t) : null,
        }),
      );
  let verdict: IAutoMovieCompilerVerdict = {
    type: "proof",
    representation: "proxy",
  };
  function record(
    id: string,
    domain: IAutoMoviePerformanceReader.IEvidence["domain"],
    result: IAutoMovieCompilerVerdict,
  ): void {
    evidence.push({ shapes: [shot.id, id], domain, verdict: result });
    if (
      result.type === "violation" ||
      (result.type === "undecided" &&
      verdict.type === "proof")
    )
      verdict = result;
  }
  if (fixed) {
    const obstacles: IAutoMovieEnvironmentCollisionShape[] = candidates(
      reader.obstacles,
      fixed,
      fixed,
      radius,
    );
    if (obstacles.length) {
      const result: ReturnType<typeof queries.continuous> = queries.continuous(
        request,
        { position: fixed, start, end, radius, obstacles },
      );
      for (const [i, shape] of obstacles.entries())
        record(shape.id, { start, end }, result.success ? result.value[i]! : unknown);
    }
  } else for (const shape of reader.obstacles) {
    record(
      shape.id,
      { start, end },
      certifyLegs(
        legs,
        start,
        end,
        0,
        radius,
        (place: IAutoMovieVector3): number | null =>
          AutoMoviePhysicsClearance.point(place, shape),
      ),
    );
  }
  for (const performer of [...binding.performers, ...binding.props]) {
    const window: IAutoMoviePerformanceReader.IWindow = {
      performance: reader.reader,
      performer,
      interval: { start, end },
    };
    const bound: ReturnType<typeof query.boundWindow> = query.boundWindow(
      window,
    );
    if (!bound.success) {
      record(performer, { start, end }, unknown);
      continue;
    }
    if (fixed) {
      const { min, max } = bound.value.bounds;
      if ((["x", "y", "z"] as const).some((axis): boolean =>
        fixed[axis] + radius < min[axis] || fixed[axis] - radius > max[axis])) continue;
    }
    const shapes: ReturnType<typeof query.shapeWindow> = query.shapeWindow(
      window,
    );
    if (!shapes.success) {
      record(performer, { start, end }, unknown);
      continue;
    }
    const selected: IAutoMoviePerformanceReader = shapes.value;
    function distance(
      id: string,
      place: IAutoMovieVector3 | null,
      instant: IAutoMoviePerformanceReader.IInstant,
    ): number | null {
      const shape: IAutoMovieEnvironmentCollisionShape | undefined =
        selected.read(instant).value?.shapes.find(
          (item): boolean => item.id === id,
        );
      return place && shape
        ? AutoMoviePhysicsClearance.point(place, shape)
        : null;
    }
    for (const piece of bound.value.pieces) {
      const { start: lo, end: hi } = piece.interval;
      record(
        piece.shape,
        piece.interval,
        certifyLegs(
          legs,
          lo,
          hi,
          piece.maximumSpeed,
          radius,
          (place: IAutoMovieVector3, t: number): number | null =>
            distance(
              piece.shape,
              place,
              t === lo
                ? { filmSecond: t, side: "right" }
                : t === hi
                  ? { filmSecond: t, side: "left" }
                  : { filmSecond: t },
            ),
        ),
      );
    }
    for (const edge of bound.value.boundaries) {
      if (!terminal && edge.filmSecond === end) continue;
      const instant: IAutoMoviePerformanceReader.IInstant = {
        filmSecond: edge.filmSecond,
      };
      // At a jump the later leg holds the pose that is seen.
      const place: IAutoMovieVector3 | null = legs.filter((leg): boolean =>
        leg.start <= edge.filmSecond && edge.filmSecond <= leg.end).at(-1)?.at(edge.filmSecond) ?? null;
      for (const id of edge.at)
        record(id, instant, AutoMoviePhysicsClearance.certify(edge.filmSecond, edge.filmSecond, 0, 0,
          radius, 0, (): number | null => distance(id, place, instant)));
    }
  }
  return verdict;
}
