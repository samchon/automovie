import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareFieldingAction } from "../motion-compiler/composition/prepareFieldingAction";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IBaseballStance } from "./IBaseballStance";
import { planBaseballGrounder } from "./planBaseballGrounder";
import { prepareBaseballStance } from "./prepareBaseballStance";

/**
 * The glove palm's attitude along the root frame: the palm's outward normal
 * (`+Y`) turned to face ahead (`+Z`) and the fingers (`+Z`) up (`+Y`), a half
 * turn about `(0, 1, 1) / sqrt 2`: a catcher's target, open toward the pitch.
 */
const PRESENTED: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: Math.SQRT1_2,
  w: 0,
};

/**
 * A baseball's diameter, metres: the 9 to 9.25 inch circumference of the
 * Official Baseball Rules (rule 3.01) divided by pi, at its middle.
 */
const BALL: number = (9.125 * 0.0254) / Math.PI;

/**
 * Prepare a baseball fielding position: into the squat its kind names over
 * the squat's descent, held `hold` seconds, and back to standing.
 *
 * @param context The occurrence, with the kind, hold, glove and manner bound.
 * @returns The prepared position with `ready` decisive, or findings on
 *   `glove` when a
 *   catcher's crouch gives none, on `hold` when it is
 *   negative; the crouch's and the reach's refusals.
 */
export function prepareBaseballPosition(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const params: IAutoMovieMotionHumanBaseball.IParams = context.params;
  const stance: ReturnType<typeof prepareBaseballStance> = prepareBaseballStance(
    context,
  );
  if (!stance.success) {
    if (stance.value === null) return { ...stance, value: null };
    const { phases, base }: NonNullable<typeof stance.value> = stance.value;
    return prepareFieldingAction(context, {
      type: "stopped",
      phases,
      base,
      parts: [{ ...stance, value: null }],
    });
  }
  const {
    phases,
    base,
    crouched,
    catcher,
    throwing,
    gloved,
  }: IBaseballStance = stance.value;
  const baseballInterrupts: IAutoMovieMotionHumanPreparedCuts = {
    any: [
      {
        window: { start: "ready" as const, end: 1 },
        kind: "inertialize" as const,
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("smooth"),
      },
    ],
  };
  if (!catcher && params.grounder !== undefined) {
    const request: ReturnType<typeof planBaseballGrounder> = planBaseballGrounder(
      stance.value,
      params.grounder,
    );
    return withStanceWarnings(
      prepareFieldingAction(context, {
        type: "grounder",
        stance: stance.value,
        request,
        interrupts: baseballInterrupts,
      }),
    );
  }
  // The catcher's target stays where it is set as the action begins: from
  // the standing pelvis along the root frame (the rig origin's frame, its
  // origin moved to where the pelvis stands over it at rest), fixed in the
  // world while the squat lowers the body beneath it.
  const presented: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> | undefined = catcher
    ? AutoMovieMotionHumanFrame.prepareAt(context, {
        target: {
          type: "offset",
          of: { type: "root" },
          transform: {
            position: AutoMovieCoreVector3.add(
              context.body.rest[AutoMovieCoreBoneIndex.hips]!,
              params.glove!,
            ),
            rotation: PRESENTED,
          },
        },
      })(0)
    : undefined;
  if (presented?.success === false)
    return withStanceWarnings(prepareFieldingAction(context, {
      type: "stopped", phases, base, parts: [crouched, presented],
    }));
  const glove: IAutoMovieMotionHumanEffectorGoal = presented !== undefined
    ? {
        effector: { type: "hand", side: gloved, surface: "palm" },
        target: { type: "world", transform: presented.value },
        align: "frame",
      }
    : {
        // The longest finger's tip reaches the floor first.
        effector: { type: "hand", side: gloved, surface: "middleTip" },
        target: { type: "place", name: "floor" },
        align: "contact",
      };
  // The catcher's throwing hand hangs clear of the leg; the fielder's palm
  // faces the glove's palm a ball's diameter above it, riding the glove hand.
  const bare: IAutoMovieMotionHumanEffectorGoal = catcher
    ? {
        effector: { type: "hand", side: throwing, surface: "grip" },
        target: { type: "place", name: "hang", side: throwing },
        align: "frame",
      }
    : {
        effector: { type: "hand", side: throwing, surface: "palm" },
        target: {
          type: "offset",
          of: { type: "site", site: gloved === "left" ? "palmLeft" : "palmRight" },
          // The separation is vertical even as the glove tips toward the floor.
          axes: "world",
          transform: {
            position: { x: 0, y: BALL, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        align: "contact",
        track: "live",
      };
  return withContactWarnings(
    prepareFieldingAction(context, {
      type: "reach",
      stance: stance.value,
      glove,
      bare,
      interrupts: baseballInterrupts,
    }),
    stance,
    presented,
  );

  function withStanceWarnings(
    result: ReturnType<typeof prepareFieldingAction>,
  ): ReturnType<typeof prepareFieldingAction> {
    return stance.warnings === undefined
      ? result
      : {
          ...result,
          warnings: [...stance.warnings, ...(result.warnings ?? [])],
        };
  }
}
