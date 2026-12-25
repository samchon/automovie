import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";

/** Authored colors of a yoke and a pack frame, which their author may replace. */
export const QUADRUPED_EQUIPMENT_COLORS: Readonly<
  Record<AutoMovieArchetypeQuadrupedEquipment.Colored, string>
> = {
  frame: "#70543b",
  hook: "#575851",
};
