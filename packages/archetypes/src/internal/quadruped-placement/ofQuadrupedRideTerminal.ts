import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedLimbPrepared } from "../quadruped-anatomy/IQuadrupedLimbPrepared";
import { prepareQuadrupedLimb } from "../quadruped-anatomy/prepareQuadrupedLimb";
import type { IQuadrupedRideTerminalEnd } from "./IQuadrupedRideTerminalEnd";
import type { QuadrupedRideTerminalBinding } from "./QuadrupedRideTerminalBinding";

/**
 * Read one foot primitive and prepare its binding.
 * @param limb The limb.
 * @param chain Its five joints, model space.
 * @param terminal Its terminal part.
 * @param middle The declared flexion range of its elbow or stifle, which the
 * limb's reach band holds; absent for a free joint.
 * @returns The binding.
 * @throws {RangeError} For a terminal that is not a capsule or cylinder bar,
 * or an unrepresentable clearance.
 */
export function ofQuadrupedRideTerminal(
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  chain: readonly IAutoMovieVector3[],
  terminal: IAutoMovieModelPart | undefined,
  middle?: IAutoMovieAngleRange,
): QuadrupedRideTerminalBinding {
  if (
    terminal?.geometry.type !== "primitive" ||
    (terminal.geometry.shape.type !== "cylinder" &&
      terminal.geometry.shape.type !== "capsule")
  )
    throw new RangeError(`The ${limb} terminal solid is not a rigid bar`);
  const dx: number = chain[4]!.x - chain[3]!.x;
  const dy: number = chain[4]!.y - chain[3]!.y;
  const dz: number = chain[4]!.z - chain[3]!.z;
  const length: number = Math.hypot(dx, dy, dz);
  const axis: IAutoMovieVector3 = {
    x: dx / length,
    y: dy / length,
    z: dz / length,
  };
  const shape: typeof terminal.geometry.shape = terminal.geometry.shape;
  const prepared: IQuadrupedLimbPrepared = prepareQuadrupedLimb(
    chain,
    limb.endsWith("Fore"),
    middle,
  );
  const defaultSupport: IQuadrupedRideTerminalEnd = support(axis, false);
  // A trailing terminal keeps its neutral angle to the cannon: the whole chain reaches the endpoint, which is its own target.
  const trailingSupport: IQuadrupedRideTerminalEnd = {
    solver: {
      range: prepared.range,
      target: (endpoint: IAutoMovieVector3): IAutoMovieVector3 => endpoint,
      solve: prepared.solve,
    },
    clearance: defaultSupport.clearance,
  };
  return (
    orientation: IAutoMovieQuaternion | undefined,
    lateral: boolean,
    normal?: IAutoMovieVector3,
    trailing?: true,
  ): IQuadrupedRideTerminalEnd =>
    trailing === true && !lateral && normal === undefined
      ? trailingSupport
      : orientation === undefined && !lateral && normal === undefined
      ? defaultSupport
      : support(
          orientation === undefined
            ? axis
            : AutoMovieEngineQuaternion.rotateVector(orientation, axis),
          true,
          normal,
        );

  /**
   * Bind the exact support of the current terminal bar in model space.
   */
  function support(
    direction: IAutoMovieVector3,
    lateral: boolean,
    normal?: IAutoMovieVector3,
  ): IQuadrupedRideTerminalEnd {
    const radial: number =
      shape.type === "capsule"
        ? shape.radius
        : shape.radius *
          (normal === undefined
            ? Math.hypot(direction.x, direction.z)
            : AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.cross(direction, normal),
              ));
    const vertical: number =
      normal === undefined
        ? direction.y
        : AutoMovieEngineVector3.dot(normal, direction);
    const clearance: number = Math.max(0, vertical) * shape.height + radial;
    return { solver: prepared.oriented(direction, lateral), clearance };
  }
}
