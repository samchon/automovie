import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The parts of a kind whose sizes come from several dimensions. */
export function drawMicrophone(
  kind: AutoMovieArchetypeMicrophone.Kind,
): readonly Drawing[] {
  if (kind === "handheld") return [{ part: "handle", form: HANDLE }];
  if (kind === "lavalier") return [{ part: "jawFront", form: JAW }];
  if (kind === "deskStand") {
    // A cast body: a plinth line over the rubber, straight flanks and a rounded top edge.
    const foot = scaled<Dimension>(0.5, quantity("baseDiameter"));
    const top = scaled<Dimension>(0.5, quantity("topDiameter"));
    const low = quantity<Dimension>("rubberThickness");
    const rise = difference<Dimension>(quantity("baseHeight"), low);
    const point = (toTop: number, share: number, high: number) => ({
      x: scaled(share, sum(scaled(1 - toTop, foot), scaled(toTop, top))),
      y: sum(low, scaled(high, rise)),
    });
    return [
      {
        part: "base",
        form: Sketch.revolve<Dimension>([
          point(0, 0.985, 0),
          point(0, 1, 0.06),
          point(0.1, 1, 0.12),
          point(0.12, 0.985, 0.16),
          point(0.7, 0.985, 0.74),
          point(0.9, 0.975, 0.9),
          point(1, 0.94, 1),
        ]),
      },
    ];
  }
  return [];
}
type Dimension = AutoMovieArchetypeMicrophone.Dimension;

type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;

/** A straight handle with a groove over its plug and one under its collar, and a switch on its side. */
const HANDLE = piecedForm(
  {
    dress: turnedForm([
      [0.9, 0],
      [1, 0, 0.1],
      [1, 0.05],
      [0.95, 0.055],
      [0.95, 0.065],
      [1, 0.07],
      [1, 0.94],
      [0.94, 0.945],
      [0.94, 0.96],
      [1, 0.965],
      [1, 1],
    ]),
    size: [1, 1, 1],
  },
  { dress: easedForm(0.2), size: [0.16, 0.13, 0.3], at: [0.42, 0.1, 0] },
  { dress: easedForm(0.25), size: [0.16, 0.05, 0.18], at: [0.46, 0.12, 0] },
);

/** The front jaw of a clip with rounded corners. */
const JAW = plateForm("x", [
  [-0.7, -1],
  [0.7, -1],
  [0.92, -0.94],
  [1, -0.78],
  [1, 0.6],
  [0.9, 0.85],
  [0.6, 1],
  [-0.6, 1],
  [-0.9, 0.85],
  [-1, 0.6],
  [-1, -0.78],
  [-0.92, -0.94],
]);
