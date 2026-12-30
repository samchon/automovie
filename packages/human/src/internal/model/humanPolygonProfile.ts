import type {
  IAutoMovieHumanBranch,
  IAutoMovieHumanJointRange,
  IAutoMovieRig,
} from "@automovie/interface";

import type { IHumanFigure } from "../figure-rig/IHumanFigure";
import { admitFigureBranches } from "../figure-rig/admitFigureBranches";
import { extendFigureRig } from "../figure-rig/extendFigureRig";
import { figureJoints } from "../figure-rig/figureJoints";
import { figureLinks } from "../figure-rig/figureLinks";
import type { shoulderBorder } from "../figure-rig/shoulderBorder";
import { humanJointLimits } from "../humanoid-rom/humanJointLimits";
import type { IHumanPolygonContactProfile } from "./IHumanPolygonContactProfile";

/**
 * The solids and joints that decide which polygon parts can meet, without the weight, the
 * strength and the skin that the whole rig of the person needs.
 */
export function humanPolygonProfile(
  { solids, axes, jointRanges, branches }: humanPolygonProfile.IInput,
  readBorder: typeof shoulderBorder,
): IHumanPolygonContactProfile {
  const rig: IAutoMovieRig = {
    type: "rig",
    id: "human",
    links: figureLinks({ solids, segments: null }),
    joints: figureJoints(
      { solids, person: null, axes, limits: humanJointLimits(jointRanges) },
      [],
      undefined,
      readBorder,
    ),
  };
  if (!branches?.length) return rig;
  // The drawing already tells which of them it leaves out.
  const { value } = admitFigureBranches(
    branches,
    new Set(rig.links.map(({ id }) => id)),
    "human.polygon",
  );
  return extendFigureRig(rig, value).rig;
}

export namespace humanPolygonProfile {
  export interface IInput extends Pick<IHumanFigure, "solids" | "axes"> {
    /** Joints that go otherwise than usual, where that is stated. */
    readonly jointRanges: readonly IAutoMovieHumanJointRange[] | undefined;

    /** The attached parts, where there are any. */
    readonly branches: readonly IAutoMovieHumanBranch[] | undefined;
  }
}
