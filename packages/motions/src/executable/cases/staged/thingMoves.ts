import type { IAutoMovieFrameReference, IAutoMovieStagingCurve, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import type { leaning } from "../../../internal/statement/leaning";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assure } from "../../../internal/test/staging/assure";
import { AutoMovieMotionTravel } from "../../../primitives/passage/AutoMovieMotionTravel";
import { bodySeen } from "./bodySeen";
import { GROUND_TOP } from "./GROUND_TOP";
import { levelOf } from "./levelOf";
import { promised } from "./promised";

/**
 * `AutoMovieMotionTravel` for a thing or an animal that was placed facing ahead: the act
 * `<thing> goes`, and the promise that it arrives. Joints are named by `joint` or `joint.axis`.
 *
 * @param props Without marks its parts move alone, because something else leads it.
 */
export function thingMoves({ thing, marks, faces = "keyed", turns = {}, ramp, rolls = [], beats = [], keys = {}, keyPace = { type: "eased" }, lasts }: Omit<thingMoves.IMove, "marks"> & { readonly marks: thingMoves.IMove["marks"] | null }): readonly IAutoMovieStagingStatement[] {
  const { id } = thing.body;
  const frame: IAutoMovieFrameReference = levelOf(thing);
  const first = marks?.[0];
  const stays = marks?.length === 1;
  if (stays) assure(first?.at === 0 && first.velocity === undefined, "One mark stands still from the start.");
  const { at: end, x = 0, y = 0, z = 0 }: thingMoves.IMark = marks?.at(-1) ?? { at: 0 };
  const keyChecks: readonly IAutoMovieStagingStatement[] =
    (first === undefined || stays) && Object.keys(turns).length === 0 && beats.length === 0
      ? Object.entries(keys).flatMap(([joint, values]) => {
          if (values.length === 0) return [];
          const firstValue: number = values[0]![1];
          let peak: readonly [number, number] = values[0]!;
          let bestDelta: number = -1;
          for (const entry of values) {
            const delta: number = Math.abs(entry[1] - firstValue);
            if (delta > bestDelta) {
              bestDelta = delta;
              peak = entry;
            }
          }
          const [second, value]: readonly [number, number] = peak;
          return [
            promised(
              `${id} ${joint} reaches peak`,
              here(),
              at(STAGE_START.id, second),
              { type: "coordinate", coordinate: { body: id, ...jointOf(joint) } },
              { least: value - 0.01, most: value + 0.01 },
            ),
          ];
        })
      : [];
  return [
    AutoMovieMotionTravel.go({
      id: `${id} goes`, location: here(), from: STAGE_START, body: id, frame, faces, lasts: lasts ?? null,
      marks: first === undefined ? null : marks as AutoMovieMotionTravel.IGo["marks"],
      ...(rolls.length === 0 ? {} : { rolls: { on: GROUND_TOP, treads: rolls.map((wheel) => onPart(id, `${wheel}#tread`)) } }),
      turns: Object.entries(turns).map(([joint, turn]) => ({
        joint: jointOf(joint), rate: typeof turn === "number" ? turn : turn.rate,
        ...(ramp === undefined ? {} : { ramp }),
      })),
      keys: Object.entries(keys).map(([joint, values]) => ({ joint: jointOf(joint), pace: keyPace, values })),
      beats: beats.map(({ joints, stops, ramp, ...beat }) => ({ ...beat, ramp: ramp ?? beat.period / 2, ...(stops === undefined ? {} : { to: stops }), joints: Object.entries(joints).map(([joint, size]) => ({ ...jointOf(joint), size })) })),
    }),
    ...(first === undefined || stays ? keyChecks : [bodySeen.apart(frame, shifted(held(frame, STAGE_START), { x, y, z }), at(STAGE_START.id, end), { most: 0.05 })]),
    ...Object.entries(turns).flatMap(([joint, turn]) => typeof turn === "number" ? [] : [
      promised(`${id} ${joint} reaches peak`, here(), at(STAGE_START.id, lasts ?? end),
        { type: "coordinate", coordinate: { body: id, ...jointOf(joint) } },
        { least: turn.finish - 0.01, most: turn.finish + 0.01 }),
    ]),
  ];
}
export namespace thingMoves {
  /** What goes, and how. */
  export interface IMove {
    /** The thing, which was placed facing ahead. */
    readonly thing: Pick<IPlacedModel, "body">;

    /** Where it is at stated seconds, in metres from its first place. A single one says that it stays. */
    readonly marks: readonly IMark[];

    /**
     * `keyed`, its attitude is that of the marks. `along`, it looks along the way. `leans`, it also banks and
     * pitches so that its weight and its turning press straight into its floor, as an aircraft does.
     */
    readonly faces?: AutoMovieMotionTravel.IGo["faces"];

    /** Degrees or metres per second of joints that go on turning, by `joint` or `joint.axis`. */
    readonly turns?: Readonly<Record<string, number | { readonly rate: IAutoMovieStagingCurve; readonly finish: number }>>;

    /** Seconds in which those joints come to their rate, and to rest again. Absent, they turn all the time. */
    readonly ramp?: number;

    /** Joints of wheels that roll on the ground, so that they turn with the way. */
    readonly rolls?: readonly string[];

    /** Values of joints at stated seconds. */
    readonly keys?: Readonly<Record<string, readonly (readonly [second: number, value: number])[]>>;

    /** Ease to rest at each mark unless a movement continues through it. */
    readonly keyPace?: AutoMovieMotionTravel.IKeys["pace"];

    /** Beats of joints, such as wings, fins, tentacles or a body that winds. */
    readonly beats?: readonly IBeat[];

    /** Seconds for which parts turn and beat. Those of the marks when absent. */
    readonly lasts?: number;
  }

  /** A place, and degrees: nose up, to the left, and over to the right side. */
  export interface IMark extends leaning.IAngles {
    readonly at: number;
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;

    /** Metres per second there. It follows from the neighbours when absent. */
    readonly velocity?: { readonly x: number; readonly y: number; readonly z: number };

    /** Degrees per second turning speed there, for `faces: "keyed"`. Absent, it follows from the neighbours. */
    readonly rate?: { readonly x: number; readonly y: number; readonly z: number };
  }

  /** Joints that go to and fro. */
  export interface IBeat {
    /** Degrees to either side, by `joint` or `joint.axis`. The order is that in which a wave runs over them. */
    readonly joints: Readonly<Record<string, number>>;
    readonly period: number;

    /** Seconds by which each joint is later than the one before it. */
    readonly trails?: number;

    /** Share of a period by which it is ahead. */
    readonly ahead?: number;
    readonly ramp?: number;
    readonly from?: number;
    readonly stops?: number;
  }
}

function jointOf(joint: string): AutoMovieMotionTravel.IJoint {
  const [of, axis] = joint.split(".") as [string, string?];
  return { of, ...(axis === undefined ? {} : { axis }) };
}
