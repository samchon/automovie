import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";

/**
 * Whether a place is out of reach from where the wishes for a root have put that root.
 *
 * A root that nobody asks for goes along with any place. One whose place and attitude are both asked stands
 * still for its limbs, and then the length of a limb proves that the wishes contradict each other. So a step
 * that has met those for the root shows at once that no pose serves all of them.
 *
 * @param state A pose that meets what is asked of the root.
 */
export function isBeyondRoot(
  { bodies }: Pick<IPoseProblem, "bodies">,
  state: Pick<IPoseState, "rows">,
): boolean {
  const rows: readonly IPoseRow[] = state.rows.flat();
  const missed: readonly IPoseRow[] = rows.filter(
    ({ implied, upper }) => implied === true && upper < -1,
  );
  return missed.length > 0 && bodies.some(({ root, first }) => {
    const isOwn = (unknown: number): boolean => unknown >= first && unknown < first + PARTS.size;
    return root && missed.some(({ change }) => change.some((share, unknown) => share !== 0 && isOwn(unknown))) &&
      new Set(rows
        .filter((row) => row.lower === row.upper && Math.abs(row.lower) <= MET && PARTS.has(row.part ?? "") &&
          row.change.every((share, unknown) => share === 0 || isOwn(unknown)))
        .map(({ part }) => part)).size === PARTS.size;
  });
}

/** The directions that place a frame whole. */
const PARTS: ReadonlySet<string> = new Set([
  "x",
  "y",
  "z",
  "turnX",
  "turnY",
  "turnZ",
]);
