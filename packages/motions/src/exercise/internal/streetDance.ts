import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanStreetDance,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { DanceFootwork } from "./DanceFootwork";
import { ExerciseKey } from "./ExerciseKey";
import { balletPositions } from "./balletPositions";
import { dance } from "./dance";
import { danceGrooveEnvelope } from "./danceGrooveEnvelope";
import { prepareDanceBeats } from "./prepareDanceBeats";

/*
 * Street grooves on the dance law's beat clock.
 *
 * - Rock: the knees give `BOUNCE` of the stature on every beat; the chest
 *   isolates `CHEST` degrees side to side and the head `HEAD` degrees the other
 *   way, one side a beat; each popping hit drives the forearms to a struck pose
 *   that peaks exactly on its subdivision, rising over `RISE` of a beat on a
 *   sharp ease-in and released over the half beat after.
 * - Moonwalk: one foot stands on its ball, the heel up `HEEL` degrees, while the
 *   other slides back flat along the floor, never lifting, from `STEP` foot
 *   lengths ahead of the standing foot to as far behind; on the beat the slid
 *   foot rises onto its ball and the standing heel drops, so the roles change
 *   every beat and the dancer travels backward while seeming to step forward.
 *   The hips ride over the feet's midpoint.
 *
 * Exact score cues keep their times. In free or regularized tempo the
 * performer keeps one seeded offset within `vary` for the whole groove.
 *
 * Events: `beat{k}`, the rock's `hit{n}`, the moonwalk's `slide{k}`, `relax`.
 */
export namespace streetDance {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "streetDance";

  /*
   * Cancel table: from the last beat, into standing, another groove or a dance.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "streetDance", window: "fromRelax", blend: "smooth" },
        { target: "dance", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * The rock's knee give, a share of the stature (provisional).
   */
  export const BOUNCE: number = 0.015;

  /*
   * The chest's side isolation, degrees (provisional).
   */
  export const CHEST: number = 12;

  /*
   * The head's counter isolation, degrees (provisional).
   */
  export const HEAD: number = 10;

  /*
   * A hit's rise, a share of a beat: short, so it stops sharp (provisional).
   */
  export const RISE: number = 0.15;

  /*
   * How low the hips ride in the moonwalk, a share of the stature: enough for
   * the sliding leg to reach the floor behind (provisional).
   */
  export const CROUCH: number = 0.025;

  /*
   * The moonwalk's standing heel lift, degrees about the ball (provisional).
   */
  export const HEEL: number = 35;

  /*
   * The moonwalk's slide, foot lengths ahead of and behind the standing foot
   * (provisional).
   */
  export const STEP: number = 0.5;

  /*
   * A member's offset from the beat for a uniform draw in [-1, 1], seconds. A
   * member lags by up to `vary` but anticipates only as far as the lead before
   * the first beat, because the action's clock starts at zero: a track locked
   * to the action's start leaves no room to be early.
   */
  export function offset(vary: number, lead: number, draw: number): number {
    return draw < 0 ? draw * Math.min(vary, lead) : draw * vary;
  }

  /*
   * The share of `vary` a member's timing skill spends, seconds: all of it
   * at novice, a quarter at elite.
   */
  export function spread(
    vary: number,
    skill: IAutoMovieMotionHumanSkill,
  ): number {
    return vary * HumanSkill.quantity(skill, "timing", 1, 0.25);
  }

