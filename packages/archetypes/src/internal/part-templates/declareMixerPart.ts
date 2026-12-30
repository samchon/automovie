import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMixer } from "../../models/architecture/interior/AutoMovieArchetypeMixer";
import { mixerTap } from "./interior/mixerTap";
import { times } from "./mechanism/times";

/**
 * Declare a deck-mounted mixer with an empty turning frame that carries the lift of its lever,
 * while the spout and its `mouth` stay fixed on the body.
 */
export function declareMixerPart(
  params: AutoMovieArchetypeMixer.IParams = {},
): IAutoMoviePartAssembly {
  const { leverTurn = 45, material = "brass", mass = 1.5, stream, bodyDrawing } = params;
  const cold: boolean = params.leverOrigin === "cold";
  return mixerTap(
    {
      height: params.bodyHeight ?? 0.16,
      diameter: params.bodyDiameter ?? 0.048,
      outlet: params.outletHeight ?? 0.11,
      reach: params.spoutReach ?? 0.14,
      spoutDiameter: params.spoutDiameter ?? 0.024,
      leverWidth: params.leverWidth ?? 0.036,
      leverHeight: params.leverHeight ?? 0.016,
      leverDepth: params.leverDepth ?? 0.11,
      lift: params.leverLift ?? 30,
    },
    {
      turn: cold ? "lever" : "tap",
      grip: cold ? "leverGrip" : "grip",
      range: [cold ? 0 : times(-1, leverTurn), leverTurn],
      material,
      mass,
      stream,
      drawings: bodyDrawing === undefined ? params.drawings : { ...params.drawings, "body-body": bodyDrawing },
    },
  );
}
