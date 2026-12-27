import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { WIND_BUILD } from "./WIND_BUILD";
import { drawBow } from "./drawBow";
import { drawFlares } from "./drawFlares";

/** The bells, the bends and the cup of a wind instrument in high detail. */
export function drawWindInstrument(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeWindInstrument.Affordance, Dimension>,
  { kind, build }: Pick<AutoMovieArchetypeWindInstrument.IParams, "kind" | "build">,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  if (kind === "flute") return [];
  if (kind === "saxophone") {
    const { neck } = { ...WIND_BUILD.saxophone, ...build?.saxophone };
    const body = quantity<Dimension>("bodyDiameter");
    return [
      ...drawFlares(model, { body: { rim: "cut", banded: true }, bell: { rim: "band", banded: true } }),
      drawBow<Dimension>({
        id: "bow",
        radius: scaled(0.25, sum(body, quantity<Dimension>("bellDiameter"))),
        tube: scaled(0.5, body),
        half: true,
      }),
      drawBow<Dimension>({
        id: "neckBend",
        radius: scaled(neck.bend, quantity<Dimension>("neckLength")),
        tube: scaled(0.5, quantity<Dimension>("neckDiameter")),
        half: false,
      }),
    ];
  }
  const { bend } = { ...WIND_BUILD.trumpet, ...build?.trumpet };
  const tube = quantity<Dimension>("tubeDiameter");
  const round = {
    radius: scaled(bend, tube),
    tube: scaled(0.5, tube),
    half: true,
    ferrules: true,
  };
  return [
    ...drawFlares(model, { bell: { rim: "bead" }, mouthpiece: { rim: "lips" } }),
    drawBow<Dimension>({ id: "tuningSlide", ...round, drain: true }),
    drawBow<Dimension>({ id: "bellBow", ...round }),
  ];
}

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;
