import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENE_FPS } from "../SCENE_FPS";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const MAT: IPlaygroundComposition.IObject = SceneBuild.object("mat", "createExerciseMat", "gym", 0, 0);
const FLOOR: number = SceneArchetype.model(MAT).affordance("surface").frame.translation.y;

/**
 * Put the impact on the first stored pose after the half-metre drop
 * fits past the opening 0.4 s hold. Interpolating across the stop would
 * show the pieces separating above the mat. From rest, h = g t² / 2.
 */
const DROP: number = 0.5;
const FALL: number = (() => {
  const compiler = new AutoMovieCompiler();
  try {
    const result = compiler.motion.freeFallTime(DROP);
    if (!result.success) throw new Error(result.errors.map((error) => error.reason).join("\n"));
    return result.value;
  } finally {
    compiler.close();
  }
})();
const IMPACT: number = Math.ceil((0.4 + FALL) * SCENE_FPS) / SCENE_FPS;
const BOX: IPlaygroundComposition.IObject = SceneBuild.object("carton", "createBox", undefined, 0, 0, 0, FLOOR + DROP, {
  width: 0.4375, height: 0.375, depth: 0.375, mass: 0.4,
});
const { width, height, depth } = SceneArchetype.model(BOX).dimensions;
const CORNERS: IAutoMovieVector3[] = [-width! / 2, width! / 2].flatMap((x) =>
  [0, height!].flatMap((y) => [-depth! / 2, depth! / 2].map((z) => ({ x, y, z }))),
);
const SITES: IAutoMovieVector3[] = [-0.125, 0.09375].flatMap((x) =>
  [-0.09375, 0.125].map((z) => ({ x, y: height! / 2, z })),
);

/** A safe practical-effects plate with the native shell and its floor contacts. */
export const SCENE_BREAKAWAY: IScene = {
  id: "breakaway",
  title: "Breakaway carton",
  summary: "A scored scenic carton drops onto a padded mat, splits at contact and slides apart.",
  setting: "work",
  cast: [],
  composition: {
    version: 3,
    seed: "breakaway-carton",
    performers: [],
    mutuals: [],
    objects: [BOX, MAT],
    entityMotion: {
      end: 2.2,
      laws: [{
        name: "AutoMovieMotionProp.fracture",
        subject: BOX.subject,
        params: {
          geometry: { corners: CORNERS, sites: SITES },
          release: IMPACT - FALL,
          floor: FLOOR,
          friction: 0.37,
          variation: 0.15,
          velocities: SITES.map(({ x, z }) => ({ x: Math.sign(x) * 0.45, z: Math.sign(z) * 0.65 })),
        },
      }],
    },
  },
  takes: [{ label: "Carton drop" }, { label: "Alternate separation", seed: "breakaway-carton-alternate" }],
  camera: { view: "three-quarter" },
  needs: [],
};
