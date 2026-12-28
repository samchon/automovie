import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { joinBodies } from "../least-work/joinBodies";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IOutside } from "./IOutside";
import { measureInfluence } from "./measureInfluence";
import { writeOutside } from "./writeOutside";

/**
 * Measure what the influences do to some bodies along a movement, and keep what is known of the others.
 *
 * What hangs together with them hands on what pushes it. So a body that does and was never measured is
 * measured too, and whoever measures it as one of its own tells what is wrong with it.
 *
 * A body is measured over all of its life, so whoever asks for a part of it later only cuts. A staging
 * without an influence costs nothing.
 */
export function measureOutside(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "runs">,
  bodies: readonly number[],
  outside: IOutside,
): IOutside {
  const { passes, staging } = timed;
  if (
    bodies.length === 0 ||
    !staging.statements.some((
    { statement: { type } },
  ) => type === "influence")
  )
    return outside;
  const known: Set<number> = new Set(outside.bodies);
  for (const body of bodies) known.add(body);
  let others: readonly number[];
  if (known.size >= staging.bodies.length) {
    others = [];
  } else {
    const joined: ReturnType<typeof joinBodies> = joinBodies(staging);
    const extra: Set<number> = new Set();
    for (const body of bodies)
      for (const neighbour of joined[body]!)
        if (!known.has(neighbour)) extra.add(neighbour);
    others = [...extra];
  }
  const base: IOutside =
    others.length === 0
      ? outside
      : measure(timed, movement, others, outside, () => undefined);
  return measure(timed, movement, bodies, base, passes.tell);
}

/** Put what is measured of some bodies in the place of what was known of them. */
function measure(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "runs">,
  bodies: readonly number[],
  outside: IOutside,
  tell: IPasses["tell"],
): IOutside {
  if (bodies.length === 0) return outside;
  const { schedule: { phases } } = timed;
  const roots = new Map<number, IAutoMovieStagedCurve>();
  const measured: ReturnType<typeof measureInfluence> = measureInfluence(
    timed,
    movement,
    bodies,
    { start: phases[0]!.interval.start, end: phases.at(-1)!.interval.end },
    roots,
  );
  findingsOf(measured).forEach((finding) => tell(finding));
  const own: IOutside.IActing = writeOutside(
    timed,
    movement.pieces,
    measured.value,
    roots,
  );
  const replaced = new Set(bodies);
  const isOther = ({ body }: { readonly body: number }): boolean => !replaced.has(
    body,
  );
  return {
    ...outside,
    bodies: [...new Set([...outside.bodies, ...bodies])].sort((a, b) => a - b),
    influences: {
      forces: [...outside.influences.forces.filter(isOther), ...own.forces],
      pushes: [...outside.influences.pushes.filter(isOther), ...own.pushes].sort(
        (a, b) => a.second - b.second,
      ),
    },
  };
}
