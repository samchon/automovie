import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { IBodyImage } from "./IBodyImage";
import { imageBody } from "./imageBody";

/** Show each rig through each of its symmetries once, however many spans or bodies ask for it. */
export function prepareImages(): typeof imageBody {
  const known: Map<IAutoMovieResolvedRig, Map<string, IBodyImage | null>> = new Map();
  return (rig, symmetry, hand, side) => {
    const own: Map<string, IBodyImage | null> = known.get(rig) ?? new Map();
    known.set(rig, own);
    const name: string = nameOf(symmetry, hand, side);
    const image: IBodyImage | null | undefined = own.get(name);
    if (image !== undefined) return image;
    const shown: IBodyImage | null = imageBody(rig, symmetry, hand, side);
    own.set(name, shown);
    return shown;
  };
}

/** The mirror of the frames shows only a body without a symmetry of its own. */
function nameOf(
  symmetry: number,
  hand: 1 | -1,
  { x, y, z, w }: IAutoMovieQuaternion,
): string {
  return symmetry < 0 && hand < 0
    ? `${symmetry}/${hand}/${x}/${y}/${z}/${w}`
    : `${symmetry}/${hand}`;
}
