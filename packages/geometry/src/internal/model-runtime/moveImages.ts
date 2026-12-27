import type { IAutoMovieTransform } from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import type { IModelImage } from "./IModelImage";
import type { IModelImages } from "./IModelImages";
import type { IModelMirror } from "./IModelMirror";

/** Move the planes of the mirrors with the model. */
export function moveImages(
  images: IModelImages,
  transform: IAutoMovieTransform,
): IModelImages {
  if (!images.mirrors.length) return images;
  const place = preparePoint({
    position: transform.translation,
    rotation: transform.rotation,
  });
  const moved: ReadonlyMap<IModelMirror, IModelMirror> = new Map(
    images.mirrors.map((mirror) => [
      mirror,
      {
        ...mirror,
        point: place(mirror.point),
        normal: rotateVector(transform.rotation, mirror.normal),
      },
    ]),
  );
  const move = <T extends IModelImage>(
    own: ReadonlyMap<string, T>,
  ): ReadonlyMap<string, T> =>
    new Map(
      [...own].map(([id, image]) => [
        id,
        { ...image, mirror: moved.get(image.mirror)! },
      ]),
    );
  return {
    mirrors: [...moved.values()],
    parts: move(images.parts),
    contacts: move(images.contacts),
    couplings: move(images.couplings),
  };
}
