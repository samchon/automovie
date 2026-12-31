import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { findTrack } from "../frame-reading/findTrack";
import type { RateBound } from "../mass-movement/RateBound";
import { prepareContactRemainder } from "../mass-movement/prepareContactRemainder";
import { takeRelationSide } from "../mass-movement/takeRelationSide";
import type { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IFrameRates } from "./IFrameRates";
import type { ILandingSolid } from "./ILandingSolid";
import type { IPlaceState } from "./IPlaceState";
import { attitudeVariation } from "./attitudeVariation";
import { boundAim } from "./boundAim";
import { boundBetween } from "./boundBetween";
import { boundMass } from "./boundMass";
import { boundProjected } from "./boundProjected";
import { curveStretch } from "./curveStretch";
import { curveVariation } from "./curveVariation";
import { multiplyVariation } from "./multiplyVariation";
import { shiftRates } from "./shiftRates";
import { standRates } from "./standRates";
import { standingFrame } from "./standingFrame";

/** Where the bodies of a frame are, and what of it is read at another second. */
interface IGround {
  readonly staging: IAutoMovieResolvedStaging;

  /** The curves of a body that hold from a second on. */
  readonly placement: (body: number, second: number) => IAutoMovieResolvedPieces | undefined;

  /** Where a frame that stays from a moment is. */
  readonly heldAt: (frame: IAutoMovieResolvedFrameDerived) => IAutoMovieRigidTransform | undefined;

  /** Bounds of a frame with a delay on its own clock. */
  readonly late: (frame: IAutoMovieResolvedFrameDerived, part: IAutoMovieMotionInterval) => RateBound;

  /** Frames with curves of their own. */
  readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];

  /** Weighs the links of a rig. */
  readonly weigh: ReturnType<typeof prepareWeights>;

  /** Some bodies with all that they carry over a part, `shorter` or `null` where that may change in it. */
  readonly groupOf: (bodies: Int32Array, part: IAutoMovieMotionInterval) => readonly number[] | "shorter" | null;

  /** Where a frame is at a second. */
  readonly placeAt: (frame: IAutoMovieResolvedFrame, second: number) => IPlaceState | string;

  /** The solids that the line of a projected frame can meet, or `null` where one has no greatest height. */
  readonly landing: (frame: IAutoMovieResolvedFrameDerived) => readonly ILandingSolid[] | null;
}

/**
 * Bound the rates of a frame in the world over a part in which none of its curves has a knot.
 *
 * A frame that stands has none. One in a link follows the rates of the links up to the world, a common
 * mass those of all links that count, and one with curves of its own these curves. A frame that is made
 * of others follows them by the product rule. The attitude between others can jump where two directions lead
 * alike, and a projection jumps from one face to the next one. Both have a bound where it is proved that this
 * does not happen along the part.
 */
export function boundFrame(
  ground: IGround,
  frame: IAutoMovieResolvedFrame,
  part: IAutoMovieMotionInterval,
): RateBound {
  const { staging } = ground;
  const stands: IAutoMovieRigidTransform | null | undefined =
    frame.type === "derived" && frame.rule.type === "held"
      ? ground.heldAt(frame)
      : standingFrame(staging, frame, (body) => {
          const own = ground.placement(body, part.start);
          return !!own?.place && !!own.attitude;
        });
  if (stands) return standRates(AutoMovieGeometryVector3.length(stands.position));
  if (frame.type === "loose") return boundTrack(ground, frame, part);
  // An offset with a drawn deviation is resolved by the side of a relation below.
  if (frame.type === "derived" && !(frame.rule.type === "offset" && frame.rule.scatter !== undefined)) {
    const { rule } = frame;
    if (rule.type === "delayed") return ground.late(frame, part);
    if (rule.type === "base") return boundTrack(ground, frame, part);
    if (rule.type === "mass") {
      const group: readonly number[] | "shorter" | null = ground.groupOf(frame.bodies, part);
      return group === null || group === "shorter"
        ? group
        : boundMass(staging, ground.placement, ground.weigh, group, part);
    }
    if (rule.type === "held") return null;
    if (rule.type === "between") {
      // A member without a weight counts for nothing.
      const counted = rule.members.flatMap(({ weight }, member: number) =>
        weight > 0 ? [{ weight, frame: frame.of[member]! }] : []);
      const members: readonly IPlacedRates[] | "shorter" | null = placeAll(
        ground, counted.map((one) => one.frame), part,
      );
      return members === null || members === "shorter"
        ? members
        : boundBetween(
            counted.map(({ weight }) => weight),
            members.map(({ rates }) => rates),
            members.map(({ at }) => at),
            part.end - part.start,
          );
    }
    if (rule.type === "projected") return boundLaid(ground, frame, rule.direction ?? DOWN, part);
    const bounds: readonly RateBound[] = frame.of.map((one) => boundFrame(ground, one, part));
    if (bounds.includes(null)) return null;
    const [first, second, third] = bounds;
    if (!first || first === "shorter") return "shorter";
    if (rule.type === "offset") {
      const { by, shift } = rule;
      const way: number = AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.add(by.position, { x: shift?.x ?? 0, y: shift?.y ?? 0, z: shift?.z ?? 0 }),
      );
      return shiftRates(first, Float64Array.of(way, 0, 0, 0, 0));
    }
    if (!second || second === "shorter") return "shorter";
    if (rule.type === "aligned") return { place: first.place, turn: second.turn };
    if (rule.type === "aimed") {
      const [from, toward] = frame.of.map((one) => ground.placeAt(one, part.start));
      return !from || !toward || typeof from === "string" || typeof toward === "string"
        ? null
        : boundAim(rule, first, second, { from: from.at, toward: toward.at }, part.end - part.start);
    }
    if (!third || third === "shorter") return "shorter";
    // The carrier takes along what it saw at first: `to * inverse(from) * frame`.
    const seen: Float64Array = multiplyVariation(
      second.turn,
      first.place.map((value: number, order: number): number => value + second.place[order]!),
    );
    return {
      place: shiftRates(third, seen).place,
      turn: multiplyVariation(third.turn, multiplyVariation(second.turn, first.turn)),
    };
  }
  const side = takeRelationSide(staging, frame);
  if (!side.success || side.value.slides) return null;
  const rates = prepareContactRemainder(staging, ground.placement, side.value, part);
  return rates === undefined ? null : (rates(part.start, part.end) ?? "shorter");
}

