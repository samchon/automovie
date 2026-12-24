import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENE_FPS } from "../SCENE_FPS";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const MAT: IPlaygroundComposition.IObject = SceneBuild.object("mat", "createExerciseMat", "gym", 0, 0);

/**
 * Put the impact on the first stored pose after the half-metre drop
 * fits past the opening 0.4 s hold. Interpolating across the stop would
 * show the pieces separating above the mat. From rest, h = g t² / 2.
 */
const DROP: number = 0.5;

/** A safe practical-effects plate with the native shell and its floor contacts. */
export const SCENE_BREAKAWAY: IScene = SceneBuild.lazy(
  {
    id: "breakaway",
    title: "Breakaway carton",
    summary: "A scored scenic carton drops onto a padded mat, splits at contact and slides apart.",
    setting: "work",
    cast: [],
    camera: { view: "three-quarter" },
    needs: [],
  },
  (compiler) => {
    const floor: number = SceneArchetype.model(MAT, undefined, compiler).affordance("surface").frame.translation.y;
    const fallResult = compiler.motion.physics.freeFallTime(DROP);
    if (!fallResult.success)
      throw new Error(fallResult.errors.map((error) => error.reason).join("\n"));
    const fall: number = fallResult.value;
    const impact: number = Math.ceil((0.4 + fall) * SCENE_FPS) / SCENE_FPS;
    const box: IPlaygroundComposition.IObject = SceneBuild.object("carton", "createBox", undefined, 0, 0, 0, floor + DROP, {
      width: 0.4375, height: 0.375, depth: 0.375, mass: 0.4,
    });
    const { width, height, depth } = SceneArchetype.model(box, undefined, compiler).dimensions;
    const corners: IAutoMovieVector3[] = [-width! / 2, width! / 2].flatMap((x) =>
      [0, height!].flatMap((y) => [-depth! / 2, depth! / 2].map((z) => ({ x, y, z }))),
    );
    const sites: IAutoMovieVector3[] = [-0.125, 0.09375].flatMap((x) =>
      [-0.09375, 0.125].map((z) => ({ x, y: height! / 2, z })),
    );
    return {
      composition: {
        version: 3,
        seed: "breakaway-carton",
        performers: [],
        mutuals: [],
        objects: [box, MAT],
        entityMotion: {
          end: 2.2,
          movements: [],
          fractures: [{
            name: "AutoMovieMotionProp.fracture",
            subject: box.subject,
            params: {
              geometry: { corners, sites },
              release: impact - fall,
              floor,
              friction: 0.37,
              variation: 0.15,
              velocities: sites.map(({ x, z }) => ({ x: Math.sign(x) * 0.45, z: Math.sign(z) * 0.65 })),
            },
          }],
        },
      },
      takes: [{ label: "Carton drop" }, { label: "Alternate separation", seed: "breakaway-carton-alternate" }],
    };
  },
);
