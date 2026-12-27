import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import type { ITurnedSection } from "./ITurnedSection";

/** The integrals between two circles about the origin and two latitudes in degrees. */
export function ballSection(
  latitude: { readonly from: number; readonly to: number },
  inner: number,
  outer: number,
): ITurnedSection {
  const [from, to] = [latitude.from, latitude.to].map((degrees) => {
    const angle: number = degrees * (Math.PI / 180);
    return {
      angle,
      sine: sinBinary64(angle),
      cosine: Math.abs(degrees) === 90 ? 0 : cosBinary64(angle),
    };
  }) as [IEdge, IEdge];
  /** The integral of a power of the radius, less one, between the circles. */
  const radial = (power: number): number => {
    let [large, small] = [outer, inner];
    for (let i: number = 1; i < power; ++i) {
      large *= outer;
      small *= inner;
    }
    return (large - small) / power;
  };
  const between = (read: (edge: IEdge) => number): number => read(to) - read(from);
  const fifth: number = radial(5);
  return {
    base: 0,
    out: radial(3) * between(({ sine }) => sine),
    outOut: radial(4) * between(({ angle, sine, cosine }) => (angle + sine * cosine) / 2),
    outOutOut: fifth * between(({ sine }) => sine - sine * sine * sine / 3),
    outUp: radial(4) * between(({ sine }) => sine * sine / 2),
    outUpUp: fifth * between(({ sine }) => sine * sine * sine / 3),
    outOutUp: fifth * between(({ cosine }) => -cosine * cosine * cosine / 3),
  };
}

interface IEdge {
  readonly angle: number;
  readonly sine: number;
  readonly cosine: number;
}
