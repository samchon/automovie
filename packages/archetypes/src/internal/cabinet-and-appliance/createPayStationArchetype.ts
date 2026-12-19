import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import type { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareServiceCabinet } from "./declareServiceCabinet";
import { drawMachine } from "./drawMachine";

const BLUE: string = "#2b5797";

/**
 * The head on the body, metres: the StradaPAL's 90 mm spacer and its 475 x 226 x
 * 379 mm top.
 */
const SPACER: number = 0.09;
const HEAD = { width: 0.475, height: 0.226, depth: 0.379 } as const;

/**
 * A parking pay station with a raised control head, a front contact and a side
 * contact.
 */
export function createPayStationArchetype(
  params: AutoMovieArchetypePayStation.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePayStation.Affordance,
  AutoMovieArchetypePayStation.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawMachine("payStation", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const size = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeMachine.Dimension, number>
  >;
  const cabinet = declareServiceCabinet(size, BLUE);
  return AutoMovieArchetype.compile<
    AutoMovieArchetypePayStation.Affordance,
    AutoMovieArchetypeMachine.Dimension
  >({
    id: params.id,
    name: "pay station",
    dimensions: dimensions.value,
    parts: [
      cabinet.part,
      {
        id: "spacer",
        shape: {
          type: "box",
          width: size.width,
          height: SPACER,
          depth: size.depth,
        },
        color: BLUE,
      },
      { id: "head", shape: { type: "box", ...HEAD }, color: BLUE },
    ],
    connections: [
      cabinet.connection,
      {
        parent: { part: "cabinet", align: { y: "max" } },
        child: { part: "spacer", align: { y: "min" } },
      },
      {
        parent: { part: "spacer", align: { y: "max" } },
        child: { part: "head", align: { y: "min" } },
      },
    ],
    sites: cabinet.sites,
    physics: { mass: size.mass, material: "composite", acoustic: "metal" },
  });
}
