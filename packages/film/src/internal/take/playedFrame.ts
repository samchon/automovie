import type {
  IAutoMovieFilmLayer,
  IAutoMovieFilmStack,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import { addressText } from "../staged/addressText";

/**
 * A frame as it was played, to compare two productions up to a join.
 *
 * The view of a staged scene holds its whole motion, and that of a branch differs
 * after the join. So the motion is left out. Its bodies and relations have their
 * names in place of their numbers, because a later change may renumber them, and a
 * body that does not exist at the instant is not listed.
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
  const { bodies, relations } = staged.motion;
  return {
    ...layer,
    view: {
      ...view,
      staged: {
        bodies: staged.sample.bodies.flatMap((state, i): object[] =>
          state.type === "present"
            ? [{ id: bodies[i]!.id, rig: bodies[i]!.rig.digest, ...state }]
            : [],
        ),
        relations: [...staged.sample.relations].map((number): string =>
          addressText(relations[number]!.statement),
        ),
      },
    },
  };
}
