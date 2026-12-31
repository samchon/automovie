import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeDie } from "../../models/props/equipment/AutoMovieArchetypeDie";
import { quantity } from "../authored-measures/quantity";

/** A tumbled cube, round by its edge all about its flat faces. */
export function drawDie(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const side = quantity<Dimension>("side");
  return [
    {
      part: "cube",
      form: AutoMovieArchetypeSketch.padded<Dimension>({
        width: side,
        height: side,
        depth: side,
        round: quantity("edge"),
      }),
    },
  ];
}

type Dimension = AutoMovieArchetypeDie.Dimension;
