import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { limbFindings } from "../human-action/limbFindings";
import { attitudeTrace } from "./attitudeTrace";
import { BodyRow } from "./BodyRow";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyFreedom } from "./IBodyFreedom";
import type { IBodyScrew } from "./IBodyScrew";
import type { IBodySource } from "./IBodySource";
import { nearestTurns } from "./nearestTurns";

/**
 * Prepare what the holds of a performance leave free as one block of variables.
 *
 * Zero is the reference and one is half of a motion's range, as for a joint. All
 * instants of a hold read the same variables, so a hand turns where it takes
 * hold and does not slip afterwards.
 *
 * @param demands What the instants ask. Every hold begins at one of them.
 * @param eased The attitude that a limb's end has at one of them with its joints unturned.
 */
export function prepareBodyFreedoms(demands: readonly IBodyDemand[], eased: (demand: number, limb: AutoMovieHumanLimb) => Rotation) {
  const slots = new Map<string, number>();
  const motions: { readonly id: string; readonly motion: IBodyFreedom.IMotion }[] = [];
  for (const { holds } of demands) for (const { terms } of holds) for (const free of [...terms.free, ...terms.on?.grip ?? []])
    if (!slots.has(free.id)) {
      slots.set(free.id, motions.length);
      for (const motion of free.motions) motions.push({ id: free.id, motion });
    }
  const count: number = motions.length;
  const units: Float64Array = Float64Array.from(motions, ({ motion: { least, most } }) => (most - least) / 2);
  const values: Float64Array = new Float64Array(count);

  /**
   * Turn each hold whose limb misses the reference to where that limb's end is
   * nearest to its unturned attitude, over all instants that keep the hold.
   *
   * The limits of a wrist or an ankle leave a solve that starts half a turn away
   * no way that improves, so it starts on the right side.
   */
  function start(): void {
    for (const [id, first] of slots) {
      const kept = demands.flatMap(({ holds }, i) => holds.flatMap(({ limb, goal, attitude, terms: { free } }) =>
        limb && goal && attitude && free.some((item) => item.id === id && item.share === 1)
          ? [{ i, limb, goal, wanted: { position: V.create(0, 0, 0), rotation: attitude }, free }] : []));
      if (!kept.some(({ goal }) => limbFindings(goal).length)) continue;
      const best: readonly Rotation[] = kept.map(({ i, limb }) => eased(i, limb));
      const set = (chosen: readonly number[]): void => {
        for (const [k, value] of chosen.entries()) values[first + k] = value / units[first + k]!;
      };
      set(nearestTurns(motions.flatMap((item) => item.id === id ? [item.motion] : []), (chosen) => {
        set(chosen);
        return kept.reduce((sum, { wanted, free }, k) => sum + attitudeTrace(place(wanted, free).frame.rotation, best[k]!), 0);
      }));
    }
  }
  /** Take the values of a solve over for every hold read after it. */
  function take(point: Float64Array, at: number): void {
    for (let i: number = 0; i < count; ++i) values[i] = point[at + i]!;
  }
  /** The frame that a hold asks for at the values taken last, and how each variable moves it. */
  function place(wanted: Frame, free: readonly IBodyFreedom[]): { readonly frame: Frame; readonly screws: readonly IBodyScrew[] } {
    let position: Vector = wanted.position, rotation: Rotation = wanted.rotation;
    const moves = free.flatMap(({ id, share, motions }) => motions.map(({ type, axis, point }, i) => {
      const variable: number = slots.get(id)! + i;
      const unit: number = units[variable]! * share * (type === "turn" ? Q.DEG2RAD : 1);
      const along: Vector = Q.rotateVector(rotation, axis);
      const about: Vector = V.add(position, Q.rotateVector(rotation, point));
      if (type === "slide") position = V.addScaled(position, along, values[variable]! * unit);
      else {
        const turn: Rotation = Q.fromAxisAngleVector(V.scale(along, values[variable]! * unit));
        position = V.add(about, Q.rotateVector(turn, V.subtract(position, about)));
        rotation = Q.multiply(turn, rotation);
      }
      return { variable, type, unit, along, about };
    }));
    // Later motions are given in the frame that an earlier one moves, so each carries the final frame along.
    const screws: IBodyScrew[] =moves.map(({ variable, type, unit, along, about }) => ({ variable,
      turn: type === "turn" ? V.scale(along, unit) : { x: 0, y: 0, z: 0 },
      travel: V.scale(type === "turn" ? V.cross(along, V.subtract(position, about)) : along, unit) }));
    return { frame: { position, rotation }, screws };
  }
  /** How a hold was turned from its own frame, seen in that frame, null for one that this solve does not know. */
  function turned(freedom: IBodyFreedom): Frame | null {
    return slots.has(freedom.id)
      ? place({ position: V.create(0, 0, 0), rotation: Q.identity() }, [{ ...freedom, share: 1 }]).frame : null;
  }
  /** The rows that keep every motion within its range, over the block that begins at a variable. */
  function rows(at: number) {
    const bounds: Float64Array = new Float64Array(2 * count);
    const slopes: Float64Array = new Float64Array(2 * count * count);
    const scales: number[] = motions.map(({ motion: { type } }) => type === "turn" ? BodyRow.degree : BodyRow.metre);
    for (let i: number = 0; i < count; ++i) {
      slopes[i * count + i] = units[i]! * scales[i]!;
      slopes[(count + i) * count + i] = -units[i]! * scales[i]!;
    }
    return {
      group: { kinds: new Uint8Array(2 * count).fill(Solve.ConstrainedRow.atMost), values: bounds, slopes },
      name: (row: number): string => motions[row % count]!.id,
      unit: (row: number): IBodySource.IUnit => ({ amount: 1 / scales[row % count]!,
        unit: motions[row % count]!.motion.type === "turn" ? "deg" : "m" }),
      read(point: Float64Array): void {
        take(point, at);
        for (const [i, { motion: { least, most } }] of motions.entries()) {
          bounds[i] = scales[i]! * (values[i]! * units[i]! - most);
          bounds[count + i] = scales[i]! * (least - values[i]! * units[i]!);
        }
      },
      slope(): void {},
    };
  }
  return { count, values, start, place, rows, take, turned };
}
