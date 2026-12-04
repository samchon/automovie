import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieGaitTable, IAutoMovieMotionLegged } from "@automovie/interface";
import type { ILeggedTableReading } from "./ILeggedTableReading";

export function readLeggedTable<Gait extends string, Effector extends string>(
  props: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
): ILeggedTableReading<Gait, Effector> {
  let tempo: number = props.body.tempo ?? 0;
  if (props.body.tempo === undefined && props.seed !== undefined) {
    const seed: string = AutoMovieEngineRandom.deriveSeed(
      props.seed,
      "legged",
      "tempo",
    );
    tempo = 2 * AutoMovieEngineRandom.createRandom(seed).float(0) - 1;
  }
  const limbs: readonly IAutoMovieGaitTable.ILimb<Effector, string>[] =
    props.table.limbs;
  const pairs: readonly string[] = [
    ...new Set(limbs.map((limb): string => limb.pair)),
  ];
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
    pairs: quadruped ? ["fore", "hind"] : pairs,
    quadruped,
    scale: scale(props.table, props.body.withers),
    tempo,
    hip: props.body.hip,
    mass: props.body.mass,
  };
}

function scale(
  table: Pick<IAutoMovieGaitTable, "scaling" | "reference">,
  withers: number,
): number {
  return table.scaling === "absolute"
    ? 1
    : Math.sqrt(withers / table.reference);
}
