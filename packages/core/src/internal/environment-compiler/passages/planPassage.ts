import type {
  IAutoMovieEnvironmentPassage,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { of } from "../../rigid-transforms/transform/of";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentFlight } from "../IEnvironmentFlight";
import { sizeEnvironmentFlight } from "../sizeEnvironmentFlight";
import type { IPassageLeg } from "./IPassageLeg";
import type { IPassagePlan } from "./IPassagePlan";

/**
 * Lay a passage between its two landings.
 *
 * Ported from `createPassage` of automovie `aae68a6b2c`
 * (`building-construction`).
 *
 * @param passage The passage.
 * @param from The landing at its `from`.
 * @param to The landing at its `to`.
 * @param openings Which of its ends lie at an opening, which it meets square.
 * @param report Takes the findings.
 */
export function planPassage(
  passage: IAutoMovieEnvironmentPassage,
  from: IAutoMovieTransform,
  to: IAutoMovieTransform,
  openings: readonly ("from" | "to")[],
  report: (finding: IEnvironmentFinding) => void,
): IPassagePlan | undefined {
  const { form } = passage;
  const turned: boolean =
    form.type === "stairs" && from.translation.y > to.translation.y;
  const start: IAutoMovieVector3 = (turned ? to : from).translation;
  const end: IAutoMovieVector3 = (turned ? from : to).translation;
  const x: number = end.x - start.x;
  const z: number = end.z - start.z;
  const run: number = Math.hypot(x, z);
  const rise: number = end.y - start.y;
  if (run <= ENVIRONMENT_TOUCH) {
    report({
      kind: "site",
      axis: "to",
      value: run,
      reason: `"${passage.from}" and "${passage.to}" lie at one place of the plan`,
      fix: "move one end away from the other",
    });
    return undefined;
  }
  let refused: boolean = false;
  for (const side of openings) {
    const normal: IAutoMovieVector3 = rotateVector(
      (side === "from" ? from : to).rotation,
      { x: 0, y: 0, z: 1 },
    );
    const alignment: number = Math.abs(
      (x * normal.x + z * normal.z) / (run * Math.hypot(normal.x, normal.z)),
    );
    if (alignment >= 1 - ENVIRONMENT_TOUCH) continue;
    refused = true;
    report({
      kind: "site",
      axis: side,
      value: Math.acos(alignment) / DEG2RAD,
      reason: `the passage meets the wall of "${passage[side]}" ${Math.acos(alignment) / DEG2RAD} degrees off square`,
      fix: "move the other end straight in front of the opening",
    });
  }
  let legs: IPassageLeg[] = [];
  switch (form.type) {
    case "bridge":
    case "ramp": {
      const climb: number = form.type === "bridge" ? 0 : rise;
      if (form.type === "bridge" && Math.abs(rise) > ENVIRONMENT_TOUCH) {
        refused = true;
        report({
          kind: "site",
          axis: "to",
          value: rise,
          reason: `a bridge is level, and "${passage.to}" lies ${rise} m above "${passage.from}"`,
          fix: "level the ends or state a ramp or stairs",
        });
      }
      if (
        form.type === "ramp" &&
        form.maximumSlope !== undefined &&
        Math.abs(rise) / run > form.maximumSlope + ENVIRONMENT_TOUCH
      ) {
        refused = true;
        report({
          kind: "site",
          axis: "form.maximumSlope",
          value: Math.abs(rise) / run,
          reason: `the ramp climbs ${Math.abs(rise) / run} m for each metre`,
          fix: "move the ends apart or closer in height, or allow more",
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: form.maximumSlope,
            unit: "",
          },
        });
      }
      legs = [
        {
          name: "deck",
          from: 0,
          to: run,
          fromHeight: 0,
          toHeight: climb,
          fromBottom: -form.thickness,
          toBottom: climb - form.thickness,
        },
      ];
      break;
    }
    case "stairs": {
      if (rise <= ENVIRONMENT_TOUCH) {
        report({
          kind: "site",
          axis: "to",
          value: rise,
          reason: `stairs climb, and "${passage.from}" and "${passage.to}" lie at one height`,
          fix: "state a bridge or part the heights",
        });
        return undefined;
      }
      const flight: IEnvironmentFlight | null = sizeEnvironmentFlight(
        form.steps,
        rise,
        { run },
        "form.steps",
        report,
      );
      if (flight === null) return undefined;
      const { count, riser, going } = flight;
      legs = Array.from({ length: count }, (_, at): IPassageLeg => {
        const height: number = (at + 1) * riser;
        return {
          name: `step${at + 1}`,
          from: at * going,
          to: (at + 1) * going,
          fromHeight: height,
          toHeight: height,
          fromBottom: 0,
          toBottom: 0,
        };
      });
      break;
    }
    default: {
      const type: unknown = (form as { readonly type?: unknown }).type;
      report({
        kind: "parameter",
        axis: "form.type",
        value: type,
        reason: `"${String(type)}" is no passage form`,
        fix: 'state "bridge", "ramp" or "stairs"',
      });
      return undefined;
    }
  }
  if (refused) return undefined;
  return {
    foot: of(
      start,
      axisAngle({ x: 0, y: 1, z: 0 }, Math.atan2(x, z) / DEG2RAD),
    ),
    legs,
  };
}
