import { bodiesBelow } from "../frame-owners/bodiesBelow";
import type { ITimed } from "../leg-solving/ITimed";
import { basesOfRoot } from "./basesOfRoot";

/**
 * How many times the bases are laid until the ways of some roots hang on nothing that is still
 * unknown.
 *
 * A way that is stated beside a body needs the movement of that one. Where bases, additions or a
 * rate move it, they have to be laid first, on a way that may need another body in the same
 * manner. Bodies that lead each other in a ring count no further than there are bodies.
 */
export function roundsOfBases(
  timed: ITimed,
  wanted: readonly number[],
): number {
  const { staging, rates } = timed;
  const moving: ReadonlySet<number> = new Set([
    ...rates.map(({ body }) => body),
    ...staging.statements.flatMap((
      { statement: { type }, bodies },
    ): readonly number[] =>
      type === "base" || type === "addition" || type === "manner" ? [...bodies] : [],
    ),
  ]);
  const below: readonly ReadonlySet<number>[] = staging.bodies.map((_, body) =>
    bodiesBelow(timed, body),
  );
  const beside: readonly ReadonlySet<number>[] = staging.bodies.map(
    (_, body) => basesOfRoot(staging, body).beside,
  );
  const rounds: number[] = staging.bodies.map(() => 0);
  for (
    let pass: number = 0, changed: boolean = true;
    changed && pass < rounds.length;
    ++pass
  ) {
    changed = false;
    for (const body of rounds.keys()) {
      const needed: number = Math.max(
        0,
        ...[...below[body]!].map((one) => rounds[one]! + (moving.has(one) ? 1 : 0)),
        ...[...beside[body]!].map((one) => rounds[one]!),
      );
      if (needed <= rounds[body]! || rounds[body]! >= rounds.length) continue;
      rounds[body] = Math.min(needed, rounds.length);
      changed = true;
    }
  }
  return Math.max(0, ...wanted.map((body) => rounds[body]!));
}
