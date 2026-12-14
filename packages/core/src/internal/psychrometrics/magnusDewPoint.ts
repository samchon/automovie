import { MAGNUS_A } from "./MAGNUS_A";
import { MAGNUS_B } from "./MAGNUS_B";

export function magnusDewPoint(
  temperature: number,
  relativeHumidity: number,
): number {
  if (relativeHumidity <= 0 || relativeHumidity > 1)
    throw new Error(
      `a dew point needs a relative humidity within (0, 1], but was ${relativeHumidity}`,
    );
  const gamma: number =
    Math.log(relativeHumidity) +
    (MAGNUS_A * temperature) / (MAGNUS_B + temperature);
  return (MAGNUS_B * gamma) / (MAGNUS_A - gamma);
}
