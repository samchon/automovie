import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { readXpbdArticulationPointChange } from "./readXpbdArticulationPointChange";
import { readXpbdSpatialImpulse } from "./readXpbdSpatialImpulse";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import type { IRespondXpbdArticulationMove } from "./IRespondXpbdArticulationMove";
import type { IRespondXpbdArticulationPrepared } from "./IRespondXpbdArticulationPrepared";
import type { IRespondXpbdArticulationTouched } from "./IRespondXpbdArticulationTouched";
import type { RespondXpbdArticulationFactor } from "./RespondXpbdArticulationFactor";
import { addRespondXpbdArticulation } from "./addRespondXpbdArticulation";
import { prepareRespondXpbdArticulationAdvance } from "./prepareRespondXpbdArticulationAdvance";
import { prepareRespondXpbdArticulationLimit } from "./prepareRespondXpbdArticulationLimit";

/**
 * The response of the impulses' trees to the impulses acting together: one
 * propagation per impulse through its tree's factor, summed per tree, and the
 * row's generalised inverse mass read from the sum.
 */
export function prepareRespondXpbdArticulationRespond(
  factor: RespondXpbdArticulationFactor,
  touched: readonly IRespondXpbdArticulationTouched[],
  owners: readonly (number | undefined)[],
): (
  impulses: readonly AutoMovieEngineXpbdWorld.IPointImpulse[],
) => AutoMovieEngineXpbdWorld.IPointResponse | null {
  return (impulses) => {
    const rows: {
      at: number;
      tree: IRespondXpbdArticulationPrepared;
      state: number;
      arm: IAutoMovieVector3;
      direction: IAutoMovieVector3;
    }[] = [];
    for (const impulse of impulses) {
      const at: number | undefined = owners[impulse.body.handle];
      if (at === undefined) return null;
      const tree: IRespondXpbdArticulationPrepared | null = touched[at]!.prepared;
      if (tree === null) return null;
      rows.push({
        at,
        tree,
        state: tree.tree.places[impulse.body.handle]!,
        arm: subtractVector3(impulse.point, tree.tree.origin),
        direction: impulse.direction,
      });
    }
    // Each touched tree's move, in the trees' order.
    const moves: (IRespondXpbdArticulationMove | undefined)[] = touched.map(
      (): undefined => undefined,
    );
    for (const { at, tree, state, arm, direction } of rows) {
      const response: AutoMovieEngineXpbdArticulation.IResponse = tree.propagate(
        {
          state,
          impulse: readXpbdSpatialImpulse(
            arm,
            direction,
          ),
        },
      );
      const sum: IRespondXpbdArticulationMove | undefined = moves[at];
      moves[at] =
        sum === undefined
          ? { change: response.change, rates: response.rates }
          : {
              change: addRespondXpbdArticulation(sum.change, response.change),
              rates: addRespondXpbdArticulation(sum.rates, response.rates),
            };
    }

    // The row's generalised inverse mass: each impulse's direction against the
    // displacement of its point under all of them.
    let weight: number = 0;
    for (const { at, state, arm, direction } of rows)
      weight += dotVector3(
        direction,
        readXpbdArticulationPointChange(
          moves[at]!.change[state]!,
          arm,
        ),
      );
    return {
      weight,
      limit: prepareRespondXpbdArticulationLimit(factor, touched, moves),
      apply: prepareRespondXpbdArticulationAdvance(touched, moves),
    };
  };
}
