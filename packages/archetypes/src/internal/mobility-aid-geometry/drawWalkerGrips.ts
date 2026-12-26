import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { WALKER_FRAME_BUILD } from "./WALKER_FRAME_BUILD";

type Dimension = AutoMovieArchetypeWalker.Dimension;

/** The moulded grip along each side of a walking frame, from its rear leg to its front one. */
export function drawWalkerGrips(
  { build }: AutoMovieArchetypeWalker.IParams,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const diameter = quantity<Dimension>("diameter");
  const across = scaled<Dimension>({ ...WALKER_FRAME_BUILD, ...build }.grip, diameter);
  const form = ROUND_DRESSES.contouredGrip<Dimension>({
    size: {
      x: across,
      // The front axle stands half a wheel in from the depth, and the rear leg half a tube.
      y: difference(quantity("depth"), scaled(0.5, sum(diameter, quantity("wheelDiameter")))),
      z: across,
    },
  });
  return ["leftGrip", "rightGrip"].map((part) => ({ part, form }));
}
