import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { extrudedForm } from "../detail-forms/extrudedForm";
import { INSTRUMENT_ACCESSORY_BUILD } from "./INSTRUMENT_ACCESSORY_BUILD";

type Dimension = AutoMovieArchetypeInstrumentAccessory.Dimension;

/** A plectrum with round corners, thinned toward its edge on both faces. */
export function drawAccessory(
  { parts }: IAutoMovieModelDeclaration<AutoMovieArchetypeInstrumentAccessory.Affordance, Dimension>,
  params: AutoMovieArchetypeInstrumentAccessory.IParams,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  if (params.kind !== "plectrum") return [];
  const { outline } = { ...INSTRUMENT_ACCESSORY_BUILD.plectrum, ...params.build };
  const inward = (side: 1 | -1) => ({ out, up }: (typeof outline)[number]) =>
    [out === 0 ? 0 : -side * Math.sign(out), up === 0 ? 0 : -Math.sign(up)] as const;
  const form = extrudedForm<Dimension>(
    parts[0]!,
    [...outline.map(inward(1)), ...[...outline].reverse().map(inward(-1))],
    { dimension: "thickness" },
    [[0, 0.45], [0.18, 0.12], [0.4, 0], [0.6, 0], [0.82, 0.12], [1, 0.45]],
    0.35,
  );
  return form === undefined ? [] : [{ part: "plate", form }];
}
