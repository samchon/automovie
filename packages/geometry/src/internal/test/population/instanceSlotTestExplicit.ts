import type { IAutoMovieInstanceSetPlacement, IAutoMovieQuaternion } from "@automovie/interface";
import { instanceSlotTestPlacement as placement } from "./instanceSlotTestPlacement";

/**
 * Preserve the original oak/elm explicit inputs and missing third slot.
 */
export function instanceSlotTestExplicit(
  quarterAboutX: IAutoMovieQuaternion,
): IAutoMovieInstanceSetPlacement {
  return placement({
    count: 3,
    facingDeg: 0,
    anchor: { x: 10, y: 0, z: 0 },
    variation: {
      scale: { min: 1, max: 1 },
      palette: ["#336633"],
      traits: [{ name: "height", min: 1, max: 2 }],
    },
    layout: {
      kind: "explicit",
      transforms: [
        {
          id: "oak",
          translation: { x: 1, y: 2, z: 3 },
          rotation: quarterAboutX,
          scale: { x: 2, y: 3, z: 4 },
          palette: "#aa0000",
          traits: { height: 9 },
          visible: false,
        },
        {
          id: "elm",
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      ],
    },
  });
}
