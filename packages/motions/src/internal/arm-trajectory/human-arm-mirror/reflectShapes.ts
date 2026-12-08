import type { IShapes } from "./IShapes";
import { flip as humanArmMirrorFlip } from "./flip";
import { reflectedHull as humanArmMirrorReflectedHull } from "./reflectedHull";
import { turn as humanArmMirrorTurn } from "./turn";

/**
 * A segment's shape list reflected, a fresh list.
 */
export function reflectShapes(shapes: IShapes): IShapes {
  return shapes.map((shape: IShapes[number]): IShapes[number] => {
    const transform: IShapes[number]["transform"] = {
      ...shape.transform,
      position: humanArmMirrorFlip(shape.transform.position),
      rotation: humanArmMirrorTurn(shape.transform.rotation),
    };
    return shape.kind === "hull"
      ? { ...shape, transform, ...humanArmMirrorReflectedHull(shape) }
      : { ...shape, transform };
  });
}
