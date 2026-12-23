import type {
  IAutoMovieCompilerRequest, IAutoMovieCompilerVerdict, IAutoMovieEnvironmentCollisionShape,
  IAutoMoviePerformanceReader, IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

import { displayTime } from "../edit-clock/displayTime";
import type { filmQueries } from "../binding/filmQueries";
import { candidates } from "../reader/candidates";
import type { IShotReader } from "../reader/IShotReader";

export function certifyCamera(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  reader: IShotReader,
  start: number,
  end: number,
  terminal: boolean,
  evidence: IAutoMoviePerformanceReader.IEvidence[],
): IAutoMovieCompilerVerdict {
  const { binding } = reader;
  const { query } = request.motion;
  const { shot } = binding;
  const placement: typeof shot.placement = shot.placement.type === "aim" ? shot.placement.origin : shot.placement;
  const radius: number = shot.clearance.radius;
  const unknown: IAutoMovieCompilerVerdict = { type: "undecided", representation: "proxy",
    reason: "A required bound, shape or continuous camera law is unavailable." };
  // @todo The performance reader bounds the speed of whole shapes, not of the
  // features a camera frames or is attached to. Once it bounds those, the speed
  // of every placement follows and only the push stays undecided.
  if (shot.clearance.type === "push" || (shot.solve.type !== "hold" && placement.type !== "fixed" && placement.type !== "path"))
    return unknown;
  const origin: number = displayTime(binding.range.start);
  let speed: number = 0;
  if (placement.type === "path" && shot.solve.type !== "hold")
    for (let i: number = 1; i < placement.keys.length; ++i) {
      const a: typeof placement.keys[number] = placement.keys[i - 1]!;
      const b: typeof placement.keys[number] = placement.keys[i]!;
      if (b.seconds + origin >= start && a.seconds + origin <= end)
        speed = Math.max(speed, Math.abs(b.distance - a.distance) / (b.seconds - a.seconds));
    }
  function camera(t: number): IAutoMovieVector3 | undefined {
    return reader.read(t, t === end ? "left" : undefined).value?.camera.position;
  }
  let verdict: IAutoMovieCompilerVerdict = { type: "proof", representation: "proxy" };
  function record(id: string, domain: IAutoMoviePerformanceReader.IEvidence["domain"], result: IAutoMovieCompilerVerdict): void {
    evidence.push({ shapes: [shot.id, id], domain, verdict: result });
    if (result.type === "violation" || (result.type === "undecided" && verdict.type === "proof")) verdict = result;
  }
  const fixed: IAutoMovieVector3 | undefined = speed === 0 ? camera(start) : undefined;
  if (speed === 0 && !fixed) return unknown;
  if (fixed) {
    const obstacles: IAutoMovieEnvironmentCollisionShape[] = candidates(reader.obstacles, fixed, fixed, radius);
    if (obstacles.length) {
      const result: ReturnType<typeof queries.continuous> = queries.continuous(request,
        { position: fixed, start, end, radius, obstacles });
      for (const [i, shape] of obstacles.entries())
        record(shape.id, { start, end }, result.success ? result.value[i]! : unknown);
    }
  } else for (const shape of reader.obstacles) {
    record(shape.id, { start, end }, AutoMoviePhysicsClearance.certify(start, end, speed, 0, radius, 0,
      (t: number): number | null => {
        const point: IAutoMovieVector3 | undefined = camera(t);
        return point ? AutoMoviePhysicsClearance.point(point, shape) : null;
      }));
  }
  for (const performer of [...binding.performers, ...binding.props]) {
    const window: IAutoMoviePerformanceReader.IWindow = { performance: reader.reader, performer, interval: { start, end } };
    const bound: ReturnType<typeof query.boundWindow> = query.boundWindow(window);
    if (!bound.success) {
      record(performer, { start, end }, unknown);
      continue;
    }
    if (fixed) {
      const { min, max } = bound.value.bounds;
      if ((["x", "y", "z"] as const).some((axis): boolean =>
        fixed[axis] + radius < min[axis] || fixed[axis] - radius > max[axis])) continue;
    }
    const shapes: ReturnType<typeof query.shapeWindow> = query.shapeWindow(window);
    if (!shapes.success) {
      record(performer, { start, end }, unknown);
      continue;
    }
    const selected: IAutoMoviePerformanceReader = shapes.value;
    function distance(id: string, instant: IAutoMoviePerformanceReader.IInstant): number | null {
      const point: IAutoMovieVector3 | undefined = fixed ?? camera(instant.filmSecond);
      const shape: IAutoMovieEnvironmentCollisionShape | undefined =
        selected.read(instant).value?.shapes.find((item): boolean => item.id === id);
      return point && shape ? AutoMoviePhysicsClearance.point(point, shape) : null;
    }
    for (const piece of bound.value.pieces) {
      const { start: lo, end: hi } = piece.interval;
      record(piece.shape, piece.interval, AutoMoviePhysicsClearance.certify(lo, hi, speed, piece.maximumSpeed,
        radius, 0, (t: number): number | null =>
          distance(piece.shape, t === lo ? { filmSecond: t, side: "right" } : t === hi ?
            { filmSecond: t, side: "left" } : { filmSecond: t })));
    }
    for (const edge of bound.value.boundaries) {
      if (!terminal && edge.filmSecond === end) continue;
      const instant: IAutoMoviePerformanceReader.IInstant = { filmSecond: edge.filmSecond };
      for (const id of edge.at)
        record(id, instant, AutoMoviePhysicsClearance.certify(edge.filmSecond, edge.filmSecond, 0, 0,
          radius, 0, (): number | null => distance(id, instant)));
    }
  }
  return verdict;
}
