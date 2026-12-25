import type {
  IAutoMovieCompilerRequest,
  IAutoMovieFilmView,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";

type ISettings = IAutoMovieFilmView["settings"];

interface IOptics {
  /** The settings that the picture is taken with. */
  readonly settings: ISettings;
  readonly optics: Pick<IAutoMovieFilmView, "pupilDiameter" | "exposure">;
}

/**
 * What a setting that cannot be used is taken as: a middle stop of a common lens,
 * half of the frame time of 25 frames in a second, the base speed of a sensor, and
 * the acceptable blur of a sensor 36 mm wide, a 1200th of its width.
 */
const ASSUMED: ISettings = {
  aperture: 5.6,
  shutter: 1 / 50,
  iso: 100,
  circleOfConfusion: 0.03,
};

/**
 * Prepare how a shot is exposed.
 *
 * A setting without a meaning is replaced by an assumed one, and all four are when
 * together they leave the range of numbers. Each replacement is told with its value.
 */
export function prepareOptics(
  request: IAutoMovieCompilerRequest,
  queries: Pick<ReturnType<typeof filmQueries>, "exposure">,
  { lens: { focalLength }, exposure }: Pick<IBinding["shot"], "lens" | "exposure">,
): IFilmResult<IOptics, IOptics> {
  const found: IFindings = { errors: [], warnings: [] };
  function tell(
    segments: readonly string[],
    value: unknown,
    reason: string,
  ): void {
    found.errors.push(
      filmFinding(
        "film.prepare",
        "optics",
        segments,
        value,
        "Photographic settings above zero",
        reason,
        "State the setting of the camera.",
      ),
    );
  }
  function setting(name: keyof ISettings): number {
    if (exposure[name] > 0) return exposure[name];
    tell(
      ["exposure", name],
      exposure[name],
      `The setting has no meaning. ${ASSUMED[name]} is assumed.`,
    );
    return ASSUMED[name];
  }
  const settings: ISettings = {
    aperture: setting("aperture"),
    shutter: setting("shutter"),
    iso: setting("iso"),
    circleOfConfusion: setting("circleOfConfusion"),
  };
  const optics: IOptics["optics"] | null = gather(
    found,
    queries.exposure(request, { settings, focalLength }),
  );
  if (optics) return conclude({ settings, optics }, found);
  tell(["exposure"], exposure, `The settings leave the range of numbers together. An aperture of ${ASSUMED.aperture}, a shutter of ${
    ASSUMED.shutter} s and a speed of ${ASSUMED.iso} are assumed.`);
  const { aperture, shutter, iso } = ASSUMED;
  return conclude(
    {
      settings: ASSUMED,
      optics: {
        pupilDiameter: focalLength / aperture,
        exposure: shutter * iso / (120 * aperture * aperture),
      },
    },
    found,
  );
}
