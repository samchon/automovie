import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type CornerName = "upperLeft" | "upperRight" | "lowerRight" | "lowerLeft";
type CornerRecord = Readonly<Partial<Record<CornerName, AutoMovieArchetypeOutline.CornerSize>>>;

/** A rectangle ring of four corners, each sharp or an elliptic arc. */
export function declareOutlineRectangle(input: AutoMovieArchetypeOutline.IRectangle): AutoMovieArchetypeOutline.Ring {
  const isTuple = (value: AutoMovieArchetypeOutline.CornerSize): value is readonly [M, M] =>
    Array.isArray(value);
  const isRecord = (value: AutoMovieArchetypeOutline.Corner): value is CornerRecord =>
    typeof value === "object" && value !== null && !Array.isArray(value) &&
    !("dimension" in value) && !("operator" in value) && !("function" in value);
  const corner = input.corner;
  const record: CornerRecord | undefined =
    corner !== undefined && isRecord(corner) ? corner : undefined;
  const uniform: AutoMovieArchetypeOutline.CornerSize | undefined =
    corner === undefined || isRecord(corner) ? undefined : corner;
  const sizeOf = (name: CornerName): AutoMovieArchetypeOutline.CornerSize | undefined =>
    uniform !== undefined ? uniform : record?.[name];
  const right: M = AutoMovieArchetypeMeasure.product([0.5, input.width]);
  const left: M = AutoMovieArchetypeMeasure.product([-0.5, input.width]);
  const top: M = AutoMovieArchetypeMeasure.product([0.5, input.height]);
  const bottom: M = AutoMovieArchetypeMeasure.product([-0.5, input.height]);
  const middle = input.middle;
  const placed = (x: M, y: M): { x: M; y: M } =>
    middle === undefined ? { x, y } : { x: AutoMovieArchetypeMeasure.sum([x, middle[0]]), y: AutoMovieArchetypeMeasure.sum([y, middle[1]]) };
  const corners: readonly {
    readonly name: CornerName;
    readonly sharp: readonly [M, M];
    readonly arc: (rx: M, ry: M) => readonly [M, M];
    readonly from: number;
    readonly to: number;
  }[] = [
    {
      name: "upperRight",
      sharp: [right, top],
      arc: (rx, ry) => [AutoMovieArchetypeMeasure.difference(right, rx), AutoMovieArchetypeMeasure.difference(top, ry)],
      from: 0,
      to: 90,
    },
    {
      name: "upperLeft",
      sharp: [left, top],
      arc: (rx, ry) => [AutoMovieArchetypeMeasure.sum([left, rx]), AutoMovieArchetypeMeasure.difference(top, ry)],
      from: 90,
      to: 180,
    },
    {
      name: "lowerLeft",
      sharp: [left, bottom],
      arc: (rx, ry) => [AutoMovieArchetypeMeasure.sum([left, rx]), AutoMovieArchetypeMeasure.sum([bottom, ry])],
      from: 180,
      to: 270,
    },
    {
      name: "lowerRight",
      sharp: [right, bottom],
      arc: (rx, ry) => [AutoMovieArchetypeMeasure.difference(right, rx), AutoMovieArchetypeMeasure.sum([bottom, ry])],
      from: 270,
      to: 360,
    },
  ];
  return corners.map((corner) => {
    const size = sizeOf(corner.name);
    if (size === undefined) {
      const [x, y] = corner.sharp;
      return placed(x, y);
    }
    const rx: M = isTuple(size) ? size[0] : size;
    const ry: M = isTuple(size) ? size[1] : size;
    const [x, y] = corner.arc(rx, ry);
    return {
      center: placed(x, y),
      radii: { x: rx, y: ry },
      from: corner.from,
      to: corner.to,
    };
  });
}
