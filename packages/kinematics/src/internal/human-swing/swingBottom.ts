import { AutoMoviePhysicsApparatusOperations as Apparatus } from "@automovie/physics";

import type { ISwingClock } from "./ISwingClock";

/** Seconds of the free swing at which `bottom1`, `bottom2` and on come; undefined for any other name. */
export function swingBottom({ length, free }: ISwingClock, name: string): number | undefined {
  const pass: string | undefined = /^bottom([1-9]\d*)$/.exec(name)?.[1];
  return pass === undefined ? undefined : Apparatus.preparePendulum({ length, ...free })!.bottom(Number(pass));
}
