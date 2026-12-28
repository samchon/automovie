import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { HAND_LIGHT_DRESSES } from "../practical-lighting/HAND_LIGHT_DRESSES";
import { TORCH_HEAD } from "../practical-lighting/TORCH_HEAD";
import { TORCH_MODELS } from "../practical-lighting/TORCH_MODELS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Estimated diameter of a switch whose author states none, metres. */
const SWITCH: number = 0.012;

/**
 * Densities of the barrel with its batteries and of the hollow head, kg/m³. The masses of the
 * two published lights, which differ by one battery and its barrel, follow from them.
 */
const DENSITIES = { barrel: 2497, head: 133 } as const;

/** A flashlight standing on its tail, whose switch on the `+Z` side goes in until it is flush. */
export function declareTorchPart(
  params: AutoMovieArchetypeTorch.IPartParams,
  reference: typeof AutoMovieArchetypeTorch.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    { ...reference, switchDiameter: SWITCH, ...TORCH_MODELS[params.model ?? "twoCellD"] },
    params,
  );
  const { length, headLength, switchTravel } = size;
  const radius: Measure = times(0.5, size.diameter);
  const barrel: Measure = less(length, headLength);
  const button: Measure = times(0.5, size.switchDiameter);
  const buttonY: Measure = less(barrel, size.switchOffset);
  const grip: IObjectPart.Point = [0, times(0.5, barrel), 0];
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        barrel: rodPiece(radius, barrel, {
          matter: "aluminium",
          kgPerM3: DENSITIES.barrel,
          at: grip,
        }),
        head: {
          ...rodPiece(times(0.5, size.headDiameter), headLength, {
            matter: "aluminium",
            kgPerM3: DENSITIES.head,
            at: [0, plus(barrel, times(0.5, headLength)), 0],
          }),
          drawing: TORCH_HEAD,
        },
        // As deep in the barrel as it stands out of it, so it ends flush.
        button: rodPiece(button, times(2, switchTravel), {
          matter: "rubber",
          at: [0, buttonY, radius],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          on: "switch",
        }),
      },
      HAND_LIGHT_DRESSES.torch,
    ),
    moves: {
      switch: {
        type: "slide",
        range: [0, switchTravel],
        at: [0, buttonY, plus(radius, switchTravel)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
      },
    },
    sites: {
      grip: bodyGrip(grip, "y-z", barrel, radius, { matter: "aluminium" }),
      lens: {
        at: [0, length, 0],
        surface: { type: "round", radius: times(0.5, size.headDiameter) },
        matter: "glass",
      },
      switchPush: {
        at: [0, buttonY, plus(radius, switchTravel)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: button },
        matter: "rubber",
        on: "switch",
      },
    },
  });
}
