import type {
  IAutoMovieHumanJawPose,
  IAutoMovieHumanTonguePose,
} from "@automovie/interface";

import { HUMAN_RIG_CONTROLS_ANGLES } from "../kinematics/rig-controls/HUMAN_RIG_CONTROLS_ANGLES";
import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterLayout } from "./IHumanParameterLayout";
import type { IHumanParameterRange } from "./IHumanParameterRange";
import type { IHumanParameterRule } from "./IHumanParameterRule";

/**
 * Compile the expanded joint paths once. Jaw distances use the author
 * contract because the polygon rig's approximate hinge limits do not apply
 * to a registered jaw. Tongue weights are independent of joint angles.
 */
export const HUMAN_PARAMETER_POSE: IHumanParameterGroup = ((): IHumanParameterGroup => {
  const fields: Record<string, IHumanParameterRule> = {};
  const groups: Map<string, Record<string, IHumanParameterRule>> = new Map();
  for (const { parts, minimum, maximum } of HUMAN_RIG_CONTROLS_ANGLES.values()) {
    let branch: Record<string, IHumanParameterRule> = fields;
    let path: string = "";
    for (const part of parts.slice(0, -1)) {
      path += "." + part;
      let child: Record<string, IHumanParameterRule> | undefined = groups.get(path);
      if (child === undefined) {
        child = {};
        groups.set(path, child);
        branch[part] = {
          type: "group",
          fields: child,
          optional: part !== "left" && part !== "right",
        };
      }
      branch = child;
    }
    branch[parts[parts.length - 1]!] = { type: "range", min: minimum, max: maximum, optional: true };
  }
  const jaw: IHumanParameterLayout<IAutoMovieHumanJawPose> = {
    opening: { type: "range", min: 0, max: Number.MAX_VALUE, optional: true },
    protrusion: { type: "range", min: 0, max: Number.MAX_VALUE, optional: true },
    lateralExcursion: { type: "range", min: -25, max: 25, optional: true },
  };
  const weight: IHumanParameterRange & { optional: true } =
    { type: "range", min: -1, max: 1, optional: true };
  const tongue: IHumanParameterLayout<IAutoMovieHumanTonguePose> = {
    protrusion: weight,
    height: weight,
    lateral: weight,
    tipElevation: weight,
    tipLateral: weight,
    curl: weight,
    roll: weight,
    width: weight,
    press: { type: "range", min: 0, max: 1, optional: true },
  };
  const head: Record<string, IHumanParameterRule> = groups.get(".head")!;
  head.jaw = { type: "group", fields: jaw, optional: true };
  head.tongue = { type: "group", fields: tongue, optional: true };
  return { type: "group", fields, optional: true };
})();
