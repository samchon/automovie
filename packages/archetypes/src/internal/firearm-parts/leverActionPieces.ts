import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodBetween } from "../object-parts/rodBetween";
import { caughtUntil } from "../rig-ties/caughtUntil";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { IPropPieces } from "../stage-prop-parts/IPropPieces";
import { pushedBy } from "../stage-prop-parts/pushedBy";
import { breechBlockPieces } from "./breechBlockPieces";

const { plus, less, times } = MEASURE;

/**
 * A lever action's lever under the grip, which swings down and forward, and the hammer behind
 * the breech, which it lays back to full cock while the block opens the port.
 *
 * @param at The trigger's face and the barrel's rear end along `Z`, metres.
 * @param freed The last travel of the gun's `trigger` at which the sear holds, metres.
 */
export function leverActionPieces(
  { lever, breech }: ILongGunLockSizes,
  at: Readonly<Record<"pull" | "breech", IObjectPart.Measure>>,
  freed: IObjectPart.Measure,
): IPropPieces {
  const block = breechBlockPieces(breech, at.breech, "lever");
  const { radius } = lever;
  const pivot: IObjectPart.Point = [0, times(-1, lever.drop), plus(at.pull, lever.ahead)];
  const loop: IObjectPart.Point = [0, times(-1, lever.depth), less(pivot[2], lever.loop)];
  const foot: IObjectPart.Point = [0, lever.rise, less(at.breech, lever.back)];
  const spur: IObjectPart.Point = [0, lever.spur, plus(foot[2], lever.lean)];
  const held = { type: "span", length: times(2, radius), radius } as const;
  return {
    pieces: {
      ...block.pieces,
      lever: rodBetween(radius, loop, pivot, { matter: "steel", on: "lever" }),
      hammer: rodBetween(radius, foot, spur, { matter: "steel", on: "hammer" }),
    },
    moves: {
      ...block.moves,
      lever: {
        type: "hinge",
        at: pivot,
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        range: [0, lever.swing],
      },
      hammer: {
        type: "hinge",
        at: foot,
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        range: [0, lever.hammer],
      },
    },
    sites: {
      ...block.sites,
      // The fingers push its rear end down and forward, and the thumb draws the spur back.
      lever: {
        matter: "steel",
        on: "lever",
        at: loop,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: held,
      },
      hammer: { matter: "steel", on: "hammer", at: spur, surface: held },
    },
    couplings: [
      ...block.couplings,
      pushedBy({ of: "hammer", stroke: lever.hammer }, { of: "lever", stroke: lever.swing }),
      caughtUntil<string>("hammer", "trigger", freed, [lever.hammer]),
    ],
  };
}
