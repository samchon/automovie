import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { drawBow } from "../wind-instrument/drawBow";
import { drawFlares } from "../wind-instrument/drawFlares";
import { BUGLE_BUILD } from "./BUGLE_BUILD";
import type { InstrumentDimension } from "./InstrumentDimension";

/** The bell, the mouthpiece and the two bends of a bugle in high detail. */
export function drawBugle(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeBugle.Affordance, InstrumentDimension>,
  { tube, build }: Pick<AutoMovieArchetypeBugle.IParams, "tube" | "build">,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, InstrumentDimension>[] {
  const { fold = BUGLE_BUILD.fold } = build ?? {};
  const bow = (id: string, share: number) => drawBow<InstrumentDimension>({
    id,
    radius: scaled(share / 2, quantity<InstrumentDimension>("bell")),
    tube: tube / 2,
    half: true,
    ferrules: true,
  });
  return [
    ...drawFlares(model, { bell: { rim: "bead" }, mouthpiece: { rim: "lips" } }),
    bow("bend-front", 1 - fold),
    bow("bend-back", fold),
  ];
}
