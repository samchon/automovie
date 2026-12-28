import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MAKEUP_ITEM_COLORS } from "../makeup-item/MAKEUP_ITEM_COLORS";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { composedTurn } from "../object-parts/composedTurn";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { ringAxis } from "../object-parts/ringAxis";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Density of a head of loose hairs, kilograms per cubic metre. An estimate. */
const HAIRS: number = 250;

/** The outline of a ferrule in shares of its radius and length: two crimps hold the hairs and one the handle. */
const CRIMPED: readonly (readonly [number, number])[] = [
  [0.96, 0], [1, 0.01], [1, 0.1], [0.94, 0.12], [0.94, 0.16], [1, 0.18], [1, 0.66], [0.93, 0.69],
  [0.93, 0.73], [1, 0.76], [0.93, 0.79], [0.93, 0.83], [1, 0.86], [1, 0.99], [0.97, 1],
];

/** A makeup brush along `+Z` on the butt of its handle and its widest bristles. */
export function declareMakeupBrushPart(
  params: AutoMovieArchetypeMakeupItem.IBrushPartParams,
  reference: AutoMovieArchetypeMakeupItem.IReference["makeupBrush"],
  stock: AutoMovieArchetypeMakeupItem.IBrushBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [
    params.build,
    params.buttDiameter,
    params.bristleBelly,
    params.bristleTip,
  ]);
  const colors = { ...MAKEUP_ITEM_COLORS, ...params.colors };
  const { handleLength, ferruleLength, bristleLength } = size;
  const thickest: number = params.build?.belly ?? stock.belly;
  const handle: Measure = scaled<string>(0.5, size.handleDiameter);
  const ferrule: Measure = scaled<string>(0.5, size.ferruleDiameter);
  const head: Measure = scaled<string>(0.5, size.bristleDiameter);
  const butt: Measure = scaled<string>(
    0.5,
    params.buttDiameter ?? scaled<string>(0.7, size.handleDiameter),
  );
  const tip: Measure = scaled<string>(
    0.5,
    params.bristleTip ?? scaled<string>(0.3, size.bristleDiameter),
  );
  const belly: Measure = params.bristleBelly ?? scaled<string>(0.6, bristleLength);
  const root: Measure = sum<string>(handleLength, ferruleLength);
  const { place, turn, rod } = ringAxis(butt, head, sum<string>(root, belly));
  // Past the belly the hairs close in a quarter of an oval.
  const dome = (degrees: number): { readonly y: Measure; readonly radius: Measure } => ({
    y: sum<string>(
      belly,
      MEASURE.times(MEASURE.sine(degrees), difference<string>(bristleLength, belly)),
    ),
    radius: sum<string>(
      tip,
      MEASURE.times(MEASURE.cosine(degrees), difference<string>(head, tip)),
    ),
  });
  return declareObjectPart({
    kg,
    pieces: {
      handle: turnedPiece(
        [
          { y: 0, radius: butt },
          { y: scaled<string>(thickest, handleLength), radius: handle },
          { y: handleLength, radius: ferrule },
        ],
        { matter: "wood", color: colors.handle, at: place(0), turn: rod },
      ),
      ferrule: turnedPiece(
        [
          { y: 0, radius: ferrule },
          { y: ferruleLength, radius: ferrule },
        ],
        {
          matter: "aluminium",
          color: colors.ferrule,
          at: place(handleLength),
          turn: rod,
          drawing: Sketch.revolve<string>([
            { x: 0, y: 0 },
            ...CRIMPED.map(([out, along]) => ({
              x: scaled<string>(out, ferrule),
              y: scaled<string>(along, ferruleLength),
            })),
            { x: 0, y: ferruleLength },
          ]),
        },
      ),
      bristles: turnedPiece(
        [
          { y: 0, radius: ferrule },
          { y: belly, radius: head },
          dome(30),
          dome(60),
          { y: bristleLength, radius: tip },
        ],
        {
          matter: "fabric",
          kgPerM3: HAIRS,
          color: colors.bristles,
          at: place(root),
          turn: rod,
        },
      ),
    },
    sites: {
      grip: {
        at: place(scaled<string>(0.5, handleLength)),
        turn: composedTurn(turn, BAR_LAYS["z+y"].site),
        surface: { type: "span", length: handleLength, radius: handle },
        matter: "wood",
      },
      tip: {
        at: place(sum<string>(root, bristleLength)),
        turn: rod,
        surface: { type: "round", radius: tip },
        matter: "fabric",
      },
    },
  });
}
