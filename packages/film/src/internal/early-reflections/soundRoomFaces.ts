import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieSoundAbsorption,
  IAutoMovieSoundRoomFace,
  IAutoMovieVector3,
} from "@automovie/interface";

const { cross, length, subtract } = AutoMovieGeometryVector3;

/** What an empty passage takes. */
const OPEN: IAutoMovieSoundAbsorption = {
  bands: [{ hz: 1000, absorption: 1 }],
};

/**
 * Take the faces that close a room of a building as those by which it sounds.
 *
 * Composite openings take the area-weighted mean absorption of their filled
 * parts and uncovered open share, with octave-band absorption interpolated over
 * log frequency between declared band centres.
 *
 * @reference [Sabine (1922), "Collected Papers on Acoustics"](https://archive.org/details/collectedpaperso00sabi):
 *   area-weighted mean absorption of composite room surfaces
 * @reference [Kuttruff, "Room Acoustics"](https://doi.org/10.1201/9781315372150):
 *   band-wise room surface absorption interpolated over log frequency
 */
export function soundRoomFaces(
  faces: readonly IAutoMovieEnvironmentRoomFace[],
  absorptionOf: (
    material: AutoMovieModelMaterial,
  ) => IAutoMovieSoundAbsorption | null,
): IAutoMovieSoundRoomFace[] {
  function known(
    material: AutoMovieModelMaterial | null,
  ): IAutoMovieSoundAbsorption | null {
    return material === null ? null : absorptionOf(material);
  }
  function opening(
    { outline, fill }: IAutoMovieEnvironmentRoomFace.IOpening,
  ): IAutoMovieSoundAbsorption | null {
    const covered: number = fill.reduce(
      (sum, { area }): number => sum + area,
      0,
    );
    // Parts that stand before one another cover no more than the opening.
    const whole: number = Math.max(areaOf(outline), covered);
    const parts: ICovered[] = [];
    for (const { material, area } of fill) {
      const absorption: IAutoMovieSoundAbsorption | null = known(material);
      if (absorption === null) return null;
      parts.push({ share: area / whole, absorption });
    }
    return parts.length === 0
      ? OPEN
      : average([...parts, { share: 1 - covered / whole, absorption: OPEN }]);
  }
  return faces.map((
    { id, outline, material, holes, openings },
  ): IAutoMovieSoundRoomFace => ({
    id, outline, absorption: known(material),
    patches: [
      ...openings.map((place): IAutoMovieSoundRoomFace.IPatch => ({ outline: place.outline, absorption: opening(place) })),
      ...holes.map((hole): IAutoMovieSoundRoomFace.IPatch => ({ outline: hole, absorption: OPEN })),
    ],
  }));
}

/** A material with the share of an opening that it covers. */
interface ICovered {
  readonly share: number;
  readonly absorption: IAutoMovieSoundAbsorption;
}

/** The area of a flat outline in square metres. */
function areaOf(outline: readonly IAutoMovieVector3[]): number {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (let index: number = 2; index < outline.length; ++index) {
    const turn: IAutoMovieVector3 = cross(
      subtract(outline[index - 1]!, outline[0]!),
      subtract(outline[index]!, outline[0]!),
    );
    x += turn.x;
    y += turn.y;
    z += turn.z;
  }
  return length({ x, y, z }) / 2;
}

/** The shares of several surfaces side by side, at every centre that one of them names. */
function average(parts: readonly ICovered[]): IAutoMovieSoundAbsorption {
  const uniqueCentres: Set<number> = new Set();
  const partHz: Float64Array[] = new Array(parts.length);
  for (let p: number = 0; p < parts.length; ++p) {
    const { absorption } = parts[p]!;
    const bands = absorption.bands;
    const hzArr: Float64Array = new Float64Array(bands.length);
    for (let i: number = 0; i < bands.length; ++i) {
      const hz: number = bands[i]!.hz;
      hzArr[i] = hz;
      if (absorption !== OPEN) uniqueCentres.add(hz);
    }
    partHz[p] = hzArr;
  }
  const centres: number[] = [...uniqueCentres].sort((a, b): number => a - b);
  const logByHz: Map<number, number> = new Map();
  for (const hz of centres) logByHz.set(hz, AutoMovieGeometryMath.log(hz));
  const preparedParts: {
    readonly share: number;
    readonly bands: readonly IAutoMovieSoundAbsorption.IBand[];
    readonly hzArr: Float64Array;
    readonly logHz: Float64Array;
    readonly invSpan: Float64Array;
    cursor: number;
  }[] = parts.map(({ share, absorption }, p) => {
    const bands: readonly IAutoMovieSoundAbsorption.IBand[] = absorption.bands;
    const hzArr: Float64Array = partHz[p]!;
    const count: number = bands.length;
    const logHz: Float64Array = new Float64Array(count);
    const invSpan: Float64Array = new Float64Array(count);
    for (let i: number = 0; i < count; ++i) {
      const hz: number = hzArr[i]!;
      let logged: number | undefined = logByHz.get(hz);
      if (logged === undefined) {
        logged = AutoMovieGeometryMath.log(hz);
        logByHz.set(hz, logged);
      }
      logHz[i] = logged;
      if (i > 0) invSpan[i] = 1 / (logged - logHz[i - 1]!);
    }
    return { share, bands, hzArr, logHz, invSpan, cursor: 0 };
  });

  const bands: IAutoMovieSoundAbsorption.IBand[] = new Array(centres.length);
  for (let c: number = 0; c < centres.length; ++c) {
    const hz: number = centres[c]!;
    const logCentre: number = logByHz.get(hz)!;
    let sum: number = 0;
    for (const part of preparedParts) {
      const partBands = part.bands;
      const count: number = partBands.length;
      while (part.cursor < count && part.hzArr[part.cursor]! < hz)
        ++part.cursor;
      let value: number;
      if (part.cursor >= count) {
        value = partBands[count - 1]!.absorption;
      } else if (part.cursor === 0) {
        value = partBands[0]!.absorption;
      } else {
        const above = partBands[part.cursor]!;
        const below = partBands[part.cursor - 1]!;
        const share: number =
          (logCentre - part.logHz[part.cursor - 1]!) *
          part.invSpan[part.cursor]!;
        value = below.absorption + share * (above.absorption - below.absorption);
      }
      sum += part.share * value;
    }
    // Shares that add up to one may pass it by a rounding.
    bands[c] = { hz, absorption: Math.min(1, sum) };
  }
  return { bands };
}
