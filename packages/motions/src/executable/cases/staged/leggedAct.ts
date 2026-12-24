import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { beat } from "../../../internal/whole-body/beat";
import { AutoMovieMotionLegs } from "../../../templates/locomotion/walking/AutoMovieMotionLegs";
import { leaning } from "./leaning";
import { levelOf } from "./levelOf";

/**
 * An animal goes through postures: the act `acts`, whose moments are the names of its beats, the
 * path `trunk goes` and the run `joints go` of what no foot decides.
 *
 * The trunk is stated by its place and attitude, a foot by the place where it stands or is
 * raised to, and the joints of the legs follow. So one act fits every animal with these feet.
 * All lengths are shares of `size`.
 */
export function leggedAct({ animal, size, feet = leggedAct.FEET, over = 0, beats, stands, rests = [] }: leggedAct.IAct): readonly IAutoMovieStagingStatement[] {
  const { id } = animal.body;
  const trunk: IAutoMovieFrameReference = levelOf(animal, { z: over * size });
  const [first, ...others] = beats.map(({ name, arrives, raised = {}, sets = null }) => beat(name, arrives, {
    sets, named: Object.entries(raised).map(([foot, place]) => ({
      frame: onPart(id, foot), in: AutoMovieMotionLegs.foothold({ body: id, foot, stood: STAGE_START }), place: scaled(place, size), spread: { distance: 0.03 * size, angle: 40 },
    })),
  }));
  const marks = beats.flatMap(({ name, trunk: lies }) => (lies === undefined ? [] : [{ moment: momentOf(name), ...lies }]));
  const bent = beats.flatMap(({ name, bends }) => (bends === undefined ? [] : [{ when: momentOf(name), values: valuesOf(bends) }]));
  return [
    {
      type: "path", id: "trunk goes", location: here(), during: during(STAGE_START, marks.at(-1)?.moment ?? momentOf(beats.at(-1)!.name)), pace: { type: "keyed" }, tolerance: { distance: 0.02 * size, angle: 4 },
      course: {
        type: "points", frame: trunk, in: held(trunk, STAGE_START),
        points: marks.length === 0
          ? [{ place: ORIGIN, at: STAGE_START }, { place: ORIGIN, at: momentOf(beats.at(-1)!.name) }]
          : [{ place: ORIGIN, at: STAGE_START }, ...marks.map(({ moment, ...place }) => ({ place: { ...ORIGIN, ...scaled(place, size) }, at: moment }))],
        attitude: { type: "keyed", keys: [{ at: STAGE_START, rotation: leaning({}) }, ...marks.map(({ moment, ...lies }) => ({ at: moment, rotation: leaning(lies) }))] },
      },
    },
    AutoMovieMotionPassage.course({
      id: "acts", location: here(), from: STAGE_START, beats: [first!, ...others], balanced: [],
      contacts: [
        ...feet.flatMap((foot) => (stands?.[foot] ?? [{}]).map(({ from = "begin", to = null, at: place = {}, sets = null, slides = false }) => ({
          a: AutoMovieMotionLegs.foothold({ body: id, foot, stood: STAGE_START, goes: scaled(place, size) }), b: onPart(id, foot), hold: slides ? SLIDING : AutoMovieMotionLegs.STANDS, from, to, sets,
        }))),
        ...rests.map(({ site, on = onPart("ground", "top"), from, to = null, sets = null }) => ({ a: on, b: onPart(id, site), hold: LYING, from, to, sets })),
      ],
    }),
    ...(bent.length === 0 ? [] : [AutoMovieMotionPosture.play({ id: "joints go", location: here(), from: STAGE_START, body: id, pace: { type: "eased" }, keys: [bent[0]!, ...bent.slice(1)] })]),
  ];
}
export namespace leggedAct {
  /** What an animal does. */
  export interface IAct {
    readonly animal: IPlacedModel;

    /** Metres that the shares count, such as the height of its trunk. */
    readonly size: number;

    /** Its feet. The four of a quadruped when absent. */
    readonly feet?: readonly string[];

    /** Share ahead of the root about which the trunk is stated and turns, negative toward the hind feet. */
    readonly over?: number;

    /** The beats in order, at least one. */
    readonly beats: readonly IBeat[];

    /** When and where each foot stands. One that is not named stays where it was, and one with an empty list never stands. */
    readonly stands?: Readonly<Record<string, readonly IStand[]>>;

    /** Further sites that rest on something, such as a chest on the ground. */
    readonly rests?: readonly IRest[];
  }

  /** One moment. */
  export interface IBeat {
    readonly name: string;

    /** Seconds since the beat before. */
    readonly arrives: number;

    /** Where the trunk is then, counted from the begin. Two equal ones hold it between them. */
    readonly trunk?: ITrunk;

    /** Places of feet in the air, counted from where each one stood at the begin. */
    readonly raised?: Readonly<Record<string, IPlace>>;

    /** Beat at which the raised feet set out. They pass on when absent. */
    readonly sets?: string;

    /** Degrees of joints, by `joint` or `joint.axis`. */
    readonly bends?: Readonly<Record<string, number>>;
  }

  /** Shares to the left, up and ahead. */
  export interface IPlace {
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;
  }

  /** A place, and its degrees. */
  export interface ITrunk extends IPlace, leaning.IAngles {}

  /** A foot that stands between two beats. */
  export interface IStand {
    readonly from?: string;
    readonly to?: string | null;

    /** Counted from where it stood at the begin. */
    readonly at?: IPlace;

    /** Beat at which it sets out for that place. */
    readonly sets?: string;

    /** Whether it slides over the ground with the trunk. */
    readonly slides?: boolean;
  }

  /** A site that bears between two beats. */
  export interface IRest {
    readonly site: string;

    /** The ground when absent. */
    readonly on?: IAutoMovieFrameReference;
    readonly from: string;
    readonly to?: string | null;
    readonly sets?: string;
  }

  /** The feet of a quadruped. */
  export const FEET: readonly string[] = ["leftFore", "rightFore", "leftHind", "rightHind"];

  /** Seconds of all beats. */
  export function lasts(beats: readonly IBeat[]): number {
    return beats.reduce((sum, { arrives }) => sum + arrives, 0);
  }
}

function momentOf(name: string): IAutoMovieInstantReference {
  return at(`acts/${name}`);
}

function scaled({ x, y, z }: leggedAct.IPlace, size: number): leggedAct.IPlace {
  return { ...(x === undefined ? {} : { x: x * size }), ...(y === undefined ? {} : { y: y * size }), ...(z === undefined ? {} : { z: z * size }) };
}

function valuesOf(bends: Readonly<Record<string, number>>): [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
  const [first, ...others] = Object.entries(bends).map(([key, value]): IAutoMovieStagingValue => {
    const [of, axis] = key.split(".") as [string, string?];
    return { of, value, ...(axis === undefined ? {} : { axis }) };
  });
  return [first!, ...others];
}

const ORIGIN = { x: 0, y: 0, z: 0 } as const;

/** On the ground, wherever it comes to lie. */
const LYING: IAutoMovieDirections = { x: OPEN, y: { type: "held", value: 0 }, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN };
const SLIDING: IAutoMovieDirections = { ...AutoMovieMotionLegs.STANDS, x: OPEN, z: OPEN };
