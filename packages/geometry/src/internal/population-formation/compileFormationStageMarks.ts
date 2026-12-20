import type {
  IAutoMovieFormationDesign,
  IAutoMovieFormationPlacement,
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
  IAutoMovieFormationStageMarkSet,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IAutoMovieGeometryIdentityFormationSlotState } from "../../constants/IAutoMovieGeometryIdentityFormationSlotState";
import type { IFormationStageMarkSlot } from "./IFormationStageMarkSlot";
import { prepareFormationSlotPosition } from "./prepareFormationSlotPosition";

export function compileFormationStageMarks(
  design: IAutoMovieFormationDesign,
  sets: readonly IAutoMovieFormationStageMarkSet[],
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
  for (const set of sets) {
    if (ids.has(set.id))
      throw new RangeError("Formation stage mark set ids must be unique.");
    ids.add(set.id);
    const duration: number = set.end - set.start;
    if (set.start < end || duration <= 0)
      throw new RangeError(
        `Stage marks "${set.id}" must have a positive interval starting at or after ${end}s.`,
      );
    end = set.end;
    if (set.marks.length === 0)
      throw new RangeError(`Stage marks "${set.id}" must assign a slot.`);

    const assigned: Set<number> = new Set();
    for (const mark of set.marks) {
      if (assigned.has(mark.slot) || heroes.has(mark.slot))
        throw new RangeError(
          `Stage marks "${set.id}" must name anonymous slot ${mark.slot} only once.`,
        );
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
        id: `${set.id}.slot.${mark.slot}`,
        formation: design.id,
        slots: [mark.slot],
        start: set.start,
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
