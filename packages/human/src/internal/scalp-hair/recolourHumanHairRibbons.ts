import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { colourHumanHair } from "./colourHumanHair";

/** Repaint the front and back of a cut carried entirely by thickened ribbons. */
export function recolourHumanHairRibbons(
  { strands, shade }: IHumanScalpHair,
  blend: IHumanHairBlend | null,
): number[] {
  const points: Float32Array = colourHumanHair(strands, shade.sky, blend);
  const back: number = 2 * points.length;
  const colors: number[] = new Array<number>(2 * back);
  for (let i: number = 0; i < points.length; i += 3)
    for (let axis: number = 0; axis < 3; ++axis) {
      const value: number = points[i + axis]!;
      const corner: number = 2 * i + axis;
      colors[corner + 3] = value;
      colors[corner] = value;
      colors[back + corner + 3] = value;
      colors[back + corner] = value;
    }
  return colors;
}
