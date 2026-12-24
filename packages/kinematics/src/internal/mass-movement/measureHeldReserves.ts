import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IHeldForces } from "./IHeldForces";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelContact } from "./ILevelContact";
import type { IMassReserves } from "./IMassReserves";
import { measureMassSupport } from "./measureMassSupport";
import { readHeldForces } from "./readHeldForces";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Measure how far the load of a group stays from the borders of its contacts, at both ends of
 * each piece.
 *
 * What the holds bear is taken away first. The solve has shown that the contacts can give
 * the load within its precision, so a load at the border is short by no more than that, even
 * where the rounding of the region says that nothing bears it. Where holds alone bear, or
 * nothing at all, the reserve is infinite. A support whose search does not end is told and
 * left out.
 *
 * @param near Distance at which the load is at a border, metres.
 * @param reach Metres by which the contacts would have to reach farther, 0 where they bear.
 */
export function measureHeldReserves(
  model: IHeldModel,
  number: number,
  values: readonly number[],
  near: number,
  reach: number,
): IMassReserves & { readonly findings: readonly StagedFinding[] } {
  const { level: { phases, gravity }, pieces, force: unit }: IHeldModel.IGroup = model.groups[number]!;
  const reserves: Float64Array = new Float64Array(phases[phases.length - 1]!.index + 1).fill(
    Infinity,
  );
  const held: Set<number> = new Set();
  const findings: StagedFinding[] = [];
  for (const [index, piece] of pieces.entries()) {
    if (!piece.bears || piece.rest) continue;
    const read: (at: number) => IHeldForces = readHeldForces(
      model,
      number,
      index,
      values,
    );
    for (const end of [0, 1] as const) {
      const side: IHeldPiece.ISide = piece.sides[end];
      if (side.free || !side.contacts.length) continue;
      const { force, moment, about, centre, contacts }: IHeldForces = read(
        end * (piece.end - piece.begin),
      );
      if (V.length(force) <= PRECISION * unit) continue;
      const bearing: readonly ILevelContact[] = side.contacts.map(
        (contact) => contacts[contact]!,
      );
      const support: IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> = measureMassSupport(
        {
          mass: 0,
          gravity: { x: 0, y: -gravity, z: 0 },
          centre,
          acceleration: NONE,
          moment: NONE,
          force: V.scale(force, -1),
          turning: V.add(moment, V.cross(V.subtract(about, centre), force)),
          contacts: bearing,
          tolerance: near,
          loads: false,
        },
      );
      if (!support.success) {
        findings.push(...support.errors);
        continue;
      }
      const reserve: number = Math.max(support.value.reserve, -near - reach);
      const phase: number = phases[piece.phase]!.index;
      reserves[phase] = Math.min(reserves[phase]!, reserve);
      if (reserve <= near)
        for (const relation of support.value.binding) held.add(relation);
    }
  }
  return { reserves, held: Int32Array.from(held), findings };
}

/** Precision of a force that comes from a solved movement, as a part of its unit. */
const PRECISION: number = 1e-7;
