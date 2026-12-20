import { AutoMovieGeometryWorldSurfaceHeightOperations } from "@automovie/geometry";
import type {
  IAutoMovieCreateSourceOracle,
  IAutoMovieFormationSlot,
  IAutoMovieGroundQueryPoint,
  IAutoMovieInstanceSlot,
  IAutoMovieSourceOracle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryPopulationRuntime as SharedPopulationRuntime } from "@automovie/geometry";
const compiledFormationSlot = SharedPopulationRuntime.compiledFormationSlot;
const prepareInstanceSlot = SharedPopulationRuntime.prepareInstanceSlot;

const prepareReadGroundHeight = AutoMovieGeometryWorldSurfaceHeightOperations.prepareReadGroundHeight;

export function createSourceOracle(
  props: IAutoMovieCreateSourceOracle.IProps,
): IAutoMovieSourceOracle {
  const ground: (point: IAutoMovieGroundQueryPoint) => number | null =
    prepareReadGroundHeight(props.world.surfaces);
  return {
    distance: (left: IAutoMovieVector3, right: IAutoMovieVector3): number =>
      Math.hypot(left.x - right.x, left.y - right.y, left.z - right.z),
    groundHeight: (point: IAutoMovieGroundQueryPoint): number =>
      ground(point) ?? 0,
    formationSlot: (id: string, slot: number): IAutoMovieFormationSlot => {
      if (Object.hasOwn(props.formationRuntime, id) === false)
        throw new RangeError(`Formation "${id}" is unavailable.`);
      return compiledFormationSlot(props.formationRuntime[id]!, slot);
    },
    instanceSlot: (
      id: string,
    ): ((slot: number) => IAutoMovieInstanceSlot) => {
      if (Object.hasOwn(props.instanceSetRuntime, id) === false)
        throw new RangeError(`Instance set "${id}" is unavailable.`);
      return prepareInstanceSlot(props.instanceSetRuntime[id]!);
    },
  };
}
