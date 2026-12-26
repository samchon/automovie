import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import type { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";
import { windings } from "../detail-forms/windings";
import { BOOM_MIC_BUILD } from "./BOOM_MIC_BUILD";

type Dimension = AutoMovieArchetypeDeskBoomMic.Dimension;

/** The clamp with its screw, and the coils beside both arms. */
export function drawBoomMic(
  build: AutoMovieArchetypeDeskBoomMic.IParams["build"],
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  const { springs } = { ...BOOM_MIC_BUILD, ...build };
  const thick = quantity<Dimension>("jawThickness");
  const jaw = { x: quantity<Dimension>("clampWidth"), y: thick, z: quantity<Dimension>("clampDepth") };
  const wire = quantity<Dimension>("springDiameter");
  const square = (side: Dimension) =>
    ({ operator: "*", left: quantity(side), right: quantity(side) }) as const;
  const coils = (arm: "lower" | "upper", rise: Dimension, reach: Dimension) => {
    const { from, to } = springs[arm];
    const length = scaled<Dimension>(to - from, { function: "sqrt", of: sum(square(rise), square(reach)) });
    const form = COIL<Dimension>({ size: { x: wire, y: length, z: wire } });
    return (["Left", "Right"] as const).map((side) => ({ part: `${arm}Spring${side}`, form }));
  };
  return [
    { part: "topJaw", form: JAW<Dimension>({ size: jaw }) },
    { part: "bottomJaw", form: SCREWED_JAW<Dimension>({ size: jaw }) },
    {
      part: "spine",
      form: easedForm(0.15)<Dimension>({
        size: { ...jaw, y: sum(quantity("tableThickness"), scaled(2, thick)), z: thick },
      }),
    },
    ...coils("lower", "lowerRise", "lowerReach"),
    ...coils("upper", "upperDrop", "upperReach"),
  ];
}

const COIL: IDetailForm.Dress = windings(16, 0.55);

/** A jaw whose free end is rounded, seen from above. */
const JAW: IDetailForm.Dress = plateForm("y", [
  [-1, -1], [0.6, -1], [0.86, -0.86], [1, -0.55], [1, 0.55], [0.86, 0.86], [0.6, 1], [-1, 1],
]);

/** The lower jaw over the knob of the screw that clamps the desk. */
const SCREWED_JAW: IDetailForm.Dress = piecedForm(
  { dress: JAW, size: [1, 0.55, 1], at: [0, 0.225, 0] },
  { dress: ROUND_DRESSES.knurled, size: [0.6, 0.45, [0, 0.6]], at: [0, -0.275, 0.1] },
);
