import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IFrameRates } from "../least-work/IFrameRates";
import { multiplyVariation } from "../least-work/multiplyVariation";
import type { IClipFrame } from "./IClipFrame";
import type { IClipJoint } from "./IClipJoint";
import type { IClipLink } from "./IClipLink";
import type { IClipMotion } from "./IClipMotion";
import type { IClipPose } from "./IClipPose";
import type { IPlayedRates } from "./IPlayedRates";
import type { ISourceRates } from "./ISourceRates";
import { STILL_RATES } from "./STILL_RATES";
import { joinRates } from "./joinRates";
import { placeClipRoot } from "./placeClipRoot";
import { prepareClipShift } from "./prepareClipShift";
import { readClipMotion } from "./readClipMotion";
import { turnClipJoint } from "./turnClipJoint";
import { wantClipAttitudes } from "./wantClipAttitudes";

/**
 * Prepare to place a rig as the recording wants it, without solving a joint.
 *
 * A link that takes its attitude from the recording has exactly that one, whatever its joint can reach. Any other link
 * turns in the wanted one above it as its joint is played, and a link that follows a recorded way stands where that leads
 * it. So a range that cuts makes no corner here, and the difference to the played links shows by how much they miss.
 *
 * @param values The compared pose of the rig.
 * @param scale Factor on lengths.
 */
export function prepareWantedBody({ props: { rig, map }, links, joints, compared, values, scale }: {
  readonly props: AutoMovieKinematicsClipFitting.IProps;
  readonly links: readonly IClipLink[];
  readonly joints: readonly IClipJoint[];
  readonly compared: IClipFrame;
  readonly values: Float64Array;
  readonly scale: number;
}): {
  /** Seven numbers for each link, at a reading of the recording and the pose that is played there. */
  readonly place: (frame: IClipFrame, pose: IClipPose) => Float64Array;

  /**
   * Bound each link between two samples, its place seen from the root. Only the first and the second rate are read.
   *
   * @param from The reading at the first one.
   */
  readonly rate: (from: IClipFrame, source: ISourceRates, played: IPlayedRates) => readonly IFrameRates[];
} {
  const axes: IAutoMovieQuaternion = map.place.turn;
  const carrier: number = map.carrier === undefined ? 0 : links.findIndex(({ id }) => id === map.carrier);
  const wanted: ReadonlyMap<number, IClipJoint> = new Map(joints.map((joint) => [joint.link, joint]));
  const slides = new Map(map.slides.map((slide) => [slide.to, slide]));
  const parts: readonly IPart[] = rig.links.slice(1).map((_, index) => {
    const link: number = index + 1;
    const motion: IClipMotion = readClipMotion(rig, link);
    const slide = motion.slides.length ? slides.get(rig.rig.joints![rig.links[link]!.joint]!.id) : undefined;
    const from: number = slide === undefined ? -1 : links.findIndex(({ id }) => id === slide.from);
    return {
      motion,
      joint: wanted.get(link),
      way: slide === undefined ? null : { from, scale: slide.scale, read: prepareClipShift(links, compared, from) },
    };
  });
  const attitudeOf = (joint: IClipJoint, frame: IClipFrame): IAutoMovieQuaternion =>
    wantClipAttitudes(joint, [frame], compared, axes)[0]!;

  return {
    place: (frame, { values: at }) => {
      const placed: Float64Array = new Float64Array(7 * rig.links.length);
      const write = (link: number, { x, y, z }: IAutoMovieVector3, turn: IAutoMovieQuaternion): void =>
        placed.set([x, y, z, turn.x, turn.y, turn.z, turn.w], 7 * link);
      write(0, placeClipRoot(map, compared, carrier, scale, frame), attitudeOf(wanted.get(0)!, frame));
      for (const [index, { motion, joint, way }] of parts.entries()) {
        const link: number = index + 1;
        const { parent } = rig.links[link]!;
        const above: IAutoMovieQuaternion = quaternionAt(placed, 7 * parent + 3);
        const base: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(above, motion.frame.rotation);
        const angles: readonly number[] = motion.turns.map(({ coordinate }) => at[coordinate]!);
        let place: IAutoMovieVector3 = AutoMovieGeometryVector3.add(vectorAt(placed, 7 * parent), AutoMovieGeometryQuaternion.rotateVector(above, motion.frame.position));
        for (const { coordinate, axis, after } of motion.slides)
          place = AutoMovieGeometryVector3.addScaled(
            place,
            AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.multiply(base, turnClipJoint(motion, angles, after)), axis),
            way === null ? at[coordinate]! : values[coordinate]!,
          );
        if (way !== null) place = AutoMovieGeometryVector3.addScaled(place, AutoMovieGeometryQuaternion.rotateVector(axes, way.read(frame)), way.scale);
        write(
          link,
          place,
          joint === undefined ? AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(base, turnClipJoint(motion, angles))) : attitudeOf(joint, frame),
        );
      }
      return placed;
    },
    rate: (from, source, played) => {
      const rateOf = (joint: IClipJoint): Float64Array => rateAttitude(joint, from, compared, source);
      const rated: IFrameRates[] = [{ place: STILL_RATES.place, turn: rateOf(wanted.get(0)!) }];
      for (const [index, { motion, joint, way }] of parts.entries()) {
        const link: number = index + 1;
        const above: IFrameRates = rated[rig.links[link]!.parent]!;
        const own: IFrameRates = played.joint(link);
        let { place, turn }: IFrameRates = joinRates(above, own);
        if (way !== null) {
          // The compared slides turn with the joint, and the recorded way is stated in the world.
          const start: number = motion.slides.reduce((sum, { coordinate }) => sum + Math.abs(values[coordinate]!), 0);
          const held: Float64Array = multiplyVariation(above.turn, own.turn);
          const shift: Float64Array = rateShift(links[way.from]!, way.from, compared, source);
          const offset: number = AutoMovieGeometryVector3.length(motion.frame.position);
          place = above.place.map((value, order) =>
            value + offset * above.turn[order]! + (start === 0 ? 0 : start * held[order]!) + Math.abs(way.scale) * shift[order]!);
        }
        if (joint !== undefined) turn = rateOf(joint);
        rated.push({ place, turn });
      }
      return rated;
    },
  };
}

