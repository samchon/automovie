import type {
  IAutoMovieFormationDesign,
  IAutoMovieFormationPlacement,
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
  IAutoMovieFormationStageMarkSet,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IAutoMovieGeometryIdentityFormationSlotState } from "../../constants/IAutoMovieGeometryIdentityFormationSlotState";
import type { TellPopulation } from "../population-runtime/TellPopulation";
import { refusePopulation } from "../population-runtime/refusePopulation";
import type { IFormationStageMarkSlot } from "./IFormationStageMarkSlot";
import { prepareFormationSlotPosition } from "./prepareFormationSlotPosition";

/**
 * Compile the marks that can be played. A set that begins too early begins where
 * the one before it ends, a set whose id is taken gets one of its own, and a mark
 * that no anonymous slot can take is left out, each of them told. Without `tell`
 * the first fault throws.
 */
export function compileFormationStageMarks(
  design: IAutoMovieFormationDesign,
  sets: readonly IAutoMovieFormationStageMarkSet[],
  tell: TellPopulation = refusePopulation,
): IAutoMovieFormationSlotMotion[] {
  const local: IAutoMovieFormationPlacement = {
    id: design.id,
    count: design.count,
    layout: design.layout,
    blocks: design.blocks,
    seed: design.seed,
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
  };
  const heroes: Set<number> = new Set(
    design.heroOverrides.map((hero) => hero.slot),
  );
  const slots: Map<number, IFormationStageMarkSlot> = new Map();
  const ids: Set<string> = new Set();
  const motions: IAutoMovieFormationSlotMotion[] = [];
  const place = prepareFormationSlotPosition(local);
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
    if (set.start < end || set.end <= set.start)
      tell({
        kind: "temporal",
        path: `${path}.${set.start < end ? "start" : "end"}`,
        message: `Stage marks "${set.id}" must have a positive interval starting at or after ${end}s.`,
        value: set.start < end ? set.start : set.end,
      });
    if (set.end <= start) continue;
    end = set.end;
    if (set.marks.length === 0)
      tell({ kind: "coverage", path: `${path}.marks`, message: `Stage marks "${set.id}" must assign a slot.`, value: set.marks });
    const assigned: Set<number> = new Set();
    for (const [at, mark] of set.marks.entries()) {
      const outside: boolean = mark.slot < 0 || mark.slot >= design.count;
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
      const previous = slots.get(mark.slot);
      const origin: IAutoMovieVector3 =
        previous?.rest ?? place(mark.slot);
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
