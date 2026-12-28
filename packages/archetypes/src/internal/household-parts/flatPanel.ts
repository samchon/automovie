import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { product } from "../object-parts/product";

type Measure = IObjectPart.Measure;

/** Both directions along an axis. */
const SIDES = [1, -1] as const;

/**
 * A flat textile that lies on the origin, its width along `X` and its length along `Z`.
 *
 * @param size Its width, thickness and length, metres.
 * @param arealMass Its mass, kilograms per square metre.
 * @param rims How its edges round off, from the middle layer out to both faces: the height
 *   from the middle layer and the inset from the sides there, both of the thickness.
 */
export function flatPanel(
  size: IObjectPart.Point,
  arealMass: Measure,
  rims: readonly { readonly up: number; readonly inset: number }[] = [{ up: 0.5, inset: 0 }],
): Pick<IObjectPart.IPiece, "shape" | "matter" | "volume" | "kg"> {
  const [width, thickness, length] = size;
  const side = (sign: 1 | -1, whole: Measure, inset: number): Measure =>
    scaled<string>(
      sign,
      difference<string>(scaled<string>(0.5, whole), scaled<string>(inset, thickness)),
    );
  return {
    shape: {
      type: "convex",
      points: rims.flatMap(({ up, inset }) =>
        SIDES.flatMap((x) =>
          SIDES.flatMap((y) =>
            SIDES.map((z) => ({
              x: side(x, width, inset),
              y: scaled<string>(0.5 + y * up, thickness),
              z: side(z, length, inset),
            })),
          ),
        ),
      ),
    },
    matter: "fabric",
    volume: product<string>(width, thickness, length),
    kg: product<string>(arealMass, width, length),
  };
}
