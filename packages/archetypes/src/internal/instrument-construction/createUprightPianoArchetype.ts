import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { declareUprightPiano } from "../keyboard-mechanisms/declareUprightPiano";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import type { InstrumentDimension } from "./InstrumentDimension";

/** An upright piano with articulating keys, fallboard, lid and pedals. */
export function createUprightPianoArchetype(
  { detail, ...params }: AutoMovieArchetypeUprightPiano.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUprightPiano.Affordance,
  InstrumentDimension
> {
  const model = declareUprightPiano(params, {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: params,
    choices: { kind: { value: "uprightPiano", options: INSTRUMENT_OPTIONS } },
  });
  model.parts = model.parts.map((part) => ({ roughness: 0.8, ...part }));
  if (detail !== "high") return model;
  // Run the moulding along the keyboard. Keep the square hinge edge and
  // return the rounded free edge to the underside of the lid.
  const drawings = model.parts.flatMap(({ id, shape }) => {
    if (shape.type !== "box" || (id !== "top-lid" && id !== "fallboard")) return [];
    const upright: boolean = id === "fallboard";
    const reach = upright ? shape.height : shape.depth;
    const thick = upright ? shape.depth : shape.height;
    const profile = [
      [-0.5, -0.5], [0.5, -0.5], [0.5, 0.47],
      [0.35, 0.49], [0, 0.5], [-0.35, 0.49], [-0.5, 0.47],
    ] as const;
    const section = (end: number) => Sketch.section<InstrumentDimension>(
      scaled(end, shape.width),
      profile.map(([face, along], i) => ({
        point: [scaled(face, thick), scaled(along, reach)],
        corner: i < 3 || i === profile.length - 1,
      })),
    );
    return [{
      part: id,
      form: Sketch.loft([section(-0.5), section(0.5)], {
        type: "straight",
        origin: { x: 0, y: 0, z: 0 },
        u: upright ? { x: 0, y: 0, z: 1 } : { x: 0, y: -1, z: 0 },
        v: upright ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 },
      }),
    }];
  });
  return Detail.apply(model, { detail, drawings });
}
