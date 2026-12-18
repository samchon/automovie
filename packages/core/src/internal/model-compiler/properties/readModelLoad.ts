import type {
  IAutoMovieModelElement,
  IAutoMovieModelLine,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../../rotation/quaternion/multiply";
import type { IModelMember } from "../IModelMember";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import type { IModelLoad } from "./IModelLoad";
import { averageModelPoints } from "./averageModelPoints";

/**
 * Read what a placed part or line states of its weight.
 *
 * As in `mjCGeom::Compile` of MuJoCo `da8449a12f`
 * (`src/user/user_objects.cc`), a stated mass stands in place of a density, a
 * density of 0 gives no mass and a negative one is refused.
 *
 * @param dense Whether the model states an absolute density.
 * @throws {Error} If it states two weights, or one its shape cannot carry.
 */
export function readModelLoad(
  member: IModelMember,
  dense: boolean,
): IModelLoad {
  const stated: IAutoMovieModelElement | IAutoMovieModelLine =
    (member.element ?? member.line)!;
  const mass: number | undefined = member.element?.mass;
  const { share } = stated;
  const like: string | null =
    typeof stated.density === "object" ? stated.density.as : null;
  const density: number | undefined =
    typeof stated.density === "object" ? undefined : stated.density;
  for (const [name, value] of Object.entries({ mass, density, share }))
    if (value !== undefined && !(value >= 0 && value < Infinity))
      throw new Error(`its ${name} of ${value} is negative or not finite`);
  if (member.line !== null && density === 0)
    throw new Error("a line needs a density above 0");
  if (
    [mass, stated.density, share].filter((value) => value !== undefined)
      .length > 1
  )
    throw new Error("it may state only one of mass, density and share");
  if (dense && share !== undefined)
    throw new Error(
      "a model with an absolute density has no total to take a share of",
    );
  const { form, frame } = member;
  if (
    form!.nested !== null &&
    (mass !== undefined ||
      stated.density !== undefined ||
      share !== undefined)
  )
    throw new Error("a nested model states its own mass");
  if (
    form!.solids.length === 0 &&
    (mass !== undefined || like !== null || share !== undefined)
  )
    throw new Error("it is a drawn surface, which bounds no volume to weigh");

  const compose: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareCompose(frame!);
  const solids: IModelLoad.ISolid[] = form!.solids.map(
    (solid: IModelSolid): IModelLoad.ISolid => {
      const placed: IAutoMovieRigidTransform = compose(solid.local);
      return {
        solid,
        centre: preparePoint(placed)(solid.centroid),
        rotation: multiply(placed.rotation, solid.inertiaRotation),
      };
    },
  );
  let volume: number = 0;
  for (const { solid } of solids) volume += solid.volume;
  return {
    id: member.id,
    solids,
    volume,
    centre:
      solids.length === 0
        ? MODEL_ORIGIN.position
        : averageModelPoints(
            solids.map(({ centre, solid }) => [centre, solid.volume]),
            volume,
          ),
    weight: volume * (density ?? 1),
    share: share ?? null,
    mass: mass ?? null,
    like,
  };
}
