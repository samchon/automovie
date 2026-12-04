import { AutoMovieEngineQuaternion } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import { AutoMovieArchetypeEscalatorData } from "./AutoMovieArchetypeEscalatorData";

import type { AutoMovieArchetypeEscalator } from "../../architecture/AutoMovieArchetypeEscalator";

/** Derive the step band from an escalator's recorded dimensions. */
export function profileEscalatorArchetype(
  escalator: Pick<AutoMovieArchetype<AutoMovieArchetypeEscalator.Affordance, AutoMovieArchetypeEscalator.Dimension>, "dimensions">,
): AutoMovieArchetypeEscalator.IProfile {
  const d: Readonly<Partial<Record<AutoMovieArchetypeEscalator.Dimension, number>>> =
    escalator.dimensions;
  const angle: number = d.incline! * AutoMovieEngineQuaternion.DEG2RAD;
  const curves: number =
    (d.lowerRadius! + d.upperRadius!) * (1 - Math.cos(angle));
  const straight: number = (d.rise! - curves) / Math.sin(angle);
  if (straight <= 0)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "escalator",
      axis: "rise",
      value: d.rise!,
      feasible: { kind: "range", minimum: curves, maximum: null, unit: "m" },
      reason:
        "the rise does not leave a straight run between the transition curves",
      fix: "give a rise above the two transitions' combined height",
    });
  const flat: number = d.level! * AutoMovieArchetypeEscalatorData.PITCH;
  return {
    pitch: AutoMovieArchetypeEscalatorData.PITCH,
    angle,
    flat,
    lower: d.lowerRadius!,
    upper: d.upperRadius!,
    straight,
    length: 2 * flat + (d.lowerRadius! + d.upperRadius!) * angle + straight,
    rise: d.rise!,
    speed: d.speed!,
    handrail: d.handrail!,
    rail: d.width! / 2 + AutoMovieArchetypeEscalatorData.RAIL_OFFSET,
  };
}
