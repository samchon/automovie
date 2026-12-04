import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTapDance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieVector3,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineAnkleDorsiflexion,
} from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ITapDanceStepsStep } from "./ITapDanceStepsStep";
import { TAP_DANCE_STEPS } from "./TAP_DANCE_STEPS";
import { prepareDanceBeats } from "./prepareDanceBeats";
import { DANCE_BPM } from "./DANCE_BPM";
import { TAP_DANCE_TRAVEL } from "./TAP_DANCE_TRAVEL";
import { TAP_DANCE_LIFT } from "./TAP_DANCE_LIFT";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { TAP_DANCE_REACH } from "./TAP_DANCE_REACH";
import type { IDanceFootworkFoot } from "./IDanceFootworkFoot";
import { danceFootworkFoot } from "./danceFootworkFoot";
import type { ITapDanceFlightsFlight } from "./ITapDanceFlightsFlight";
import { tapDanceFlights } from "./tapDanceFlights";
import { TAP_DANCE_CROUCH } from "./TAP_DANCE_CROUCH";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { prepareTapDanceFlightsHop } from "./prepareTapDanceFlightsHop";
import { danceFootworkCompose } from "./danceFootworkCompose";
import { WALK_LEG_ANKLE } from "../../compose/locomotion/WALK_LEG_ANKLE";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { TAP_DANCE_PITCH } from "./TAP_DANCE_PITCH";

/**
 * Plan a tap figure from its quarter-beat strike score.
 *
 * Repeats alternate the leading foot. Bearing strikes take weight after
 * contact. Brushes touch in passing, and the time step includes a hop.
 *
 * @param context The tapper, step, repeat count and optional cue track.
 * @returns The plan with beat and sounding strike events and foot contacts.
 * @throws {AutoMovieMotionHumanRefusal} For inadmissible repeats or beat
 *   timing, including a first cue too early to accommodate a pickup.
 */
