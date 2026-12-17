import type {
  IAutoMovieModelSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { UP } from "../../vectors/vector3/UP";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelContext } from "../IModelContext";
import { orientModelAnchor } from "../orientModelAnchor";
import { placeModelAnchor } from "../placeModelAnchor";
import { createModelBar, type IModelBar } from "../shapes/createModelBar";

/** Where a site lies in the model. */
export interface IModelSitePlace {
  readonly frame: IAutoMovieRigidTransform;

  /** Distance between its two ends, metres, or `null` for a site at one. */
  readonly span: number | null;
}

/**
 * A site's frame in the model, midway between its ends when it has two.
 *
 * The midpoint and length follow `mjCGeom::Compile` of MuJoCo `da8449a12f`
 * (`src/user/user_objects.cc`), as a bar between two anchors does.
 *
 * @throws {Error} If the ends meet, or lie along the `+Y` of the near one.
 */
export function placeModelSite(
  context: IModelContext,
  { at, to }: Pick<IAutoMovieModelSite, "at" | "to">,
): IModelSitePlace {
  const near: IAutoMovieRigidTransform = placeModelAnchor(context, at);
  if (to === undefined) return { frame: near, span: null };
  const far: IAutoMovieVector3 = placeModelAnchor(context, to).position;
  const bar: IModelBar = createModelBar(near.position, far);
  const along: IAutoMovieVector3 = subtract(far, near.position);
  return {
    frame: {
      position: bar.frame.position,
      rotation: orientModelAnchor(
        { along: "x", out: rotateVector(near.rotation, UP) },
        (): IAutoMovieVector3 => along,
      ),
    },
    span: bar.length,
  };
}
