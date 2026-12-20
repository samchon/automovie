import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import type { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";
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
  params: AutoMovieArchetypePayStation.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePayStation.Affordance,
  AutoMovieArchetypeMachine.Dimension
> {
  const cabinet = declareServiceCabinet(BLUE);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "payStation",
    name: "pay station",
    draw: drawMachine("payStation", params, seed),
    parts: [
      cabinet.part,
      {
        id: "spacer",
        shape: {
          type: "box",
          width: { dimension: "width" },
          height: SPACER,
          depth: { dimension: "depth" },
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
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