  /**
   * Plan a rock groove or a travelling moonwalk.
   *
   * Rock hits use quarter-beat positions, preserving each interval of an
   * exact score. Free and regularized timing use one seeded offset for the
   * figure. The moonwalk alternates a flat sliding foot and a ball support.
   *
   * @param context The dancer, groove and optional cue track.
   * @returns The plan with beat, hit or slide, and relax events.
   * @throws {AutoMovieMotionHumanRefusal} For inadmissible timing or a
   *   negative variation bound.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStreetDance.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanStreetDance.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const vary: number = p.vary ?? 0.02;
    AutoMovieMotionHumanRefusal.Bound.least("vary", vary, 0, "s");
    const exact: boolean =
      p.lock !== undefined && p.lock.mode !== "regularized";
    const clock: IAutoMovieMotionHumanDanceBeats = prepareDanceBeats(
      context,
      p.bpm ?? dance.BPM,
      p.count ?? 8,
      p.lock,
      true,
    );
    // Training narrows asynchrony (Repp 2005, Psychon Bull Rev 12:969).
    // The quarter-spread for elite timing is provisional.
    const spread: number = streetDance.spread(vary, context.skill);
    const drawn: IAutoMovieMotionHumanVariation.IOffsetted | undefined =
      exact || spread === 0
        ? undefined
        : AutoMovieMotionHumanVariation.offset(context, {
            key: "streetDance.timing",
            deviation: spread / 2,
            bound: spread,
            dimensions: 1,
          });
    const offset: number =
      drawn === undefined
        ? 0
        : streetDance.offset(spread, clock.lead, drawn.offset[0]! / spread);
    const beats: IAutoMovieMotionHumanDanceBeats = {
      ...clock,
      lead: clock.lead + offset,
      at: (k: number): number => clock.at(k) + offset,
    };
    const end: number = beats.at(beats.count) + beats.period;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const envelope: (t: number) => number = danceGrooveEnvelope.prepare(
      beats,
      end,
    );
    const instants: IAutoMovieMotionClockInstant[] = [];
    for (let k: number = 1; k <= beats.count; k++)
      instants.push({ name: `beat${k}`, time: beats.at(k) });
    instants.push({ name: "relax", time: beats.at(beats.count) });
    function compose(
      trajectory: IAutoMovieMotionHumanDanceTrajectory,
      feet?: Readonly<Record<AutoMovieHumanSide, DanceFootwork.IFoot>>,
    ): IAutoMovieMotionHumanActionPlan {
      const plan: IAutoMovieMotionHumanActionPlan = DanceFootwork.compose(
        body,
        entry,
        trajectory,
        { kind: "ground" },
        feet,
      );
      return drawn === undefined
        ? plan
        : {
            ...plan,
            variations: [{ ...drawn.use, value: offset }],
          };
    }
    const standing: IAutoMovieVector3 = balletPositions.hips(body, entry);
    function stood(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanDanceFootKey {
      return {
        time: 0,
        leave: end,
        place: {
          ankle: context.entry.feet[side].ankle,
          rotation: context.entry.feet[side].rotation,
        },
        bears: true,
        clearance: 0,
      };
    }

    if (p.groove === "rock") {
      const hits: readonly number[] =
        p.hits ??
        Array.from(
          { length: beats.count },
          (_: unknown, k: number): number => 4 * k + 2,
        );
      const peaks: IRockHit[] = hits.map((h: number): IRockHit => {
        const beat: number = 1 + h / 4;
        const whole: number = Math.floor(beat);
        const period: number = beats.at(whole + 1) - beats.at(whole);
        return {
          time: beats.at(beat),
          rise: RISE * period,
          fall: 0.5 * period,
        };
      });
      instants.push(
        ...peaks.map(
          (hit: IRockHit, n: number): IAutoMovieMotionClockInstant => ({
            name: `hit${n + 1}`,
            time: hit.time,
          }),
        ),
      );
      const phase: (t: number) => number = exact
        ? prepareDanceBeats.progress(beats)
        : (t: number): number => (t - beats.lead) / beats.period;
      function side(t: number): number {
        return Math.sin(Math.PI * phase(t)) * envelope(t);
      }
      function struck(t: number): number {
        let best: number = 0;
        for (const { time, rise, fall } of peaks) {
          const v: number =
            t <= time - rise || t >= time + fall
              ? 0
              : t <= time
                ? Math.pow((t - (time - rise)) / rise, 3)
                : 1 - share((t - time) / fall);
          best = Math.max(best, v);
        }
        return best;
      }
      const keyed: ReturnType<typeof ExerciseKey.prepareFrom> =
        ExerciseKey.prepareFrom(body);
      const loose: IAutoMovieMotionHumanPosture["joints"] = keyed(
        {},
        { shoulder: 15, raise: 20, elbow: 60 },
      ).joints;
      const hit: IAutoMovieMotionHumanPosture["joints"] = keyed(
        {},
        { shoulder: 45, raise: 40, elbow: 95 },
      ).joints;
      const mixed: (weight: number) => IAutoMovieMotionHumanPosture["joints"] =
        prepareBlend(loose, hit);
      return compose({
        end: end,
        left: [stood("left")],
        right: [stood("right")],
        hips: (t: number): IAutoMovieVector3 => ({
          ...standing,
          y:
            standing.y -
            BOUNCE *
              body.measure.stature *
              envelope(t) *
              (0.5 + 0.5 * Math.cos(2 * Math.PI * phase(t))),
        }),
        yaw: (): number => entry.yaw,
        joints: (t: number): IAutoMovieMotionHumanPosture["joints"] => {
          const s: number = side(t);
          const h: number = struck(t);
          return {
            ...mixed(h),
            chest: [0, CHEST * s, 0],
            neck: [0, -HEAD * s, 0],
          };
        },
        instants,
      });
    }

    // The moonwalk: each beat, the flat foot slides back past the one on
    // its ball; then they change.
    const back: IAutoMovieVector3 = AutoMovieMotionHumanFrame.floor(
      entry.root,
      entry.yaw,
    ).direction({ x: 0, y: 0, z: -1 });
    const step: number = STEP * body.measure.footLength;
    const clearance: number = 0.03 * body.measure.stature;
    const first: AutoMovieHumanSide = p.side ?? "right";
    const second: AutoMovieHumanSide = first === "left" ? "right" : "left";
    function shift(
      place: IAutoMovieMotionHumanFoot.IPlacement,
      by: number,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      return {
        ankle: AutoMovieEngineVector3.add(
          place.ankle,
          AutoMovieEngineVector3.scale(back, by),
        ),
        rotation: place.rotation,
      };
    }
    const balls: Record<
      AutoMovieHumanSide,
      ReturnType<ReturnType<typeof prepareHumanFootPoint>>
    > = {
      left: prepareHumanFootPoint(body, "left", "ball")(),
      right: prepareHumanFootPoint(body, "right", "ball")(),
    };
    const pivots: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHumanFootPivotPlacement>
    > = {
      left: prepareHumanFootPivotPlacement(body, "left", {
        type: "socket",
        socket: "ball",
      }),
      right: prepareHumanFootPivotPlacement(body, "right", {
        type: "socket",
        socket: "ball",
      }),
    };
    function ball(
      side: AutoMovieHumanSide,
      place: IAutoMovieMotionHumanFoot.IPlacement,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      return pivots[side](
        balls[side](place),
        humanFootHeading(place.rotation),
        -HEEL,
        HEEL,
      );
    }

    // If the first cue coincides with entry, use the first half-beat for the
    // same physical setup while retaining the cue on the entry instant.
    const lead: number = danceGrooveEnvelope.setupEnd(beats);
    const ground: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = {
      left: shift(stood("left").place, first === "left" ? -step : 0),
      right: shift(stood("right").place, first === "right" ? -step : 0),
    };
    const firstKeys: IAutoMovieMotionHumanDanceFootKey[] = [
      { ...stood(first), leave: 0.1 * lead },
      {
        time: 0.5 * lead,
        leave: lead,
        place: ball(first, ground[first]),
        bears: true,
        clearance,
      },
    ];
    const secondKeys: IAutoMovieMotionHumanDanceFootKey[] = [
      { ...stood(second), leave: 0.6 * lead },
      {
        time: 0.9 * lead,
        leave: Infinity,
        place: ball(second, ground[second]),
        bears: true,
        clearance: 0,
      },
    ];
    let keys: Record<AutoMovieHumanSide, IAutoMovieMotionHumanDanceFootKey[]> =
      {
        left: first === "left" ? firstKeys : secondKeys,
        right: first === "left" ? secondKeys : firstKeys,
      };

    // Each beat: the slider's heel drops, it slides back flat past the
    // standing ball, and it rises onto its own ball by the next beat.
    for (let k: number = 1; k <= beats.count; k++) {
      const slider: AutoMovieHumanSide = k % 2 === 1 ? first : second;
      const last: boolean = k === beats.count;
      const start: number = k === 1 ? lead : beats.at(k);
      const stop: number = last ? end - 0.3 * beats.period : beats.at(k + 1);
      const roll: number = Math.min(
        0.15 * (beats.at(k + 1) - beats.at(k)),
        (stop - start) / 3,
      );
      const behind: IAutoMovieMotionHumanFoot.IPlacement = shift(
        ground[slider],
        2 * step,
      );
      keys = {
        ...keys,
        [slider]: [
          ...closed(keys[slider], start),
          {
            time: start + roll,
            leave: start + roll,
            place: ground[slider],
            bears: false,
            clearance: 0,
          },
          {
            time: stop - roll,
            leave: last ? end : stop - roll,
            place: behind,
            bears: last,
            clearance: 0,
          },
          ...(last
            ? []
            : [
                {
                  time: stop,
                  leave: Infinity,
                  place: ball(slider, behind),
                  bears: true,
                  clearance: 0,
                },
              ]),
        ],
      };
      ground[slider] = behind;
      instants.push({ name: `slide${k}`, time: start + roll });
    }
    // The last standing foot lowers its heel.
    const standingLast: AutoMovieHumanSide =
      beats.count % 2 === 1 ? second : first;
    keys = {
      ...keys,
      [standingLast]: [
        ...closed(keys[standingLast], end - 0.3 * beats.period),
        {
          time: end - 0.1 * beats.period,
          leave: end,
          place: ground[standingLast],
          bears: true,
          clearance: 0,
        },
      ],
    };
    const left: DanceFootwork.IFoot = DanceFootwork.foot(
      body,
      "left",
      keys.left,
      end,
      { kind: "ground" },
    );
    const right: DanceFootwork.IFoot = DanceFootwork.foot(
      body,
      "right",
      keys.right,
      end,
      { kind: "ground" },
    );
    const arms: IAutoMovieMotionHumanPosture["joints"] = ExerciseKey.prepareFrom(
      body,
    )({}, { shoulder: 10, raise: 15, elbow: 50 }).joints;
    const start: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      context.entry.feet.left.ankle,
      context.entry.feet.right.ankle,
    )(0.5);
    return compose(
      {
        end: end,
        left: keys.left,
        right: keys.right,
        hips: (t: number): IAutoMovieVector3 => {
          const mid: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
            left.placed(t).ankle,
            right.placed(t).ankle,
          )(0.5);
          // The hips sink to the crouch by the first beat and rise after the
          // last, on the groove's envelope, as the rock's bounce does: sunk
          // at once, the knees jumped as the groove began.
          return {
            x: standing.x + mid.x - start.x,
            y: standing.y - CROUCH * body.measure.stature * envelope(t),
            z: standing.z + mid.z - start.z,
          };
        },
        yaw: (): number => entry.yaw,
        joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
        instants,
      },
      { left, right },
    );
  }

  /*
   * The keys with the last one leaving at a second.
   */
  function closed(
    list: readonly IAutoMovieMotionHumanDanceFootKey[],
    leave: number,
  ): IAutoMovieMotionHumanDanceFootKey[] {
    return [...list.slice(0, -1), { ...list[list.length - 1]!, leave }];
  }

