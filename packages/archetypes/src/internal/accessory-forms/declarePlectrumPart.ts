import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { MEASURE } from "../authored-measures/MEASURE";
import { INSTRUMENT_ACCESSORY_BUILD } from "../instrument-accessory/INSTRUMENT_ACCESSORY_BUILD";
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
  const points = [...outline.map(corner(1)), ...[...outline].reverse().map(corner(-1))];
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
          outer: points,
          depth: thickness,
        },
        volume: times(filled, times(thickness, times(length, width))),
        drawing: Sketch.sweep<string>({
          spine: {
            points: [
              { x: 0, y: 0, z: times(-1, middle) },
              { x: 0, y: 0, z: middle },
            ],
            normal: { x: 1, y: 0, z: 0 },
          },
          walls: "smooth",
          stations: [
            { at: 0, section: { type: "polygon", points } },
            { at: 1, section: { type: "polygon", points } },
          ],
          scale: [
            { at: 0, value: 0.94 },
            { at: 0.2, value: 1 },
            { at: 0.8, value: 1 },
            { at: 1, value: 0.94 },
          ],
        }),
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
