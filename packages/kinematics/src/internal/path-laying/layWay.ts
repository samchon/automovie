import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { settleTolerance } from "../staged-answers/settleTolerance";
import type { ICornerTurn } from "./ICornerTurn";
import type { IUpright } from "./IUpright";
import type { IWayMetres } from "./IWayMetres";
import type { IWayPart } from "./IWayPart";
import type { IWayShape } from "./IWayShape";
import { findCorners } from "./findCorners";
import { followHeights } from "./followHeights";
import { keyTurns } from "./keyTurns";
import { layFreeEnd } from "./layFreeEnd";
import { layPoints } from "./layPoints";
import { layRoute } from "./layRoute";
import { laySurface } from "./laySurface";
import { measureWay } from "./measureWay";
import { openCorners } from "./openCorners";
import { refuseWay } from "./refuseWay";
import { remapPart } from "./remapPart";
import { tellWay } from "./tellWay";
import { turnAlong } from "./turnAlong";

const PRODUCER = "AutoMovieKinematicsPathLaying.lay";

/** Share of the shorter leg beside a corner in which a frame turns that has no time of its own for it. */
const TURNING = 1 / 4;

/**
 * Lay a way in space over its own parameter from 0 to 1, with its attitude and its metres.
 *
 * What contradicts itself or cannot be met is told, and the nearest way is laid.
 *
 * @param work Handed to each part of the way, and charged the numbers that are read or written between them.
 */
