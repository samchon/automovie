import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { KITCHEN_UTENSIL_COLORS } from "../kitchen-utensil/KITCHEN_UTENSIL_COLORS";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";

type Measure = IObjectPart.Measure;

/** Slots through the blade where the author counts none. */
const SLOTS: number = 3;

/** A slotted turner along `+Z`, flat on its blade and its handle. */
export function declareSpatulaPart(
  params: AutoMovieArchetypeKitchenUtensil.ISpatulaPartParams,
  reference: (typeof AutoMovieArchetypeKitchenUtensil.REFERENCE)["spatula"],
): IAutoMoviePartAssembly {
  const colors = { ...KITCHEN_UTENSIL_COLORS, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [
    params.slots,
    params.neckDiameter,
    params.slotWidth,
    params.slotLength,
    params.bladeRoot,
    params.shoulderLength,
  ]);
  const { handleLength, handleWidth, handleThickness, bladeLength, bladeWidth, bladeThickness } = size;
  const slots: number = params.slots ?? SLOTS;
  const axis: Measure = scaled<string>(0.5, handleThickness);
  const neck: Measure = scaled<string>(
    0.5,
    params.neckDiameter ?? scaled<string>(0.7, handleThickness),
  );
  const slotWidth: Measure = params.slotWidth ?? scaled<string>(0.06, bladeWidth);
  const slotLength: Measure = params.slotLength ?? scaled<string>(0.5, bladeLength);
  const bladeRoot: Measure = params.bladeRoot ?? scaled<string>(0.55, bladeWidth);
  const shoulder: Measure = params.shoulderLength ?? scaled<string>(0.3, bladeLength);
  const level: Measure = scaled<string>(0.5, bladeThickness);
  const start: Measure = sum<string>(handleLength, size.neckLength);
  const across: Measure = scaled<string>(0.5, handleWidth);
  const [half, root]: readonly [Measure, Measure] = [
    scaled<string>(0.5, bladeWidth),
    scaled<string>(0.5, bladeRoot),
  ];
  const [near, far]: readonly [Measure, Measure] = [
    scaled<string>(0.5, difference<string>(bladeLength, slotLength)),
    scaled<string>(0.5, sum<string>(bladeLength, slotLength)),
  ];
  const steel = { matter: "steel", color: colors.steel } as const;
  return declareObjectPart({
    kg,
    pieces: {
      handle: {
        matter: "plastic",
        color: colors.handle,
        at: [0, axis, 0],
        shape: {
          type: "oval",
          across,
          along: axis,
          from: { part: null, offset: { z: axis } },
          to: { part: null, offset: { z: handleLength } },
          start: axis,
        },
        volume: product<string>(Math.PI, across, axis, handleLength),
      },
      // The neck lies on the blade over its own width.
      neck: rodBetween(
        neck,
        [0, sum<string>(level, neck), sum<string>(start, scaled<string>(2, neck))],
        [0, axis, handleLength],
        { ...steel, drawing: ROUND_DRESSES.bar },
      ),
      blade: {
        ...steel,
        at: [0, level, start],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled<string>(-1, root), y: 0 },
            { x: root, y: 0 },
            { x: half, y: shoulder },
            { x: half, y: bladeLength },
            { x: scaled<string>(-1, half), y: bladeLength },
            { x: scaled<string>(-1, half), y: shoulder },
          ],
          holes: Array.from({ length: slots }, (_, index) => {
            const x: Measure = scaled<string>((index + 1) / (slots + 1) - 0.5, bladeWidth);
            const [low, high]: readonly [Measure, Measure] = [
              difference<string>(x, scaled<string>(0.5, slotWidth)),
              sum<string>(x, scaled<string>(0.5, slotWidth)),
            ];
            return [
              { x: low, y: near },
              { x: high, y: near },
              { x: high, y: far },
              { x: low, y: far },
            ];
          }),
          depth: bladeThickness,
        },
        volume: product<string>(
          bladeThickness,
          difference<string>(
            product<string>(bladeWidth, bladeLength),
            sum<string>(
              product<string>(slots, slotWidth, slotLength),
              product<string>(shoulder, difference<string>(half, root)),
            ),
          ),
        ),
      },
    },
    sites: {
      grip: bodyGrip([0, axis, scaled<string>(0.5, handleLength)], "z+y", handleLength, axis, {
        matter: "plastic",
      }),
      workingFace: {
        at: [0, bladeThickness, sum<string>(start, scaled<string>(0.5, bladeLength))],
        surface: { type: "rectangle", width: bladeWidth, depth: bladeLength },
        matter: "steel",
      },
    },
  });
}
