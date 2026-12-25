import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_SEGMENTS } from "./ARMOUR_SEGMENTS";

type Measure = Extract<
  AutoMovieArchetypeArmour.Dimension,
  keyof IAutoMovieBodyMeasure
>;

/** The wearer's measures that a fitted piece of a form reads. */
export function armourMeasures(
  form: AutoMovieArchetypeArmour.IForm,
): readonly Measure[] {
  switch (form.shell) {
    case "dome":
    case "brimmed":
      return ["headRadius"];
    case "trunk":
      return form.wall === "mail"
        ? ["chestBreadth", "chestDepth"]
        : ["chestBreadth", "chestDepth", "shoulderHeight", "waistHeight"];
    case "limb": {
      const { radius, length } = ARMOUR_SEGMENTS[form.segment];
      return [radius, length];
    }
  }
}
