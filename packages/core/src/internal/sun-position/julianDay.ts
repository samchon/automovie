import type { IAutoMovieSolveSunPosition } from "@automovie/interface";

/*
 * Julian Day of a proleptic Gregorian UTC instant (Meeus 1998, equation 7.1),
 * including the fraction of the day.
 */
export function julianDay(utc: IAutoMovieSolveSunPosition.IUtc): number {
  const late: boolean = utc.month > 2;
  const year: number = late ? utc.year : utc.year - 1;
  const month: number = late ? utc.month : utc.month + 12;
  const century: number = Math.floor(year / 100);
  const gregorian: number = 2 - century + Math.floor(century / 4);
  const day: number =
    utc.day + (utc.hour + (utc.minute + utc.second / 60) / 60) / 24;
  return (
    Math.floor(365.25 * (year + 4716)) +
    Math.floor(30.6001 * (month + 1)) +
    day +
    gregorian -
    1524.5
  );
}
