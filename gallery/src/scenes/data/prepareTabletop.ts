import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMotionFrameTargetWorld, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { preparePlacedObject } from "./preparePlacedObject";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

/**
 * Read the top of an upright table or counter, and state places on it as the
 * person sees them who stands at its front edge.
 *
 * A place is told by the metres to that person's left of the middle and by the
 * metres behind the front edge, so what lies on the top and what is done there
 * follow the table when it is moved, turned or given another size.
 *
 * @param table The table as the scene places it.
 * @param compiler The session to build its model in; one of its own when absent.
 * @returns The places on its top.
 * @throws The construction findings when the producer cannot build the model.
 */
export function prepareTabletop(
  table: IPlaygroundComposition.IObject,
  compiler?: AutoMovieCompiler,
): prepareTabletop.ITabletop {
  const front: IAutoMovieVector3 = preparePlacedObject(table, compiler).at()("front").position;
  /** The heading of the person at the front edge, degrees. */
  const heading: number = (table.yaw + 180) % 360;
  const angle: number = (heading * Math.PI) / 180;
  function at(left: number, back: number, raised: number = 0): IAutoMovieVector3 {
    return {
      x: front.x + back * Math.sin(angle) + left * Math.cos(angle),
      y: front.y + raised,
      z: front.z + back * Math.cos(angle) - left * Math.sin(angle),
    };
  }
  return {
    at,
    target(left: number, back: number, raised?: number): IAutoMovieMotionFrameTargetWorld {
      const { x, y, z } = at(left, back, raised);
      return SceneBuild.world(x, y, z);
    },
    lay(
      { yaw = 0, rotation, ...thing }: prepareTabletop.IThing,
      left: number,
      back: number,
      raised?: number,
    ): IPlaygroundComposition.IObject {
      return {
        ...thing,
        ...at(left, back, raised),
        yaw: (heading + yaw) % 360,
        ...(rotation === undefined
          ? {}
          : { rotation: sceneFrame.multiply(sceneFrame.axisAngle({ x: 0, y: 1, z: 0 }, heading), rotation) }),
      };
    },
  };
}
export namespace prepareTabletop {
  /** A thing that is laid on the top. Its turn is told from the person at the front edge, 0 facing as they do. */
  export interface IThing extends Omit<IPlaygroundComposition.IObject, "x" | "y" | "z" | "yaw"> {
    /** Heading, degrees; 0 when absent. */
    yaw?: number;
  }

  /**
   * The places on a top: metres to the left of its middle, metres behind its
   * front edge and, where given, metres above it.
   */
  export interface ITabletop {
    /** The world point of a place. */
    at(left: number, back: number, raised?: number): IAutoMovieVector3;

    /** A place as a motion target, in the world's axes. */
    target(left: number, back: number, raised?: number): IAutoMovieMotionFrameTargetWorld;

    /** A thing with its origin at a place. */
    lay(thing: IThing, left: number, back: number, raised?: number): IPlaygroundComposition.IObject;
  }
}
