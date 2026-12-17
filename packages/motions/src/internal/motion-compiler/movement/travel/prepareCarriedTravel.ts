import type {
  IAutoMovieMotionTravelHeld,
  IAutoMovieMotionTravelPlanted,
  IAutoMovieMotionTravelRotors,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { refuseMovement } from "../refuseMovement";
import type { IMovementMove } from "./IMovementMove";
import type { IMovementTravel } from "./IMovementTravel";
import type { IMovementRig } from "./prepareMovementRig";

/**
 * Take a joint's value from what the entity already has: its laid value, the
 * compression of the leg its course hops on, or the rotors that carry its
 * course.
 *
 * @param travel The joints.
 * @param path Where the movement declares them.
 * @param rig The moved entity's joints.
 * @param root The root's motion.
 * @returns The moves, or a finding for a joint that cannot take the value or a
 *   course that offers none.
 */
export function prepareCarriedTravel(
  travel:
    | IAutoMovieMotionTravelHeld
    | IAutoMovieMotionTravelPlanted
    | IAutoMovieMotionTravelRotors,
  path: string,
  rig: IMovementRig,
  root: IMovementRoot,
): MovementResult<IMovementTravel> {
  const span: Pick<IMovementMove, "start" | "end" | "settled"> = {
    start: -Infinity,
    end: Infinity,
    settled: Infinity,
  };
  switch (travel.type) {
    case "held": {
      const { link, value }: IAutoMovieMotionTravelHeld = travel;
      const joint = rig.joint(
        link,
        ["revolute", "continuous", "prismatic"],
        `${path}.link`,
      );
      if (!joint.success) return joint;
      return move({
        ...span,
        link,
        path,
        range: { minimum: value, maximum: value },
        at: (): number => value,
      });
    }
    case "planted": {
      const { link }: IAutoMovieMotionTravelPlanted = travel;
      const joint = rig.joint(link, ["prismatic"], `${path}.link`, true);
      if (!joint.success) return joint;
      const { compression }: IMovementRoot = root;
      if (compression === undefined) return missing("hop");
      return move({
        ...span,
        link,
        path,
        range: { minimum: 0, maximum: compression.greatest },
        at: compression.at,
      });
    }
    case "rotors": {
      const { blades }: IMovementRoot = root;
      if (blades === undefined) return missing("rotor-borne");
      const moves: IMovementMove[] = [];
      for (const [i, { link }] of travel.rotors.entries()) {
        const at: string = `${path}.rotors[${i}].link`;
        const sign = rig.sign(link, { x: 0, y: 1, z: 0 }, at);
        if (!sign.success) return sign;
        const { value }: typeof sign = sign;
        moves.push({
          ...span,
          link,
          path: at,
          range: null,
          at: (t: number): number => value * blades(t)[i]!,
        });
      }
      return { success: true, value: { moves } };
    }
  }

  function move(value: IMovementMove): MovementResult<IMovementTravel> {
    return { success: true, value: { moves: [value] } };
  }

  function missing(course: string): MovementResult<IMovementTravel> {
    return refuseMovement(
      {
        kind: "topology",
        path,
        value: travel.type,
        expected: `a ${course} course`,
        reason: `The joints follow a ${course} course, and the root has none.`,
        fix: `Give the entity a ${course} course.`,
        location: rig.location,
      },
      null,
    );
  }
}
