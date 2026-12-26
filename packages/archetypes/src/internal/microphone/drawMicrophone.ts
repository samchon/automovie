import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { turnedForm } from "../detail-forms/turnedForm";

type Dimension = AutoMovieArchetypeMicrophone.Dimension;
type Drawing = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>;

/** The parts of a kind whose sizes come from several dimensions. */
export function drawMicrophone(kind: AutoMovieArchetypeMicrophone.Kind): readonly Drawing[] {
  if (kind === "handheld") {
    const tail = quantity<Dimension>("tail");
    return [{
      part: "handle",
      form: HANDLE({
        size: { x: tail, y: difference(quantity<Dimension>("length"), quantity<Dimension>("head")), z: tail },
      }),
    }];
  }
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
    return [{
      part: "base",
      form: Sketch.revolve<Dimension>([
        point(0, 0.985, 0), point(0, 1, 0.06), point(0.1, 1, 0.12), point(0.12, 0.985, 0.16),
        point(0.7, 0.985, 0.74), point(0.9, 0.975, 0.9), point(1, 0.94, 1),
      ]),
    }];
  }
  if (kind === "lavalier") {
    const thick = quantity<Dimension>("clipThickness");
    const jaw = JAW<Dimension>({ size: { x: thick, y: quantity("clipHeight"), z: quantity("clipWidth") } });
    return [{
      part: "jawFront",
      form: Sketch.group<Dimension>([{ form: jaw as IDetailForm.Body<Dimension>["form"], offset: { x: scaled(0.5, thick) } }]),
    }];
  }
  return [];
}

/** A handle that narrows from its collar to its plug, with a switch on its side. */
const HANDLE = piecedForm(
  {
    dress: turnedForm([
      [0.66, 0], [0.74, 0, 0.08], [0.76, 0.05], [0.72, 0.055], [0.72, 0.065], [0.78, 0.07], [0.92, 0.55],
      [0.98, 0.85], [1, 0.9], [1, 0.94], [0.94, 0.945], [0.94, 0.96], [1, 0.965], [1, 1],
    ]),
    size: [1, 1, 1],
  },
  { dress: easedForm(0.2), size: [0.16, 0.13, 0.3], at: [0.42, 0.1, 0] },
  { dress: easedForm(0.25), size: [0.16, 0.05, 0.18], at: [0.46, 0.12, 0] },
);

/** The front jaw of a clip with rounded corners. */
const JAW = plateForm("x", [
  [-0.7, -1], [0.7, -1], [0.92, -0.94], [1, -0.78], [1, 0.6], [0.9, 0.85], [0.6, 1], [-0.6, 1], [-0.9, 0.85],
  [-1, 0.6], [-1, -0.78], [-0.92, -0.94],
]);
