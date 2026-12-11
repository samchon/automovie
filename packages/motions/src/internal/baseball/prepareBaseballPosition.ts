import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanIntercept } from "../../authoring/AutoMovieMotionHumanIntercept";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { CROUCH_DESCENT } from "../everyday/CROUCH_DESCENT";
import { CROUCH_INCLINE } from "../everyday/CROUCH_INCLINE";
import { CROUCH_KNEE } from "../everyday/CROUCH_KNEE";
import { WALK_ROOT_REFERENCE_HIP } from "../locomotion/WALK_ROOT_REFERENCE_HIP";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * The glove palm's attitude along the root frame: the palm's outward normal
 * (`+Y`) turned to face ahead (`+Z`) and the fingers (`+Z`) up (`+Y`), a half
 * turn about `(0, 1, 1) / sqrt 2`: a catcher's target, open toward the pitch.
 */
const PRESENTED = { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 } as const;

/**
 * A baseball's diameter, metres: the 9 to 9.25 inch circumference of the
 * Official Baseball Rules (rule 3.01) divided by pi, at its middle.
 */
const BALL = (9.125 * 0.0254) / Math.PI;

/**
 * Prepare a baseball fielding position: into the squat its kind names over
 * the squat's descent, held `hold` seconds, and back to standing.
 *
 * @param context The occurrence, with the kind, hold, glove and manner bound.
 * @returns The prepared position with `ready` decisive.
 * @throws {Error} `parameter` on `glove` when a
 *   catcher's crouch gives none, on `hold` when it is
 *   negative; the crouch's and the reach's refusals.
 */
export function prepareBaseballPosition(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const params: IAutoMovieMotionHumanBaseball.IParams = context.params;
  const catcher: boolean = params.kind === "catcherCrouch";
  if (catcher && params.glove === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "glove",
      value: params.glove,
      reason: "no measured study places a catcher's target, so the author must",
      fix: "give the glove palm's centre from the standing pelvis along the root frame, metres",
    });
  // The fielder throws with the dominant hand and wears the glove on the
  // other.
  const throwing: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    undefined,
  );
  const gloved: AutoMovieHumanSide = throwing === "right" ? "left" : "right";
  const depth: IAutoMovieMotionHumanCrouch.Depth = catcher ? "full" : "partial";
  const down: IAutoMovieMotionHumanPhases.Length = {
    type: "scaled",
    duration: CROUCH_DESCENT[depth],
    by: "hipHeight",
    reference: WALK_ROOT_REFERENCE_HIP,
  };
  const hold = admitHumanNumericRange("hold", params.hold, {
    kind: "range", minimum: 0, maximum: null, unit: "s",
  });
  if (!hold.success) return hold;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "set" | "ready" | "relax" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    ...(params.manner === undefined ? {} : { manner: params.manner }),
    phases: [
      { name: "set", length: down },
      {
        name: "ready",
        length: hold.value,
        still: true,
      },
      { name: "relax", length: down },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.stand(context, { phases });
  const crouched: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      start: "set",
      end: "end",
      rise: AutoMovieMotionHumanPhases.span(phases, "set", "ready"),
      fall: AutoMovieMotionHumanPhases.span(phases, "relax", "end"),
      depth: {
        type: "knee",
        degrees: CROUCH_KNEE[depth],
        heels: catcher ? "up" : "flat",
      },
      pitch: CROUCH_INCLINE[depth],
    });
  const lowered: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, crouched]);
  if (!catcher && params.grounder !== undefined) {
    const { ball, partner, glove } = params.grounder;
    const taking = glove === undefined
      ? bareGrounder(ball, partner)
      : AutoMovieMotionHumanIntercept.takeGloved(lowered, {
          phases, time: "ready", ball, partner, glove, side: gloved,
        });
    const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: taking.success ? phases : {
        ...phases,
        events: () => phases.events().filter(({ name }) => name !== "ready"),
      },
      base,
      parts: taking.value === null ? [crouched] : [crouched, taking.value],
      family: "baseball",
      ...(taking.success ? { decisive: "ready" } : {}),
      yields: ["head"],
    });
    return { ...taking, value };
  }
  // The catcher's target stays where it is set as the action begins: from
  // the standing pelvis along the root frame (the rig origin's frame, its
  // origin moved to where the pelvis stands over it at rest), fixed in the
  // world while the squat lowers the body beneath it.
  const glove: IAutoMovieMotionHumanEffectorGoal = catcher
    ? {
        effector: { type: "hand", side: gloved, surface: "palm" },
        target: {
          type: "world",
          transform: AutoMovieMotionHumanFrame.prepareAt(context, {
            target: {
              type: "offset",
              of: { type: "root" },
              transform: {
                position: AutoMovieEngineVector3.add(
                  context.body.rest[AutoMovieEngineBoneIndex.hips]!,
                  params.glove!,
                ),
                rotation: PRESENTED,
              },
            },
          })(0),
        },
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
          transform: {
            position: { x: 0, y: BALL, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        align: "contact",
        track: "live",
      };
  const gloveArm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(lowered, {
    phases,
    side: gloved,
    stages: [{ type: "goal", goal: glove, start: "ready", end: "relax" }],
    start: "set",
    back: "end",
    shape: "flat",
  });
  // The bare hand reaches from the body the glove's reach leans, so the
  // fielder's palm meets the glove where the lean carries it.
  const bareArm: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
    AutoMovieMotionHumanAuthoring.over(lowered, [gloveArm]),
    {
      phases,
      side: throwing,
      stages: [{ type: "goal", goal: bare, start: "ready", end: "relax" }],
      start: "set",
      back: "end",
      shape: catcher ? "fist" : "flat",
    },
  );
  const value: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "baseball",
    yields: ["head"],
    balance: { by: "trunk", from: { event: "ready" }, to: { event: "relax" } },
    phases,
    base,
    decisive: "ready",
    parts: [crouched, gloveArm, bareArm],
  });
  return { success: true, value };

  function bareGrounder(
    ball: string,
    partner: string,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    const ready = phases.time("ready");
    const meeting = AutoMovieMotionHumanIntercept.solve(lowered, {
      prop: ball, sides: [gloved], anchor: partner,
      start: 0, end: ready, time: ready, reachAxis: "partner",
    });
    if (!meeting.success) return meeting;
    const caught: ReturnType<typeof AutoMovieMotionHumanIntercept.take> = AutoMovieMotionHumanIntercept.take(lowered, {
      phases, prop: ball, sides: [gloved], meeting: meeting.value, start: "start", time: "ready",
    });
    return meeting.warnings === undefined
      ? caught
      : { ...caught, warnings: [...meeting.warnings, ...(caught.warnings ?? [])] };
  }
}
