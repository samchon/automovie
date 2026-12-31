import type {
  IAutoMovieCreateSourceOracle,
  IAutoMovieGroundQueryPoint,
  IAutoMoviePopulationSlot,
  IAutoMovieSourceOracle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { prepareReadGroundHeight } from "../world-surface-height/prepareReadGroundHeight";
import { preparePopulationSlot } from "./preparePopulationSlot";

export function createSourceOracle(
  props: IAutoMovieCreateSourceOracle.IProps,
): IAutoMovieSourceOracle {
  let surfaces = props.world.surfaces;
  let count: number = surfaces.length;
  let ground = prepareReadGroundHeight(surfaces);
  return {
    distance: (left: IAutoMovieVector3, right: IAutoMovieVector3): number =>
      hypotBinary64(left.x - right.x, left.y - right.y, left.z - right.z),
    groundHeight: (point: IAutoMovieGroundQueryPoint): number => {
      const current = props.world.surfaces;
      if (current !== surfaces || current.length !== count) {
        // Publish only a fully prepared replacement, including an empty world.
        ground = prepareReadGroundHeight(current);
        surfaces = current;
        count = current.length;
      }
      return ground(point) ?? 0;
    },
    populationSlot: (
      id: string,
    ): ((slot: number) => IAutoMoviePopulationSlot) => {
      if (Object.hasOwn(props.populations, id) === false)
        throw new RangeError(`Population "${id}" is unavailable.`);
      return preparePopulationSlot(props.populations[id]!);
    },
  };
}
