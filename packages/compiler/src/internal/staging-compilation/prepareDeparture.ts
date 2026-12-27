import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedMotion } from "@automovie/interface";

/**
 * Propagate movement back through the holders reached by a question. A cycle is
 * still only if no branch leaving it moves. A second question can share its answer.
 */
export function prepareDeparture(motion: {
  readonly curves: IAutoMovieStagedMotion["curves"];
  readonly bodies: readonly Pick<IAutoMovieStagedMotion["bodies"][number], "coordinates" | "placements">[];
}): (wearer: number, dressing: number) => boolean {
  const visited = new Set<number>();
  const moving = new Set<number>();
  const children = new Map<number, number[]>();
  const bends = new Map<number, boolean>();
  const varies = (curve: number): boolean => AutoMovieGeometryCubicPieceOperations.stagedCurveVaries(
    motion.curves[curve]!,
  );
  return (wearer, dressing) => {
    if (bending(wearer)) return true;
    const { placements } = motion.bodies[dressing]!;
    if (
      placements.length &&
      placements.every((part) => part.type === "held" && part.body === wearer)
    )
      return false;
    if (visited.has(wearer)) return moving.has(wearer);
    const pending: number[] = [wearer];
    const changed: number[] = [];
    for (const body of pending) {
      if (visited.has(body)) continue;
      visited.add(body);
      for (const part of motion.bodies[body]!.placements) {
        if (varies(part.place) || varies(part.attitude)) {
          mark(body);
          break;
        }
        if (part.type !== "held") continue;
        if (moving.has(part.body) || bending(part.body)) {
          mark(body);
          break;
        }
        const held = children.get(part.body);
        if (held) held.push(body);
        else children.set(part.body, [body]);
        pending.push(part.body);
      }
    }
    for (const parent of changed)
      for (
      const child of
      children.get(parent) ??
      []
    )
      mark(child);
    return moving.has(wearer);

    function mark(body: number): void {
      if (moving.has(body)) return;
      moving.add(body);
      changed.push(body);
    }
  };

  function bending(body: number): boolean {
    const known = bends.get(body);
    if (known !== undefined) return known;
    for (const curve of motion.bodies[body]!.coordinates)
      if (curve !== -1 && varies(curve)) {
        bends.set(body, true);
        return true;
      }
    bends.set(body, false);
    return false;
  }
}
