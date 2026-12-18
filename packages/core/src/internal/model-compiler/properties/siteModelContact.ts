import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply } from "../../rotation/quaternion/multiply";
import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { add } from "../../vectors/vector3/add";
import { UP } from "../../vectors/vector3/UP";
import { createModelError } from "../createModelError";

/**
 * A place on a site by coordinates over its extent.
 *
 * Both run from 0 to 1 over the site's own extent, as `Face.position_at` of
 * build123d `fce780c8c0` (`src/build123d/topology/two_d.py`) reads `u` and `v`
 * over a face. `u` runs along a handle, bar, ledge or rein, across a plate and
 * once around a wheel's rim. `v` runs back over a seat from its front edge,
 * forward over a plate and up an opening.
 *
 * @param affordance The site at the pose that is asked about.
 * @param u The first coordinate; the middle when absent.
 * @param v The second coordinate; the middle when absent.
 * @returns The place, turned as the site; on a wheel `+X` runs along the rim
 *   and `+Y` out from the centre.
 */
export function siteModelContact(
  archetype: string,
  affordance: IAutoMovieAffordance,
  u: number = 0.5,
  v: number = 0.5,
): IAutoMovieResult<IAutoMovieTransform, IAutoMovieArchetypeError, null> {
  const errors: IAutoMovieArchetypeError[] = [];
  for (const [name, value] of Object.entries({ u, v }))
    if (!(value >= 0 && value <= 1))
      errors.push(
        createModelError({
          kind: "site",
          archetype,
          axis: `${affordance.id}.${name}`,
          value,
          feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
          reason: `site coordinate ${name} of "${affordance.id}" is ${value}`,
          fix: "give a site coordinate from 0 to 1",
        }),
      );
  if (errors.length !== 0) return { success: false, value: null, errors };

  const { frame } = affordance;
  const local: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const { rotation } = frame;
  switch (affordance.kind) {
    case "handle":
    case "bar":
    case "ledge":
    case "rein":
      local.x = (u - 0.5) * (affordance.length ?? 0);
      break;
    case "seat":
      local.x = (u - 0.5) * (affordance.width ?? 0);
      local.z = -v * (affordance.depth ?? 0);
      break;
    case "surface":
    case "pedal":
    case "stirrup":
      local.x = (u - 0.5) * (affordance.width ?? 0);
      local.z = (v - 0.5) * (affordance.depth ?? 0);
      break;
    case "aperture":
      local.x = (u - 0.5) * (affordance.width ?? 0);
      local.y = v * (affordance.height ?? 0);
      break;
    case "crank":
      local.x = affordance.radius ?? 0;
      break;
    case "wheel": {
      const turn: IAutoMovieQuaternion = multiply(
        rotation,
        prepareAxisAngle(UP)(360 * u),
      );
      return {
        success: true,
        value: {
          translation: add(
            frame.translation,
            rotateVector(turn, {
              x: affordance.radius ?? 0,
              y: 0,
              z: 0,
            }),
          ),
          // Takes +X to the turned -Z and +Y to the turned +X.
          rotation: multiply(turn, { x: 0.5, y: 0.5, z: -0.5, w: 0.5 }),
          scale: { ...frame.scale },
        },
      };
    }
    case "button":
    case "cavity":
    case "circular-aperture":
    case "hinge":
    case "hook":
    case "knob":
    case "slider":
    case "socket":
    case "stack-top":
    case "trigger":
      break;
  }
  return {
    success: true,
    value: {
      translation: add(frame.translation, rotateVector(rotation, local)),
      rotation: { ...rotation },
      scale: { ...frame.scale },
    },
  };
}
