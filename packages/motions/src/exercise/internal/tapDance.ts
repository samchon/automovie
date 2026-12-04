import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineBoneIndex,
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
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTapDance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { WALK_LEG_ANKLE } from "../../compose/locomotion/WALK_LEG_ANKLE";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { DanceFootwork } from "./DanceFootwork";
import { ExerciseKey } from "./ExerciseKey";
import { dance } from "./dance";
import { prepareDanceBeats } from "./prepareDanceBeats";
import { tapDanceFlights } from "./tapDanceFlights";
import { tapDanceSteps } from "./tapDanceSteps";

/*
 * Tap dance on the dance law's beat clock. Each step is a table of strikes in
 * quarter beats from its first beat (`tapDanceSteps.STEPS`): which foot (the
 * leading one or the other), how it is set down (on the ball with the heel up
 * `PITCH` degrees, on the heel with the toes up, or flat), where (in place, or
 * `REACH` foot lengths ahead or behind where it stood), whether it then bears,
 * and the part that sounds, if any. A brush passes through its strike without
 * bearing.
 *
 * - Shuffle: the ball brushes forward on the "and" and back on the beat.
 * - Flap: a forward brush, then the ball steps down ahead and takes the weight.
 * - Ball change: weight to the ball behind, then back onto the other foot.
 * - Heel drop: up onto the ball, the heel dropped on the beat.
 * - Cramp roll: ball, ball, heel, heel, one a quarter beat.
 * - Time step (single): a shuffle, a hop on the other foot, a step, a flap and a
 *   step.
 *
 * A foot travels to a strike over at most `TRAVEL` of a beat, lifted `LIFT` of
 * the stature. The hips ride over the feet's midpoint, `CROUCH` of the stature
 * low on soft knees, no lower than a flat step's shank allows its unloaded
 * ankle as it lands; while no foot bears (the hop) they fly the ballistic arc
 * whose flight time that span is. Repeats alternate the leading foot, each
 * starting where the last left the feet.
 *
 * Events: `beat{k}`, each sounding strike's `strike{n}{Side}{Part}`, `relax`.
 */
export namespace tapDance {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "tapDance";

  /*
   * Cancel table: from the last beat, into standing, another tap step or a
   * dance.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "tapDance", window: "fromRelax", blend: "smooth" },
        { target: "dance", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * The foot's pitch on its ball or its heel, degrees (provisional).
   */
  export const PITCH: number = 20;

  /*
   * How far a brush or a step reaches ahead or behind, foot lengths
   * (provisional).
   */
  export const REACH: number = 0.4;

  /*
   * The longest travel into a strike, a share of a beat.
   */
  export const TRAVEL: number = 0.2;

  /*
   * How high a travelling foot lifts, a share of the stature (provisional).
   */
  export const LIFT: number = 0.03;

  /*
   * How low the hips ride on soft knees, a share of the stature (provisional).
   */
  export const CROUCH: number = 0.03;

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
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTapDance.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanTapDance.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const repeats: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "repeats",
      p.repeats ?? 1,
    );
    const step: tapDanceSteps.IStep = tapDanceSteps.STEPS[p.step];
    const beats: IAutoMovieMotionHumanDanceBeats = prepareDanceBeats(
      context,
      p.bpm ?? dance.BPM,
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
    const travel: number = TRAVEL * beats.period;
    const lift: number = LIFT * body.measure.stature;
    const forward: IAutoMovieVector3 = AutoMovieMotionHumanFrame.floor(
      entry.root,
      entry.yaw,
    ).forward;
    const reach: number = REACH * body.measure.footLength;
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
    const left: DanceFootwork.IFoot = DanceFootwork.foot(
      body,
      "left",
      keys.left,
      end,
      support,
    );
    const right: DanceFootwork.IFoot = DanceFootwork.foot(
      body,
      "right",
      keys.right,
      end,
      support,
    );
    const flights: readonly tapDanceFlights.IFlight[] = tapDanceFlights(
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
      CROUCH * body.measure.stature,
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
    const arms: IAutoMovieMotionHumanPosture["joints"] = ExerciseKey.prepareFrom(
      body,
    )({}, { shoulder: 10, raise: 25, elbow: 35 }).joints;
    const hop: (t: number) => number = tapDanceFlights.prepareHop(flights);
    for (let k: number = 1; k <= beats.count; k++)
      instants.push({ name: `beat${k}`, time: beats.at(k) });
    instants.push({ name: "relax", time: beats.at(beats.count) });
    return DanceFootwork.compose(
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
  /*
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

  /*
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

  /*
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

  /*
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
        mode === "ball" ? -PITCH : PITCH,
      );
    };
  }

  /*
   * A word with its first letter capital.
   */
  function capital(word: string): string {
    return word.charAt(0).toUpperCase() + word.slice(1);
  }
}

/*
 * The alternatives of `SetSocket`'s site.
 */
type SetSocket = "ball" | "heel";
