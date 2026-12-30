import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A long gun's receiver behind its barrel, the barrel's line at `y = 0`.
 *
 * One with a breech block has a channel for it, whose right wall leaves a port behind the
 * barrel. A bolt action's is open above the bolt and on its right, where the handle lifts and
 * slides, over the magazine's well. A muzzle-loader's is the solid stock behind the breech.
 *
 * @param span Its rear end, its front end at the barrel and the height of its top, metres.
 */
export function longGunReceiver(
  type: "bolt" | "block" | "solid",
  build: AutoMovieArchetypeLongGun.IPartBuild,
  { bolt, breech }: ILongGunLockSizes,
  span: Readonly<Record<"back" | "front" | "top", Measure>>,
  matter: IObjectPart.Matter,
): Record<string, IObjectPart.IPiece> {
  const { back, front, top } = span;
  const w: Measure = times(0.5, build.receiverWidth);
  const low: Measure = times(-0.5, build.receiverHeight);
  const block = (
    [left, right]: readonly [Measure, Measure],
    [bottom, upper]: readonly [Measure, Measure],
    end: Measure = front,
  ): IObjectPart.IPiece =>
    boxPiece([less(right, left), less(upper, bottom), less(end, back)], {
      matter,
      at: [times(0.5, plus(left, right)), times(0.5, plus(upper, bottom)), times(0.5, plus(end, back))],
    });
  switch (type) {
    case "solid":
      return { receiver: block([times(-1, w), w], [low, top]) };
    case "block": {
      const c: number = breech.radius;
      return {
        "receiver-over": block([times(-1, w), w], [c, top]),
        "receiver-under": block([times(-1, w), w], [low, times(-1, c)]),
        "receiver-left": block([c, w], [times(-1, c), c]),
        "receiver-side": block([times(-1, w), times(-1, c)], [times(-1, c), c], less(front, breech.port)),
      };
    }
    case "bolt": {
      const well: Measure = times(0.5, bolt.stack);
      return {
        "receiver-left": block([bolt.radius, w], [times(-1, bolt.radius), top]),
        "receiver-keel-left": block([well, w], [low, times(-1, bolt.radius)]),
        "receiver-keel-right": block([times(-1, w), times(-1, well)], [low, times(-1, bolt.radius)]),
        "receiver-floor": block([times(-1, well), well], [low, times(-1, bolt.floor)]),
      };
    }
  }
}
