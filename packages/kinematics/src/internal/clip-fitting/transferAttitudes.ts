import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipFrame } from "./IClipFrame";
import type { IClipJoint } from "./IClipJoint";
import type { IClipLink } from "./IClipLink";
import type { IClipMotion } from "./IClipMotion";
import type { IClipPose } from "./IClipPose";
import type { IClipTransfer } from "./IClipTransfer";
import { chooseAngleBranches } from "./chooseAngleBranches";
import { clampJointAngles } from "./clampJointAngles";
import { findClipLink } from "./findClipLink";
import { followClipLeaders } from "./followClipLeaders";
import { orderClipLeaders } from "./orderClipLeaders";
import { readClipMotion } from "./readClipMotion";
import { readClipRange } from "./readClipRange";
import { solveJointAngles } from "./solveJointAngles";
import { solveSlides } from "./solveSlides";
import { turnClipJoint } from "./turnClipJoint";
import { wantClipAttitudes } from "./wantClipAttitudes";

/**
 * Give the rig the attitudes of the recording, link by link from the root outward.
 *
 * Each joint is answered by a closed formula, and the links below read the attitude that
 * it really took. So what a joint does not have is offered to those behind it.
 *
 * @reference [Godot](https://github.com/godotengine/godot): root placement from the compared pose with scaled displacement.
 * @param values The compared pose of the rig.
 * @param scale Factor on lengths.
 */
