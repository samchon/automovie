import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeHoseLine } from "../../models/props/equipment/AutoMovieArchetypeHoseLine";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { hoseNozzleForm } from "./hoseNozzleForm";

type Dimension = AutoMovieArchetypeHoseLine.Dimension;

/** The nozzle with its waist for the hand, its valve body and its bumper round the open passage. */
export function drawHoseNozzle(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  return [
    {
      part: "nozzle",
      form: hoseNozzleForm<Dimension>({
        length: quantity("nozzle"),
        outer: scaled(0.5, quantity("nozzleDiameter")),
        bore: scaled(0.5, quantity("bore")),
        outlet: scaled(0.5, quantity("outlet")),
      }),
    },
  ];
}
