import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { pointOf } from "./pointOf";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type End = AutoMovieArchetypeBar.IBetweenInput["from"];

/** Build the strut shape shared by straight bars between endpoints and surfaces. */
export function barStrutShape(
  input: AutoMovieArchetypeBar.IBetweenInput | AutoMovieArchetypeBar.ISpanBetweenSurfaces,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> {
  const isRadii = (
    value: Measure | AutoMovieArchetypeBar.IRadii,
  ): value is AutoMovieArchetypeBar.IRadii =>
    typeof value === "object" && value !== null && "from" in value;
  const isAnchor = (
    end: End,
  ): end is IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> =>
    "part" in end;
  const anchorOf = (
    end: End,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> =>
    isAnchor(end) ? end : { part: null, offset: pointOf(end) };
  const radii: AutoMovieArchetypeBar.IRadii = isRadii(input.radius)
    ? input.radius
    : { from: input.radius, to: input.radius };
  const bores: AutoMovieArchetypeBar.IRadii | undefined = input.bore === undefined
    ? undefined
    : isRadii(input.bore)
      ? input.bore
      : { from: input.bore, to: input.bore };
  const wall: boolean = input.bore !== undefined || isRadii(input.radius);
  const surfaceEnds = "surfaceEnds" in input ? { surfaceEnds: input.surfaceEnds } : {};
  if (wall) {
    return {
      type: "strut",
      from: anchorOf(input.from),
      to: anchorOf(input.to),
      wall: {
        from: {
          outer: radii.from,
          ...(bores !== undefined ? { inner: bores.from } : {}),
        },
        to: {
          outer: radii.to,
          ...(bores !== undefined ? { inner: bores.to } : {}),
        },
      },
      ...surfaceEnds,
    };
  }
  return {
    type: "strut",
    from: anchorOf(input.from),
    to: anchorOf(input.to),
    radius: radii.from,
    ...(input.rim !== undefined ? { rim: input.rim } : {}),
    ...(input.round !== undefined ? { round: input.round } : {}),
    ...surfaceEnds,
  };
}