export function planTapDance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTapDance.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanTapDance.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const repeats: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "repeats",
    p.repeats ?? 1,
  );
  const step: ITapDanceStepsStep = TAP_DANCE_STEPS[p.step];
  const beats: IAutoMovieMotionHumanDanceBeats = prepareDanceBeats(
    context,
    p.bpm ?? DANCE_BPM,
    step.beats * repeats,
    p.lock,
  );
  const pickup: number = Math.min(0, ...step.strikes.map(({ at }) => at));
  if (pickup < 0)
    AutoMovieMotionHumanRefusal.Bound.least(
      "first beat",
      beats.lead,
      (-pickup / 4) * beats.period,
      "s",
    );
  function quarter(k: number): number {
    return beats.at(1 + k / 4);
  }
  const travel: number = TAP_DANCE_TRAVEL * beats.period;
  const lift: number = TAP_DANCE_LIFT * body.measure.stature;
  const forward: IAutoMovieVector3 = AutoMovieMotionHumanFrame.floor(
    entry.root,
    entry.yaw,
  ).forward;
  const reach: number = TAP_DANCE_REACH * body.measure.footLength;
  const set: ReturnType<typeof prepareSet> = prepareSet(body);

  // Each foot's keys: the entry stance, then every strike in turn.
  // Each side's keys as asked: a key leaves its place `travel` before the
  // next one lands, but no later than it asked.
  const asked: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanDanceFootKey[]
  > = {
    left: [stood(context, "left")],
    right: [stood(context, "right")],
  };
  const ground: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = {
    left: asked.left[0]!.place,
    right: asked.right[0]!.place,
  };
  const instants: IAutoMovieMotionClockInstant[] = [];
  const flats: IFlat[] = [];
  let sounded: number = 0;
  for (let r: number = 0; r < repeats; r++) {
    const lead: AutoMovieHumanSide =
      (r % 2 === 0) === ((p.side ?? "right") === "right") ? "right" : "left";
    const home: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = {
      ...ground,
    };
    for (const strike of step.strikes) {
      const side: AutoMovieHumanSide =
        strike.foot === "lead" ? lead : lead === "left" ? "right" : "left";
      const at: number = quarter(4 * step.beats * r + strike.at);
      const shift: number =
        strike.where === "front"
          ? reach
          : strike.where === "back"
            ? -reach
            : 0;
      const target: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: AutoMovieEngineVector3.add(
          home[side].ankle,
          AutoMovieEngineVector3.scale(forward, shift),
        ),
        rotation: home[side].rotation,
      };
      if (strike.bears) ground[side] = target;
      if (strike.bears && strike.mode === "flat")
        flats.push({ at, ankle: target.ankle });
      asked[side].push({
        time: at,
        leave: strike.bears ? Infinity : at,
        place: set(side, target, strike.mode),
        bears: strike.bears,
        clearance: strike.roll === true ? 0 : lift,
      });
      if (strike.sound !== undefined)
        instants.push({
          name: `strike${++sounded}${capital(side)}${capital(strike.sound)}`,
          time: at,
        });
    }
  }
  const end: number = beats.at(beats.count) + beats.period;
  function sealed(
    list: readonly IAutoMovieMotionHumanDanceFootKey[],
  ): IAutoMovieMotionHumanDanceFootKey[] {
    return list.map(
      (
        key: IAutoMovieMotionHumanDanceFootKey,
        i: number,
      ): IAutoMovieMotionHumanDanceFootKey => ({
        ...key,
        leave:
          i + 1 < list.length
            ? Math.max(key.time, Math.min(key.leave, list[i + 1]!.time - travel))
            : Math.max(key.time, end),
      }),
    );
  }
  const keys: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanDanceFootKey[]
  > = { left: sealed(asked.left), right: sealed(asked.right) };

  // The feet, and the spans where neither bears: the hop's flights.
  const support: IAutoMovieMotionHumanContactWindow["support"] = {
    kind: "ground",
  };
  const left: IDanceFootworkFoot = danceFootworkFoot(
    body,
    "left",
    keys.left,
    end,
    support,
  );
  const right: IDanceFootworkFoot = danceFootworkFoot(
    body,
    "right",
    keys.right,
    end,
    support,
  );
  const flights: readonly ITapDanceFlightsFlight[] = tapDanceFlights(
    keys,
    end,
  );
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const ankle: number = body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
  // The hips ride `CROUCH` low, no lower than lets each flat step's foot
  // keep its shank within the unloaded ankle's range (`flat`), with the
  // hips over the feet's midpoint as far ahead of it as they are when it
  // lands: a flat step sounds heel and ball as it lands, before it bears.
  const crouch: number = Math.min(
    TAP_DANCE_CROUCH * body.measure.stature,
    ...flats.map((f: IFlat): number =>
      flat(
        body,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.prepareLerp(
              left.placed(f.at).ankle,
              right.placed(f.at).ankle,
            )(0.5),
            f.ankle,
          ),
          forward,
        ),
      ),
    ),
  );
  const floor: number =
    (context.entry.feet.left.ankle.y + context.entry.feet.right.ankle.y) / 2 -
    ankle;
  const arms: IAutoMovieMotionHumanPosture["joints"] = prepareExerciseKeyFrom(
    body,
  )({}, { shoulder: 10, raise: 25, elbow: 35 }).joints;
  const hop: (t: number) => number = prepareTapDanceFlightsHop(flights);
  for (let k: number = 1; k <= beats.count; k++)
    instants.push({ name: `beat${k}`, time: beats.at(k) });
  instants.push({ name: "relax", time: beats.at(beats.count) });
  return danceFootworkCompose(
    body,
    entry,
    {
      end: end,
      left: keys.left,
      right: keys.right,
      hips: (t: number): IAutoMovieVector3 => {
        const mid: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
          left.placed(t).ankle,
          right.placed(t).ankle,
        )(0.5);
        return {
          x: mid.x,
          y: floor + rest.y - crouch + hop(t),
          z: mid.z,
        };
      },
      yaw: (): number => entry.yaw,
      joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
      instants,
    },
    support,
    { left, right },
  );
}

