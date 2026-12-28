import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";

/**
 * The places of a small thing that lies on its underside and carries another one of its kind:
 * where it is held, its underside `rest` and its upper face `top`.
 *
 * @param height From its underside to its upper face, metres.
 * @param face The extent of either face.
 * @param grip Where fingers take it.
 */
export function stackSites(
  height: IObjectPart.Measure,
  face: IObjectPart.ISite["surface"],
  grip: IObjectPart.ISite & { readonly matter: IObjectPart.Matter },
): Record<"grip" | "rest" | "top", IObjectPart.ISite> {
  const { matter } = grip;
  return {
    grip,
    rest: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: face, matter },
    top: { at: [0, height, 0], surface: face, matter },
  };
}
