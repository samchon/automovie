import type {
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose } from "../../rigid-transforms/transform/compose";
import { identity } from "../../rigid-transforms/transform/identity";
import { of } from "../../rigid-transforms/transform/of";
import { identity as unturned } from "../../rotation/quaternion/identity";
import { BUILDING_ROOT } from "../buildings/BUILDING_ROOT";
import type { IBuildingPiece } from "../buildings/IBuildingPiece";
import { pieceEnvironmentLeaves } from "../pieceEnvironmentLeaves";
import type { ILiftPlan } from "./ILiftPlan";
import type { ILiftStop } from "./ILiftStop";
import { nameLiftSpace } from "./nameLiftSpace";

/**
 * Everything visible of a lift, with the car at the lowest stop, from where its
 * travel counts.
 *
 * @param plan The lift.
 * @param stops Its stops from the lowest up.
 * @param shaft The free shaft, or `null` inside a building.
 * @param slab The landing of every stop, or `null` for a building's floors.
 */
export function pieceLift(
  { car, doors, middle, call }: ILiftPlan,
  stops: readonly ILiftStop[],
  shaft: IAutoMovieModel | null,
  slab: IAutoMovieModel | null,
): IBuildingPiece[] {
  const pieces: IBuildingPiece[] = [];
  if (shaft !== null)
    put("walls", "lift shaft", BUILDING_ROOT, identity(), shaft, false);
  put("cab", "lift car", BUILDING_ROOT, raise(stops[0]!.height), car.fixed, true);
  pieces.push(
    ...pieceEnvironmentLeaves(
      under("cab"),
      "lift car door",
      BUILDING_ROOT,
      car.leaves,
    ),
  );
  for (const { id, height } of stops) {
    const space: string = nameLiftSpace(id);
    const floor: IAutoMovieTransform = raise(height);
    if (slab !== null)
      put(`${space}/landing`, "lift landing", space, floor, slab, true);
    put(
      `${space}/doors`,
      "lift door frame",
      space,
      compose(floor, of({ x: 0, y: 0, z: middle }, unturned())),
      doors.frame!,
      false,
    );
    pieces.push(
      ...pieceEnvironmentLeaves(
        under(`${space}/doors`),
        "lift door leaf",
        space,
        doors.leaves,
      ),
    );
    if (call !== null)
      put(
        `${space}/call`,
        "lift call plate",
        space,
        compose(floor, call.frame),
        call.model,
        true,
      );
  }
  return pieces;

  function put(
    id: string,
    kind: string,
    space: string,
    transform: IAutoMovieTransform,
    look: IAutoMovieModel,
    prop: boolean,
  ): void {
    pieces.push({ id, kind, parent: BUILDING_ROOT, space, transform, look, prop });
  }
}

/** The names of what joints move below the piece that carries them. */
function under(name: string): (joint: string | null) => string {
  return (joint: string | null): string =>
    joint === null ? name : `${name}/${joint}`;
}

function raise(height: number): IAutoMovieTransform {
  return of({ x: 0, y: height, z: 0 }, unturned());
}