/** One link of the rig with what it takes from the recording. */
interface IPart {
  readonly motion: IClipMotion;

  /** Where its attitude comes from, if it has one of its own. */
  readonly joint: IClipJoint | undefined;

  /** The recorded way that it follows, or `null`. */
  readonly way: {
    /** Number of the recorded link. */
    readonly from: number;

    /** Factor on its way. */
    readonly scale: number;

    readonly read: ReturnType<typeof prepareClipShift>;
  } | null;
}

/** Bound the way of a recorded link from where its parent would carry it. */
function rateShift({ parent }: IClipLink, link: number, compared: IClipFrame, source: ISourceRates): Float64Array {
  if (parent < 0) return source.link(link, -1).place;
  // In the axes of the parent it is the place there, less the one of the compared pose.
  const own: Float64Array = source.link(link, parent).place.slice();
  own[0]! += AutoMovieGeometryVector3.distance(vectorAt(compared.places, 3 * link), vectorAt(compared.places, 3 * parent));
  return multiplyVariation(source.link(parent, -1).turn, own);
}

/**
 * Bound the attitude that a joint takes from the recording.
 *
 * One between two recorded links goes a share of the shortest way from the first to the second one. Let the second one,
 * seen from the first one, have the rates `d1` and `d2` as a matrix. Up to a half turn the share turns no faster than `d1`.
 * On the sphere of the four numbers its acceleration exceeds that of the second one by at most the square of the speed
 * there, `d1^2 / 4`, because the share shortens the ways across the radius by no more than it does those along it. As a
 * matrix the second rate is therefore at most `d2 + 3/2 d1^2`. Where a half turn can lie between both, the shortest way
 * can change its side, and nothing bounds it.
 */
function rateAttitude(
  { sources: [above, below], share }: IClipJoint,
  from: IClipFrame,
  compared: IClipFrame,
  source: ISourceRates,
): Float64Array {
  const lower: Float64Array = below < 0 ? STILL_RATES.turn : source.link(below, -1).turn;
  if (share >= 1) return lower;
  const upper: Float64Array = above < 0 ? STILL_RATES.turn : source.link(above, -1).turn;
  const between: Float64Array = multiplyVariation(upper, lower);
  const [first, second]: readonly [number, number] = [between[1]!, between[2]!];
  if (first === 0 && second === 0) return lower;
  const turned = (link: number): IAutoMovieQuaternion => link < 0
    ? AutoMovieGeometryQuaternion.identity()
    : AutoMovieGeometryQuaternion.multiply(quaternionAt(from.turns, 4 * link), AutoMovieGeometryQuaternion.inverse(quaternionAt(compared.turns, 4 * link)));
  if (AutoMovieGeometryQuaternion.angle(turned(above), turned(below)) + first >= Math.PI)
    return Float64Array.of(1, Infinity, Infinity, 0, 0);
  return multiplyVariation(upper, Float64Array.of(1, first, second + 1.5 * first * first, 0, 0));
}
