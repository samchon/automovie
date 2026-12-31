import type { IStandingBodies } from "../IStandingBodies";
import type { PartWay } from "./PartWay";

/** Declare the directions of local +Y and +X in the enclosing frame. */
export function facing(
  out: PartWay,
  along: PartWay = out === "+x" || out === "-x" ? "+z" : "+x",
): Required<IStandingBodies.IFacing> {
  return { out: WAYS[out], along: WAYS[along] };
}

const WAYS: Readonly<Record<PartWay, readonly [number, number, number]>> = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};
