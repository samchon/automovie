import { AutoMovieCorePchipField64 } from "@automovie/core";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedSupportKey } from "./IQuadrupedSupportKey";

/**
 * Bind a straight ride's contacts to a shared sequence of body keys.
 *
 * Resolve each boundary once, independently of the first requested sample.
 * The free angles and root follow the same interval for all four limbs.
 * Each actual foot target and its lift remain constraints at replay.
 *
 * @param events Committed contact phases and their film times in seconds.
 * @param read The whole-body solution relative to the authored bob at a decisive phase.
 * @returns The free coordinates to use at the requested phase.
 */
export function prepareQuadrupedSupportCourse(
  events: ReadonlyMap<number, number>,
  read: (phase: number, seconds: number) => IQuadrupedSupportKey,
): (phase: number, preferred: number) => IQuadrupedSupportKey {
  const phases = [...events.keys()].sort((a, b) => a - b);
  // Two adjacent doubles bound no representable interior sample. Keep the
  // earlier contact unless the other one is the route's exact endpoint.
  const supports: number[] = [];
  for (const phase of phases) {
    const previous = supports.at(-1);
    if (previous !== undefined) {
      const middle: number = previous + (phase - previous) / 2;
      if (middle === previous || middle === phase) {
        if (phase === phases.at(-1) && supports.length > 1)
          supports[supports.length - 1] = phase;
        continue;
      }
    }
    supports.push(phase);
  }

  type Limb = AutoMovieArchetypeQuadrupedBody.Limb;
  const rows = supports.map((phase: number): number[] => {
    const key = read(phase, events.get(phase)!);
    const row: number[] = [key.height, key.shift];
    for (
      const id of
      ["leftFore", "rightFore", "leftHind", "rightHind"] as const
    ) {
      const { turn, cannon, offset } = key.limbs[id];
      row.push(turn, cannon, offset);
    }
    return row;
  });
  const curve = supports.length === 1
    ? undefined
    : new AutoMovieCorePchipField64(supports, rows);
  return (phase: number, preferred: number): IQuadrupedSupportKey => {
    const row = curve === undefined || phase <= supports[0]!
      ? rows[0]!
      : phase >= supports.at(-1)!
        ? rows.at(-1)!
        : curve.at(phase);
    function limb(index: number): IQuadrupedSupportKey["limbs"][Limb] {
      return {
        turn: row[index]!,
        cannon: row[index + 1]!,
        offset: row[index + 2]!,
      };
    }
    return {
      height: preferred + row[0]!,
      shift: row[1]!,
      limbs: {
        leftFore: limb(2),
        rightFore: limb(5),
        leftHind: limb(8),
        rightHind: limb(11),
      },
    };
  };
}
