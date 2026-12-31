import type { IAutoMovieCountedGroup } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/**
 * Blade zero points along +X. Reflection therefore sends each azimuth to
 * 180 degrees less that azimuth. Even rotors have an opposite blade. An odd
 * rotor instead makes the half turn at the hub and reverses the blade order.
 *
 * @param count The same count that places the main blades.
 * @param gearing Tail rotor degrees per degree of the main rotor.
 */
export function mainBladeMirror(count: IAutoMovieCountedGroup.ICount, gearing: number) {
  const turns = (phase: number) => ({
    sides: {
      values: [
        { coordinate: { of: "mainRotor" }, factor: -1, offset: phase },
        { coordinate: { of: "tailRotor" }, factor: -1, offset: scaled<never>(phase, gearing) },
      ],
    },
  });
  return {
    index: "blade",
    count,
    evenCount: { symmetries: turns(0) },
    whenReflected: {
      symmetries: {
        sides: { parts: [{ from: "mainBlade{blade}", to: "mainBlade{blade.reflected}" }] },
      },
    },
    oddCount: {
      symmetries: turns(180),
      groups: [{
        index: "other",
        count,
        first: 1,
        extra: -1,
        each: {
          symmetries: {
            sides: { parts: [{ from: "mainBlade{other}", to: "mainBlade{other.reverse}" }] },
          },
        },
      }],
    },
  };
}
