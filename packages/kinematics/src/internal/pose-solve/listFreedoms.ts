import type { IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { refuseWay } from "../path-laying/refuseWay";
import type { IPoseProblem } from "./IPoseProblem";
import { coordinateRange } from "./coordinateRange";
import { prepareComfort } from "./prepareComfort";
import { reachOfRig } from "./reachOfRig";

/** Greatest turn of one step, radians. A linear step is wrong by about an eighth there. */
const TURN: number = 0.5;

/** Greatest shift of one step, as a part of the reach. */
const SHIFT: number = 0.5;

const DEGREE: number = 180 / Math.PI;

/** What the unknowns of a part are, body by body and in the order of the costs. */
export function listFreedoms(
  { staging, part, near, costs, habits }: AutoMovieKinematicsPoseSolve.IProps,
): IAutoMovieStagingResult<Pick<IPoseProblem, "bodies" | "freedoms">> {
  const open: ReadonlySet<number> = new Set(habits);
  const bodies: IPoseProblem.IBody[] = [];
  const freedoms: IPoseProblem.IFreedom[] = [];
  for (const [index, { body, root, coordinates }] of part.unknowns.entries()) {
    const { rig, id } = staging.bodies[body]!;
    const start: IAutoMovieResolvedPose.IBody | undefined = near.bodies.find((one) => one.body === body);
    if (start === undefined)
      return refuseWay("AutoMovieKinematicsPoseSolve.solve", {
        kind: "missing", value: body, expected: `The pose of ${id} before the solve`,
        reason: `The part has unknowns of ${id}, and near does not say where it is.`,
        fix: "Give its base, the result of an earlier part or its rest values.",
      }, ["part", "unknowns", index]);
    const reach: number = reachOfRig(rig);
    const first: number = freedoms.length;
    const place: number = bodies.length;
    const add = (one: Omit<IPoseProblem.IFreedom, "body" | "cost" | "habit">): void => {
      freedoms.push({ ...one, body: place, cost: costs[freedoms.length]!, habit: open.has(freedoms.length) });
    };
    if (root)
      for (let axis: number = 0; axis < 6; ++axis)
        add(axis < 3
          ? { kind: "shift", axis, coordinate: -1, scale: 1, width: 2 * reach, step: SHIFT * reach, comfort: null }
          : { kind: "spin", axis: axis - 3, coordinate: -1, scale: DEGREE, width: 2 * Math.PI, step: TURN, comfort: null });
    const columns: Int32Array = new Int32Array(rig.coordinates.length).fill(-1);
    for (const coordinate of coordinates) {
      const { unit, least, most } = rig.coordinates[coordinate]!;
      const turns: boolean = unit === "deg";
      const scale: number = turns ? DEGREE : 1;
      columns[coordinate] = freedoms.length;
      add({
        kind: turns ? "turn" : "slide", axis: -1, coordinate, scale, step: turns ? TURN : SHIFT * reach,
        width: Math.min((most - least) / scale, turns ? 2 * Math.PI : 2 * reach),
        comfort: open.has(freedoms.length) ? prepareComfort(coordinateFreedomOf(rig, coordinate), 1 / scale) : null,
      });
    }
    const inside: Float64Array = start.values.slice();
    for (const coordinate of coordinates) {
      const range = coordinateRange(rig, coordinate, inside);
      inside[coordinate] = Math.min(Math.max(inside[coordinate]!, range.least), range.most);
    }
    bodies.push({ body, rig, root, first, columns, reach, near: inside });
  }
  const light: number = costs.findIndex((cost: number): boolean => cost <= 0);
  if (costs.length !== freedoms.length || light >= 0)
    return refuseWay("AutoMovieKinematicsPoseSolve.solve", {
      kind: "conflict", value: light < 0 ? costs.length : costs[light]!, expected: `${freedoms.length} costs above 0`,
      reason: light < 0 ? `There are ${freedoms.length} unknowns and ${costs.length} costs.` : `The unknown ${light} costs nothing, so no answer is the nearest.`,
      fix: "Give each unknown of the part its cost, in their order.",
    }, light < 0 ? ["costs"] : ["costs", light]);
  return { success: true, value: { bodies, freedoms } };
}
