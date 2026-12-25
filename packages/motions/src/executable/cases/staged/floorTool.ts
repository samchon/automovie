import { AutoMovieArchetypeBroom, AutoMovieArchetypeMop } from "@automovie/archetypes";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { barGrip } from "./barGrip";
import { GROUND_TOP } from "./GROUND_TOP";
import { inHand } from "./inHand";
import { propAct } from "./propAct";

/**
 * A mop or a broom on the floor before the person `a`, whose left hand is high on the shaft and
 * whose right hand is low on it.
 */
export namespace floorTool {
  /** Which tool. */
  export type IKind = "mop" | "broom";

  /** The tool itself, which has the id of its kind. The hands place it. */
  export function thing(kind: IKind): IPlacedModel {
    const { length, upper, lower } = SIZES[kind];
    const size = { location: here(), id: kind, width: 0.3, length, shaftDiameter: 2 * RADIUS, mass: 0.7, upperGripHeight: upper, lowerGripHeight: lower };
    const declaration: IAutoMovieModelDeclaration = kind === "mop" ? AutoMovieArchetypeMop.create(size) : AutoMovieArchetypeBroom.create(size);
    return inHand.loose(declaration);
  }

  /** The right hand leads the shaft, and the left one follows it. */
  export function holds(kind: IKind): readonly IAutoMovieStagingStatement[] {
    return [
      inHand.round("right", kind, "lowerGrip", RADIUS), ...propAct.steadies("left holds", "left", STAGE_START, barGrip.join("left", { on: onPart(kind, "upperGrip"), radius: RADIUS, turn: 180 }), 0.4, null),
      ...SIDES.map((side) => propAct.shapes(`${side} grips`, STAGE_START, side, FINGERS.gripped, 0.4, null)),
    ];
  }

  /** The place on the floor, the lean of the shaft toward the person in degrees, and the seconds since the place before. */
  export type IStroke = readonly [x: number, z: number, leans: number, when: number];

  /**
   * The head goes over the floor while the shaft leans as stated: the act `id` with `contact` and
   * `end`, and `<id> leans` with `arrival0` and so on.
   *
   * @param strokes The first one is where the head touches the floor.
   */
  export function strokes(kind: IKind, id: string, from: IAutoMovieInstantReference, [first, second, ...others]: readonly [IStroke, IStroke, ...IStroke[]]): readonly IAutoMovieStagingStatement[] {
    const point = ([x, z, , when]: IStroke): propAct.IPoint => [x, z, when];
    const stop = ([x, z, leans, when]: IStroke): propAct.IStop => [shaftAt(kind, x, z, leans), when];
    return [
      propAct.slides({ id, from, on: GROUND_TOP, end: onPart(kind, "face"), arrives: first[3], tilt: SIZES[kind].tilt, points: [[first[0], first[1]], point(second), ...others.map(point)] }),
      propAct.leads(`${id} leans`, from, shifted(onPart(kind, "upperGrip")), [stop(first), stop(second), ...others.map(stop)], { ...propAct.ANYHOW, y: OPEN }),
    ];
  }

  /** Where the upper grip is when the head is at a place and the shaft leans. */
  function shaftAt(kind: IKind, x: number, z: number, leans: number): IAutoMovieFrameReference {
    const [angle, { upper }] = [(leans * Math.PI) / 180, SIZES[kind]];
    return worldAt({ x, y: upper * Math.cos(angle), z: z - upper * Math.sin(angle) });
  }
}

/** Metres from the middle line of the shaft to its surface. */
const RADIUS: number = 0.0125;

/** Metres of the shaft and of the grips on it, and degrees by which the head tilts: that of a mop lies flat on its joint, and that of a broom leans with the shaft. */
const SIZES = { mop: { length: 1.39, upper: 1.02, lower: 0.75, tilt: 3 }, broom: { length: 1.56, upper: 1.16, lower: 0.86, tilt: 40 } } as const;
