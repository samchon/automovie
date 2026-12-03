import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A ball as a law that meets it reads it: its centre and its radius, from the
 * ball's own `grip` contact, which `createBall` declares at the ball's centre
 * with the ball's diameter as its aperture.
 */
export namespace HumanBall {
  /*
   * A ball where it is.
   */
  export interface IBall {
    /*
     * Its centre, world metres.
     */
    centre: IAutoMovieVector3;

    /*
     * Its radius, metres.
     */
    radius: number;
  }

  /*
   * Prepare a ball's reader from its declared grip, admitted once before any
   * frame is read.
   * Parameter prop: The ball's prop.
   * Parameter axis: The parameter the ball was named by, for a refusal.
   * Returns: The prepared ball.
   */
  export function preparePlaced(
    prop: IAutoMovieMotionHumanPropReader["prop"],
    axis: string,
  ): IPlaced {
    const subject: string = prop.subject;
    const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
    const grip: IAutoMovieAffordance | undefined = affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === "grip",
    );
    if (grip === undefined || (grip.aperture ?? 0) <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis,
        value: subject,
        feasible: {
          kind: "alternatives",
          values: affordances.map((a: IAutoMovieAffordance): string => a.id),
        },
        reason: `${subject} declares no ${grip === undefined ? "grip" : "aperture on its grip"} to read a ball's centre and size from`,
        fix: "name a ball whose grip is its centre with its diameter as the aperture, as createBall declares",
      });
    const radius: number = grip.aperture! / 2;
    return {
      grip: grip.frame.translation,
      radius,
      read: (frame: IAutoMovieRigidTransform): IBall => ({
        centre: AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            grip.frame.translation,
          ),
        ),
        radius,
      }),
    };
  }

  /*
   * A prepared ball: the grip's place in the prop, the radius, and the ball at
   * a world frame of the prop.
   */
  export interface IPlaced {
    /*
     * The grip's translation in the prop's frame, metres.
     */
    grip: IAutoMovieVector3;

    /*
     * Its radius, metres.
     */
    radius: number;

    /*
     * The ball at a world frame of the prop.
     */
    read(frame: IAutoMovieRigidTransform): IBall;
  }
}
