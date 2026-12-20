import { AutoMovieGeometryViewAxisJet } from "@automovie/geometry";
import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

/**
 * Generate a skin-owned proximal path and its C2 handoff to the independent bone path.
 */
export function humanNativeControlLawRoot(
  skin: IAutoMovieViewAxis.IAxis,
  bone: IAutoMovieViewAxis.IAxis,
  rail: number,
  release: number,
): IAutoMovieViewAxis.IAxis {
  if (release <= rail) throw new Error("root release must follow its rail");
  if (skin === bone) return skin;
  function weight(station: number): readonly [number, number, number] {
    if (station <= rail) return [0, 0, 0];
    if (station >= release) return [1, 0, 0];
    const length: number = release - rail;
    const t: number = (station - rail) / length;
    return [
      t * t * t * (10 + t * (-15 + 6 * t)),
      (30 * t * t * (1 - t) ** 2) / length,
      (60 * t * (1 - t) * (1 - 2 * t)) / length ** 2,
    ];
  }
  function compatible(
    a: IAutoMovieLoftSectionFrame,
    b: IAutoMovieLoftSectionFrame,
  ): void {
    if (
      ![...a.origin, ...b.origin, ...a.u, ...a.v, ...b.u, ...b.v].every((
        value: number,
      ): boolean => Math.abs(value) !== Infinity) ||
      ![0, 1, 2].every(
        (k: number): boolean =>
          Math.abs(a.u[k]! - b.u[k]!) <= 64 * Number.EPSILON &&
          Math.abs(a.v[k]! - b.v[k]!) <= 64 * Number.EPSILON,
      )
    )
      throw new Error(
        "root skin and bone require the same oriented section planes",
      );
  }
  return {
    at: (station: number): IAutoMovieLoftSectionFrame => {
      // Past the release the path is the bone's alone: the skin path is not read there, so the two need one set of
      // section planes only where both contribute. A person's knee turns at another arclength than the original's, and
      // the two paths' planes differ through that turn although the skin's weight is nothing there.
      if (station >= release) return bone.at(station);
      const a: IAutoMovieLoftSectionFrame = skin.at(station);
      const b: IAutoMovieLoftSectionFrame = bone.at(station);
      compatible(a, b);
      const h: number = weight(station)[0];
      return {
        origin: a.origin.map(
          (x: number, k: number): number => x + h * (b.origin[k]! - x),
        ) as [number, number, number],
        u: b.u,
        v: b.v,
      };
    },
    jet: (station: number, parameter): IAutoMovieViewAxisJet.IJet | null => {
      if (station >= release) return bone.jet?.(station, parameter) ?? null;
      const skinJet: IAutoMovieViewAxisJet.IJet | null =
        skin.jet?.(station) ?? null;
      const boneJet: IAutoMovieViewAxisJet.IJet | null =
        bone.jet?.(station) ?? null;
      if (skinJet === null || boneJet === null) return null;
      const a: IAutoMovieViewAxisJet.IJet = skinJet;
      const b: IAutoMovieViewAxisJet.IJet = boneJet;
      compatible(a.value, b.value);
      const [h, h1, h2]: readonly [number, number, number] = weight(station);
      function origin(order: 0 | 1 | 2): [number, number, number] {
        return [0, 1, 2].map((k: number): number => {
          const d: number = b.value.origin[k]! - a.value.origin[k]!;
          const d1: number = b.first.origin[k]! - a.first.origin[k]!;
          const d2: number = b.second.origin[k]! - a.second.origin[k]!;
          return order === 0
            ? a.value.origin[k]! + h * d
            : order === 1
              ? a.first.origin[k]! + h1 * d + h * d1
              : a.second.origin[k]! + h2 * d + 2 * h1 * d1 + h * d2;
        }) as [number, number, number];
      }
      return AutoMovieGeometryViewAxisJet.parameter(
        {
          value: { origin: origin(0), u: b.value.u, v: b.value.v },
          first: { origin: origin(1), u: b.first.u, v: b.first.v },
          second: { origin: origin(2), u: b.second.u, v: b.second.v },
        },
        parameter,
        station,
      );
    },
  };
}
