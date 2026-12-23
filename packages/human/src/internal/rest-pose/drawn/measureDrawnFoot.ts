import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPreset } from "../../profile-loft/IHumanLoftPreset";
import { placeHumanLoftPart } from "../../profile-loft/placeHumanLoftPart";
import type { IDrawnFoot } from "./IDrawnFoot";

/**
 * Measure the left foot of a drawn body for the floor under its ankle.
 *
 * The heel is broadest behind the ankle and the ball between the roots of the
 * little toe and the big toe, where the metatarsal heads lie. Its station is the
 * root of the big toe, as on a person built from measurements.
 *
 * @param preset The drawing, millimetres left, up and forward over the floor.
 * @returns The calipers in metres from the ankle.
 */
export function measureDrawnFoot(
  { joints, parts }: Pick<IHumanLoftPreset, "joints" | "parts">,
): IDrawnFoot {
  const [left, up, forward]: AutoMovieVector3Tuple = joints.leftFoot!;
  const skin: AutoMovieVector3Tuple[] = Object.entries(parts)
    .filter(([name]): boolean => /^foot$|toe$/.test(name))
    .flatMap(([, part]): AutoMovieVector3Tuple[] => placeHumanLoftPart(part, joints).rows.flat())
    .filter(([, y]): boolean => y < up);
  /** Middle and width of the foot over a stretch of its length. */
  function span(from: number, to: number): { middle: number; breadth: number } {
    const across: number[] = skin.filter(([, , z]): boolean => z >= from && z <= to).map(([x]): number => x);
    const [low, high]: [number, number] = [Math.min(...across), Math.max(...across)];
    return { middle: ((low + high) / 2 - left) / 1000, breadth: (high - low) / 1000 };
  }
  const ball: number = joints.leftHalluxProximal![2];
  return {
    floor: -up / 1000,
    heel: { ...span(-Infinity, forward), station: (Math.min(...skin.map(([, , z]): number => z)) - forward) / 1000 },
    ball: { ...span(joints.leftToe5Proximal![2], ball), station: (ball - forward) / 1000 },
  };
}
