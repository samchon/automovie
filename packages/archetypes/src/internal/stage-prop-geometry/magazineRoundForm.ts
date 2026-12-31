import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/**
 * The inert round on top of a full magazine, up `+Y` from its foot at the origin: a plain foot
 * with a groove over it, the case up to its mouth and the pointed end.
 *
 * @param size Its radius, that of its point, its length and the part of it that narrows, metres.
 * @param ogive The rounding of its nose.
 */
export function magazineRoundForm<D extends string>(
  size: Readonly<Record<"radius" | "tip" | "length" | "nose", IDetailForm.Length<D>>>,
  ogive: AutoMovieArchetypeMagazine.IBuild["nose"],
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D> {
  const { radius, tip, length, nose } = size;
  const mouth = difference<D>(length, nose);
  const between = (closed: IDetailForm.Length<D>) => sum<D>(
    scaled<D>(closed, tip),
    scaled<D>(difference<D>(1, closed), radius),
  );
  const { along, closed } = ogive;
  return AutoMovieArchetypeSketch.revolve<D>([
    { x: 0, y: 0 },
    { x: scaled<D>(0.92, radius), y: 0 },
    { x: radius, y: scaled<D>(0.08, radius) },
    { x: radius, y: scaled<D>(0.24, radius) },
    { x: scaled<D>(0.86, radius), y: scaled<D>(0.32, radius) },
    { x: scaled<D>(0.86, radius), y: scaled<D>(0.5, radius) },
    { x: radius, y: scaled<D>(0.7, radius) },
    { x: radius, y: scaled<D>(0.97, mouth) },
    { x: radius, y: mouth },
    { x: between(0.06), y: mouth },
    { x: between(scaled<D>(0.45, closed)), y: sum<D>(mouth, scaled<D>(scaled<D>(0.5, along), nose)) },
    { x: between(closed), y: sum<D>(mouth, scaled<D>(along, nose)) },
    { x: between(sum<D>(0.5, scaled<D>(0.5, closed))), y: sum<D>(mouth, scaled<D>(sum<D>(0.5, scaled<D>(0.5, along)), nose)) },
    { x: tip, y: difference<D>(length, scaled<D>(0.2, tip)) },
    { x: scaled<D>(0.7, tip), y: length },
    { x: 0, y: length },
  ]);
}
