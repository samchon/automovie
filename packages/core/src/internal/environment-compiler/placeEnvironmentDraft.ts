import type {
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentFootprint } from "./IEnvironmentFootprint";
import type { IEnvironmentNeed } from "./IEnvironmentNeed";
import type { IEnvironmentTask } from "./IEnvironmentTask";
import { keyEnvironmentResult } from "./keyEnvironmentResult";

/**
 * The results that follow from a draft and its entry's frame alone: its anchors
 * and its plan in the world, and its rooms as they are.
 */
export function placeEnvironmentDraft(
  entry: string,
  draft: IEnvironmentDraft,
): IEnvironmentTask[] {
  const origin: IEnvironmentNeed = {
    id: keyEnvironmentResult("anchor", entry),
    path: "on",
  };
  const tasks: IEnvironmentTask[] = [];
  for (const [name, local] of draft.anchors)
    tasks.push({
      entry,
      section: "place",
      source: local,
      step: {
        id: keyEnvironmentResult("anchor", `${entry}/${name}`),
        needs: [origin],
        run: (read): IAutoMovieTransform => compose(read(origin.id), local),
      },
    });
  const { footprint } = draft;
  if (footprint !== undefined)
    tasks.push({
      entry,
      section: "place",
      source: footprint,
      step: {
        id: keyEnvironmentResult("footprint", entry),
        needs: [origin],
        run: (read): IEnvironmentFootprint =>
          placeFootprint(footprint, read(origin.id)),
      },
    });
  for (const [name, room] of draft.rooms ?? [])
    tasks.push({
      entry,
      section: "place",
      source: room,
      step: {
        id: keyEnvironmentResult("room", `${entry}/${name}`),
        needs: [],
        run: (): unknown => room,
      },
    });
  return tasks;
}

function placeFootprint(
  footprint: IEnvironmentFootprint,
  frame: IAutoMovieTransform,
): IEnvironmentFootprint {
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  return {
    floor: footprint.floor + frame.translation.y,
    rings: footprint.rings.map(
      (ring: readonly IAutoMoviePlanarPoint[]): IAutoMoviePlanarPoint[] =>
        ring.map((point: IAutoMoviePlanarPoint): IAutoMoviePlanarPoint => {
          const at: IAutoMovieVector3 = place({ x: point.x, y: 0, z: point.y });
          return { x: at.x, y: at.z };
        }),
    ),
  };
}
