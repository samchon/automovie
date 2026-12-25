import { findingsOf } from "../finding-placing/findingsOf";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IOutside } from "./IOutside";
import { measureInfluence } from "./measureInfluence";
import { writeOutside } from "./writeOutside";

/**
 * Measure what the influences do to some bodies along a movement, and keep what is known of the others.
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
  const { passes, staging, schedule: { phases } } = timed;
  if (
    bodies.length === 0 ||
    !staging.statements.some((
    { statement: { type } },
  ) => type === "influence")
  )
    return outside;
  const measured: ReturnType<typeof measureInfluence> = measureInfluence(
    timed,
    movement,
    bodies,
    { start: phases[0]!.interval.start, end: phases.at(-1)!.interval.end },
  );
  findingsOf(measured).forEach((finding) => passes.tell(finding));
  const own: IOutside.IActing = writeOutside(
    timed,
    movement.pieces,
    measured.value,
  );
  const isOther = ({ body }: { readonly body: number }): boolean => !bodies.includes(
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
