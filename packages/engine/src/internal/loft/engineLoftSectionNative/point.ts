import type { IAutoMovieLoftViewRead } from "@automovie/interface";

import { declares } from "./declares";
import { need } from "./need";
import { valued } from "./valued";
import { section } from "./section";
import { chainPoint } from "./chainPoint";
import { pointFrom } from "./pointFrom";
import { prepare } from "./prepare";

/** Prepare a native section's point reader. */
export function point(
  inputs: IAutoMovieLoftViewRead.IValues,
): (phi: number) => [number, number] {
  if (declares(inputs)) return chainPoint(section(need(valued(inputs))));
  return pointFrom(prepare(inputs));
}
