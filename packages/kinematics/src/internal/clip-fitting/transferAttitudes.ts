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
import { clipLinkClosure } from "./clipLinkClosure";
import { findClipLink } from "./findClipLink";
import { fitSlides } from "./fitSlides";
import { followClipLeaders } from "./followClipLeaders";
import { orderClipLeaders } from "./orderClipLeaders";
import { readClipMotion } from "./readClipMotion";
import { readClipRange } from "./readClipRange";
import { solveJointAngles } from "./solveJointAngles";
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
  { rig, map, tolerance }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  joints: readonly IClipJoint[],
  compared: IClipFrame,
  frames: readonly IClipFrame[],
  values: Float64Array,
  scale: number,
  all = orderClipLeaders(rig),
): IClipTransfer {
  const axes: IAutoMovieQuaternion = map.place.turn;
  const wanted: ReadonlyMap<number, readonly IAutoMovieQuaternion[]> = new Map(
    joints.map((joint) => [
      joint.link,
      wantClipAttitudes(joint, frames, compared, axes),
    ]),
  );
  const linkOf = map.slides.length ? findClipLink(links) : undefined;
  const carrier = map.carrier === undefined ? 0 : linkOf
    ? linkOf(map.carrier) : links.findIndex(({ id }) => id === map.carrier);
  const poses: readonly IClipPose[] = frames.map((frame, second) => {
    const moved: IAutoMovieVector3 = V.subtract(
      vectorAt(frame.places, frame.carrierOnly ? 0 : 3 * carrier),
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
  if (wanted.size === 1 && !map.slides.length)
    return { poses, wanted, lost: new Map(), cut: new Map(), moved: [] };
  const slides = new Map(map.slides.map((slide) => [slide.to, slide]));
  const targets: Set<number> = new Set(wanted.keys());
  if (slides.size)
    for (const [link, { joint }] of rig.links.entries())
      if (joint >= 0 && slides.has(rig.rig.joints![joint]!.id)) targets.add(link);
  const selected: Int32Array | undefined = clipLinkClosure(rig, targets, all);
  const slots: Map<number, number> | undefined = selected &&
    new Map(Array.from(selected, (link, slot) => [link, slot] as const));
  const real: readonly Float64Array[] = poses.map(({ root }) => {
    const turns: Float64Array = new Float64Array(4 * (slots?.size ?? rig.links.length));
    turns.set(root.subarray(3));
    return turns;
  });
  const cut: Map<number, IClipTransfer.ICut> = new Map();
  const note = (coordinate: number, most: number, at: number): void => {
    if (most > (cut.get(coordinate)?.most ??
      0))
      cut.set(coordinate, { most, at });
  };
  const followers: ReadonlySet<number> = new Set(
    all.map(({ follower }) => follower),
  );
  const moved: number[] = [];
  const lost = new Map<string, number>();
  const deferred: (() => void)[] = [];
  const ready = new Map<number, number>();
  const byLink = new Map<number, ILedCoordinate[]>();
  for (const entry of all) {
    let link = rig.coordinates[entry.follower]!.link;
    for (const leader of entry.leaders)
      link =
        Math.max(link, rig.coordinates[leader]!.link + 1, ready.get(leader) ?? 0);
    ready.set(entry.follower, link);
    const list = byLink.get(link);
    if (list) list.push(entry);
    else byLink.set(link, [entry]);
  }

  for (let link: number = 1; link < rig.links.length; ++link) {
    // Leader readiness is indexed by the original rig even when the
    // link at that ordinal needs no attitude of its own.
    const known = byLink.get(link);
    if (known)
      for (const { values: at } of poses) followClipLeaders(rig, known, at);
    const slot: number | undefined = slots ? slots.get(link) : link;
    if (slot === undefined) continue;
    const motion: IClipMotion = readClipMotion(rig, link);
    const slide = slides.get(rig.rig.joints![rig.links[link]!.joint]!.id);
    const led = (coordinate: number): boolean => (ready.get(coordinate) ??
      Infinity) <=
      link;
    const held: readonly boolean[] = motion.turns.map(({ coordinate }) =>
      led(coordinate),
    );
    const parent: number = rig.links[link]!.parent;
    const parentOffset: number = 4 * (slots ? slots.get(parent)! : parent);
    const bases: readonly IAutoMovieQuaternion[] = real.map((turns) =>
      Q.multiply(quaternionAt(turns, parentOffset), motion.frame.rotation),
    );
    const read = (second: number): readonly number[] => motion.turns.map(
      ({ coordinate }) => poses[second]!.values[coordinate]!,
    );

    const attitudes: readonly IAutoMovieQuaternion[] | undefined = wanted.get(
      link,
    );
    if (attitudes && motion.turns.length) {
      const turnIndex: Map<number, number> = new Map(
        motion.turns.map(({ coordinate }, index) => [coordinate, index]),
      );
      const asked: readonly IAutoMovieQuaternion[] = attitudes.map(
        (attitude, second) => Q.multiply(Q.inverse(bases[second]!), attitude),
      );
      const chosen = chooseAngleBranches({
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
      let next = 0;
      for (const angles of chosen) {
        const second = next++;
        const at: Float64Array = poses[second]!.values;
        const range = (
          index: number,
          now: readonly number[],
        ): IAutoMovieRigRange =>
          readClipRange(rig, motion.turns[index]!.coordinate, (other) => {
            const own: number | undefined = turnIndex.get(other);
            if (own !== undefined) return now[own]!;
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
          tolerance.angle,
        );
        motion.turns.forEach(({ coordinate }, index) => {
          at[coordinate] = inside.angles[index]!;
          note(coordinate, inside.cut[index]!, frames[second]!.time);
        });
      }
      moved.push(
        ...motion.turns.filter(({ spare }) => !spare).map(({ coordinate }) => coordinate),
      );
    }

    if (slide && motion.slides.length) {
      const from: number = linkOf!(slide.from);
      const parent: number = links[from]!.parent;
      const own: IAutoMovieVector3 = vectorAt(compared.places, 3 * from);
      const start: IAutoMovieVector3 = parent < 0
        ? own
        : V.subtract(own, vectorAt(compared.places, 3 * parent));
      const invComparedParent: IAutoMovieQuaternion | null = parent < 0
        ? null
        : Q.inverse(quaternionAt(compared.turns, 4 * parent));
      // A slide can follow a leader farther down the tree. Fit its remaining
      // axes only once that displacement is known, never treating it as free.
      const fit = (): void => frames.forEach((frame, second) => {
        const place: IAutoMovieVector3 = vectorAt(frame.places, 3 * from);
        // How far the link stands from where its parent would carry it.
        const shift: IAutoMovieVector3 = parent < 0 ? V.subtract(place, start) : V.subtract(
          V.subtract(place, vectorAt(frame.places, 3 * parent)),
          Q.rotateVector(Q.multiply(quaternionAt(frame.turns, 4 * parent), invComparedParent!), start),
        );
        const angles: readonly number[] = read(second);
        const at: Float64Array = poses[second]!.values;
        const directions = motion.slides.map(({ axis, after }) => Q.rotateVector(turnClipJoint(motion, angles, after), axis));
        const requested = V.scale(Q.rotateVector(Q.multiply(Q.inverse(bases[second]!), axes), shift), slide.scale);
        const bounds = motion.slides.map(({ coordinate }) => {
          const start = values[coordinate]!;
          if (followers.has(coordinate)) {
            const held = at[coordinate]! - start;
            return { least: held, most: held };
          }
          const { least, most } = readClipRange(rig, coordinate, (other) =>
            rig.coordinates[other]!.link >= 0 && rig.coordinates[other]!.link <= link ? at[other]! : null);
          return { least: least - start, most: most - start };
        });
        const found = fitSlides(directions, requested, bounds);
        motion.slides.forEach(({ coordinate }, index) => {
          if (followers.has(coordinate)) return;
          at[coordinate] = values[coordinate]! + found.values[index]!;
          if (found.cut[index]! > CLIP_DEGENERATE)
            note(coordinate, found.cut[index]!, frame.time);
        });
        const miss = found.omitted;
        if (
          miss > 16 * Number.EPSILON * V.length(requested) && slide.scale !== 0
        )
          lost.set(slide.from, Math.max(lost.get(slide.from) ?? 0, miss / Math.abs(slide.scale)));
      });
      if (
        motion.slides.some(({ coordinate }) => followers.has(coordinate) && !led(coordinate))
      )
        deferred.push(fit);
      else fit();
      moved.push(...motion.slides.map(({ coordinate }) => coordinate));
    }

    for (const [second, turns] of real.entries()) {
      const { x, y, z, w } = Q.normalize(
        Q.multiply(bases[second]!, turnClipJoint(motion, read(second))),
      );
      turns.set([x, y, z, w], 4 * slot);
    }
  }
  // A follower whose leader stands behind it takes its value last.
  const late = byLink.get(rig.links.length);
  if (late)
    for (const { values: at } of poses) followClipLeaders(rig, late, at);
  for (const fit of deferred) fit();
  if (deferred.length)
    for (const { values: at } of poses) followClipLeaders(rig, all, at);
  return {
    poses,
    lost,
    wanted,
    cut,
    moved: moved.filter((coordinate) => !followers.has(coordinate)).sort(
      (one, other) => one - other,
    ),
  };
}
