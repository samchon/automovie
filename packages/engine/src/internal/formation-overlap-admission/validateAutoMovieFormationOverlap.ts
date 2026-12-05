import {
  IAutoMovieDiagnostic,
  IAutoMovieFormationDesign,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotMotion,
  IAutoMovieModel,
  type IAutoMovieFormationGrounding,
  type IAutoMovieFormationSlotPlacement,
  type IAutoMovieModelColumn,
  type IAutoMovieShotContract,
  type IAutoMovieValidateFormationOverlap,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import type { IFormationOverlap } from "./IFormationOverlap";
import type { IFormationOverlapPlacement } from "./IFormationOverlapPlacement";
import type { IFormationOverlapUnit } from "./IFormationOverlapUnit";
import { engineDiagnostic } from "../motion-validation/engineDiagnostic";
import { formationOverlapClearance } from "./formationOverlapClearance";
import { formationOverlapMembers } from "./formationOverlapMembers";
import { formationOverlapSampleTimes } from "./formationOverlapSampleTimes";
import { modelColumns } from "../validation-shared/modelColumns";

/**
 * Place sampled members in a spatial grid and compare both same-unit and
 * cross-unit distances against height-overlapping runtime columns across
 * every LOD pair.
 */
export function validateAutoMovieFormationOverlap(
  contract: Pick<IAutoMovieShotContract, "id">,
  value: IAutoMovieValidateFormationOverlap.IValue,
): IAutoMovieDiagnostic[] {
  const runtimes: Map<string, IAutoMovieModel> = new Map(
    value.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
      model.id,
      model,
    ]),
  );
  const columnsByRuntime: Map<string, IAutoMovieModelColumn[]> = new Map();
  function columnsFor(id: string): IAutoMovieModelColumn[] {
    const remembered: IAutoMovieModelColumn[] | undefined =
      columnsByRuntime.get(id);
    if (remembered !== undefined) return remembered;
    const runtime: IAutoMovieModel | undefined = runtimes.get(id);
    if (runtime === undefined) return [];
    const columns: IAutoMovieModelColumn[] = modelColumns(runtime);
    columnsByRuntime.set(id, columns);
    return columns;
  }
  const cues: readonly IAutoMovieFormationMotion[] = value.formationMotions ?? [];
  const slotCues: readonly IAutoMovieFormationSlotMotion[] = value.formationSlotMotions ?? [];
  const units: IFormationOverlapUnit[] = value.formations.flatMap(
    (
      formation: Pick<
        IAutoMovieFormationDesign,
        "id" | "count" | "layout" | "anchor" | "facingDeg" | "seed"
      > &
        IAutoMovieFormationGrounding & {
          lod: ReadonlyArray<{ runtimeModel: string }>;
        },
      index: number,
    ): IFormationOverlapUnit[] => {
      const tiers: IAutoMovieModelColumn[][] = formation.lod.map(
        (tier: { runtimeModel: string }): IAutoMovieModelColumn[] =>
          columnsFor(tier.runtimeModel),
      );
      // A unit with a tier this shot does not carry, or one whose geometry fills
      // no column at all, has no size this gate can prove. Measuring it against
      // a stand-in number is how a gate starts refusing productions that were
      // correct, so it is left alone instead.
      if (tiers.length === 0 ||
        tiers.some(
          (columns: IAutoMovieModelColumn[]): boolean => columns.length === 0,
        )
      ) return [];
      const motion = AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(cues, formation.id);
      const slots = motion.prepareSlots(formation);
      return [{
        index,
        formation,
        members: formationOverlapMembers(formation.count, slots.rest),
        motion,
        slots,
        tiers,
      }];
    },
  );
  if (units.length === 0) return [];
  const prepared = units.map((unit) => ({
    unit,
    place: AutoMovieEnginePopulationFormation.preparePlaceFormationSlot(
      unit.formation.anchor,
      unit.formation.facingDeg,
    ),
    members: unit.members.map((member) => ({
      ...member,
      positionAt: unit.slots.prepareMember(member.slot, member.point),
      motion: AutoMovieEnginePopulationFormation.prepareSampleFormationSlotMotion(
        slotCues,
        unit.formation.id,
        member.slot,
      ),
    })),
  }));
  // One cell wide enough that no pair inside its own clearance can fall outside
  // the ring of cells around either of them. A height difference narrows a
  // clearance and never widens it, so twice the widest column in the shot bounds
  // every clearance there is.
  const cell: number =
    2 *
    Math.max(
      ...units.flatMap((unit: IFormationOverlapUnit): number[] =>
        unit.tiers.flatMap(
          (columns: readonly IAutoMovieModelColumn[]): number[] =>
            columns.map(
              (column: IAutoMovieModelColumn): number => column.radius,
            ),
        ),
      ),
    );
  const found: Map<string, IFormationOverlap> = new Map<
    string,
    {
      time: number;
      left: IFormationOverlapPlacement;
      right: IFormationOverlapPlacement;
      apart: number;
      clearance: number;
    }
  >();
  for (const time of formationOverlapSampleTimes(cues, slotCues)) {
    const grid: Map<string, IFormationOverlapPlacement[]> = new Map<
      string,
      IFormationOverlapPlacement[]
    >();
    for (const { unit, members, place } of prepared) {
      const { motion, arrangement } = unit.motion.sample(time);
      const placeMember = place(motion);
      for (const member of members) {
        // Where the design puts this member NOW: a re-forming unit is moving
        // its own arrangement, so the cached point is where the member stood
        // before the cue began. Members crossing each other mid-re-form is
        // exactly the collision this gate exists to catch.
        const placed: IAutoMovieFormationSlotPlacement = placeMember({
          position: member.positionAt(arrangement),
          facingDeg: unit.formation.facingDeg,
          member: member.motion(time),
        });
        if (placed.present === false) continue;
        const here: IFormationOverlapPlacement = {
          unit,
          slot: member.slot,
          point: placed.position,
        };
        const column: number = Math.floor(placed.position.x / cell);
        const row: number = Math.floor(placed.position.z / cell);
        for (let across: number = -1; across <= 1; ++across)
          for (let along: number = -1; along <= 1; ++along)
            for (const other of grid.get(`${column + across}:${row + along}`) ??
              []) {
              // Ordered by the unit each stands in, and every member already in
              // the grid was placed by a unit no later than this one, so one
              // reading of a pair of units is the whole of what it reports.
              const pair: string = `${other.unit.index}:${unit.index}`;
              if (found.has(pair)) continue;
              const clearance: number = formationOverlapClearance(
                other.unit,
                unit,
                here.point.y - other.point.y,
              );
              const apart: number = Math.hypot(
                here.point.x - other.point.x,
                here.point.z - other.point.z,
              );
              if (apart >= clearance) continue;
              found.set(pair, {
                time,
                left: other,
                right: here,
                apart,
                clearance,
              });
            }
        const key: string = `${column}:${row}`;
        const neighbours: IFormationOverlapPlacement[] | undefined =
          grid.get(key);
        if (neighbours === undefined) grid.set(key, [here]);
        else neighbours.push(here);
      }
    }
  }
  return [...found.values()].map(
    (overlap: {
      time: number;
      left: IFormationOverlapPlacement;
      right: IFormationOverlapPlacement;
      apart: number;
      clearance: number;
    }): IAutoMovieDiagnostic =>
      engineDiagnostic(
        contract.id,
        `formation:${overlap.left.unit.formation.id}`,
        // Reported to the millimetre and the millisecond, the same as every other
        // reading a shot's author reads to find a place on a field. Only the
        // reading is rounded; the comparison above is not.
        `must not stand a member where another body already is, but at ${AutoMovieEngineMath.roundToThousandths(
          overlap.time,
        )}s ${
          overlap.left.unit === overlap.right.unit
            ? `its slots ${overlap.left.slot} and ${overlap.right.slot}`
            : `its slot ${overlap.left.slot} and slot ${overlap.right.slot} of "${overlap.right.unit.formation.id}"`
        } stand ${AutoMovieEngineMath.roundToThousandths(overlap.apart)}m apart at (${AutoMovieEngineMath.roundToThousandths(
          (overlap.left.point.x + overlap.right.point.x) / 2,
        )}, ${AutoMovieEngineMath.roundToThousandths(
          (overlap.left.point.z + overlap.right.point.z) / 2,
        )}), inside the ${AutoMovieEngineMath.roundToThousandths(overlap.clearance)}m their bodies fill`,
      ),
  );
}
