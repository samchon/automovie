import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { refuseWay } from "../path-laying/refuseWay";
import type { StagedFinding } from "../staged-answers/StagedFinding";

/**
 * Complete a question that does not say where a body is or what a freedom costs, and tell it.
 *
 * Such a body begins at the origin of the world with its rest values.
 */
export function settleQuestion(
  props: AutoMovieKinematicsPoseSolve.IProps,
  findings: StagedFinding[],
): AutoMovieKinematicsPoseSolve.IProps {
  const { staging, part, near, costs } = props;
  const added: IAutoMovieResolvedPose.IBody[] = [];
  let count: number = 0;
  for (const [index, { body, root, coordinates }] of part.unknowns.entries()) {
    count += (root ? 6 : 0) + coordinates.length;
    if (near.bodies.some((one) => one.body === body)) continue;
    const { id, rig } = staging.bodies[body]!;
    added.push({
      body,
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      values: Float64Array.from(rig.coordinates, ({ rest }): number => rest),
      velocity: null,
      rates: null,
    });
    findings.push(...refuseWay("AutoMovieKinematicsPoseSolve.solve", {
      kind: "missing", value: body, expected: `The pose of ${id} before the solve`,
      reason: `The part has unknowns of ${id}, and near does not say where it is. It begins at the origin of the world with its rest values.`,
      fix: "Give its base, the result of an earlier part or its rest values.",
    }, ["part", "unknowns", index]).errors.map((one): StagedFinding => ({ ...one, severity: "warning" })));
  }

  const light: number = costs.findIndex((cost: number): boolean => !(cost > 0));
  const sound: boolean = costs.length === count && light < 0;
  if (!sound)
    findings.push(...refuseWay("AutoMovieKinematicsPoseSolve.solve", {
      kind: "conflict", value: light < 0 ? costs.length : costs[light]!, expected: `${count} costs above 0`,
      reason: light < 0 ? `There are ${count} unknowns and ${costs.length} costs. One that has none costs ${COST}.` : `The unknown ${light} costs nothing, so no answer is the nearest. It costs ${COST} here.`,
      fix: "Give each unknown of the part its cost, in their order.",
    }, light < 0 ? ["costs"] : ["costs", light]).errors);
  return {
    ...props,
    near: added.length === 0 ? near : { bodies: [...near.bodies, ...added] },
    costs: sound
      ? costs
      : Float64Array.from(
          { length: count },
          (_: unknown, unknown: number): number => ((costs[unknown] ?? 0) > 0
            ? costs[unknown]!
            : COST),
        ),
  };
}

/** Cost of a freedom that has none of its own. */
const COST: number = 1;
