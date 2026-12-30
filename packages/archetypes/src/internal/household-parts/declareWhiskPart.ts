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
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { risingAxis } from "../object-parts/risingAxis";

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
  const stated: number = params.loops ?? LOOPS;
  const butt: Measure = scaled<string>(0.5, handleDiameter);
  const half: Measure = scaled<string>(0.5, size.headWidth);
  const wire: Measure = scaled<string>(0.5, size.wireDiameter);
  const root: Measure = scaled<string>(0.5, params.rootWidth ?? scaled<string>(0.6, handleDiameter));
  // A loop ends in half a circle about this place on the axis, on which it lies as a ball does.
  const crown: Measure = difference<string>(headLength, half);
  const { fixed, place } = risingAxis(
    butt,
    [0, 0, difference<string>(sum<string>(handleLength, crown), butt)],
    sum<string>(half, wire),
  );
  // The wires start in the round end of the handle.
  const start: Measure = difference<string>(handleLength, butt);
  const rise: Measure = sum<string>(crown, butt);
  const straight: Measure = difference<string>(start, butt);
  return declareObjectPart({
    kg,
    fixed,
    groups: [{
      index: "loop",
      count: { name: "loops", value: stated, least: 1, reason: "A whisk has a loop to beat with." },
      each: {
        pieces: {
          // The first loop stands upright, so its lower wire touches the ground at any count.
          "loop{loop}": {
            matter: "steel",
            color: colors.steel,
            ...place(start),
            turns: [
              { axis: "x", degrees: 90 },
              { axis: "y", degrees: sum<string>(90, quotient<string>(scaled<string>(180, { dimension: "{loop}" }), stated)) },
            ],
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
          },
        },
      },
    }],
    pieces: {
      handle: {
        matter: "plastic",
        color: colors.handle,
        ...place(butt),
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        shape: {
          type: "path",
          radius: butt,
          round: true,
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: straight, z: 0 },
          ],
        },
        drawing: ROUND_DRESSES.contouredGrip,
      },
    },
    sites: {
      grip: {
        ...place(scaled<string>(0.5, handleLength)),
        turn: BAR_LAYS["z+y"].site,
        surface: { type: "span", length: handleLength, radius: butt },
        matter: "plastic",
      },
      workingFace: {
        ...place(sum<string>(sum<string>(handleLength, headLength), wire)),
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}
