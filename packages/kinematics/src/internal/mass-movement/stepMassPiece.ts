import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IMassPiece } from "./IMassPiece";
import type { IMassStep } from "./IMassStep";
import { derivePolynomial } from "./derivePolynomial";
import { flyMass } from "./flyMass";
import { hasClosedMass } from "./hasClosedMass";
import { readPolynomial } from "./readPolynomial";

/**
 * Prepare how the state at a second of a piece follows from that at its begin and from
 * the press points at both ends, which move on a straight line.
 *
 * With constant numbers it is the closed form of a mass over a press point, with circular
 * functions where the mass hangs. Otherwise the equation is integrated for each unit
 * begin by steps of fourth order, which are halved until the place moves by less than
 * the tolerance.
 *
 * @param tolerance Greatest error of the place, metres.
 * @reference ihmc-open-robotics-software `4d2cfccb1e`, Apache-2.0,
 *   `dynamicPlanning/comPlanning/CenterOfMassDynamicsTools.java:102-160`: the closed form
 *   over a press point that moves on a line, in other terms. The method alone, no code. The swing is added here.
 */
export function stepMassPiece(
  piece: IMassPiece,
  tolerance: number,
): (
  at: number,
) => IMassStep {
  const { bears, length, carry, press, arm, aside, mass } = piece;
  if (!bears) {
    const flights = [aside.x, aside.z].map((force) =>
      flyMass(
        0,
        0,
        force.map((one) => one / mass),
      ),
    );
    const read = (at: number, rate: boolean): [number, number] => {
      const [x, z] = flights.map((flight) =>
        readPolynomial(rate ? derivePolynomial(flight) : flight, at),
      );
      return [x!, z!];
    };
    return (at) => ({
      place: [1, at, 0, 0],
      speed: [0, 1, 0, 0],
      placed: read(at, false),
      sped: read(at, true),
    });
  }
  if (hasClosedMass(piece)) {
    const pull: number = carry[0]! / arm[0]!;
    const ratio: number = press[0]! / carry[0]!;
    const w: number = Math.sqrt(Math.abs(pull));
    return (at) => {
      const grown: number = Math3.exp(w * at);
      const c: number = pull > 0 ? (grown + 1 / grown) / 2 : Math3.cos(w * at);
      const s: number = pull > 0 ? (grown - 1 / grown) / 2 : Math3.sin(w * at);
      const turned: number = pull > 0 ? w * s : -w * s;
      const [u, slow]: readonly [number, number] = [
        at / length,
        s / (w * length),
      ];
      const add = (force: readonly number[], factor: number): number => (force[0]! /
        carry[0]!) *
        factor;
      return {
        place: [c, s / w, ratio * (1 - u + slow - c), ratio * (u - slow)],
        speed: [
          turned,
          c,
          ratio * ((c - 1) / length - turned),
          (ratio * (1 - c)) / length,
        ],
        placed: [add(aside.x, c - 1), add(aside.z, c - 1)],
        sped: [add(aside.x, turned), add(aside.z, turned)],
      };
    };
  }

  /** Integrate four unit begins and the two forces from outside, each as place and speed. */
  function run(
    at: number,
    steps: number,
  ): readonly (readonly [number, number])[] {
    const h: number = at / steps;
    const states: [number, number][] = [
      [1, 0],
      [0, 1],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    for (let step: number = 0; step < steps; ++step) {
      const values = [0, h / 2, h].map((more) => {
        const t: number = step * h + more;
        const over: number = 1 / readPolynomial(arm, t);
        const pressed: number = readPolynomial(press, t) * over;
        return {
          pull: readPolynomial(carry, t) * over,
          pushes: [
            0,
            0,
            -pressed * (1 - t / length),
            (-pressed * t) / length,
            readPolynomial(aside.x, t) * over,
            readPolynomial(aside.z, t) * over,
          ],
        };
      });
      for (const [index, [x, v]] of states.entries()) {
        const rate = (stage: number, place: number): number => values[stage]!.pull * place +
          values[stage]!.pushes[index]!;
        const a1: number = rate(0, x);
        const a2: number = rate(1, x + (h / 2) * v);
        const a3: number = rate(1, x + (h / 2) * v + ((h * h) / 4) * a1);
        const a4: number = rate(2, x + h * v + ((h * h) / 2) * a2);
        states[index] =
          [x + h * v + ((h * h) / 6) * (a1 + a2 + a3), v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4)];
      }
    }
    return states;
  }

  const size: number = Math.abs(arm[0]!) / mass;
  const units: readonly number[] = [size, size / length, size, size, 1, 1];
  let steps: number = STEPS;
  for (let last = run(length, steps); ; ) {
    const next = run(length, 2 * steps);
    steps *= 2;
    const change: number = Math.max(
      ...next.map(([place], index) => Math.abs(place - last[index]![0]) * units[index]!),
    );
    if (change <= Math.max(tolerance, PRECISION * size)) break;
    last = next;
  }
  return (at) => {
    const states = run(at, steps);
    return {
      place: states.slice(0, 4).map(([place]) => place),
      speed: states.slice(0, 4).map(([, speed]) => speed),
      placed: [states[4]![0], states[5]![0]],
      sped: [states[4]![1], states[5]![1]],
    };
  };
}

/** Steps of the first integration. */
const STEPS: number = 4;

/** Precision at which the steps are halved no further, as a part of the lever. */
const PRECISION: number = 1e-13;
