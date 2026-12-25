import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { ITackForm } from "./ITackForm";
import { measureTack } from "./measureTack";

/** What a saddle that a rider sits in records of its seat and its stirrups. */
export function measureTackRiding(
  piece: "saddle" | "sideSaddle",
  saddle: AutoMovieArchetypeEquid.IRiding,
): Required<Pick<ITackForm, "measures">> {
  const { seatSize, saddleMass, stirrupWidth, stirrupDrop, letOut, takeUp, swing } = saddle;
  return measureTack(piece, {
    seatSize,
    stirrupWidth,
    stirrupDrop,
    saddleMass: [saddleMass, { unit: "kg", maximum: "mass", open: "both" }],
    swing: [swing, { unit: "degrees" }],
    letOut: [letOut, { open: undefined, source: "Available leather travel" }],
    takeUp: [takeUp, { maximum: `tack.${piece}.stirrupDrop`, open: "maximum" }],
  });
}
