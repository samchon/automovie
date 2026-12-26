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
  const centres: number[] = [...new Set(parts.filter((
    { absorption },
  ): boolean => absorption !== OPEN)
    .flatMap(({ absorption }): number[] => absorption.bands.map((
      { hz },
    ): number => hz)))].sort((
      a,
      b,
    ): number => a - b);
  return { bands: centres.map((hz): IAutoMovieSoundAbsorption.IBand => ({
    hz,
    // Shares that add up to one may pass it by a rounding.
    absorption: Math.min(1, parts.reduce((sum, { share, absorption }): number => sum + share * at(absorption, hz), 0)),
  })) };
}

/** The share at a frequency, over the logarithm of the frequency between two centres. */
function at({ bands }: IAutoMovieSoundAbsorption, hz: number): number {
  const next: number = bands.findIndex((band): boolean => band.hz >= hz);
  if (next < 0) return bands.at(-1)!.absorption;
  const above: IAutoMovieSoundAbsorption.IBand = bands[next]!;
  const below: IAutoMovieSoundAbsorption.IBand | undefined = bands[next - 1];
  if (!below) return above.absorption;
  const share: number =
    AutoMovieGeometryMath.log(hz / below.hz) /
    AutoMovieGeometryMath.log(above.hz / below.hz);
  return below.absorption + share * (above.absorption - below.absorption);
}
