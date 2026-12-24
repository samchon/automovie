import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { IAskedDirection } from "./IAskedDirection";
import type { ILooseRun } from "./ILooseRun";
import type { IPasses } from "./IPasses";
import type { IRootCurves } from "./IRootCurves";
import type { ITimed } from "./ITimed";
import { DIRECTIONS } from "./DIRECTIONS";
import { WORLD } from "./WORLD";
import { addressKey } from "./addressKey";
import { askDirections } from "./askDirections";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { directionsBetween } from "./directionsBetween";
import { frameFromDirections } from "./frameFromDirections";
import { isOnLoose } from "./isOnLoose";
import { lifeOfFrames } from "./lifeOfFrames";
import { partOfFrame } from "./partOfFrame";
import { placeFinding } from "./placeFinding";
import { rigidFrame } from "./rigidFrame";
import { stagingFinding } from "./stagingFinding";
import { standCurve } from "./standCurve";
import { statementInterval } from "./statementInterval";
import { trackFrames } from "./trackFrames";

type IHold = AutoMoviePhysicsLooseSimulation.IHold;
type IEnd = AutoMoviePhysicsLooseSimulation.IEnd;
type ILed = AutoMoviePhysicsLooseSimulation.ILed;
type IPart = AutoMoviePhysicsLooseSimulation.IPart;

/** The link number of the world. It stands under body -1. */
const GROUND: number = -2;

/** What holds loose things over some seconds. */
interface IHolds {
  /** The holds, each with the key of its relation, which another reading knows too. */
  readonly holds: readonly { readonly key: string; readonly hold: IHold }[];

  /** The world and frames that no link carries, as far as a hold needs them. */
  readonly led: readonly ILed[];

  /**
   * The frames that no single link carries, by the number of a body that stands for each among `led`. These
   * numbers follow those of the staging. What such a body receives belongs to the links that make its frame.
   */
  readonly made: ReadonlyMap<number, IAutoMovieResolvedFrame>;

  /** What the relations keep that began so far. */
  readonly kept: readonly ILooseRun.IKept[];
}

/**
 * Write the relations that hold something loose as its simulation takes them.
 *
 * A direction that keeps a value, or whose value the engine chooses, has the one with which the
 * relation begins. Every such begin has to be the begin of the asked time.
 *
 * Where a link gives the axes, the place at which something stands goes into that end, so that its pull
 * acts there. Turns, bounds and what changes over time are numbers of the hold itself.
 *
 * @param props.moves Whether a part moves by itself.
 * @param props.place Places a frame at the begin of the asked time.
 * @param props.kept What relations keep that began before.
 * @param props.tell Takes the findings, each at its relation.
 */
