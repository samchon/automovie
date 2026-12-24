import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { IEquineTackForm } from "./IEquineTackForm";
import { measureEquineTack } from "./measureEquineTack";

/** What a saddle that a rider sits in records of its seat and its stirrups. */
export function measureEquineRiding(
  piece: "saddle" | "sideSaddle",
  saddle: AutoMovieArchetypeEquine.IRiding,
): Required<Pick<IEquineTackForm, "measures">> {
  const { seatSize, saddleMass, stirrupWidth, stirrupDrop, letOut, takeUp, swing } = saddle;
  return measureEquineTack(piece, {
    seatSize,
    stirrupWidth,
    stirrupDrop,
    saddleMass: [saddleMass, { unit: "kg", maximum: "mass", open: "both" }],
    swing: [swing, { unit: "degrees" }],
    letOut: [letOut, { open: undefined, source: "Available leather travel" }],
    takeUp: [takeUp, { maximum: `tack.${piece}.stirrupDrop`, open: "maximum" }],
  });
}
