import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { product } from "./product";
import { tubeVolume } from "./tubeVolume";

/**
 * A round body turned about its own `+Y` from its outline, solid or with a bore through it.
 *
 * @param outline The heights from low to high with the outer radius and the bore at each, metres.
 * @param more Its place, matter and mass, and the `arc` it covers, degrees from `+X` toward `+Z`.
 */
export function turnedPiece(
  outline: readonly [ITurnedStation, ITurnedStation, ...ITurnedStation[]],
  more: Omit<IObjectPart.IPiece, "shape" | "volume"> & {
    readonly arc?: {
      readonly from: IObjectPart.Measure;
      readonly to: IObjectPart.Measure;
    };
  },
): IObjectPart.IPiece {
  const { arc, ...rest } = more;
  // A pipe of the mean radii stands for each stretch in the share of the mass.
  const mean = (left: IObjectPart.Measure, right: IObjectPart.Measure): IObjectPart.Measure =>
    scaled<string>(0.5, sum<string>(left, right));
  const whole: IObjectPart.Measure = outline
    .slice(1)
    .map((upper, index): IObjectPart.Measure => {
      const lower: ITurnedStation = outline[index]!;
      return tubeVolume(
        mean(lower.radius, upper.radius),
        mean(lower.bore ?? 0, upper.bore ?? 0),
        difference<string>(upper.y, lower.y),
      );
    })
    .reduce((left, right) => sum<string>(left, right));
  return {
    ...rest,
    shape: {
      type: "tube",
      stations: outline.map(({ y, radius, bore = 0 }) => ({
        y,
        outer: radius,
        inner: bore,
      })),
      ...(arc !== undefined ? { arc } : {}),
    },
    volume:
      arc !== undefined
        ? product<string>(1 / 360, difference<string>(arc.to, arc.from), whole)
        : whole,
  };
}

interface ITurnedStation {
  readonly y: IObjectPart.Measure;
  readonly radius: IObjectPart.Measure;
  readonly bore?: IObjectPart.Measure;
}
