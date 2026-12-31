import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/** The lashings of the arm: shares of its long end, and the turns of each. */
const LASHED = [0.12, 0.3, 0.5, 0.72, 0.94] as const;
const TURNS = 4;

/**
 * The lashed arm of a siege engine up local `+Y` from its short end, its axle at zero.
 *
 * @param long,short Its two ends from the axle.
 * @param butt,tip Its radii up to the axle and at the end of its long arm.
 */
export function siegeArmForm<Dimension extends string>({
  long,
  short,
  butt,
  tip,
}: Readonly<
  Record<"long" | "short" | "butt" | "tip", IDetailForm.Length<Dimension>>
>): IDetailForm.Form<Dimension> {
  return AutoMovieArchetypeSketch.revolve<Dimension>([
    { x: 0, y: scaled(-1, short) },
    { x: scaled(0.9, butt), y: scaled(-1, short) },
    { x: butt, y: difference(scaled(0.1, butt), short) },
    { x: butt, y: 0 },
    ...LASHED.flatMap((share) => {
      const wood = sum(scaled(difference<Dimension>(1, share), butt), scaled(share, tip));
      return Array.from({ length: TURNS + 1 }, (_, turn) => {
        const at = (rise: number) => sum(
          scaled(share, long),
          scaled(scaled<Dimension>(0.12, difference<Dimension>(
            sum<Dimension>(turn, rise), scaled<Dimension>(0.5, TURNS),
          )), wood),
        );
        return turn === TURNS
          ? [{ x: wood, y: at(0) }]
          : [{ x: wood, y: at(0) }, { x: scaled(1.05, wood), y: at(0.3) }, { x: scaled(1.05, wood), y: at(0.7) }];
      }).flat();
    }),
    { x: tip, y: difference(long, scaled(0.1, tip)) },
    { x: scaled(0.9, tip), y: long },
    { x: 0, y: long },
  ]);
}
