import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
  IAutoMovieFormationStageMarkSet,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IAutoMovieGeometryIdentityFormationSlotState } from "../../constants/IAutoMovieGeometryIdentityFormationSlotState";
import type { TellPopulation } from "../population-runtime/TellPopulation";
import { refusePopulation } from "../population-runtime/refusePopulation";
import { replacesWholeShot } from "../population-runtime/replacesWholeShot";
import type { IFormationStageMarkSlot } from "./IFormationStageMarkSlot";
import type { PopulationPointReader } from "./PopulationPointReader";
import { createPreparedLayouts } from "./createPreparedLayouts";
import { prepareDesignedPoint } from "./prepareDesignedPoint";

/**
 * Compile the marks that can be played. A set that begins too early begins where
 * the one before it ends, a set whose id is taken gets one of its own, and a mark
 * that no anonymous slot can take is left out, each of them told. Without `tell`
 * the first fault throws.
 */
export function compileFormationStageMarks(
  design: IAutoMoviePopulationPlacement &
    Pick<IAutoMoviePopulationDesign, "heroes">,
  sets: readonly IAutoMovieFormationStageMarkSet[],
  tell: TellPopulation = refusePopulation,
): IAutoMovieFormationSlotMotion[] {
  if (sets.length === 0) return [];
  const heroes: Set<number> = new Set();
  for (const hero of design.heroes ?? [])
    if (replacesWholeShot(hero)) heroes.add(hero.slot);
  const slots: Map<number, IFormationStageMarkSlot> = new Map();
  const ids: Set<string> = new Set();
  const motions: IAutoMovieFormationSlotMotion[] = [];
  // Marks are in the frame of the population, where its members rest before
  // heading and ground.
  let place: PopulationPointReader | undefined;
  let end: number = 0;
  for (const [index, set] of sets.entries()) {
    const path: string = `sets[${index}]`;
    let id: string = set.id;
    if (ids.has(id)) {
      tell({
        kind: "type",
        path: `${path}.id`,
        message: "Formation stage mark set ids must be unique.",
        value: id,
      });
      while (ids.has(id)) id = `${id}.${index}`;
    }
    ids.add(id);
    const start: number = Math.max(set.start, end);
    const interval: string =
      `Stage marks "${set.id}" must have a positive interval starting at or after ${end}s.`;
    if (set.start < end)
      tell({ kind: "temporal", path: `${path}.start`, message: interval, value: set.start });
    if (set.end <= set.start)
      tell({ kind: "temporal", path: `${path}.end`, message: interval, value: set.end });
    const playable: boolean = set.end > start;
    if (playable) end = set.end;
    if (set.marks.length === 0)
      tell({ kind: "coverage", path: `${path}.marks`, message: `Stage marks "${set.id}" must assign a slot.`, value: set.marks });
    const assigned: Set<number> = new Set();
    for (const [at, mark] of set.marks.entries()) {
      const outside: boolean = !Number.isInteger(mark.slot) || mark.slot < 0 || mark.slot >= design.count;
      if (outside || assigned.has(mark.slot) || heroes.has(mark.slot)) {
        tell({
          kind: "range",
          path: `${path}.marks[${at}].slot`,
          message: outside
            ? `Stage marks "${set.id}" slot ${mark.slot} is outside 0..${design.count - 1}.`
            : `Stage marks "${set.id}" must name anonymous slot ${mark.slot} only once.`,
          value: mark.slot,
        });
        continue;
      }
      assigned.add(mark.slot);
      if (!playable) continue;
      const previous = slots.get(mark.slot);
      place ??= prepareDesignedPoint(design, createPreparedLayouts(design), true);
      const origin: IAutoMovieVector3 | null = previous?.rest ?? place(mark.slot);
      if (origin === null) {
        tell({
          kind: "coverage",
          path: `${path}.marks[${at}].slot`,
          message: `Population "${design.id}" slot ${mark.slot} has no place in its layout.`,
          value: mark.slot,
        });
        continue;
      }
      const before: IAutoMovieFormationSlotState =
        previous?.target ?? IAutoMovieGeometryIdentityFormationSlotState;
      const to: IAutoMovieFormationSlotState = {
        present: true,
        offset: { x: mark.lateral - origin.x, y: 0, z: mark.depth - origin.z },
        facingOffsetDeg: mark.facingOffsetDeg ?? before.facingOffsetDeg,
      };
      motions.push({
        id: `${id}.slot.${mark.slot}`,
        formation: design.id,
        slots: [mark.slot],
        start,
        end: set.end,
        from: { ...before, offset: { ...before.offset } },
        to,
        easing: set.easing ?? "linear",
      });
      slots.set(mark.slot, { rest: origin, target: to });
    }
  }
  return motions;
}
