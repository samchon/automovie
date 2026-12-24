import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";
import type { IContactSides } from "./IContactSides";

/**
 * Tell which frame of a relation has a rest place, as the site at which a chain of its rig ends.
 *
 * Where both have one, the second frame is the end and stands on the first one.
 */
export function findContactSides(
  staging: IAutoMovieResolvedStaging,
  statement: number,
): IAutoMovieStagingResult<IContactSides> {
  const { frames, address } = staging.statements[statement]!;
  const name: string = address.path.join("/");
  const find = (frame: IAutoMovieResolvedFrame): number => (frame.type === "fixed" && frame.body >= 0 && frame.site >= 0
    ? staging.bodies[frame.body]!.rig.ends.findIndex(
        ({ site }) => site === frame.site,
      )
    : -1);
  const ends: readonly [number, number] = [find(frames[0]!), find(frames[1]!)];
  const first: boolean = ends[1] === -1;
  const [tip, ground] = first
    ? [frames[0]!, frames[1]!]
    : [frames[1]!, frames[0]!];
  const end: number = first ? ends[0] : ends[1];
  if (end === -1 || tip.type !== "fixed")
    return refuseWay("AutoMovieKinematicsContactPlacing.place", {
      kind: "missing",
      value: name,
      expected: "A frame at the site of an end of its rig, which states a rest place",
      reason: `${name} lets a direction rest, and neither of its frames is the site at which a chain ends. It rests where the movement has it.`,
      fix: "State an end with its rest place in the rig, or hold the direction at a value.",
    }, ["statements", statement]);
  return {
    success: true,
    value: {
      first,
      tip,
      ground,
      end,
      chain: staging.bodies[tip.body]!.rig.ends[end]!,
      follows: ends[0] !== -1 && ends[1] !== -1,
    },
  };
}
