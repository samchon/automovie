import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeTap as Tap } from "../../../models/architecture/interior/AutoMovieArchetypeTap";
import { middled } from "../mechanism/middled";
import { sized } from "../mechanism/sized";
import { mixerTap } from "./mixerTap";

type Dimension = Exclude<Tap.Dimension, "mass">;

/** Declare a mixer tap on its counter, whose lever turns from cold at 0 to hot. */
export function declareTapPart(params: Tap.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = Tap.REFERENCE.mass, stream, drawings, ...stated } = params;
  const size = sized<Dimension>(
    { ...middled<Tap.Dimension>(Tap.BANDS), ...Tap.REFERENCE },
    stated,
  );
  return mixerTap(size, {
    turn: "lever",
    grip: "leverGrip",
    range: [0, size.turn],
    material: "brass",
    mass,
    stream,
    drawings,
  });
}
