import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/**
 * The cast base of a desk stand: a plinth line over the rubber, straight flanks and a rounded top
 * edge.
 *
 * @param base Its radius at its foot and at its top, and the heights of both over the table.
 */
export function drawDeskBase<D extends string>(base: {
  readonly foot: IDetailForm.Length<D>;
  readonly top: IDetailForm.Length<D>;
  readonly low: IDetailForm.Length<D>;
  readonly high: IDetailForm.Length<D>;
}): ReturnType<typeof AutoMovieArchetypeSketch.revolve<D>> {
  const { foot, top, low } = base;
  const rise = difference<D>(base.high, low);
  const point = (toTop: number, share: number, up: number) => ({
    x: scaled<D>(share, sum<D>(scaled<D>(difference<D>(1, toTop), foot), scaled<D>(toTop, top))),
    y: sum<D>(low, scaled<D>(up, rise)),
  });
  return AutoMovieArchetypeSketch.revolve<D>([
    point(0, 0.985, 0),
    point(0, 1, 0.06),
    point(0.1, 1, 0.12),
    point(0.12, 0.985, 0.16),
    point(0.7, 0.985, 0.74),
    point(0.9, 0.975, 0.9),
    point(1, 0.94, 1),
  ]);
}
