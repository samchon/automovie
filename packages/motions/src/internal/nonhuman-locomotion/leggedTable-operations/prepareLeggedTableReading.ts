import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionLegged,
} from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";

/**
 * Prepare a species gait table at one body, once per footfall plan: its
 * limb pairs, whether it is a quadruped, the speed and time scale and the
 * body's tempo. The plan and the pose read the result; nothing reads the
 * table's props again.
 *
 * The scale is dynamic similarity, `sqrt(withers / reference)` (Alexander and
 * Jayes 1983), or 1 for a table stated in absolute units. An unstated tempo
 * is drawn once from the seed, uniform in [-1, 1).
 */
export function prepareLeggedTableReading<
  Gait extends string,
  Effector extends string,
>(
  props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
): ILeggedTableReading<Gait, Effector> {
  const tempo: number =
    props.body.tempo ??
    (props.seed === undefined
      ? 0
      : 2 *
          AutoMovieEngineRandom.createRandom(
            AutoMovieEngineRandom.deriveSeed(props.seed, "legged", "tempo"),
          ).float(0) -
        1);
  const limbs: readonly IAutoMovieGaitTable.ILimb<Effector, string>[] =
    props.table.limbs;
  const quadruped: boolean =
    limbs.length === 4 &&
    (["fore", "hind"] as const).every((pair: "fore" | "hind"): boolean =>
      (["left", "right"] as const).every((side: "left" | "right"): boolean =>
        limbs.some(
          (limb: IAutoMovieGaitTable.ILimb<Effector, string>): boolean =>
            limb.pair === pair && limb.side === side,
        ),
      ),
    );
  return {
    table: props.table,
    pairs: quadruped
      ? ["fore", "hind"]
      : [...new Set(limbs.map((limb): string => limb.pair))],
    quadruped,
    scale:
      props.table.scaling === "absolute"
        ? 1
        : Math.sqrt(props.body.withers / props.table.reference),
    tempo,
    hip: props.body.hip,
    mass: props.body.mass,
  };
}
