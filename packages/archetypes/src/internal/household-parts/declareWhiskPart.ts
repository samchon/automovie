import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { KITCHEN_UTENSIL_COLORS } from "../kitchen-utensil/KITCHEN_UTENSIL_COLORS";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { composedTurn } from "../object-parts/composedTurn";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { risingAxis } from "../object-parts/risingAxis";
import { tilted } from "../object-parts/tilted";

type Measure = IObjectPart.Measure;

/** Loops of the head where the author counts none. */
const LOOPS: number = 6;

/** A balloon whisk along `+Z` on the butt of its handle and the belly of its loops. */
export function declareWhiskPart(
  params: AutoMovieArchetypeKitchenUtensil.IWhiskPartParams,
  reference: (typeof AutoMovieArchetypeKitchenUtensil.REFERENCE)["whisk"],
): IAutoMoviePartAssembly {
  const colors = { ...KITCHEN_UTENSIL_COLORS, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [params.loops, params.rootWidth]);
  const { handleLength, handleDiameter, headLength } = size;
  const loops: number = params.loops ?? LOOPS;
  const butt: Measure = scaled<string>(0.5, handleDiameter);
  const half: Measure = scaled<string>(0.5, size.headWidth);
  const wire: Measure = scaled<string>(0.5, size.wireDiameter);
  const root: Measure = scaled<string>(0.5, params.rootWidth ?? scaled<string>(0.6, handleDiameter));
  // A loop ends in half a circle about this place on the axis, on which it lies as a ball does.
  const crown: Measure = difference<string>(headLength, half);
  const { place, turn, rod } = risingAxis(butt, {
    function: "asin",
    of: quotient<string>(
      difference<string>(sum<string>(half, wire), butt),
      difference<string>(sum<string>(handleLength, crown), butt),
    ),
  });
  // The wires start in the round end of the handle.
  const start: Measure = difference<string>(handleLength, butt);
  const rise: Measure = sum<string>(crown, butt);
  const straight: Measure = difference<string>(start, butt);
  return declareObjectPart({
    kg,
    pieces: {
      handle: {
        matter: "plastic",
        color: colors.handle,
        at: place(butt),
        turn: rod,
        shape: {
          type: "path",
          radius: butt,
          round: true,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: straight, z: 0 },
          ],
        },
        volume: product<string>(
          Math.PI,
          butt,
          butt,
          sum<string>(straight, scaled<string>(4 / 3, butt)),
        ),
        drawing: ROUND_DRESSES.contouredGrip,
      },
      // The first loop stands upright, so its lower wire touches the ground at any count.
      ...Object.fromEntries(
        Array.from({ length: loops }, (_, index): readonly [string, IObjectPart.IPiece] => [
          `loop${index}`,
          {
            matter: "steel",
            color: colors.steel,
            at: place(start),
            turn: composedTurn(rod, tilted("y", 90 + (180 * index) / loops)),
            shape: {
              type: "path",
              radius: wire,
              round: true,
              points: [
                { x: root, y: 0, z: 0 },
                { center: { x: 0, y: rise }, radii: { x: half, y: half }, from: 0, to: 180 },
                { x: scaled<string>(-1, root), y: 0, z: 0 },
              ],
            },
            volume: product<string>(
              Math.PI,
              wire,
              wire,
              sum<string>(scaled<string>(2, rise), scaled<string>(Math.PI, half)),
            ),
          },
        ]),
      ),
    },
    sites: {
      grip: {
        at: place(scaled<string>(0.5, handleLength)),
        turn: composedTurn(turn, BAR_LAYS["z+y"].site),
        surface: { type: "span", length: handleLength, radius: butt },
        matter: "plastic",
      },
      workingFace: {
        at: place(sum<string>(sum<string>(handleLength, headLength), wire)),
        turn: rod,
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}
