import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { MEASURE } from "../authored-measures/MEASURE";
import { INSTRUMENT_ACCESSORY_BUILD } from "../instrument-accessory/INSTRUMENT_ACCESSORY_BUILD";
import { PLECTRUM_EDGE } from "../instrument-accessory/PLECTRUM_EDGE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

type Measure = IObjectPart.Measure;

const { times } = MEASURE;

/**
 * Celluloid, kg/m³. With this density the reference plectrum has its reference mass.
 */
const CELLULOID = { matter: "plastic", kgPerM3: 1209 } as const;

/** A thin plate that lies flat with its tip toward `+Z`, a rounded triangle by default. */
export function declarePlectrumPart(
  params: AutoMovieArchetypeInstrumentAccessory.IPartParams<"plectrum">,
  reference: (typeof AutoMovieArchetypeInstrumentAccessory.REFERENCE)["plectrum"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const { outline, pick }: AutoMovieArchetypeInstrumentAccessory.IPlectrumBuild = {
    ...INSTRUMENT_ACCESSORY_BUILD.plectrum,
    ...params.build,
  };
  const { length, width, thickness } = size;
  const middle: Measure = times(0.5, thickness);
  const corner =
    (side: 1 | -1) =>
    ({ out, up }: AutoMovieArchetypeInstrumentAccessory.IEdgePoint) => ({
      x: times(side * out, width),
      y: times(up, length),
    });
  /** What the plate fills of its length times its width: a trapezoid between each two points. */
  const filled: number = outline
    .slice(1)
    .reduce(
      (sum, point, index) =>
        sum + (outline[index]!.up - point.up) * (outline[index]!.out + point.out),
      0,
    );
  return declareObjectPart({
    kg,
    pieces: {
      plate: {
        ...CELLULOID,
        at: [0, middle, 0],
        // Laid flat, its own +Z points down.
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        shape: {
          type: "extrusion",
          outer: [...outline.map(corner(1)), ...[...outline].reverse().map(corner(-1))],
          depth: thickness,
        },
        volume: times(filled, times(thickness, times(length, width))),
        drawing: PLECTRUM_EDGE,
      },
    },
    sites: {
      pick: bodyGrip(
        [0, middle, times(pick.up, length)],
        "x-z",
        times(pick.wide, width),
        middle,
        { matter: "plastic" },
      ),
      pickTip: {
        at: [0, middle, times(0.5, length)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}
