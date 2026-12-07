import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieGeometryActorReader,
  IAutoMovieGeometrySelector,
  IAutoMovieVector3,
  IAutoMovieWorldDesign,
} from "@automovie/interface";

import type { IObjectRows } from "./IObjectRows";
import type { ISelectorPlan } from "./ISelectorPlan";
import type { IShotObjects } from "./IShotObjects";
import { bindSelectorPlan } from "./bindSelectorPlan";
import { findCompiledActor } from "./findCompiledActor";
import { memoizeObjectRow } from "./memoizeObjectRow";
import { planSelector } from "./planSelector";
import { prepareActorSelector } from "./prepareActorSelector";
import { prepareActorSpatialReader } from "./prepareActorSpatialReader";
import { prepareObjectRows } from "./prepareObjectRows";
import { prepareOrRefuse } from "./prepareOrRefuse";
import { prepareShotObjects } from "./prepareShotObjects";

/**
 * Bind two selectors so one actor's spatial sample, or one shot's object row,
 * serves both ends at each time. Either end that cannot bind refuses only
 * when read.
 */
export function prepareSelectorPair(
  from: IAutoMovieGeometrySelector,
  to: IAutoMovieGeometrySelector,
  world: Pick<IAutoMovieWorldDesign, "landmarks"> | null,
  shots: ReadonlyMap<string, IAutoMovieCompiledShotSource>,
  shot?: string,
): (t: number) => [IAutoMovieVector3, IAutoMovieVector3] {
  if (from.kind === "actor" && to.kind === "actor" && from.actor === to.actor)
    return prepareOrRefuse(() => {
      const actor: IAutoMovieGeometryActorReader.ICompiledActor =
        findCompiledActor(shots, from.actor, shot);
      const sample = prepareActorSpatialReader(actor).sample;
      const readFrom = prepareActorSelector(from, actor);
      const readTo =
        from.bone === to.bone ? readFrom : prepareActorSelector(to, actor);
      return (t: number): [IAutoMovieVector3, IAutoMovieVector3] => {
        const spatial = sample(t);
        const left: IAutoMovieVector3 = readFrom(spatial);
        return [left, readFrom === readTo ? left : readTo(spatial)];
      };
    });
  const objects: Map<IAutoMovieCompiledShotSource, IShotObjects> = new Map();
  function objectsOf(compiled: IAutoMovieCompiledShotSource): IShotObjects {
    let prepared: IShotObjects | undefined = objects.get(compiled);
    if (prepared === undefined) {
      prepared = prepareShotObjects(compiled);
      objects.set(compiled, prepared);
    }
    return prepared;
  }
  function plan(selector: IAutoMovieGeometrySelector): ISelectorPlan {
    try {
      return planSelector(selector, world, shots, shot, objectsOf);
    } catch (error) {
      return {
        keys: [],
        bind: () => (): never => {
          throw error;
        },
      };
    }
  }
  const left: ISelectorPlan = plan(from);
  const right: ISelectorPlan = plan(to);
  if (left.objects === undefined || left.objects !== right.objects) {
    const readFrom = bindSelectorPlan(left);
    const readTo = bindSelectorPlan(right);
    return (t) => [readFrom(t), readTo(t)];
  }
  const rows: IObjectRows = prepareObjectRows(left.objects, [
    left.keys,
    right.keys,
  ]);
  const readFrom = left.bind(rows.slots[0]!);
  const readTo = right.bind(rows.slots[1]!);
  return (t) => {
    const row = memoizeObjectRow(rows.read, t);
    return [readFrom(t, row), readTo(t, row)];
  };
}