  /*
   * Prepare two joint sets mixed by a weight.
   */
  function prepareBlend(
    a: IAutoMovieMotionHumanPosture["joints"],
    b: IAutoMovieMotionHumanPosture["joints"],
  ): (weight: number) => IAutoMovieMotionHumanPosture["joints"] {
    const pairs: {
      bone: keyof typeof a;
      x: readonly [number, number, number];
      y: readonly [number, number, number];
    }[] = (Object.keys(a) as (keyof typeof a)[]).map(
      (
        bone: keyof typeof a,
      ): {
        bone: keyof typeof a;
        x: readonly [number, number, number];
        y: readonly [number, number, number];
      } => {
        const x: readonly [number, number, number] = a[bone]!;
        return { bone, x, y: b[bone] ?? x };
      },
    );
    return (weight: number): IAutoMovieMotionHumanPosture["joints"] => {
      const out: Record<string, readonly [number, number, number]> = {};
      for (const { bone, x, y } of pairs)
        out[bone] = [
          x[0] + (y[0] - x[0]) * weight,
          x[1] + (y[1] - x[1]) * weight,
          x[2] + (y[2] - x[2]) * weight,
        ];
      return out;
    };
  }
}

/* A rock's prescribed strike peak and the rise and fall around it. */
interface IRockHit {
  time: number;
  rise: number;
  fall: number;
}
