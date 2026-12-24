import type { IAutoMovieCoordinateReference, IAutoMovieFrameReference, IAutoMovieQuaternion, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AXES } from "./AXES";
import { leaning } from "./leaning";
import { levelOf } from "./levelOf";
import { promised } from "./promised";
import { rollsOn } from "./rollsOn";

/**
 * A thing or an animal goes a declared way, and its wheels, rotors, wings or fins move in time
 * with it: the path `<thing> goes`, a path for each part that turns on and an act for each beat.
 *
 * Nothing is solved: air, water, road and rail bear it because the way says so. Its bank and its
 * pitch follow from the way where `faces` is `"leans"`.
 */
export function thingMoves({ thing, marks, faces = "keyed", turns = {}, rolls = [], beats = [], keys = {}, lasts = marks.at(-1)!.at }: thingMoves.IMove): readonly IAutoMovieStagingStatement[] {
  const { id } = thing.body;
  const frame: IAutoMovieFrameReference = levelOf(thing);
  const whole = during(STAGE_START, at(STAGE_START.id, lasts));
  const last: thingMoves.IMark = marks.at(-1)!;
  return [
    ...(marks.length < 2 ? [] : [
      {
        type: "path" as const, id: `${id} goes`, location: here(), during: during(STAGE_START, at(STAGE_START.id, last.at)), pace: { type: "keyed" as const },
        course: {
          type: "points" as const, frame, in: held(frame, STAGE_START),
          points: marks.map(({ at: second, x = 0, y = 0, z = 0, velocity }) => ({ place: { x, y, z }, at: at(STAGE_START.id, second), ...(velocity === undefined ? {} : { velocity }) })),
          attitude: faces === "keyed"
            ? { type: "keyed" as const, keys: marks.map((mark): { at: ReturnType<typeof at>; rotation: IAutoMovieQuaternion } => ({ at: at(STAGE_START.id, mark.at), rotation: leaning(mark) })) }
            : { type: "along" as const, axis: AXES.ahead, upright: AXES.up, ...(faces === "leans" ? { balanced: true as const } : {}) },
        },
      },
      promised(`${id} arrives`, here(), at(STAGE_START.id, last.at), {
        type: "distance", from: shifted(held(frame, STAGE_START), { x: last.x ?? 0, y: last.y ?? 0, z: last.z ?? 0 }), to: frame,
      }, { most: 0.05 }),
    ]),
    ...rollsOn(id, rolls),
    ...Object.entries(turns).map(([joint, rate]): IAutoMovieStagingStatement => ({
      type: "path", id: `${id} ${joint} turns`, location: here(), during: whole, pace: { type: "keyed" }, course: { type: "rate", coordinate: coordinateOf(id, joint), rate },
    })),
    ...Object.entries(keys).map(([joint, values]): IAutoMovieStagingStatement => ({
      type: "keys", id: `${id} ${joint} goes`, location: here(), body: id, pace: { type: "eased" },
      keys: values.map(([second, value]) => ({ at: at(STAGE_START.id, second), values: [{ of: coordinateOf(id, joint).of, ...axisOf(joint), value }] })),
    })),
    ...beats.map(({ joints, period, trails = 0, ahead = 0, ramp = period / 2, from = 0, stops = lasts }, index) => AutoMovieMotionPosture.layOver({
      id: `${id} beats${index}`, location: here(), from: at(STAGE_START.id, from), lasts: stops - from, ramp,
      law: { type: "wave", period, sines: [{ amplitude: 1, phase: ahead }] },
      on: Object.entries(joints).map(([joint, degrees], order) => ({ type: "coordinate", coordinate: coordinateOf(id, joint), factor: degrees, delay: order * trails })),
    })),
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
    readonly faces?: "keyed" | "along" | "leans";

    /** Degrees or metres per second of joints that go on turning, by `joint` or `joint.axis`. */
    readonly turns?: Readonly<Record<string, number>>;

    /** Joints of wheels that roll on the ground, so that they turn with the way. */
    readonly rolls?: readonly string[];

    /** Values of joints at stated seconds. */
    readonly keys?: Readonly<Record<string, readonly (readonly [second: number, value: number])[]>>;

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

function coordinateOf(body: string, joint: string): IAutoMovieCoordinateReference {
  return { body, of: joint.split(".")[0]!, ...axisOf(joint) };
}

function axisOf(joint: string): { readonly axis?: string } {
  const axis: string | undefined = joint.split(".")[1];
  return axis === undefined ? {} : { axis };
}
