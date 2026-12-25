import type {
  IAutoMovieConstructionSource,
  IAutoMovieConstructionView,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";
import { frameConstructionViews } from "./frameConstructionViews";
import { partConstructionViewsFullness } from "./partConstructionViewsFullness";
import { partConstructionViewsPair } from "./partConstructionViewsPair";

export function partConstructionViews(
  view: IAutoMovieConstructionView | IAutoMovieConstructionSource,
  sources?: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieResult<IAutoMovieViewPart, IAutoMovieGeometryError, null> {
  if (view.type === "source") {
    const key: string = view.source;
    function missing(
      reason: string,
    ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
      return refuseGeometry("construction", reason, {
        path: "$input.source",
        value: key,
        expected: `A nonempty key identifying the evaluated part ${view.name}.`,
        fix: `Bind the evaluated part ${view.name} to ${key || "a nonempty invocation key"}.`,
      });
    }
    if (key.length === 0)
      return missing("an evaluated source needs a nonempty invocation key");
    const source: IAutoMovieViewPart | undefined = sources?.get(key);
    if (source === undefined)
      return missing(`evaluated source ${key} is absent from this invocation`);
    if (source.name !== view.name)
      return missing(`evaluated source ${key} does not name ${view.name}`);
    return { success: true, value: source };
  }
  const axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> = frameConstructionViews(
    view.axis,
  );
  if (!axis.success) return axis;
  return {
    ...axis,
    value: {
      name: view.name,
      axis: axis.value,
      stations: view.stations.map(
        (s: number): number => s * CONSTRUCTION_VIEWS_SCALE,
      ),
      front: partConstructionViewsPair(view.front),
      side: partConstructionViewsPair(view.side),
      fullness: partConstructionViewsFullness(view.fullness),
      ...(view.pole === "open" ? {} : { pole: view.pole }),
      order: view.order,
      samples: view.samples,
    },
  };
}
