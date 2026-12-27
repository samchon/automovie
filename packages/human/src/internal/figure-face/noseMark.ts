import type { IFaceFrame } from "./IFaceFrame";
import type { IFaceMark } from "./IFaceMark";

/**
 * Draw the nose as a flat-sided pyramid that stands on the head. No weight moves it.
 *
 * Each side has corners of its own, so that light tells the sides apart.
 *
 * Own: its lengths are a convention of the drawing that was measured on nobody.
 */
export function noseMark({ size, nose }: IFaceFrame): IFaceMark {
  const half: number = HALF * size.x;
  const base: number = -SUNK * size.z;
  const corners: readonly (readonly number[])[] = [
    [half, 0, base], [0, half, base], [-half, 0, base], [0, -half, base],
  ];
  const tip: readonly number[] = [0, 0, TIP * size.z];
  const faces: readonly (readonly number[])[] = [
    ...corners.flatMap((corner, i) => [corner, corners[(i + 1) % corners.length]!, tip]),
    corners[0]!, corners[3]!, corners[2]!,
    corners[0]!, corners[2]!, corners[1]!,
  ];
  return {
    id: "face.nose", site: nose, material: "nose",
    mesh: {
      positions: faces.flat(), indices: faces.map((_, i) => i), normals: null, uvs: null, skin: null,
    },
  };
}

/** Half the diagonal of the base, a share of the breadth of the head. */
const HALF: number = 0.055;

/** Height of the tip over the head, a share of its depth. */
const TIP: number = 0.055;

/** How deep the base lies in the head, a share of its depth. */
const SUNK: number = 0.01;
