import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";

/**
 * A person who stands walks some steps and stands again, whatever the hands do meanwhile.
 *
 * The last foot closes up to the one before, so the way is one step shorter than their number.
 * Foot number `n`, counted from 1, leaves the ground at the moment `off<n>` and lands at
 * `land<n>`. The feet stay where they came to until the staging ends.
 */
export function goesAlong({ person = "a", id, from, way = { z: 1 }, course = straight(way), step, steps, seconds, paces, first = "right", carries = [] }: goesAlong.IWalk): IAutoMovieStagingGroup {
  const each: readonly number[] = Array.from({ length: steps }, (_, index) => index + 1);
  const footed = (index: number): AutoMovieHumanSide => ((Math.abs(index) % 2 === 1) === (first === "left") ? "left" : "right");
  const gone = (index: number): number => (index <= 0 ? 0 : Math.min(index, steps - 1) * step);
  /** The hips are between both feet at a landing. */
  const middle = (landing: number): number => (gone(landing - 1) + gone(landing)) / 2;
  /** Where a foot goes that begins beside the hips and turns with them. */
  const footAt = (index: number, metres: number, ahead: number = 0): Required<goesAlong.IPlace> => {
    const { x, z, turn = 0 } = course(metres);
    const [out, angle] = [footed(index) === "left" ? OUT : -OUT, (turn * Math.PI) / 180];
    return { x: x + out * (Math.cos(angle) - 1), y: course(metres + ahead).y ?? 0, z: z - out * Math.sin(angle), turn };
  };
  const hips = (metres: number, y: number): IAutoMovieMotionPlacing => {
    const { x, y: rise = 0, z, turn = 0 } = course(metres);
    return { frame: onPart(person), in: held(onPart(person), STAGE_START), place: { x, y: y + rise, z }, facing: turn, spread: { distance: 0.04, angle: 8 } };
  };
  const raised = (index: number): IAutoMovieMotionPlacing => {
    const sole = onPart(person, `${footed(index)}Sole`);
    const { x, y, z } = footAt(index, (gone(index - 2) + gone(index)) / 2);
    return { frame: sole, in: facing(held(sole, STAGE_START)), place: { x, y: y + 0.05, z }, spread: { distance: 0.03, angle: 20 } };
  };
  const stands = (index: number): readonly AutoMovieMotionPassage.ICourse.IContact[] => FOOT_PARTS.map((part) => {
    const sole = onPart(person, `${footed(index)}${part}`);
    const { x, y, z, turn } = footAt(index, gone(index), PARTS[part]);
    return {
      // The outward normal of a sole looks down, so its +X goes to the right of the person.
      a: facing(shifted(held(sole, STAGE_START), { x: -x, y: 0 - y, z }, turnedBy("y", 0 - turn))), b: sole, hold: LEVEL, sets: null,
      from: index <= 0 ? "begin" : `land${index}`, to: index + 2 > steps ? null : `off${index + 2}`,
    };
  });
  const lowers: number = -0.015 - 0.11 * step * step;
  /** Seconds of a step. */
  const lasting = (index: number): number => paces?.[index - 1] ?? seconds;
  const swings = (index: number): number => ((1 - SHARED) * lasting(index)) / 2;
  return AutoMovieMotionPassage.course({
    id, location: here(), from, contacts: [-1, 0, ...each].flatMap(stands),
    balanced: [{ bodies: [person, ...carries], from: "begin", to: "off1" }, { bodies: [person, ...carries], from: `land${steps}`, to: null }],
    beats: [
      beat("off1", LOAD),
      ...each.flatMap((index) => [
        ...(index === 1 ? [] : [beat(`off${index}`, SHARED * lasting(index))]),
        beat(`mid${index}`, swings(index), { named: [raised(index)], root: hips((middle(index - 1) + middle(index)) / 2, lowers + 0.025), ...(index === 1 ? { sets: "off1" } : {}) }),
        beat(`land${index}`, swings(index), { root: hips(middle(index), index === steps ? 0 : lowers) }),
      ]),
    ],
  });
}
export namespace goesAlong {
  /** How a person goes. */
  export interface IWalk {
    /** The person `a` when absent. */
    readonly person?: string;

    /** Id of the act. */
    readonly id: string;

    /** When the weight begins to leave the first foot. The person has stood still until then. */
    readonly from: IAutoMovieInstantReference;

    /** Direction of the way to the left of the person and ahead. Straight ahead when absent. */
    readonly way?: { readonly x?: number; readonly z?: number };

    /**
     * Where the way leads after so many metres, for one that turns or rises. It is straight along `way` when absent.
     *
     * It is asked for a place before the begin too, and there it goes on as it began.
     */
    readonly course?: (metres: number) => IPlace;

    /** Metres of one step. */
    readonly step: number;

    /**
     * Number of steps.
     *
     * @minimum 2
     */
    readonly steps: number;

    /** Seconds from the landing of one foot to that of the other. */
    readonly seconds: number;

    /** The same for each step in turn where they differ. */
    readonly paces?: readonly number[];

    /** The foot that goes first. The right one when absent. */
    readonly first?: AutoMovieHumanSide;

    /** Bodies that the person carries, whose weight counts for the balance. */
    readonly carries?: readonly string[];
  }

  /** A place of a way, counted from its begin. */
  export interface IPlace {
    /** Metres to the left and ahead of where the person stood. */
    readonly x: number;
    readonly z: number;

    /** Metres by which the ground is higher there. None when absent. */
    readonly y?: number;

    /** Degrees by which the way has turned to the left. None when absent. */
    readonly turn?: number;
  }

  /** Seconds that a walk takes. */
  export function lasts({ steps, seconds, paces = [] }: Pick<IWalk, "steps" | "seconds" | "paces">): number {
    const each: readonly number[] = Array.from({ length: steps }, (_, index) => paces[index] ?? seconds);
    return LOAD + each.reduce((sum, one) => sum + one, 0) - SHARED * each[0]!;
  }
}

function straight({ x = 0, z = 0 }: NonNullable<goesAlong.IWalk["way"]>): (metres: number) => goesAlong.IPlace {
  return (metres) => ({ x: metres * x, z: metres * z });
}

/** Metres to the side of the hips at which a foot stands, and ahead of them at which its parts bear. */
const OUT: number = 0.1;
const PARTS: Readonly<Record<(typeof FOOT_PARTS)[number], number>> = { Heel: -0.05, ToePads: 0.14 };

/** Seconds in which the weight leaves the first foot, and the share of a step for which both feet bear. */
const LOAD: number = 0.35;
const SHARED: number = 0.22;

const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(15), turnZ: bounded(10) };
