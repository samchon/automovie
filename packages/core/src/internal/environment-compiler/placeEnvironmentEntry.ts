import type {
  IAutoMovieEnvironmentPlace,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { keyModelShape } from "../model-compiler/keyModelShape";
import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentNeed } from "./IEnvironmentNeed";
import type { IEnvironmentTask } from "./IEnvironmentTask";
import { keyEnvironmentResult } from "./keyEnvironmentResult";

/**
 * The frame of an entry in the world, as `on * offset * turn * inverse(by)`.
 *
 * A placement as the product of the frames above it follows `get_local_placement`
 * of IfcOpenShell `5104651894` (`ifcopenshell/util/placement.py`), in idea only.
 *
 * @param entry The entry's id.
 * @param place Its admitted place.
 * @param root The environment's world frame.
 * @param draft Its content, which has the anchor that `by` names.
 */
export function placeEnvironmentEntry(
  entry: string,
  place: IAutoMovieEnvironmentPlace,
  root: IAutoMovieTransform,
  draft: IEnvironmentDraft,
): IEnvironmentTask {
  const on: string | undefined = draft.on?.anchor ?? place.on;
  const shift: IAutoMovieTransform = of(
    place.offset ?? { x: 0, y: 0, z: 0 },
    place.turn ?? { x: 0, y: 0, z: 0, w: 1 },
  );
  const local: IAutoMovieTransform =
    place.by === undefined
      ? shift
      : compose(shift, invert(draft.anchors.get(place.by)!));
  const needs: readonly IEnvironmentNeed[] =
    on === undefined
      ? []
      : [
          {
            id: keyEnvironmentResult("anchor", on),
            path: draft.on?.path ?? "on",
          },
        ];
  return {
    entry,
    section: draft.on === undefined ? "place" : "content",
    source: keyModelShape(on === undefined ? { root, local } : { local }),
    step: {
      id: keyEnvironmentResult("anchor", entry),
      needs,
      run: (read): IAutoMovieTransform =>
        compose(on === undefined ? root : read(needs[0]!.id), local),
    },
  };
}

function invert(frame: IAutoMovieTransform): IAutoMovieTransform {
  const back: IAutoMovieRigidTransform = inverse({
    position: frame.translation,
    rotation: frame.rotation,
  });
  return of(back.position, back.rotation);
}
