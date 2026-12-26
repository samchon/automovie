import { HUMAN_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMAN_SURFACE_REGION_TABLE";
import type { IHumanFigureParts } from "./IHumanFigureParts";

/** The parts of the human figure that a drawing presses, turns and marks. */
export const HUMAN_FIGURE_PARTS: IHumanFigureParts = {
  pressed: "chest",
  head: "head",
  eyes: { left: "leftEye", right: "rightEye" },
  sites: {
    nose: HUMAN_SURFACE_REGION_TABLE.nose!.direction,
    mouth: HUMAN_SURFACE_REGION_TABLE.mouth!.direction,
  },
};