const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/** A frame at the begin of a part with its bounds over it. */
interface IPlacedRates {
  readonly at: IAutoMovieRigidTransform;
  readonly rates: IFrameRates;
}

/** Bound some frames and place them at the begin of the part. Frames that are one object are read once. */
function placeAll(
  ground: IGround,
  frames: readonly IAutoMovieResolvedFrame[],
  part: IAutoMovieMotionInterval,
): readonly IPlacedRates[] | "shorter" | null {
  const known: Map<IAutoMovieResolvedFrame, IPlacedRates> = new Map();
  let isShorter: boolean = false;
  for (const frame of new Set(frames)) {
    const rates: RateBound = boundFrame(ground, frame, part);
    if (rates === null) return null;
    if (rates === "shorter") {
      isShorter = true;
      continue;
    }
    const place: IPlaceState | string = ground.placeAt(frame, part.start);
    if (typeof place === "string") return null;
    known.set(frame, { at: place.at, rates });
  }
  return isShorter ? "shorter" : frames.map((frame) => known.get(frame)!);
}

/** Bound a frame that is laid along a line onto the first of some solids. */
function boundLaid(
  ground: IGround,
  frame: IAutoMovieResolvedFrameDerived,
  direction: IAutoMovieVector3,
  part: IAutoMovieMotionInterval,
): RateBound {
  const solids: readonly ILandingSolid[] | null = ground.landing(frame);
  if (solids === null) return null;
  const placed: readonly IPlacedRates[] | "shorter" | null = placeAll(
    ground, [frame.of[0]!, ...solids.map(({ link }) => link)], part,
  );
  if (placed === null || placed === "shorter") return placed;
  const met: IPlaceState | string = ground.placeAt(frame, part.start);
  if (typeof met === "string") return null;
  const [start, ...links] = placed;
  return boundProjected(
    {
      start: start!.at,
      from: start!.rates,
      along: AutoMovieGeometryVector3.normalize(direction),
      sunk: ground.staging.staging.tolerance.distance,
      met: met.at.position,
      normal: AutoMovieGeometryQuaternion.rotateVector(met.at.rotation, { x: 0, y: 1, z: 0 }),
      seconds: part.end - part.start,
    },
    solids.map((solid: ILandingSolid, index: number) => ({ ...solid, ...links[index]! })),
  );
}

/** Bound a frame by its own curves, or give `null` where it has none. */
function boundTrack(
  { tracks }: IGround,
  frame: AutoMovieKinematicsFrameReading.ITrack["frame"],
  part: IAutoMovieMotionInterval,
): RateBound {
  const track: AutoMovieKinematicsFrameReading.ITrack | undefined = findTrack(tracks, frame, part);
  if (track === undefined) return null;
  const place = curveStretch(track.place, part);
  const attitude = curveStretch(track.attitude, part);
  if (place === null || attitude === null) return "shorter";
  const turn: Float64Array = attitudeVariation(attitude);
  return turn[1] === Infinity ? "shorter" : { place: curveVariation(place), turn };
}
