import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { sameInput } from "../span-recalling/sameInput";

type Plan = Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;

/** Compare what the names of two statements resolved to in their respective editions. */
export function sameBindings(
  before: Plan,
  a: IAutoMovieResolvedStatement,
  after: Plan,
  b: IAutoMovieResolvedStatement,
): boolean {
  const sameBody = (x: number, y: number): boolean => x < 0 || y < 0
    ? x === y
    : before.staging.bodies[x]!.id === after.staging.bodies[y]!.id;
  const bodies = (xs: Int32Array, ys: Int32Array): boolean =>
    xs.length === ys.length && xs.every((x, i) => sameBody(x, ys[i]!));
  const statements = (xs: Int32Array, ys: Int32Array): boolean =>
    xs.length === ys.length && xs.every((x, i) => {
      const y = ys[i]!;
      return x < 0 || y < 0
        ? x === y
        : sameInput(before.staging.statements[x]!.address, after.staging.statements[y]!.address);
    });
  function frames(xs: readonly IAutoMovieResolvedFrame[], ys: readonly IAutoMovieResolvedFrame[]): boolean {
    return xs.length === ys.length && xs.every((x, i) => {
      const y = ys[i]!;
      if (x.type === "derived" || y.type === "derived")
        return x.type === "derived" && y.type === "derived" &&
          sameInput(x.rule, y.rule) && bodies(x.bodies, y.bodies) && statements(x.statements, y.statements) &&
          (x.moment < 0 || y.moment < 0
            ? x.moment === y.moment
            : Object.is(before.schedule.seconds[x.moment], after.schedule.seconds[y.moment])) &&
          frames(x.of, y.of);
      return x.type === y.type && sameBody(x.body, y.body) && x.site === y.site &&
        (x.type !== "fixed" || (y.type === "fixed" && x.link === y.link)) &&
        sameInput(x.transform, y.transform);
    });
  }
  return sameInput(a.address, b.address) && sameInput(a.rests, b.rests) &&
    a.continues === b.continues && bodies(a.bodies, b.bodies) &&
    statements(a.statements, b.statements) && frames(a.frames, b.frames) &&
    a.coordinates.length === b.coordinates.length && a.coordinates.every((x, i) => {
      const y = b.coordinates[i]!;
      return sameBody(x.body, y.body) && sameInput(x.coordinates, y.coordinates) && sameInput(x.shares, y.shares);
    }) &&
    a.sets.length === b.sets.length && a.sets.every((x, i) => {
      const y = b.sets[i]!;
      return x.carried === y.carried && x.parts.length === y.parts.length && x.parts.every((part, j) => {
        const other = y.parts[j]!;
        return sameBody(part.body, other.body) && sameInput(part.links, other.links) &&
          sameInput(part.solids, other.solids);
      });
    });
}
