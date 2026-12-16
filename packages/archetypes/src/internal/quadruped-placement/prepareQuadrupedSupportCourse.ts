import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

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
 * @param read The whole-body solution at a decisive phase.
 * @returns The free coordinates to use at the requested phase.
 */
export function prepareQuadrupedSupportCourse(
  events: ReadonlyMap<number, number>,
  read: (phase: number, seconds: number) => IQuadrupedSupportKey,
): (phase: number) => IQuadrupedSupportKey {
  const phases = [...events.keys()].sort((a, b) => a - b);
  const after = AutoMovieCoreKeyframeSearch.prepareFirstAfter(phases.length, (i) => phases[i]!);
  const keys: IQuadrupedSupportKey[] = [];
  function key(index: number): IQuadrupedSupportKey {
    const phase: number = phases[index]!;
    keys[index] ??= read(phase, events.get(phase)!);
    return keys[index];
  }
  return (phase: number): IQuadrupedSupportKey => {
    const index: number = after(phase);
    if (index === 0) return key(0);
    if (index === phases.length || phase === phases[index - 1]) return key(index - 1);
    const left = key(index - 1);
    const right = key(index);
    const u: number = (phase - phases[index - 1]!) / (phases[index]! - phases[index - 1]!);
    const mix = (a: number, b: number): number => a + (b - a) * u;
    const smooth: number = u * u * u * (10 + u * (6 * u - 15));
    type Limb = AutoMovieArchetypeQuadrupedBody.Limb;
    function interpolate(id: Limb): IQuadrupedSupportKey["limbs"][Limb] {
      const a = left.limbs[id];
      const b = right.limbs[id];
      return {
        turn: mix(a.turn, b.turn),
        cannon: mix(a.cannon, b.cannon),
        offset: a.offset + (b.offset - a.offset) * smooth,
      };
    }
    return {
      height: mix(left.height, right.height),
      shift: mix(left.shift, right.shift),
      limbs: {
        leftFore: interpolate("leftFore"),
        rightFore: interpolate("rightFore"),
        leftHind: interpolate("leftHind"),
        rightHind: interpolate("rightHind"),
      },
    };
  };
}
