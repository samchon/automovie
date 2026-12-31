import type {
  IAutoMovieFilmLayer,
  IAutoMovieFilmStack,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import { addressText } from "../staged/addressText";
import { playedHistory } from "./playedHistory";

/**
 * A frame as it was played, to compare two productions up to a join.
 *
 * The view of a staged scene holds its whole motion, and that of a branch differs
 * after the join. So the motion is left out. Its bodies and relations have their
 * names in place of their numbers, because a later change may renumber them, and a
 * body that does not exist at the instant is not listed. A surface that retains
 * marks also depends on the earlier paths up to its handoff.
 */
export function playedFrame(
  { picture, ...frame }: IAutoMovieProductionReader.IFrame,
): Omit<IAutoMovieProductionReader.IFrame, "picture"> & { readonly picture: unknown } {
  switch (picture.type) {
    case "gap":
      return { ...frame, picture };
    case "play":
      return { ...frame, picture: played(picture) };
    case "blend":
      return {
        ...frame,
        picture: {
          ...picture,
          outgoing: played(picture.outgoing),
          incoming: played(picture.incoming),
        },
      };
    case "stack":
      return {
        ...frame,
        picture: {
          ...picture,
          layers: picture.layers.map(
            ({ layer, ...share }: IAutoMovieFilmStack.IShare): object => ({
              ...share,
              layer: played(layer),
            }),
          ),
        },
      };
  }
}

function played(layer: IAutoMovieFilmLayer): object {
  const { staged, ...view } = layer.view;
  if (!staged) return layer;
  const { bodies, relations, layers, history, carried } = staged.motion;
  let surfaces: Set<number> | undefined;
  function hasLayer(body: number): boolean {
    if (!layers?.length) return false;
    if (!surfaces) {
      surfaces = new Set();
      for (const surface of layers) surfaces.add(surface.body);
    }
    return surfaces.has(body);
  }
  return {
    ...layer,
    view: {
      ...view,
      staged: {
        bodies: staged.sample.bodies.flatMap((state, i): object[] => {
          if (state.type !== "present") return [];
          const { id, rig } = bodies[i]!;
          const prior = (history?.bodies[i] ?? carried?.[i] ?? -1) >= 0 && (
            hasLayer(i) ||
            rig.rig.materials?.some((one): boolean => (one.pressed?.keeps ?? 0) > 0)
          ) ? playedHistory(staged.motion, i) : undefined;
          return [{ id, rig: rig.digest, ...state, ...(prior?.length && { history: prior }) }];
        }),
        relations: [...staged.sample.relations].map((number): string =>
          addressText(relations[number]!.statement),
        ),
      },
    },
  };
}
