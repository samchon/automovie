import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionMovementClothDressing as Dressing,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { resolveFrame } from "../../human-action/resolveFrame";
import { motionFailure } from "../../motion/motionFailure";
import { retainedPropsOf } from "../../performance/retainedProps";
import { rigSite, rigsOf } from "../../performance/retainedRigs";
import type { IGarmentBranch } from "./IGarmentBranch";
import type { IGarmentKey } from "./IGarmentKey";
import { checkGarmentPassage } from "./checkGarmentPassage";
import { dressingFailure } from "./dressingFailure";
import { prepareRimWhole } from "./prepareRimWhole";
import { replayDressing } from "./replayDressing";

/**
 * Custody and cuff checks from 1c4241bff8 prepareGarmentDressing.
 * The fixed-clock record supplies displacement over each common interval.
 * Compare the held particle and anchor on that interval, including the
 * incoming interval at pickup. No instantaneous rate is inferred at a cut.
 *
 * A cloth that is cut may be dressed. Only a cuff that a cut has opened by the
 * time of its passage is refused.
 */
export function dressGarment(
  reader: Reader,
  movement: Context.IData<Dressing>,
  mesh: IAutoMovieGarmentTopology,
  keys: readonly IGarmentKey[],
  owner?: string,
): IAutoMovieResult<IGarmentBranch, IAutoMovieMotionError, null> {
  const { supports, garment, passages, item } = movement;
  const order: Dressing.Owner[] = [
    "hanger",
    "grip",
    "wearer",
    "grip",
    "hanger",
  ];
  if (
    supports.length !== order.length ||
    supports[0]!.start !== 0 ||
    supports[4]!.end !== reader.interval.end
  )
    return dressingFailure("supports", item, "Cover the entire garment history from hanger to hanger.");
  const particles: number[] = [];
  for (const [i, support] of supports.entries()) {
    const before = supports[i - 1];
    const site = support.particle;
    let particle: number = -1;
    if (typeof site === "number") particle = site;
    else for (const [j, point] of mesh.flat.entries()) {
      if (
        site.panel !== mesh.panels[j] ||
        point.x !== site.point.x ||
        point.y !== site.point.y
      )
        continue;
      if (particle >= 0)
        return dressingFailure("particle", site, "The retained site must be unique.");
      particle = mesh.particles[j]!;
    }
    if (particle < 0 || particle >= mesh.masses.length)
      return dressingFailure("particle", site, "Hold a retained particle of this cut.");
    if (support.owner !== order[i] || (before && !(before.start < support.start &&
        support.start < before.end && before.end < support.end)) || (i >= 2 &&
          supports[i -
          2]!.end > support.start))
      return dressingFailure("supports", support, "Overlap consecutive holders in the dressing order.");
    particles.push(particle);
  }
  const seat = supports[2]!.anchor;
  const wearer = owner ?? ("entity" in seat ? seat.entity : undefined);
  const rigs = rigsOf(reader);
  const rig = wearer && rigs?.get(wearer);
  const breadth = rig &&
    rig.measures?.get(garment === "shirt" ? "handBreadth" : "footBreadth");
  if (!wearer || !rig || !breadth || breadth < 0)
    return dressingFailure("wearer", wearer, "Retain the wearer's extremity breadth and keypoints.");
  const seen: Set<string> = new Set();
  const rims: (readonly number[])[] = [];
  const props = retainedPropsOf(reader);
  const material = props?.materials?.get(item);
  const soft = props?.declarations.find((row) => row.id === item)?.soft;
  const cloth = soft?.type === "clothFollow" ? soft.cloth : soft;
  for (const p of passages) {
    const side = p.limb.startsWith("left") ? "left" : "right";
    const matches = mesh.rims.filter((rim) => rim.names.length === rim.particles.length &&
      rim.names.every((name) => name === p.opening));
    if (p.opening !== side + ".cuff" || matches.length !== 1 || !p.limb.endsWith(garment === "shirt" ? "Hand" : "Foot") ||
        matches[0]!.particles.some((id) => id < 0 || id >= mesh.masses.length))
      return dressingFailure("opening", p.opening, "Match the limb to its own closed cuff.");
    if ((cloth?.type === "indexed-cloth" && cloth.anchors.some(({ binding }) =>
      binding?.kind === "actor-bone" && binding.actor === wearer && binding.bone === p.limb)) ||
      (cloth?.type === "layer" && cloth.band.joint === p.limb))
      return dressingFailure("dependencies", p.limb, "The entering limb cannot drive its own cuff.");
    const key = side + p.direction;
    const enter = p.direction === "enter";
    if (
      seen.has(key) ||
      p.start < supports[enter ? 0 : 2]!.end ||
      p.end > supports[enter ? 2 : 4]!.start
    )
      return dressingFailure("passages", p, "Cross each cuff once in each independent grip interval.");
    seen.add(key);
    rims.push(matches[0]!.particles);
  }
  if (seen.size !== 4)
    return dressingFailure("passages", item, "Pass both cuffs in both directions.");
  const targets: Vector[][] = [];
  const limbs: Vector[][] = [];
  for (const [i, key] of keys.entries()) {
    const { time } = key;
    const anchors: Vector[] = [];
    const points: Vector[] = [];
    targets.push(anchors);
    limbs.push(points);
    const sample = reader.read({ filmSecond: time });
    const actors = sample.value?.performers;
    const actor = actors?.find((row) => row.id === wearer);
    if (!actor || !actor.bones)
      return dressingFailure("wearer", wearer, "Retain the posed wearer.", time);
    function locate(
      id: string,
      name?: string,
    ): ReturnType<typeof resolveFrame> {
      const person = actors?.find((row) => row.id === id);
      if (!person && id !== item) {
        const prop = reader.prop(id, { filmSecond: time }, name);
        if (prop.success) return { success: true, value: prop.value };
      }
      if (person && !name) return { success: true, value: person.root };
      const model = rigs?.get(id);
      const projected = person?.frames.find((row) => (row.type === "site" || row.type === "joint") &&
        row.path.length === 1 && row.path[0] === name);
      if (projected) return { success: true,
        value: { position: projected.world.translation, rotation: projected.world.rotation } };
      const site: Frame | undefined = person?.bones && model && name
        ? rigSite(model, person.bones, name)
        : undefined;
      if (person && site)
        return { success: true, value: Rigid.prepareCompose(person.root)(site) };
      return motionFailure(
        "motion.dressing",
        "reference",
        id,
        "a posed support",
        "Missing support target.",
      );
    }
    for (const [j, support] of supports.entries()) {
      if (
        time > support.end ||
        (time < support.start &&
        keys[i +
        1]?.time !== support.start)
      )
        continue;
      const anchor = resolveFrame(
        actor,
        support.anchor as IAutoMovieMotionFrameTarget,
        locate,
        rigs,
        props,
      );
      if (!anchor.success)
        return dressingFailure("supports", j, anchor.errors[0]!.reason, time);
      anchors[j] = anchor.value.position;
    }
    for (const [j, p] of passages.entries()) {
      if (time < p.start || time > p.end) continue;
      const limb = rigSite(rig, actor.bones, p.limb);
      if (limb) points[j] = Rigid.preparePoint(actor.root)(limb.position);
    }
  }
  const prepared = material &&
    replayDressing(material, keys, supports, particles, targets);
  if (prepared && !prepared.success) return prepared;
  const { keys: frames, solved } = prepared?.value ?? { keys, solved: null };
  const cut = solved && "cut" in solved.history
    ? solved.history.cut
    : undefined;
  const whole = cut &&
    passages.map((p) => prepareRimWhole(cut.topology.rims, p.opening));
  const played = solved?.input ?? material?.input;
  /**
   * Where the solver of a worn garment holds a particle, or nothing for a free one. It holds
   * by a spring, so the particle itself also shows the load that the hold bears.
   */
  function pinned(particle: number, step: number): Vector | null | undefined {
    if (!played?.worn) return undefined;
    return played.boundaries[step]!.anchors.find((pin) => pin.particle === particle)?.position
      ?? played.domain.anchors.find((pin) => pin.particle === particle && !pin.binding)?.position;
  }
  const prior: Vector[] = [];
  for (const [i, { time, step, positions }] of frames.entries()) {
    for (const [j, support] of supports.entries()) {
      const anchor = targets[i]![j];
      if (!anchor) continue;
      const base: number = 3 * particles[j]!;
      const read = (row: ArrayLike<number>): Vector => ({
        x: row[base]!,
        y: row[base + 1]!,
        z: row[base + 2]!,
      });
      const place: Vector = read(positions);
      const delta: Vector = V.subtract(
        pinned(particles[j]!, step) ?? place,
        anchor,
      );
      const previous = prior[j];
      // A hold from the start on has to meet the garment as it was staged.
      if (
        time >= support.start &&
        V.distance(i ? place : read(keys[0]!.positions), anchor) > Film.FILM_SITE
      )
        return dressingFailure("supports", j, "Match the held point through pickup.", time);
      if (previous) {
        // Multiply the source's rate tolerance by the shared key interval.
        const travel = V.distance(anchor, targets[i - 1]![j]!);
        const roundoff = Number.EPSILON *
          Math.max(time - keys[i - 1]!.time, travel);
        if (V.distance(delta, previous) > roundoff)
          return dressingFailure("supports", j, "Match the held particle's displacement through pickup.", time);
      }
      prior[j] = delta;
    }
    for (const [j, p] of passages.entries()) {
      if (time < p.start || time > p.end) continue;
      if (whole && !whole[j]!(positions))
        return dressingFailure("opening", p.opening, "A cut has opened this cuff before the limb is through.", time);
      const failure = checkGarmentPassage(
        p,
        rims[j]!,
        positions,
        time,
        limbs[i]![j],
        breadth / 2,
      );
      if (failure) return failure;
    }
  }
  return { success: true, value: { keys: frames, solved } };
}
