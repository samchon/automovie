import type { IAutoMovieLight, IAutoMovieMeterIlluminance, IAutoMovieVector3 } from "@automovie/interface";
import { skyIlluminance } from "../daylight-analysis/skyIlluminance";
import { environmentContextSolids } from "../environment-context/environmentContextSolids";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { incidence } from "./incidence";

export function meterIlluminance(
  props: IAutoMovieMeterIlluminance.IProps,
): IAutoMovieMeterIlluminance.IResult {
  const { point }: IAutoMovieMeterIlluminance.IProps = props;
  const normalLength: number = length(props.normal);
  if (normalLength <= 0)
    throw new Error("meterAutoMovieIlluminance: normal must be non-zero.");
  const normal: IAutoMovieVector3 = scale(
    props.normal,
    1 / normalLength,
  );

  const contributions: IAutoMovieMeterIlluminance.IContribution[] =
    props.lights.map(
      (light: IAutoMovieLight): IAutoMovieMeterIlluminance.IContribution => ({
        light: light.id,
        lux:
          light.intensity *
          (0.2126 * light.color.r +
            0.7152 * light.color.g +
            0.0722 * light.color.b) *
          incidence(light, point, normal),
      }),
    );

  const unmetered: IAutoMovieMeterIlluminance.IUnmetered[] = [];
  if (
    props.environment !== undefined &&
    props.environment !== null &&
    props.environment.image !== null
  )
    unmetered.push({ source: "environmentImage", lux: null });
  if (props.daylight !== undefined)
    unmetered.push({
      source: "daylightSky",
      lux: skyIlluminance({
        normal,
        ground: props.daylight.context.ground,
        count: props.daylight.diffuseSamples,
        illuminance: props.daylight.instant.diffuseHorizontalIlluminance,
        solids: environmentContextSolids(props.daylight.context),
      })(point),
    });

  return {
    lux: contributions.reduce(
      (sum: number, entry: IAutoMovieMeterIlluminance.IContribution): number =>
        sum + entry.lux,
      0,
    ),
    contributions,
    unmetered,
  };
}
