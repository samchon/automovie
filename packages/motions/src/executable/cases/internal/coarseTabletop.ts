import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../perform/AutoMovieMotionHumanObject";

/*
 * Coarse tabletop props for capture cases: a solid bench whose finite top
 * receives objects, and a 16 mm die with the precision pinch, base and top
 * sockets of the stock tabletop contacts. They are built from interface
 * shapes, since `motions` does not depend on `archetypes`.
 */
export namespace coarseTabletop {
  /** The bench's top height, metres. */
  export const TOP: number = 0.9;

  /** The die's side, metres: a common die (Wikipedia, Dice). */
  export const SIDE: number = 0.016;

  /*
   * A fixed solid bench, its top centred over `at`.
   * Parameter subject: The prop's subject.
   * Parameter at: The floor point under the top's centre, metres.
   * Returns: The fixed prop.
   */
  export function bench(
    subject: string,
    at: IAutoMovieVector3,
  ): IAutoMovieMotionHumanProp {
    const half: IAutoMovieVector3 = { x: 0.6, y: TOP / 2, z: 0.32 };
    const model: IAutoMovieMotionHumanObject.IModel = {
      hasArticulations: false,
      affordances: [
        {
          id: "top",
          kind: "stack-top",
          frame: frame({ x: 0, y: TOP, z: 0 }),
          extent: [
            { x: -half.x, y: 0, z: -half.z },
            { x: half.x, y: 0, z: -half.z },
            { x: half.x, y: 0, z: half.z },
            { x: -half.x, y: 0, z: half.z },
          ],
          width: 2 * half.x,
          depth: 2 * half.z,
        },
      ],
      shapes(): IAutoMoviePhysicalShape[] {
        return [
          {
            id: "slab",
            material: "wood",
            kind: "box",
            transform: {
              position: { x: 0, y: half.y, z: 0 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            halfExtents: half,
          },
        ];
      },
    };
    return AutoMovieMotionHumanObject.prop(subject, model, {
      at,
      yaw: 0,
      fixed: true,
    });
  }

  /*
   * A loose die resting with its underside on `at`.
   * Parameter subject: The prop's subject.
   * Parameter at: Its underside's centre, metres.
   * Returns: The loose prop.
   */
  export function die(
    subject: string,
    at: IAutoMovieVector3,
  ): IAutoMovieMotionHumanProp {
    const affordances: IAutoMovieAffordance[] = [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        frame: frame({ x: 0, y: SIDE, z: 0 }),
        extent: null,
        grip: "precision",
        aperture: SIDE,
        length: SIDE,
      },
      {
        id: "base",
        kind: "socket",
        frame: frame({ x: 0, y: 0, z: 0 }),
        extent: null,
      },
      {
        id: "top",
        kind: "socket",
        frame: frame({ x: 0, y: SIDE, z: 0 }),
        extent: null,
      },
    ];
    const model: IAutoMovieMotionHumanObject.IModel = {
      hasArticulations: false,
      affordances,
      shapes(): IAutoMoviePhysicalShape[] {
        return [
          {
            id: "cube",
            material: "plastic",
            kind: "box",
            transform: {
              position: { x: 0, y: SIDE / 2, z: 0 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            halfExtents: { x: SIDE / 2, y: SIDE / 2, z: SIDE / 2 },
          },
        ];
      },
    };
    return AutoMovieMotionHumanObject.prop(subject, model, { at, yaw: 0 });
  }
}

// A site facing +Y with its +X across, at a model-space point.
function frame(at: IAutoMovieVector3): IAutoMovieAffordance["frame"] {
  return AutoMovieEngineTransform.of(at, AutoMovieEngineQuaternion.identity());
}
