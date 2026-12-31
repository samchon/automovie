import type { IPoseProblem } from "./IPoseProblem";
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
  const roots: IPoseProblem.IBody[] = bodies.filter(({ root }) => root);
  if (roots.length === 0) return false;
  const affected: boolean[] = new Array<boolean>(roots.length).fill(false);
  let anyAffected: boolean = false;
  for (const rank of state.rows) {
    for (const row of rank) {
      // Too far for the stretched limb, or too near for the folded one.
      if (row.implied === true && (row.upper < -1 || row.lower > 1)) {
        const { change } = row;
        for (let index: number = 0; index < roots.length; ++index) {
          if (affected[index]) continue;
          const { first } = roots[index]!;
          for (let offset: number = 0; offset < PARTS.size; ++offset)
            if (change[first + offset] !== 0) {
              affected[index] = true;
              anyAffected = true;
              break;
            }
        }
      }
    }
  }
  if (!anyAffected) return false;
  const metParts: (Set<string> | undefined)[] = new Array<Set<string> | undefined>(
    roots.length,
  );
  for (const rank of state.rows) {
    for (const row of rank) {
      if (
        row.lower === row.upper &&
        Math.abs(row.lower) <= MET &&
        PARTS.has(row.part ?? "")
      ) {
        const { change } = row;
        let firstNonZero: number = -1;
        let lastNonZero: number = -1;
        for (let unknown: number = 0; unknown < change.length; ++unknown) {
          if (change[unknown] === 0) continue;
          if (firstNonZero < 0) firstNonZero = unknown;
          lastNonZero = unknown;
        }
        for (let index: number = 0; index < roots.length; ++index) {
          if (!affected[index]) continue;
          const { first } = roots[index]!;
          if (firstNonZero >= 0 && (firstNonZero < first || lastNonZero >= first + PARTS.size))
            continue;
          let parts: Set<string> | undefined = metParts[index];
          if (parts === undefined) {
            parts = new Set();
            metParts[index] = parts;
          }
          parts.add(row.part!);
          if (parts.size === PARTS.size) return true;
        }
      }
    }
  }
  return false;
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
