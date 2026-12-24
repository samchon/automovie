import type { IAutoMovieResolvedFrame, IAutoMovieResolvedStaging, IAutoMovieStagingResult } from "@automovie/interface";

import { refuseWay } from "../path-laying/refuseWay";
import type { IContactSides } from "./IContactSides";

const PRODUCER = "AutoMovieKinematicsContactPlacing.place";

/** Tell which frame of a relation has a rest place, as the site at which a chain of its rig ends. */
export function findContactSides(staging: IAutoMovieResolvedStaging, statement: number): IAutoMovieStagingResult<IContactSides> {
  const { frames, address } = staging.statements[statement]!;
  const name: string = address.path.join("/");
  const [a, b] = [frames[0]!, frames[1]!];
  const find = (frame: IAutoMovieResolvedFrame): number => (frame.type === "fixed" && frame.body >= 0 && frame.site >= 0
    ? staging.bodies[frame.body]!.rig.ends.findIndex(({ site }) => site === frame.site)
    : -1);
  const ends: readonly [number, number] = [find(a), find(b)];
  if (ends[0] === -1 && ends[1] === -1)
    return refuseWay(PRODUCER, {
      kind: "missing",
      value: name,
      expected: "A frame at the site of an end of its rig, which states a rest place",
      reason: `${name} lets a direction rest, and neither of its frames is the site at which a chain ends.`,
      fix: "State an end with its rest place in the rig, or hold the direction at a value.",
    }, ["statements", statement]);
  // @todo Let two ends rest against each other. Both then stand at their rest places, and the
  // reach of both chains limits the place. Two ends of one body that meet need it.
  if (ends[0] !== -1 && ends[1] !== -1)
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: name,
      expected: "One frame at an end and another one that it stands on",
      reason: `Both frames of ${name} are ends of chains, and a place between two of them is not chosen yet.`,
      fix: "Hold the direction at a value.",
    }, ["statements", statement]);
  const first: boolean = ends[0] !== -1;
  const [tip, ground] = first ? [a, b] : [b, a];
  if (tip.type !== "fixed" || ground.type !== "fixed")
    return refuseWay(PRODUCER, {
      kind: "unsupported",
      value: ground.type,
      expected: "A ground that is rigid in a link or in the world",
      reason: `The frame on which ${name} rests follows a rule or a loose part, and no place on it is chosen yet.`,
      fix: "Name a site or an offset from one.",
    }, ["statements", statement]);
  const end: number = first ? ends[0] : ends[1];
  return { success: true, value: { first, tip, ground, end, chain: staging.bodies[tip.body]!.rig.ends[end]! } };
}
