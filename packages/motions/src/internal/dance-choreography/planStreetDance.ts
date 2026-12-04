import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStreetDance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanDanceTrajectory,
  AutoMovieHumanSide,
  IAutoMovieVector3,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";
import { AutoMovieEngineMotionSampling, AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareDanceBeats } from "./prepareDanceBeats";
import { DANCE_BPM } from "./DANCE_BPM";
import { streetDanceSpread } from "./streetDanceSpread";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { streetDanceOffset } from "./streetDanceOffset";
import { prepareDanceGrooveEnvelope } from "./prepareDanceGrooveEnvelope";
import type { IDanceFootworkFoot } from "./IDanceFootworkFoot";
import { danceFootworkCompose } from "./danceFootworkCompose";
import { balletPositionsHips } from "./balletPositionsHips";
import { STREET_DANCE_RISE } from "./STREET_DANCE_RISE";
import { prepareDanceBeatProgress } from "./prepareDanceBeatProgress";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { STREET_DANCE_BOUNCE } from "./STREET_DANCE_BOUNCE";
import { STREET_DANCE_CHEST } from "./STREET_DANCE_CHEST";
import { STREET_DANCE_HEAD } from "./STREET_DANCE_HEAD";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { STREET_DANCE_STEP } from "./STREET_DANCE_STEP";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { STREET_DANCE_HEEL } from "./STREET_DANCE_HEEL";
import { danceGrooveSetupEnd } from "./danceGrooveSetupEnd";
import { danceFootworkFoot } from "./danceFootworkFoot";
import { STREET_DANCE_CROUCH } from "./STREET_DANCE_CROUCH";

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
export function planStreetDance(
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
    p.bpm ?? DANCE_BPM,
    p.count ?? 8,
    p.lock,
    true,
  );
  // Training narrows asynchrony (Repp 2005, Psychon Bull Rev 12:969).
  // The quarter-spread for elite timing is provisional.
  const spread: number = streetDanceSpread(vary, context.skill);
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
      : streetDanceOffset(spread, clock.lead, drawn.offset[0]! / spread);
  const beats: IAutoMovieMotionHumanDanceBeats = {
    ...clock,
    lead: clock.lead + offset,
    at: (k: number): number => clock.at(k) + offset,
  };
  const end: number = beats.at(beats.count) + beats.period;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const envelope: (t: number) => number = prepareDanceGrooveEnvelope(
    beats,
    end,
  );
  const instants: IAutoMovieMotionClockInstant[] = [];
  for (let k: number = 1; k <= beats.count; k++)
    instants.push({ name: `beat${k}`, time: beats.at(k) });
  instants.push({ name: "relax", time: beats.at(beats.count) });
  function compose(
    trajectory: IAutoMovieMotionHumanDanceTrajectory,
    feet?: Readonly<Record<AutoMovieHumanSide, IDanceFootworkFoot>>,
  ): IAutoMovieMotionHumanActionPlan {
    const plan: IAutoMovieMotionHumanActionPlan = danceFootworkCompose(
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
  const standing: IAutoMovieVector3 = balletPositionsHips(body, entry);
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
        rise: STREET_DANCE_RISE * period,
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
      ? prepareDanceBeatProgress(beats)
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
    const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
      prepareExerciseKeyFrom(body);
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
          STREET_DANCE_BOUNCE *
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
          chest: [0, STREET_DANCE_CHEST * s, 0],
          neck: [0, -STREET_DANCE_HEAD * s, 0],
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
  const step: number = STREET_DANCE_STEP * body.measure.footLength;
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
      -STREET_DANCE_HEEL,
      STREET_DANCE_HEEL,
    );
  }

  // If the first cue coincides with entry, use the first half-beat for the
  // same physical setup while retaining the cue on the entry instant.
  const lead: number = danceGrooveSetupEnd(beats);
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
  const left: IDanceFootworkFoot = danceFootworkFoot(
    body,
    "left",
    keys.left,
    end,
    { kind: "ground" },
  );
  const right: IDanceFootworkFoot = danceFootworkFoot(
    body,
    "right",
    keys.right,
    end,
    { kind: "ground" },
  );
  const arms: IAutoMovieMotionHumanPosture["joints"] = prepareExerciseKeyFrom(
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
          y: standing.y - STREET_DANCE_CROUCH * body.measure.stature * envelope(t),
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

/**
 * The keys with the last one leaving at a second.
 */
function closed(
  list: readonly IAutoMovieMotionHumanDanceFootKey[],
  leave: number,
): IAutoMovieMotionHumanDanceFootKey[] {
  return [...list.slice(0, -1), { ...list[list.length - 1]!, leave }];
}

/**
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

/** A rock's prescribed strike peak and the rise and fall around it. */
interface IRockHit {
  time: number;
  rise: number;
  fall: number;
}
