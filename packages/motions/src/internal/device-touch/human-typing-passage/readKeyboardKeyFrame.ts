import { AutoMovieCoreQuaternion, AutoMovieCoreRigidTransform, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { key } from "./key";
import { WIDTH } from "./WIDTH";

const LAYOUT_TURN: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 1, z: 0, w: 0 };

/**
 * Read a keyboard character key's top-centre frame in world metres.
 *
 * A keyboard declares its home row with the `homeRow` affordance and its key
 * field with `keys`, whose width spans the letter rows. Its `+Z` side faces the
 * typist; the key field's `+Z` runs away from the typist and its `+X` is the
 * typist's left, the half turn about the home row's `+Y` from the keyboard's
 * own frame. Returns `undefined` when the prop does not declare a keyboard or
 * the site is not a key on the layout; a key field narrower than the layout is
 * refused with `affordance`.
 */
export function readKeyboardKeyFrame(
  prop: IAutoMovieMotionHumanProp,
  frame: IAutoMovieRigidTransform,
  site: string,
  film: number,
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> | undefined {
  const sites: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const homeRow = sites.find((item) => item.id === "homeRow");
  const keys = sites.find((item) => item.id === "keys");
  if (homeRow === undefined || keys === undefined) return undefined;
  const placed: ReturnType<typeof key> = key(site, film);
  if (!placed.success) return undefined;
  if ((keys.width ?? 0) < WIDTH)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "target.site",
      value: site,
      feasible: {
        kind: "range",
        minimum: WIDTH,
        maximum: null,
        unit: "m",
      },
      reason: `${prop.subject}'s key field is ${(keys.width ?? 0).toFixed(3)} m wide, narrower than the ${WIDTH.toFixed(3)} m its letter rows span`,
      fix: "type on a keyboard whose key field spans the letter rows",
    }, film);
  const home: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(
    frame,
  )({
    position: homeRow.frame.translation,
    rotation: homeRow.frame.rotation,
  });
  const layout: IAutoMovieRigidTransform["rotation"] =
    AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(home.rotation, LAYOUT_TURN),
    );
  return {
    success: true,
    value: {
      position: AutoMovieCoreVector3.add(
        home.position,
        AutoMovieCoreQuaternion.rotateVector(layout, placed.value.at),
      ),
      rotation: layout,
    },
  };
}