/**
 * A flat step that takes the weight: when it lands and where its ankle is
 * set.
 */
interface IFlat {
  /*
   * Action seconds it lands.
   */
  at: number;

  /*
   * Its ankle, world metres.
   */
  ankle: IAutoMovieVector3;
}

/**
 * The deepest crouch below straight legs at which a foot set down flat keeps
 * its shank within the unloaded ankle's dorsal range, less the walk's margin
 * (`AutoMovieEngineAnkleDorsiflexion.unloaded − walkLeg.ANKLE`), with the hip `ahead` of
 * the ankle along the heading: the knee `s` from the ankle at that lean φ,
 * the hip `t` from the knee, so the hip stands `H = s·cos φ + √(t² − (ahead −
 * s·sin φ)²)` above the ankle at least (law of cosines on the leg's two
 * segments).
 */
function flat(body: IAutoMovieMotionHumanBody, ahead: number): number {
  const t: number = body.measure.thigh;
  const s: number = body.measure.shank;
  const lean: number =
    ((AutoMovieEngineAnkleDorsiflexion.unloaded - WALK_LEG_ANKLE) * Math.PI) /
    180;
  const across: number = ahead - s * Math.sin(lean);
  const least: number =
    s * Math.cos(lean) + Math.sqrt(Math.max(0, t * t - across * across));
  const straight: number =
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.y -
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
  return Math.max(0, straight - least);
}

/**
 * The entry stance's key.
 */
function stood(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTapDance.IParams>,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanDanceFootKey {
  return {
    time: 0,
    leave: Infinity,
    place: {
      ankle: context.entry.feet[side].ankle,
      rotation: context.entry.feet[side].rotation,
    },
    bears: true,
    clearance: 0,
  };
}

/**
 * Prepare the foot set down by a mode where it lands flat.
 * Parameter body: The dancer's body.
 * Returns: From the foot, where it lands and the mode, its placement.
 */
function prepareSet(
  body: IAutoMovieMotionHumanBody,
): (
  side: AutoMovieHumanSide,
  moved: IAutoMovieMotionHumanFoot.IPlacement,
  mode: IAutoMovieMotionHumanTapDance.Part,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const pivots: Record<
    AutoMovieHumanSide,
    Record<SetSocket, ReturnType<typeof prepareHumanFootPivotPlacement>>
  > = {
    left: {
      ball: prepareHumanFootPivotPlacement(body, "left", {
        type: "socket",
        socket: "ball",
      }),
      heel: prepareHumanFootPivotPlacement(body, "left", {
        type: "socket",
        socket: "heel",
      }),
    },
    right: {
      ball: prepareHumanFootPivotPlacement(body, "right", {
        type: "socket",
        socket: "ball",
      }),
      heel: prepareHumanFootPivotPlacement(body, "right", {
        type: "socket",
        socket: "heel",
      }),
    },
  };
  const points: Record<
    AutoMovieHumanSide,
    Record<SetSocket, ReturnType<ReturnType<typeof prepareHumanFootPoint>>>
  > = {
    left: {
      ball: prepareHumanFootPoint(body, "left", "ball")(),
      heel: prepareHumanFootPoint(body, "left", "heel")(),
    },
    right: {
      ball: prepareHumanFootPoint(body, "right", "ball")(),
      heel: prepareHumanFootPoint(body, "right", "heel")(),
    },
  };
  return (
    side: AutoMovieHumanSide,
    moved: IAutoMovieMotionHumanFoot.IPlacement,
    mode: IAutoMovieMotionHumanTapDance.Part,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    const heading: number = humanFootHeading(moved.rotation);
    if (mode === "flat") return moved;
    const socket: SetSocket = mode;
    return pivots[side][socket](
      points[side][socket](moved),
      heading,
      mode === "ball" ? -TAP_DANCE_PITCH : TAP_DANCE_PITCH,
    );
  };
}

/**
 * A word with its first letter capital.
 */
function capital(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * The alternatives of `SetSocket`'s site.
 */
type SetSocket = "ball" | "heel";
