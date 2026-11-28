import {
  type IAutoMovieCreateSourceOracle,
  IAutoMovieFormationSlot,
  IAutoMovieInstanceSlot,
  IAutoMovieSourceOracle,
} from "@automovie/interface";

import { readGroundHeight } from "../../space/world/internal/readGroundHeight";
import { compiledFormationSlot } from "./compiledFormationSlot";
import { instanceSlot } from "./instanceSlot";

/*
 * Build the deterministic helpers a shot source reads through its build
 * context.
 *
 * A shot source asks where one member of a formation or instance set stands
 * while the builder is still compiling the shot, so the answer has to be the
 * one the compiled runtime holds. Both slot helpers regenerate from the
 * compiled records the source's context carries, never from the designs beside
 * them: a formation member stands on the terrain snapshot its unit was compiled
 * against, and an instance member selects from the compiled prototype table,
 * which already counts the default once. Distance is Euclidean in metres, and
 * ground height is the first world surface under the point or zero over none.
 *
 * An id with no compiled record refuses with a `RangeError` naming it,
 * including an id that only an inherited object property would otherwise
 * answer.
 *
 * The oracle keeps references to the three props, not copies, so it answers
 * from whatever those records hold when each method is called. Slot indices are
 * passed through to the slot regenerators, which own their range checks.
 * Parameter props.world: World whose surfaces answer ground height.
 * Parameter props.formationRuntime: Compiled formations by id.
 * Parameter props.instanceSetRuntime: Compiled instance sets by id.
 * Returns: The oracle a shot source's build context exposes.
 */
export function createSourceOracle(
  props: IAutoMovieCreateSourceOracle.IProps,
): IAutoMovieSourceOracle {
  return {
    distance: (
      left: ICreateSourceOracleDistanceLeft,
      right: ICreateSourceOracleDistanceRight,
    ): number =>
      Math.hypot(left.x - right.x, left.y - right.y, left.z - right.z),
    groundHeight: (point: ICreateSourceOracleGroundHeightPoint): number =>
      readGroundHeight(props.world.surfaces, point) ?? 0,
    formationSlot: (id: string, slot: number): IAutoMovieFormationSlot => {
      if (Object.hasOwn(props.formationRuntime, id) === false)
        throw new RangeError(`Formation "${id}" is unavailable.`);
      return compiledFormationSlot(props.formationRuntime[id]!, slot);
    },
    instanceSlot: (id: string, slot: number): IAutoMovieInstanceSlot => {
      if (Object.hasOwn(props.instanceSetRuntime, id) === false)
        throw new RangeError(`Instance set "${id}" is unavailable.`);
      return instanceSlot(props.instanceSetRuntime[id]!, slot);
    },
  };
}

interface ICreateSourceOracleDistanceLeft {
  x: number;
  y: number;
  z: number;
}

interface ICreateSourceOracleDistanceRight {
  x: number;
  y: number;
  z: number;
}

interface ICreateSourceOracleGroundHeightPoint {
  x: number;
  z: number;
}
