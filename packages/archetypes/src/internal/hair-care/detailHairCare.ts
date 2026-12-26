import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { lippedWall } from "../detail-forms/lippedWall";
import { turnedForm } from "../detail-forms/turnedForm";
import { HAIRBRUSH_PADDLE_BUILD } from "./HAIRBRUSH_PADDLE_BUILD";
import { HAIRDRYER_BUILD } from "./HAIRDRYER_BUILD";

type Affordance = AutoMovieArchetypeHairCare.Affordance;
type Dimension = AutoMovieArchetypeHairCare.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];

/** A brush's handle from its round butt to the head: full in the palm and slender before the head. */
const HANDLE: IDetailForm.Dress = carvedForm("y", [
  [0, 0.26, 0.2], [0.012, 0.6, 0.5], [0.04, 0.86, 0.78], [0.09, 0.98, 0.93], [0.16, 1, 1], [0.55, 1, 1],
  [0.72, 0.9, 0.82], [0.84, 0.86, 0.72], [1, 0.86, 0.78],
]);

/** The oval board of a paddle, round over its whole edge. */
const PADDLE: IDetailForm.Dress = carvedForm("z", [
  [0, 0.88, 0.88], [0.07, 0.94, 0.94], [0.2, 0.98, 0.98], [0.4, 1, 1], [0.6, 1, 1], [0.8, 0.98, 0.98],
  [0.93, 0.94, 0.94], [1, 0.88, 0.88],
]);

/** A barrel with a cap at both of its ends. */
const BARREL: IDetailForm.Dress = turnedForm([
  [0.8, 0], [0.94, 0.006], [1, 0.02], [1, 0.05], [0.96, 0.054], [0.96, 0.066], [1, 0.07],
  [1, 0.93], [0.96, 0.934], [0.96, 0.946], [1, 0.95], [1, 0.97], [0.9, 0.99], [0.7, 1],
]);

/** The shaped bodies of a brush or a dryer. */
export function detailHairCare(
  model: IAutoMovieModelDeclaration<Affordance, Dimension>,
  params: AutoMovieArchetypeHairCare.IParams,
): Drawings {
  const quantityOf = quantity<Dimension>;
  if (params.kind === "hairdryer") return dryer(model, { ...HAIRDRYER_BUILD, ...params.build });
  const [length, thickness] = [quantityOf("handleLength"), quantityOf("handleThickness")];
  const [headWidth, headLength] = [quantityOf("headWidth"), quantityOf("headLength")];
  const handle = (reach: IDetailForm.Length<Dimension>): Drawings[number] => ({
    part: "handle",
    // Its butt is half as long as it is thick and lies before the handle's own length.
    form: HANDLE<Dimension>({
      size: { x: quantityOf("handleWidth"), y: sum(reach, scaled(0.5, thickness)), z: thickness },
      middle: scaled(-0.25, thickness),
    }),
  });
  if (params.head === "round")
    return [handle(length), {
      part: "barrel",
      form: BARREL<Dimension>({ size: { x: headWidth, y: headLength, z: headWidth } }),
    }];
  const { neck } = { ...HAIRBRUSH_PADDLE_BUILD, ...params.build };
  return [handle(sum(length, scaled(neck, headLength))), {
    part: "head",
    form: PADDLE<Dimension>({ size: { x: headWidth, y: headLength, z: quantityOf("headThickness") } }),
  }];
}

/** A dryer's housing with its seam and its rounded intake, its nozzle on a collar and its grip. */
function dryer(
  model: IAutoMovieModelDeclaration<Affordance, Dimension>,
  build: AutoMovieArchetypeHairCare.IDryerBuild,
): Drawings {
  const quantityOf = quantity<Dimension>;
  const { intake, intakeBore, bore, shoulder, narrowing, nozzleBore, root } = build;
  const body = scaled(0.5, quantityOf("bodyDiameter"));
  const outlet = scaled(0.5, quantityOf("nozzleDiameter"));
  const length = quantityOf("bodyLength");
  const seam: number = (shoulder + narrowing) / 2;
  const row = (radius: number, at: number) => ({ x: scaled(radius, body), y: scaled(at, length) });
  /** A share of the way from the housing's full round to its outlet. */
  const nose = (way: number, share: number) => ({
    x: sum(scaled(1 - share, body), scaled(share, outlet)),
    y: scaled(narrowing + (1 - narrowing) * way, length),
  });
  const round = (share: number): number => intake + (1 - intake) * share;
  const lip = row((intake + intakeBore) / 2, 0);
  const high = sum<Dimension>(quantityOf("handleLength"), scaled(root, body));
  return [
    {
      part: "housing",
      form: Sketch.revolve<Dimension>([
        lip, row(intake, 0.06 * shoulder), row(round(0.45), 0.3 * shoulder), row(round(0.82), 0.65 * shoulder),
        row(1, shoulder), row(1, seam - 0.006), row(0.98, seam - 0.004), row(0.98, seam + 0.004), row(1, seam + 0.006),
        row(1, narrowing), nose(0.25, 0.1), nose(0.5, 0.4), nose(0.75, 0.78), { x: outlet, y: length },
        { x: scaled(nozzleBore, outlet), y: length }, row(bore, narrowing), row(bore, shoulder),
        row(intakeBore, 0.06 * shoulder), lip,
      ]),
    },
    ...lippedWall(model, /^nozzle$/, { rows: [[0, 0], [0.05, 0], [0.06, -0.4], [0.16, -0.4], [0.17, 0.1]] }),
    {
      part: "handle",
      form: Sketch.group<Dimension>([{
        form: GRIP<Dimension>({
          size: { x: quantityOf("handleWidth"), y: high, z: quantityOf("handleDepth") },
          middle: scaled(0.5, high),
        }) as IDetailForm.Body<Dimension>["form"],
        offset: { z: quantityOf("handleSetback") },
      }]),
    },
  ];
}

/** A moulded pistol grip, round at its foot. */
const GRIP: IDetailForm.Dress = carvedForm("y", [
  [0, 0.7, 0.66, 3], [0.012, 0.88, 0.86, 3.4], [0.04, 1, 1, 3.8], [0.2, 0.95, 0.96, 3.8], [0.4, 1, 1, 3.8], [1, 1, 1, 4],
]);
