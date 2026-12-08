import type { IAutoMovieLoftViewRead } from "@automovie/interface";

import { chainPoint } from "./chainPoint";
import { declares } from "./declares";
import { need } from "./need";
import { pointFrom } from "./pointFrom";
import { prepare } from "./prepare";
import { section } from "./section";
import { valued } from "./valued";

/** Prepare a native section's point reader. */
export function point(
  inputs: IAutoMovieLoftViewRead.IValues,
): (phi: number) => [number, number] {
  if (declares(inputs)) return chainPoint(section(need(valued(inputs))));
  return pointFrom(prepare(inputs));
}