export function layWay(
  props: AutoMovieKinematicsPathLaying.IProps,
  work?: IAutoMovieWorkObserver,
):IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid, AutoMovieKinematicsPathLaying.ILaid | null> {
  const { way } = props;
  const findings: StagedFinding[] = [];
  const tolerance: IAutoMovieTolerance = settleTolerance(
    props.tolerance,
    PRODUCER,
    findings,
  );
  if (way.type === "free") {
    const laid = layFreeEnd(way, tolerance.angle, findings, work);
    if (!laid.success) return laid;
    return complete(
      { place: laid.value.place, passes: [], corners: [], farthest: 0 },
      laid.value.attitude,
      way.seconds !== null,
    );
  }

  const { course, start, seconds, heights } = way;
  const { attitude } = course;
  const laid: IAutoMovieStagingResult<Shape> = layCourse(way);
  if (!laid.success) return laid;
  // Extreme durations can overflow the coefficients of the requested curves.
  if (laid.value.place.unresolved || (course.type === "points" && attitude.type === "keyed" && !laid.value.attitude) ||
      laid.value.place.coefficients.some(AutoMovieGeometryMath.overflowsBinary64) ||
      laid.value.attitude?.coefficients.some(AutoMovieGeometryMath.overflowsBinary64))
    return refuseWay(PRODUCER, {
      kind: "undecided", value: null, expected: "A way with finite curve coefficients",
      reason: "The requested way cannot be represented over its knot intervals within the fitting tolerance.",
      fix: "Lengthen the shortest interval or reduce the change over it.",
    }, ["course"]);
  const even: boolean = course.type === "points" && seconds !== null;
  // Hanging cord equilibrium decks are excluded from Kinematics; follow only authored grounds.
  if (heights?.decks?.length) {
    for (const deck of heights.decks) {
      findings.push(
        ...refuseWay(PRODUCER, {
          kind: "uncalculated",
          value: deck.id,
          expected: "An authored ground geometry",
          reason: `Gravity-loaded hanging deck "${deck.id}" is excluded from Kinematics. The way takes no height from it.`,
          fix: "State the rise of each piece over the deck, or name an authored ground.",
        }, ["course", "onto"]).errors,
      );
    }
  }
  const grounds: AutoMovieKinematicsPathLaying.IHeights["grounds"] = heights
    ? heights.grounds
    : [];
  const shape: Shape = heights && grounds.length > 0
    ? {
        ...laid.value,
        place: followHeights(
          laid.value.place,
          { grounds, span: heights.span },
          laid.value.corners,
          findings,
          tolerance.distance,
          work,
        ),
      }
    : laid.value;
  if (attitude.type === "free") return complete(shape, null, even);
  if (attitude.type === "keyed") {
    if (course.type === "points")
      return complete(shape, shape.attitude ?? null, even);
    const points = course.type === "route"
      ? course.pieces.map(() => ({}))
      : course.places;
    return complete(
      shape,
      keyTurns(
        attitude,
        start.at.rotation,
        {
          points,
          passes: shape.passes,
          keyPoints: way.keyPoints,
          keys: null,
          duration: null,
        },
        findings,
        work,
      ),
      even,
    );
  }

  work?.debit("operations", shape.place.coefficients.length);
  const turns: readonly ICornerTurn[] = findCorners(
    curveOf(shape.place),
    shape.backward,
    tolerance.angle,
  );
  // Each knot, pass and corner is moved past every turn before it.
  if (turns.length)
    work?.debit("operations", shape.place.coefficients.length +
      (shape.place.times.length + shape.passes.length + shape.corners.length + turns.length) * turns.length);
  const opened: Shape = turns.length === 0
    ? shape
    : openCorners(shape, turns);
  const turned = turnAlong(
    curveOf(opened.place),
    attitude,
    start.at.rotation,
    { backward: opened.backward, up: opened.up ?? null },
    tolerance.angle,
    findings,
    work,
  );
  if (!turned.success) return turned;
  if (!even || turns.length === 0) return complete(opened, turned.value, even);
  findings.push(tellWay({
    kind: "conflict",
    value: turns[0]!.angle,
    expected: "Time for a turn on the spot",
    reason: `The way turns by ${turns[0]!.angle} degrees at ${turns[0]!.at} of its time, and the moments of its points leave the frame none to turn with it. It begins to turn before the corner and ends behind it.`,
    fix: "State the point twice with two moments, or let the way round it.",
  }, ["course", "attitude"]));
  return complete(
    shape,
    turnInPassing(turned.value, turns, opened.corners),
    even,
  );

  function layCourse(
    request: AutoMovieKinematicsPathLaying.ICourse,
  ): IAutoMovieStagingResult<Shape> {
    const { course: asked, surface, solid = null } = request;
    if (asked.type !== "surface" && surface)
      findings.push(tellWay({
        kind: "conflict",
        value: asked.type,
        expected: "Places on the surface, or no surface",
        reason: "Points and pieces lie in space, and a surface is given beside them. The way does not follow it.",
        fix: "State the way by places on the surface.",
      }, ["course"]));
    if (asked.type === "points")
      return { success: true, value: layPoints(asked, request, tolerance.distance, findings, work) };
    if (asked.type === "route") {
      if (asked.onto && !heights)
        findings.push(tellWay({
          kind: "missing",
          value: asked.onto.join(", "),
          expected: "The heights of the bodies that the way follows",
          reason: "The way follows bodies in height, and no heights are given for them. It keeps the rise of its own pieces.",
          fix: "Name a ground whose heights are known, or state the rise of each piece.",
        }, ["course", "onto"]));
      return {
        success: true,
        value: layRoute(asked, start, tolerance.distance, findings, work),
      };
    }
    if (surface)
      return laySurface(asked, start, surface, solid, tolerance.distance, findings, work);
    findings.push(tellWay({
      kind: "missing",
      value: null,
      expected: "The surface that carries the way",
      reason: "The way lies on a surface, and none is given. It passes its places in the plane of the site.",
      fix: "Name a site with a surface.",
    }, ["course", "on"]));
    return laySurface(asked, start, null, solid, tolerance.distance, findings, work);
  }

  /**
   * Put the turns of an attitude that has stretches of its own for them into the legs beside each
   * corner, so that the place keeps its seconds.
   *
   * @param stands Both ends of the stretch for each turn, over the parameter with the stretches.
   */
  function turnInPassing(
    attitude: IAutoMovieStagedCurve,
    corners: readonly ICornerTurn[],
    stands: readonly number[],
  ): IAutoMovieStagedCurve {
    // A way over its seconds has further corners at which nothing turns, so the stretches are found by their order.
    const cornerAts: ReadonlySet<number> = new Set(corners.map((one) => one.at));
    const opens: (readonly [number, number])[] = [];
    let index: number = 0;
    for (
      const at of
      [...new Set([...shape.corners, ...cornerAts])].sort(
        (a, b) => a - b,
      )
    ) {
      const turns: boolean = cornerAts.has(at);
      if (turns) opens.push([stands[index]!, stands[index + 1]!]);
      index += turns ? 2 : 1;
    }
    const all: readonly number[] = [0, ...corners.map(({ at }) => at), 1];
    /** The parameter with the stretches, of one that lies on the leg behind a corner. */
    const move = (at: number, leg: number): number => {
      const [from, to]: readonly [number, number] = [
        leg === 0 ? 0 : opens[leg - 1]![1],
        leg === corners.length ? 1 : opens[leg]![0],
      ];
      return from +
        ((to -
        from) *
        (at -
        all[leg]!)) / (all[leg +
        1]! -
        all[leg]!);
    };
    const borders: (readonly [number, number])[] = [[0, 0]];
    corners.forEach(({ at }, turn) => {
      const reach: number = TURNING * Math.min(at - all[turn]!, all[turn + 2]! - at);
      borders.push(
        [at - reach, move(at - reach, turn)],
        [at + reach, move(at + reach, turn + 1)],
      );
    });
    borders.push([1, 1]);
    // Each border can cut one more piece.
    work?.debit("operations", attitude.coefficients.length + 16 * borders.length);
    const { times, coefficients } = remapPart(
      attitude,
      4,
      borders,
    );
    return {
      kind: "attitude",
      width: 4,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    };
  }

  function curveOf({ times, coefficients, terminal }: IWayPart): IAutoMovieStagedCurve {
    return {
      kind: "place",
      ...(terminal && { terminal }),
      width: 3,
      times: times instanceof Float64Array ? times : Float64Array.from(times),
      coefficients: coefficients instanceof Float64Array ? coefficients : Float64Array.from(coefficients),
    };
  }

  function complete(
    { place, passes, corners, farthest }: Omit<IWayShape, "backward">, turning: IAutoMovieStagedCurve | null, timed: boolean,
  ): IAutoMovieStagingResult<AutoMovieKinematicsPathLaying.ILaid, AutoMovieKinematicsPathLaying.ILaid | null> {
    const curve: IAutoMovieStagedCurve = curveOf(place);
    const { metres, difference }: IWayMetres = measureWay(curve, tolerance.distance, work);
    if (difference === Infinity)
      return refuseWay(PRODUCER, {
        kind: "undecided", value: null, expected: "A way of finite length",
        reason: "The length of the way is greater than the largest number, so no pace can follow it.",
        fix: "State places that lie nearer together.",
      }, ["course"]);
    if (difference > tolerance.distance)
      findings.push(tellWay({
        kind: "undecided",
        value: difference,
        expected: `A length within ${tolerance.distance} m`,
        reason: `The length of ${metres.at(-1)!} m is only certain within ${difference} m, because numbers of this size are rounded more coarsely than the tolerance.`,
        fix: "Allow a greater distance, or state a shorter way.",
      }, ["course"]));
    return answerWith(
      {
        place: curve,
        attitude: turning,
        even: timed,
        length: metres.at(-1)!,
        metres,
        passes: Float64Array.from(passes),
        corners: Float64Array.from(corners),
        farthest,
      },
      findings,
    );
  }
}

/** The shape of a course, with what a surface or keys tell of its attitude. */
type Shape = IWayShape & { readonly attitude?: IAutoMovieStagedCurve | null; readonly up?: IUpright };
