import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSampleRoot } from "../keyframes/motion-sampling/prepareSampleRoot";
import type { IObjectRows } from "./IObjectRows";
import type { ObjectRowReader } from "./ObjectRowReader";
import { actorPosition } from "./actorPosition";
import { memoizeObjectRow } from "./memoizeObjectRow";
import { nodeTransformKeys } from "./nodeTransformKeys";
import { prepareActorSample } from "./prepareActorSample";
import { prepareObjectRows } from "./prepareObjectRows";
import { prepareOrRefuse } from "./prepareOrRefuse";
import { prepareShotObjects } from "./prepareShotObjects";
import { requireModel } from "./requireModel";

/**
 * Bind the root positions of several actors in one shot, projecting only their
 * node channels once per time. A missing actor refuses when read.
 */
export function preparePositions(
  compiled: IAutoMovieCompiledShotSource,
  actors: readonly string[],
): (t: number) => IAutoMovieVector3[] {
  if (actors.length === 0) return () => [];
  const rows: IObjectRows = prepareObjectRows(
    prepareShotObjects(compiled),
    actors.map(nodeTransformKeys),
  );
  const reads: ((t: number, row: ObjectRowReader) => IAutoMovieVector3)[] =
    actors.map((actor: string, index: number) =>
      prepareOrRefuse(() => {
        const node = compiled.scene.nodes.find((item) => item.id === actor);
        if (node === undefined)
          throw new Error(
            `Actor "${actor}" does not exist in shot "${compiled.shot.id}" in current compiled scenes. Compile the owning shot or correct the selector.`,
          );
        return prepareActorSample(
          requireModel(compiled, node),
          rows.slots[index]!,
          prepareSampleRoot,
          (): IAutoMovieTransform | null => node.pose?.root ?? null,
          actorPosition,
        ).sample;
      }),
    );
  return (t: number): IAutoMovieVector3[] => {
    const row: ObjectRowReader = memoizeObjectRow(rows.read, t);
    return reads.map((read) => read(t, row));
  };
}
