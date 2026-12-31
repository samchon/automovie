import type { IObjectPart } from "./IObjectPart";
import { declareObjectPart } from "./declareObjectPart";

/**
 * A set of pieces weighed together, mounted as one component on the named carrier.
 * Without a separate weight the pieces share the enclosing object's mass directly.
 */
export function weighedPieces(
  name: string,
  kg: IObjectPart.Measure | undefined,
  pieces: IObjectPart["pieces"],
  on?: string,
): Required<Pick<IObjectPart, "pieces" | "components">> {
  if (kg === undefined)
    return {
      pieces: on === undefined ? pieces : Object.fromEntries(
        Object.entries(pieces).map(([id, piece]) => [id, { ...piece, on }]),
      ),
      components: {},
    };
  return {
    pieces: {},
    components: { [name]: { part: declareObjectPart({ kg, pieces }), on } },
  };
}
