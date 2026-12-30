import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import type { IStopAxis } from "./IStopAxis";
import { firstPlaneContact } from "./firstPlaneContact";

interface ITravel {
  readonly at: (distance: number) => number;
  readonly knots: readonly number[];
}

/**
 * Follow the point's carriers from the tip back to the driver. Independent
 * coordinates stay at home. Resolve only laws upstream of those carriers.
 */
export function coupledStop(
  point: IAutoMovieVector3, plane: IAutoMovieTransform, chain: readonly IStopAxis[],
  laws: ReadonlyMap<string, IAutoMovieGeometryPartCompiled.ILaw | undefined>,
  way: 1 | -1, extent: number, home: (id: string) => number = () => 0,
): number | null {
  const driver: IStopAxis = chain.at(-1)!;
  const motions: Map<string, ITravel | null> = new Map();
  motions.set(driver.id, { at: (t) => driver.home + way * t, knots: [] });
  const cuts: Set<number> = new Set();
  const moves = chain.flatMap((joint) => {
    const path: ITravel | null = travel(joint.id);
    if (!path) return [];
    for (const t of path.knots) cuts.add(t);
    return [{ joint, path }];
  });
  let start: number = 0;
  for (const end of [...cuts].sort((a, b) => a - b).concat(extent)) {
    const width: number = end - start;
    if (width === 0) return start;
    const steps = moves.map(({ joint, path }) => {
      const a: number = path.at(start);
      const rate: number = end === Infinity
        ? path.at(start + 1) - a
        : (path.at(end) - a) / width;
      // Multiplication down a chain can overflow a finite input.
      if (Math.abs(rate) === Infinity) throw new RangeError("Unrepresentable coupled travel");
      return { ...joint, start: a - joint.home, rate };
    });
    const contact: number | null = firstPlaneContact(point, plane, steps, width);
    if (contact !== null) return start + contact;
    start = end;
  }
  return null;

  function travel(id: string): ITravel | null {
    if (motions.has(id)) return motions.get(id)!;
    const law = laws.get(id);
    // Cyclic and missing transmissions are diagnosed by the coupling owner.
    motions.set(id, null);
    if (!law) {
      if (laws.has(id)) throw new RangeError("A stop cannot depend on an unresolved transmission");
      return null;
    }
    const terms: ((t: number) => number)[] = [];
    const knots: Set<number> = new Set();
    let moves = false;
    for (const term of law.terms) {
      const leader = travel(term.id);
      const times = term.times === undefined ? null : travel(term.times);
      if (times || (term.type === "table" && term.repeats))
        throw new RangeError("A stop needs a fixed ratio or a nonrepeating table");
      const factor = term.times === undefined ? 1 : home(term.times);
      const source = leader ?? { at: () => home(term.id), knots: [] };
      if (leader) moves = true;
      for (const t of source.knots) knots.add(t);
      if (term.type === "ratio") {
        terms.push((t) => source.at(t) * term.ratio * factor);
        continue;
      }
      const xs: number[] = term.table.map((row) => row.leader);
      const interpolate = prepareInterpolateCoupling(xs, term.table.map((row) => row.follower));
      let low: number = 0;
      for (const high of [...source.knots, extent]) {
        const a: number = source.at(low);
        const rate: number = high === Infinity
          ? source.at(low + 1) - a
          : (source.at(high) - a) / (high - low);
        if (rate !== 0)
          for (const x of xs) {
            const t: number = low + (x - a) / rate;
            if (t > low && t < high) knots.add(t);
          }
        low = high;
      }
      terms.push((t) => interpolate(source.at(t)) * factor);
    }
    if (!moves) return null;
    // As in a part pose, the same lower and upper bounds add a fixed offset.
    const [least, most] = law.slack ?? [0, 0];
    if (least === null || least !== most)
      throw new RangeError("A coupled stop needs a single-valued transmission");
    const motion: ITravel = {
      at: terms.length === 1 && !least ? terms[0]! : (t) => terms.reduce((sum, term) => sum + term(t), 0) + least,
      knots: [...knots].sort((a, b) => a - b),
    };
    motions.set(id, motion);
    return motion;
  }
}