export function holdsOfLoose(props: {
  readonly timed: ITimed;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly interval: IAutoMovieMotionInterval;
  readonly moves: (part: IPart) => boolean;
  readonly place: (frame: IAutoMovieResolvedFrame) => IAutoMovieRigidTransform | null;
  readonly kept: readonly ILooseRun.IKept[];
  readonly tell: IPasses["tell"];
}): IHolds {
  const { timed, pieces, interval, moves, place } = props;
  const { staging, schedule: { seconds } } = timed;
  const holds: { readonly key: string; readonly hold: IHold }[] = [];
  const led: ILed[] = [];
  const made: Map<number, IAutoMovieResolvedFrame> = new Map();
  const kept: ILooseRun.IKept[] = [...props.kept];

  for (const [statement, resolved] of staging.statements.entries()) {
    const { statement: relation, address } = resolved;
    if (relation.type !== "relation" || relation.meet !== "frames") continue;
    const during: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    if (!(during.start <= during.end) || during.end < interval.start || interval.end < during.start) continue;
    // Only in a time without a length does something hold that touches it at one second.
    if (interval.start < interval.end && (during.end === interval.start || during.start === interval.end || during.start === during.end)) continue;
    const [a, b] = resolved.frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
    const isMoved = (frame: IAutoMovieResolvedFrame): boolean => {
      const part: IPart | null = partOfFrame(staging, frame);
      return part !== null && moves(part);
    };
    if (!isMoved(a) && !isMoved(b)) continue;
    const key: string = addressKey(address);
    const miss = (field: string, value: string, reason: string, fix: string): void =>
      props.tell(
        placeFinding(
          staging,
          statement,
          stagingFinding({ kind: "uncalculated", segments: [field], value, expected: "A hold that is calculated as it is stated", reason, fix }),
        ),
      );

    const [looseA, looseB]: readonly [boolean, boolean] = [a.type === "loose", b.type === "loose"];
    const asked: readonly IAskedDirection[] = askDirections(staging, seconds, statement, () => {
      const known: Float64Array | undefined = kept.find((one) => one.key === key)?.six;
      if (known !== undefined) return known;
      const [from, to] = [place(a), place(b)];
      const six: Float64Array = from === null || to === null ? new Float64Array(6) : directionsBetween(from, to);
      kept.push({ key, six });
      return six;
    });
    if (asked.length === 0) continue;
    const six: Float64Array = new Float64Array(6);
    for (const { axis, still, least, most } of asked) {
      if (still !== null) six[axis] = still;
      else if (looseA && least !== null && least === most) {
        // @todo It waits for an end on points in the simulation that has the axes of its site. Then
        // turns, bounds and changing values are handed over as for a link, and these findings go.
        const first: Float64Array = new Float64Array(1);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(least, during.start, "right", first);
        six[axis] = first[0]!;
        miss("hold", DIRECTIONS[axis]!, `"${DIRECTIONS[axis]!}" changes over time in the axes of a place on a loose part, and the engine does not follow these yet. It keeps its first value, ${first[0]!}.`, "State one number, or name the loose part second.");
      } else if (looseA)
        miss("hold", DIRECTIONS[axis]!, `"${DIRECTIONS[axis]!}" is free between two values in the axes of a place on a loose part, and the engine does not follow these yet. It is left free.`, "Name the loose part second.");
    }
    const isHeld = ({ still, least, most }: IAskedDirection): boolean => still !== null || (looseA && least === most);
    const axes: readonly number[] = asked.flatMap((one) => (one.axis < 3 && isHeld(one) ? [one.axis] : []));
    const turned: number = asked.filter((one) => one.axis > 2 && isHeld(one)).length;
    const turns: boolean = looseA && turned === 3;
    const rows: readonly AutoMoviePhysicsLooseSimulation.IRow[] = looseA ? [] : asked.flatMap(({ axis, still, least, most }) => {
      if (still === null) return [{ axis, least, most }];
      if (axis < 3) return [];
      const stands: IAutoMovieStagedCurve = standCurve("scalar", [still], during);
      return [{ axis, least: stands, most: stands }];
    });
    if (looseA) {
      if (turned === 1 || turned === 2)
        miss("hold", `${turned}`, `It holds ${turned} of the three turns against a place on a loose part, and the engine holds all or none of these yet. They are left free.`, "Hold all three turns or none.");
      if (axes.length === 0) {
        if (turns) miss("hold", "turns", "It holds the turns against a place on a loose part and no place, and the engine holds no such attitude alone yet. It holds nothing.", "Hold a place as well.");
        continue;
      }
    }
    const within: IAutoMovieRigidTransform = frameFromDirections(turns ? six : [six[0]!, six[1]!, six[2]!, 0, 0, 0]);
    const isShifted: boolean = within.position.x !== 0 || within.position.y !== 0 || within.position.z !== 0;

    /** Write a frame that no point of a loose part carries, with another one inside it. */
    const seat = (frame: IAutoMovieResolvedFrame, inside: IAutoMovieRigidTransform): IEnd | null => {
      const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame);
      if (rigid !== null) {
        const at: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(rigid.transform)(inside);
        if (rigid.body !== -1) return { type: "link", body: rigid.body, link: rigid.link, at };
        if (!led.some(({ link }) => link === GROUND))
          led.push({
            body: -1, link: GROUND, solid: null, material: null,
            move: { place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval) },
          });
        return { type: "link", body: -1, link: GROUND, at };
      }
      if (isOnLoose(frame) || bodiesOfFrame(frame).some((body) => moves({ body, link: null, loose: null }))) {
        // @todo It waits for an end in the simulation that is made of places on what it moves. Then the
        // frame is handed over with its rule.
        miss("during", relation.meet, "One of its frames is made of places on something that moves by itself, and the engine does not follow such a frame yet. It holds nothing.", "Name a link or a site.");
        return null;
      }
      const life: IAutoMovieMotionInterval | null = lifeOfFrames(staging, seconds, [frame], interval);
      if (life === null) return null;
      const track: IAutoMovieStagingResult<readonly IRootCurves[]> = trackFrames({
        timed, pieces, frames: [frame], within: null, interval: life, name: "The frame of a hold",
        tell: (finding) => props.tell(placeFinding(staging, statement, finding)),
      });
      if (!track.success) {
        track.errors.forEach((error) => props.tell(placeFinding(staging, statement, { ...error, segments: [] })));
        return null;
      }
      const body: number = staging.bodies.length + made.size;
      made.set(body, frame);
      led.push({ body, link: 0, solid: null, material: null, move: track.value[0]! });
      return { type: "link", body, link: 0, at: inside };
    };
    /** Write a site on the points of a loose part. */
    const gather = (frame: IAutoMovieResolvedFrame): IEnd | null => {
      if (frame.type !== "loose") return null;
      const { rig } = staging.bodies[frame.body]!;
      const { on } = rig.rig.sites![frame.site]!;
      if (on.type !== "loose") return null;
      const { position } = frame.transform;
      if (position.x !== 0 || position.y !== 0 || position.z !== 0)
        // @todo It waits for an end on points in the simulation that has a place in the axes of its site.
        // Then that place is handed over with the points.
        miss("during", relation.meet, "One of its frames lies beside the points that carry it, and the engine holds the points themselves yet. The hold is off by that distance.", "Name the site itself.");
      return {
        type: "points", body: frame.body, part: rig.sites[frame.site]!.loose,
        points: Uint32Array.from(on.points, ({ index }) => index), weights: Float64Array.from(on.points, ({ weight }) => weight),
      };
    };

    // The simulation reads the directions in the axes of its second end. Where a link gives these,
    // the numbers go into the place of that end. Points alone give no axes, so they need all three.
    const isTold: boolean = !looseA || axes.length < 3;
    let ends: readonly [IEnd | null, IEnd | null];
    if (!looseA) ends = [looseB ? gather(b) : seat(b, WORLD.at), seat(a, within)];
    else if (looseB) ends = [gather(b), gather(a)];
    else ends = isTold ? [seat(b, WORLD.at), gather(a)] : [gather(a), seat(b, AutoMovieGeometryRigidTransform.inverse(within))];
    if (looseA && isShifted && (looseB || isTold || !turns))
      miss("hold", "place", "It holds something beside a place on a loose part, in the axes of that part, and the engine does not read these for a hold yet. The place may be off.", "Hold it at the site itself, or name the loose part second.");
    if (ends[0] === null || ends[1] === null) continue;

    const back = AutoMovieGeometryQuaternion.inverse(looseA ? WORLD.at.rotation : within.rotation);
    const pulls: readonly number[] = [a, b].flatMap((frame) => {
      if (frame.type === "derived" || frame.body === -1 || frame.site === -1) return [];
      const { pull } = staging.bodies[frame.body]!.rig.rig.sites![frame.site]!;
      return pull === undefined ? [] : [pull];
    });
    holds.push({
      key,
      hold: {
        statement,
        during,
        a: ends[0],
        b: ends[1],
        directions: Float64Array.from(
          axes.flatMap((axis) => {
            const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(back, { x: axis === 0 ? 1 : 0, y: axis === 1 ? 1 : 0, z: axis === 2 ? 1 : 0 });
            return [x, y, z];
          }),
        ),
        turns,
        rows,
        breaks: pulls.length === 0 ? null : Math.min(...pulls),
      },
    });
  }
  return { holds, led, made, kept };
}
