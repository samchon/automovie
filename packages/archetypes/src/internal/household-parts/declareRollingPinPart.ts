import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { KITCHEN_UTENSIL_COLORS } from "../kitchen-utensil/KITCHEN_UTENSIL_COLORS";
import { ROLLING_PIN_HANDLE } from "../kitchen-utensil/ROLLING_PIN_HANDLE";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** A rolling pin along `X` on its barrel, which rolls on the rod between the two handles. */
export function declareRollingPinPart(
  params: AutoMovieArchetypeKitchenUtensil.IRollingPinPartParams,
  reference: (typeof AutoMovieArchetypeKitchenUtensil.REFERENCE)["rollingPin"],
): IAutoMoviePartAssembly {
  const colors = { ...KITCHEN_UTENSIL_COLORS, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [params.rodDiameter, params.handle]);
  const { barrelLength, handleLength, handleDiameter } = size;
  const wood = { matter: "wood", color: colors.wood } as const;
  const radius: Measure = scaled<string>(0.5, size.barrelDiameter);
  const half: Measure = scaled<string>(0.5, barrelLength);
  const grip: Measure = scaled<string>(0.5, handleDiameter);
  const rod: Measure = scaled<string>(
    0.5,
    params.rodDiameter ?? scaled<string>(0.35, handleDiameter),
  );
  const middle: Measure = sum<string>(half, scaled<string>(0.5, handleLength));
  const [first, second, ...rest] = (params.handle ?? ROLLING_PIN_HANDLE).map((row) => ({
    y: scaled<string>(row.at, handleLength),
    radius: scaled<string>(row.radius, grip),
  }));
  const handle = (side: 1 | -1): IObjectPart.IPiece =>
    turnedPiece([first!, second!, ...rest], {
      ...wood,
      at: [scaled<string>(side, half), radius, 0],
      turn: side > 0 ? OBJECT_TURNS.Y_TO_POS_X_ROLL : OBJECT_TURNS.Y_TO_NEG_X_ROLL,
    });
  const held = (side: 1 | -1): IObjectPart.ISite =>
    bodyGrip([scaled<string>(side, middle), radius, 0], "x+y", handleLength, grip, {
      matter: "wood",
    });
  return declareObjectPart({
    kg,
    pieces: {
      barrel: rodPiece(radius, barrelLength, {
        ...wood,
        bore: rod,
        on: "roll",
        at: [0, radius, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        drawing: ROUND_DRESSES.easedRing,
      }),
      rod: rodPiece(rod, barrelLength, {
        ...wood,
        at: [0, radius, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        drawing: ROUND_DRESSES.bar,
      }),
      leftHandle: handle(1),
      rightHandle: handle(-1),
    },
    moves: {
      roll: {
        type: "hinge",
        range: "endless",
        at: [0, radius, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
    },
    sites: {
      leftGrip: held(1),
      rightGrip: held(-1),
      barrel: bodyGrip([0, radius, 0], "x+y", barrelLength, radius, { matter: "wood" }),
    },
    bands: {
      barrel: { on: "roll", radius, interval: [scaled<string>(-1, half), half], matter: "wood" },
    },
  });
}
