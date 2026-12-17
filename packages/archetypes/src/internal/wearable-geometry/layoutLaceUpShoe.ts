import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLaceUpShoe as Shoe } from "../../props/equipment/AutoMovieArchetypeLaceUpShoe";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import type { ILaceUpShoeLayout } from "./ILaceUpShoeLayout";

/** Scale the sole in X and Z while the eyelet stock keeps its height and wire radius. */
export function layoutLaceUpShoe(
  params: Shoe.IParams,
  seed?: number,
): AutoMovieArchetype.IAdmission<ILaceUpShoeLayout> {
  const errors: IAutoMovieArchetypeError[] = [];
  const draw = new AutoMovieArchetypeDrawSession<Shoe.Dimension>(
    "laceUpShoe",
    { width: "m", length: "m" },
    seed,
    params,
    errors,
  );
  const { length, width } = draw.dimensions({
    length: AutoMovieArchetypeBand.metres(
      0.27,
      0.31,
      "Coarse stage shoe footprint",
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.104,
      0.126,
      "Coarse stage shoe footprint",
      true,
    ),
  });
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const xScale: number = width / 0.115;
  const zScale: number = length / 0.29;
  const y: number = 0.070;
  const metal: number = 0.001;
  const x: number = 0.025 * xScale;
  const z: number = -0.024 * zScale;
  return {
    success: true,
    value: {
      draw,
      xScale,
      zScale,
      y,
      metal,
      eyelets: {
        laceLeft: AutoMovieCoreVector3.create(x, y + metal, z),
        laceRight: AutoMovieCoreVector3.create(-x, y + metal, z),
      },
    },
  };
}
