import type { IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodPiece } from "../object-parts/rodPiece";
import { roundGrip } from "./roundGrip";

type Stock = Readonly<Record<"handleDiameter" | "handleLength", IObjectPart.Measure>>;

/** The socket belongs to the shaft. Only a stock handle binds its two grip dimensions. */
export function aidHandle(
  handle: IAutoMoviePartUse["part"] | IAutoMoviePartUse | undefined,
  at: IObjectPart.Point,
  stock: Stock,
): Required<Pick<IObjectPart, "pieces" | "components" | "sites">> & {
  readonly bindings: Readonly<Record<string, IObjectPart.Measure>>;
} {
  const turn = OBJECT_TURNS.Y_TO_POS_Z;
  if (handle !== undefined)
    return {
      components: {
        handle: {
          part: "part" in handle ? handle : AutoMovieArchetypePart.use(handle),
          at,
          turn,
          sites: { grip: "grip" },
        },
      },
      pieces: {},
      sites: {},
      bindings: {},
    };

  const { plus, times } = MEASURE;
  const { handleDiameter, handleLength } = stock;
  const radius = times(0.5, handleDiameter);
  const centre: IObjectPart.Point = [at[0], at[1], plus(at[2], times(0.5, handleLength))];
  return {
    components: {},
    pieces: { handle: rodPiece(radius, handleLength, { matter: "plastic", at: centre, turn }) },
    sites: { grip: roundGrip(centre, "z+y", handleLength, radius, { matter: "plastic" }) },
    bindings: { handleDiameter, handleLength },
  };
}
