import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * The stretches a chain drive's crank stands still and how it parks for them:
 * merging still stretches, finding where a function of time crosses a level on
 * a trajectory grid, and the crank's correction toward a parked pedal.
 */
export namespace vehicleWindows {
  /* A stretch the crank stands still, and the crank angle it parks at. */
  export interface IWindow {
    from: number;
    to: number;
    /* The crank angle modulo 360 the outside pedal is down at; none for a coast. */
    target: number | null;
  }

  /* The crank's correction toward a parked pedal over the revolution before a corner. */
  export interface IPark {
    from: number;
    to: number;
    delta: number;
  }

  /*
   * The crank's total parking correction at a second: each park's share on
   * the minimum-jerk profile (Flash and Hogan 1985), which never falls, so a
   * correction under half a turn over a revolution keeps the crank forward.
   */
  export function offset(parks: readonly IPark[], seconds: number): number {
    let total: number = 0;
    for (const park of parks) {
      if (seconds >= park.to || park.to <= park.from) {
        if (seconds >= park.from) total += park.delta;
        continue;
      }
      total +=
        park.delta *
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (seconds - park.from) / (park.to - park.from),
        );
    }
    return total;
  }

  /* An angle wrapped into (−180, 180]. */
  export function wrap(degrees: number): number {
    const turned: number = (((degrees % 360) + 540) % 360) - 180;
    return turned === -180 ? 180 : turned;
  }

  /*
   * Merge overlapping stretches; a merged stretch parks as its first stretch
   * does.
   */
  export function merge(windows: readonly IWindow[]): IWindow[] {
    const sorted: IWindow[] = [...windows].sort(
      (a: IWindow, b: IWindow): number => a.from - b.from,
    );
    const merged: IWindow[] = [];
    for (const window of sorted) {
      const last: IWindow | undefined = merged.at(-1);
      if (last !== undefined && window.from <= last.to)
        last.to = Math.max(last.to, window.to);
      else merged.push({ ...window });
    }
    return merged;
  }

  /*
   * The seconds a function crosses zero, found on each grid piece whose ends
   * differ in sign by bisection to binary64. Each piece of a trajectory grid is
   * smooth and short, so it crosses at most once.
   */
  export function crossings(
    f: (seconds: number) => number,
    edges: readonly number[],
  ): number[] {
    if (edges.length < 2) return [];
    const found: number[] = [];
    // Godot's Curve3D baked intervals share their endpoint samples. This
    // ordered walk only needs to carry the sign from that shared endpoint.
    let below: boolean = f(edges[0]!) < 0;
    for (let i: number = 1; i < edges.length; ++i) {
      const a: number = edges[i - 1]!;
      const b: number = edges[i]!;
      const wasBelow: boolean = below;
      below = f(b) < 0;
      if (wasBelow === below) continue;
      let low: number = a;
      let high: number = b;
      for (let step: number = 0; step < 1100; ++step) {
        const middle: number = low + (high - low) / 2;
        if (middle === low || middle === high) break;
        if (f(middle) < 0 === wasBelow) low = middle;
        else high = middle;
      }
      found.push(high);
    }
    return found;
  }

  /* The stretches where a function is at or above zero, as [from, to] pairs. */
  export function above(
    f: (seconds: number) => number,
    edges: readonly number[],
  ): [number, number][] {
    const cuts: number[] = crossings(f, edges);
    const bounds: number[] = [edges[0]!, ...cuts, edges.at(-1)!];
    const stretches: [number, number][] = [];
    for (let i: number = 1; i < bounds.length; ++i) {
      const from: number = bounds[i - 1]!;
      const to: number = bounds[i]!;
      if (to > from && f((from + to) / 2) >= 0) stretches.push([from, to]);
    }
    return stretches;
  }
}
