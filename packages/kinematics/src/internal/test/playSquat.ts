import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigMass,
  IAutoMovieRigSite,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { playStated } from "./playStated";
import { TRIAL_ORIGIN } from "./trial/TRIAL_ORIGIN";
import { atMoment } from "./trial/atMoment";
import { onBody } from "./trial/onBody";
import { spanOf } from "./trial/spanOf";

/**
 * Two slides above a pad, one on the other. Each slides down an eighth of a metre in
 * a second and back in another. The pad bears three kilograms and three times the
 * acceleration of one slide in newtons.
 */
export function playSquat(): playStated.IPlayed {
  const mass: IAutoMovieRigMass = {
    mass: 1, centre: TRIAL_ORIGIN.position,
    moments: { x: 0.1, y: 0.1, z: 0.1 }, products: TRIAL_ORIGIN.position,
  };
  const face = (down: boolean): IAutoMovieRigSite => ({
    id: "face", material: "steel",
    surface: {
      type: "patch",
      outline: [{ x: -0.5, z: -0.5 }, { x: 0.5, z: -0.5 }, { x: 0.5, z: 0.5 }, { x: -0.5, z: 0.5 }],
    },
    on: {
      type: "link", id: "pad",
      frame: down ? { position: TRIAL_ORIGIN.position, rotation: { x: 1, y: 0, z: 0, w: 0 } } : TRIAL_ORIGIN,
    },
    ...(down && { load: 1000, pull: 1000 }),
  });
  const slide = (parent: string, child: string): IAutoMovieRigJoint => ({
    id: child, parent, child, frame: TRIAL_ORIGIN,
    motion: {
      type: "axes",
      axes: [{
        id: "up", motion: "slide", direction: { x: 0, y: 1, z: 0 },
        range: { least: -0.2, most: 0.2 }, rest: 0, speed: 1, acceleration: 2,
        strength: { raising: { most: 1000 }, lowering: { most: 1000 } },
      }],
    },
  });
  const floor: IAutoMovieRig = {
    type: "rig", id: "floor", materials: [{ id: "steel", friction: 0.6 }],
    links: [{ id: "pad", mass: null, solids: [] }], sites: [face(false)],
  };
  const rig: IAutoMovieRig = {
    ...floor, id: "slides",
    links: ["pad", "lower", "upper"].map((id) => ({ id, mass, solids: [] })),
    joints: [slide("pad", "lower"), slide("lower", "upper")], sites: [face(true)],
  };
  const way: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
    coefficients: Float64Array.of(0, 0, -0.375, 0.25, -0.125, 0, 0.375, -0.25),
  };
  const played: playStated.IPlayed = playStated({
    end: 2,
    bodies: [
      { id: "floor", rig: floor, fixed: true },
      { id: "slides", rig, values: { lower: 0, upper: 0 } },
    ],
    statements: [{
      type: "relation", id: "stands", meet: "surfaces", during: spanOf(atMoment("start")),
      a: onBody("floor", "face"), b: onBody("slides", "face"),
    }],
  });
  const { motion } = played;
  return {
    ...played,
    motion: {
      ...motion,
      curves: [...motion.curves, way, way],
      bodies: motion.bodies.map((body, index) => index === 0 ? body : {
        ...body, coordinates: Int32Array.of(motion.curves.length, motion.curves.length + 1),
      }),
    },
  };
}
