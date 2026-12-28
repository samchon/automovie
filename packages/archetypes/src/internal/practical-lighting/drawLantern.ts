import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { quantity } from "../authored-measures/quantity";
import { LANTERN_CAP } from "./LANTERN_CAP";
import { blownGlobe } from "./blownGlobe";

type Dimension = AutoMovieArchetypeLantern.Dimension;

/** The blown globe of a lantern and the cap that rises with it. */
export function drawLantern(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  return [
    {
      part: "globe",
      form: blownGlobe<Dimension>({
        shade: quantity("shade"),
        crown: quantity("crown"),
        height: quantity("height"),
        wall: quantity("wall"),
      }),
    },
    { part: "cap", form: LANTERN_CAP },
  ];
}
