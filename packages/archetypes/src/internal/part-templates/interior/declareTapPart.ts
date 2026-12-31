import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeMixer } from "../../../models/architecture/interior/AutoMovieArchetypeMixer";
import { AutoMovieArchetypeTap } from "../../../models/architecture/interior/AutoMovieArchetypeTap";
import { middled } from "../mechanism/middled";
import { sized } from "../mechanism/sized";

type Dimension = Exclude<AutoMovieArchetypeTap.Dimension, "mass">;

/** Declare a mixer tap on its counter, whose lever turns from cold at 0 to hot. */
export function declareTapPart(params: AutoMovieArchetypeTap.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = AutoMovieArchetypeTap.REFERENCE.mass, stream, drawings, ...stated } = params;
  const size = sized<Dimension>(
    { ...middled<AutoMovieArchetypeTap.Dimension>(AutoMovieArchetypeTap.BANDS), ...AutoMovieArchetypeTap.REFERENCE },
    stated,
  );
  return AutoMovieArchetypeMixer.compose({
    bodyHeight: size.height,
    bodyDiameter: size.diameter,
    spoutDiameter: size.spoutDiameter,
    spoutReach: size.reach,
    outletHeight: size.outlet,
    leverWidth: size.leverWidth,
    leverHeight: size.leverHeight,
    leverDepth: size.leverDepth,
    leverOrigin: "cold",
    leverTurn: size.turn,
    leverLift: size.lift,
    material: "brass",
    mass,
    stream,
    drawings,
  });
}