export function transferAttitudes(
  { rig, map }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  joints: readonly IClipJoint[],
  compared: IClipFrame,
  frames: readonly IClipFrame[],
  values: Float64Array,
  scale: number,
): IClipTransfer {
  const axes: IAutoMovieQuaternion = map.place.turn;
  const wanted: ReadonlyMap<number, readonly IAutoMovieQuaternion[]> = new Map(
    joints.map((joint) => [
      joint.link,
      wantClipAttitudes(joint, frames, compared, axes),
    ]),
  );
  const carrier: number = map.carrier === undefined
    ? 0
    : findClipLink(links, map.carrier);
  const poses: readonly IClipPose[] = frames.map((frame, second) => {
    const moved: IAutoMovieVector3 = V.subtract(
      vectorAt(frame.places, 3 * carrier),
      vectorAt(compared.places, 3 * carrier),
    );
    const { x, y, z } = V.addScaled(
      map.place.root.position,
      Q.rotateVector(axes, moved),
      scale,
    );
    const turn: IAutoMovieQuaternion = wanted.get(0)![second]!;
    return {
      root: Float64Array.of(x, y, z, turn.x, turn.y, turn.z, turn.w),
      values: Float64Array.from(values),
    };
  });
  const real: readonly Float64Array[] = poses.map(({ root }) => {
    const turns: Float64Array = new Float64Array(4 * rig.links.length);
    turns.set(root.subarray(3));
    return turns;
  });
  const cut: Map<number, IClipTransfer.ICut> = new Map();
  const note = (coordinate: number, most: number, at: number): void => {
    if (most > (cut.get(coordinate)?.most ??
      0))
      cut.set(coordinate, { most, at });
  };
  const all: readonly ILedCoordinate[] = orderClipLeaders(rig);
  const followers: ReadonlySet<number> = new Set(
    all.map(({ follower }) => follower),
  );
  const moved: number[] = [];

  for (let link: number = 1; link < rig.links.length; ++link) {
    const motion: IClipMotion = readClipMotion(rig, link);
    const slide = map.slides.find(
      ({ to }) => to === rig.rig.joints![rig.links[link]!.joint]!.id,
    );
    const led = (coordinate: number): boolean => all.some((
      { follower, leaders },
    ) =>
      follower === coordinate && leaders.every((leader) => rig.coordinates[leader]!.link < link));
    const held: readonly boolean[] = motion.turns.map(({ coordinate }) =>
      led(coordinate),
    );
    const known: readonly ILedCoordinate[] = all.filter(({ follower, leaders }) =>
      rig.coordinates[follower]!.link <= link && leaders.every((leader) => rig.coordinates[leader]!.link < link));
    for (const { values: at } of poses) followClipLeaders(rig, known, at);
    const read = (second: number): readonly number[] => motion.turns.map(
      ({ coordinate }) => poses[second]!.values[coordinate]!,
    );
    const base = (second: number): IAutoMovieQuaternion =>
      Q.multiply(
        quaternionAt(real[second]!, 4 * rig.links[link]!.parent),
        motion.frame.rotation,
      );

    const attitudes: readonly IAutoMovieQuaternion[] | undefined = wanted.get(
      link,
    );
    if (attitudes && motion.turns.length) {
      const asked: readonly IAutoMovieQuaternion[] = attitudes.map(
        (attitude, second) => Q.multiply(Q.inverse(base(second)), attitude),
      );
      const chosen: readonly (readonly number[])[] = chooseAngleBranches({
        count: frames.length,
        start: motion.turns.map(({ coordinate }) => values[coordinate]!),
        ranges: motion.turns.map(({ coordinate }) =>
          readClipRange(rig, coordinate, () => null),
        ),
        winds: motion.turns.map((_, index) => !motion.ball || index === 2),
        solve: (second, before) => {
          const known: readonly number[] = read(second);
          return solveJointAngles(
            motion,
            asked[second]!,
            held,
            before.map((angle, index) => (held[index] ? known[index]! : angle)),
          );
        },
      });
      chosen.forEach((angles, second) => {
        const at: Float64Array = poses[second]!.values;
        const range = (
          index: number,
          now: readonly number[],
        ): IAutoMovieRigRange =>
          readClipRange(rig, motion.turns[index]!.coordinate, (other) => {
            const own: number = motion.turns.findIndex(
              ({ coordinate }) => coordinate === other,
            );
            if (own >= 0) return now[own]!;
            return rig.coordinates[other]!.link >= 0 && rig.coordinates[other]!.link < link
              ? at[other]!
              : null;
          });
        const inside: ReturnType<typeof clampJointAngles> = clampJointAngles(
          motion,
          asked[second]!,
          held,
          angles,
          range,
        );
        motion.turns.forEach(({ coordinate }, index) => {
          at[coordinate] = inside.angles[index]!;
          note(coordinate, inside.cut[index]!, frames[second]!.time);
        });
      });
      moved.push(
        ...motion.turns.filter(({ spare }) => !spare).map(({ coordinate }) => coordinate),
      );
    }

    if (slide && motion.slides.length) {
      const from: number = findClipLink(links, slide.from);
      const parent: number = links[from]!.parent;
      const own: IAutoMovieVector3 = vectorAt(compared.places, 3 * from);
      const start: IAutoMovieVector3 = parent < 0
        ? own
        : V.subtract(own, vectorAt(compared.places, 3 * parent));
      frames.forEach((frame, second) => {
        const place: IAutoMovieVector3 = vectorAt(frame.places, 3 * from);
        // How far the link stands from where its parent would carry it.
        const shift: IAutoMovieVector3 = parent < 0 ? V.subtract(place, start) : V.subtract(
          V.subtract(place, vectorAt(frame.places, 3 * parent)),
          Q.rotateVector(Q.multiply(quaternionAt(frame.turns, 4 * parent), Q.inverse(quaternionAt(compared.turns, 4 * parent))), start),
        );
        const angles: readonly number[] = read(second);
        const found: readonly number[] = solveSlides(
          motion.slides.map(({ axis, after }) => Q.rotateVector(turnClipJoint(motion, angles, after), axis)),
          V.scale(Q.rotateVector(Q.multiply(Q.inverse(base(second)), axes), shift), slide.scale),
        );
        const at: Float64Array = poses[second]!.values;
        motion.slides.forEach(({ coordinate }, index) => {
          if (led(coordinate)) return;
          const { least, most } = readClipRange(rig, coordinate, (other) => (rig.coordinates[other]!.link >= 0 && rig.coordinates[other]!.link <= link ? at[other]! : null));
          const value: number = values[coordinate]! + found[index]!;
          at[coordinate] = Math.min(most, Math.max(least, value));
          if (Math.abs(value - at[coordinate]!) > CLIP_DEGENERATE)
            note(coordinate, Math.abs(value - at[coordinate]!), frame.time);
        });
      });
      moved.push(...motion.slides.map(({ coordinate }) => coordinate));
    }

    for (const [second, turns] of real.entries()) {
      const { x, y, z, w } = Q.normalize(
        Q.multiply(base(second), turnClipJoint(motion, read(second))),
      );
      turns.set([x, y, z, w], 4 * link);
    }
  }
  // A follower whose leader stands behind it takes its value last.
  for (const { values: at } of poses) followClipLeaders(rig, all, at);
  return {
    poses,
    wanted,
    cut,
    moved: moved.filter((coordinate) => !followers.has(coordinate)).sort(
      (one, other) => one - other,
    ),
  };
}
