import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlinch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanFrame,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanLimits,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanLimits";
import {
  AutoMovieMotionHumanPhases,
} from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanVariation,
} from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { defineHumanCuts } from "../../action-cuts/defineHumanCuts";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareFlinch } from "../../motion-compiler/composition/prepareFlinch";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { ContactResponseInstant } from "./ContactResponseInstant";
import { DUCK } from "./flinch/DUCK";
import { LEAN } from "./flinch/LEAN";
import { RETURN } from "./flinch/RETURN";
import { RISE } from "./flinch/RISE";
import { SHIFT } from "./flinch/SHIFT";

/**
 * A flinch's act: the reflex rise to the stroke and the return.
 *
 * The trunk tilts and the hips carry away from the threat, the neck ducks, and
 * each free hand closes into a fist with its palm before the face; a hand that
 * holds a prop keeps its grip and its arm. Every part is back by the end.
 *
 * @param context The authored threat, intensity and manner.
 * @returns The prepared reflex or the findings from its intensity, timing or cover.
 */
export function flinch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanFlinch.IParams = context.params;
  const strength: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "intensity",
    p.intensity ?? p.manner?.intensity ?? 1,
    { kind: "range", minimum: 0, maximum: 1, unit: "", open: "minimum" },
  );
  if (!strength.success) return strength;
  const intensity: number = strength.value;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<
    Exclude<ContactResponseInstant, "start" | "end">
  >> = AutoMovieMotionHumanPhases.sequenceResult(context, {
    ...(p.manner === undefined ? {} : { manner: p.manner }),
    phases: [
      {
        name: "strokeStart",
        length: { type: "range", range: RISE },
        fixed: true,
      },
      { name: "stroke", length: 0 },
      { name: "relax", length: { type: "range", range: RETURN } },
    ],
  });
  if (!timed.success) return withContactWarnings(timed, strength);
  const phases: IAutoMovieMotionHumanPhases<ContactResponseInstant> = timed.value;
  // The sizes, each read at the performer's skill with their style and this
  // flinch's scatter.
  const lean: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: LEAN });
  const shift: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SHIFT });
  const duck: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: DUCK });
  const window = {
    start: "start",
    end: "end",
    rise: phases.time("stroke"),
    fall: phases.time("end") - phases.time("relax"),
  } as const;
  const target: ReturnType<typeof AutoMovieMotionHumanFrame.of> | undefined = p.target === undefined
    ? undefined
    : AutoMovieMotionHumanFrame.of(context, { target: p.target });
  if (target?.success === false)
    return withContactWarnings(target, strength, timed);
  const toward: IAutoMovieMotionHumanTrunk.IToward =
    target === undefined
      ? { type: "heading", azimuth: 180 }
      : {
          type: "target",
          target: target.value,
          away: true,
        };
  // Read the neck's range on the entry body, before the entered support.
  const neck: number =
    AutoMovieMotionHumanLimits.of(context).joints.neck?.flexion.maximum ?? 0;
  return withContactWarnings(
    prepareFlinch(context, phases, {
      get lean(): Parameters<typeof prepareFlinch>[2]["lean"] {
        return {
          ...window,
          toward,
          angle: lean.value * intensity,
          share: "hips",
          shift: shift.value * context.body.measure.stature * intensity,
        };
      },
      get duck(): Parameters<typeof prepareFlinch>[2]["duck"] {
        return { ...window, angles: { neck: [duck.value * neck * intensity, 0, 0] } };
      },
      get cover(): Parameters<typeof prepareFlinch>[2]["cover"] {
        // A palm before the face, a forearm's radius and half a hand off its
        // skin, on the arm's own side of it.
        const off: number = context.body.measure.hand * 0.5;
        function goal(
          side: AutoMovieHumanSide,
        ): Parameters<typeof prepareFlinch>[2]["cover"][AutoMovieHumanSide] {
          return {
            side,
            start: "start",
            back: "end",
            stages: [
              {
                type: "goal",
                start: "stroke",
                end: "relax",
                goal: {
                  effector: { type: "hand", side, surface: "palm" },
                  target: {
                    type: "offset",
                    of: { type: "site", site: "face" },
                    transform: {
                      position: {
                        x: side === "left" ? off : -off,
                        y: context.body.measure.forearmRadius + off,
                        z: 0,
                      },
                      // Rotate 180 deg around the outward +Y normal so
                      // HUMAN_REACH_OPPOSED faces the palm toward the face with
                      // fingers pointing UP rather than inverted fingers-down.
                      rotation: { x: 0, y: 1, z: 0, w: 0 },
                    },
                  },
                  align: "contact",
                  freedom: {
                    type: "slab",
                    normal: { x: 0, y: 1, z: 0 },
                    of: { type: "site", site: "face" },
                    turn: { from: -60, to: 60 },
                  },
                  track: "live",
                },
              },
            ],
          };
        }
        return {
          get left(): Parameters<typeof prepareFlinch>[2]["cover"]["left"] {
            return goal("left");
          },
          get right(): Parameters<typeof prepareFlinch>[2]["cover"]["right"] {
            return goal("right");
          },
        };
      },
      get interrupts(): Parameters<typeof prepareFlinch>[2]["interrupts"] {
        return defineHumanCuts({
          rows: [
            { target: "guard", window: "fromStroke", blend: "smooth" },
            { target: "defend", window: "fromStroke", blend: "quick" },
            { target: "any", window: "fromStroke", blend: "smooth", keep: ["grip"] },
            { target: "stagger", window: "anytime", blend: "reflex" },
            { target: "knockdown", window: "anytime", blend: "reflex" },
            { target: "borne", window: "anytime", blend: "reflex" },
          ],
        });
      },
      get accepts(): Parameters<typeof prepareFlinch>[2]["accepts"] {
        return defineHumanCuts({ rows: [{ target: "any", window: "anytime", blend: "reflex" }] });
      },
      get variations(): Parameters<typeof prepareFlinch>[2]["variations"] {
        return [lean.use, shift.use, duck.use];
      },
    }),
    strength,
    timed,
    target,
  );
}
