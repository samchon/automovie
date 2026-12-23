import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareGalleryModel } from "../archetypes/prepareGalleryModel";
import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../scenes/package/SceneArchetype";
import { SceneTrack } from "../scenes/SceneTrack";
import { readPerformance } from "../takes/package/readPerformance";
import { certifyTrackClearance } from "./certifyTrackClearance";
import type { checkSceneTakes } from "./checkSceneTakes";

/**
 * Check both parkour runners through their whole authored chains, against
 * every fixed prop, in the performance and in the baked track a page plays.
 *
 * Scenarios, on every published take:
 *
 * 1. Each runner's colliders keep out of the vault table, the ledge, the ladder
 *    and the backstop, and its own parts keep out of each other, at every
 *    120 Hz sample and every event of every action. These samples search for
 *    counterexamples; they prove nothing between samples.
 * 2. Each stored key reproduces the performed joints within the track's
 *    rounding: half a stored millimetre on each axis.
 * 3. Between keys, the decoded colliders keep out of the fixed props over
 *    whole intervals, by the bound {@link certifyTrackClearance} derives.
 *
 * Key rounding, the gap between performed and decoded joints between keys,
 * and surface depth are measured separately, as the ACL error metric
 * (`track_error.impl.h`) reports raw against decompressed poses by the worst
 * sample time.
 */
export namespace checkParkourCourse {
  /** The runners, each read through every action. */
  export const RUNNERS: readonly string[] = ["ren", "sol"];

  /** The played takes it reads: every published take. */
  export const READERS: readonly checkSceneTakes.IReader[] = [
    { scene: "parkour", takes: [0, 1, 2, 3], read },
  ];

  /** Performance samples a second for the counterexample search. */
  export const RATE: number = 120;

  /** One measured place and time. */
  export interface IWitness {
    /** Film second. */
    time: number;

    /** Bone measured. */
    bone: string;

    /** Metres: a distance, or an error between two poses. */
    value: number;

    /** Prop or second bone, when the measure has one. */
    other?: string;
  }

  /** One runner's measures on one take. */
  export interface IRunner {
    /** The runner. */
    subject: string;

    /** The least performed collider distance to a fixed prop. */
    performed: IWitness | null;

    /** The deepest performed self overlap. */
    tangle: IWitness | null;

    /** The largest performed-to-decoded joint error at a stored key. */
    key: IWitness;

    /** The largest performed-to-decoded joint error halfway between keys. */
    between: IWitness;

    /** The decoded colliders against the fixed props between keys. */
    decoded: certifyTrackClearance.IResult;
  }

  /** How the measure reads a take: lift each fixed prop by `lift` metres. */
  export interface IOptions {
    /** Raises every fixed prop, a negative control; zero when absent. */
    lift?: number;
  }

  /**
   * Measure every runner on one played take.
   *
   * @param played The take.
   * @param options Controls that displace the props.
   * @returns Each runner's measures.
   */
  export function measure(played: checkSceneTakes.IPlayed, options: IOptions = {}): IRunner[] {
    const obstacles: certifyTrackClearance.IObstacle[] = fixedProps(played, options.lift ?? 0);
    return RUNNERS.map((subject: string): IRunner => measureRunner(played, subject, obstacles));
  }

  /**
   * The largest error a stored key may show: half a millimetre on each axis.
   */
  export const KEY_ROUNDING: number = Math.sqrt(3) / (2 * SceneTrack.POSITION_SCALE);

  /**
   * The deepest pass of a runner's own parts into each other that an audit found.
   *
   * @param report The audit.
   * @param subject The runner.
   * @returns The deepest one, or null when the audit judged them and found none.
   * @throws AssertionError When the audit could not judge the runner's own parts.
   */
  export function deepestTangle(
    { findings, errors = [] }: Pick<IAutoMovieMotionHumanVerdicts.IReport, "findings" | "errors">,
    subject: string,
  ): IWitness | null {
    // An error names the performer and the bound it leaves open; without one it leaves all open.
    const open: string[] = errors
      .filter(({ path, axis }): boolean => (!path || path === subject) && (!axis || axis === "tangle"))
      .map(({ reason }): string => reason);
    assert.equal(open.length, 0, `${subject}'s own parts are not judged: ${open.join(", ")}`);
    let worst: IWitness | null = null;
    for (const { check, subject: of, time, where, value } of findings)
      if (of === subject && check === "tangle" && (worst === null || value > worst.value))
        worst = { time, bone: where, other: "the own body", value };
    return worst;
  }

  /** One bone's least distance to a prop, performed and decoded at one time. */
  export interface ISideBySide {
    /** Performed colliders, metres. */
    performed: number;

    /** Decoded colliders, metres. */
    decoded: number;

    /** Performed joint to decoded joint, metres. */
    joint: number;
  }

  /**
   * Read one bone against one fixed prop at one second in the performance and
   * in the decoded track, in the same world frame with the same shapes.
   *
   * @param played The take.
   * @param subject The runner.
   * @param bone The bone whose colliders are read.
   * @param prop The fixed prop.
   * @param time Film second.
   * @returns Both distances and the joint error.
   */
  export function sideBySide(
    played: checkSceneTakes.IPlayed,
    subject: string,
    bone: AutoMovieHumanoidBone,
    prop: string,
    time: number,
  ): ISideBySide {
    const obstacle: certifyTrackClearance.IObstacle | undefined = fixedProps(played, 0).find(
      ({ subject: fixed }: certifyTrackClearance.IObstacle): boolean => fixed === prop,
    );
    assert(obstacle, `${prop} is a fixed prop`);
    const body = readPerformance.bodyOf(played.composition, subject);
    const place = readPerformance.prepareColliderPlacement(played.compiler, body, subject);
    const group: number = played.baked.timeline.tracks.findIndex(
      ({ subject: tracked }: { subject: string }): boolean => tracked === subject,
    );
    const performed: IAutoMovieResolvedBones = readPerformance.bones(played.performance, subject)(time);
    const decoded: IAutoMovieResolvedBones = certifyTrackClearance.resolve(
      SceneTrack.prepare(played.baked.track).sample(time)[group]!,
    );
    const least = (bones: IAutoMovieResolvedBones): number => {
      let distance: number = Infinity;
      for (const segment of place(bones))
        if (segment.bone === bone)
          for (const shape of segment.shapes)
            for (const part of obstacle.shapes)
              distance = AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, part)(
                segment.pose, obstacle.pose, distance);
      return distance;
    };
    const index: number = AutoMovieGeometryBoneIndex[bone];
    return {
      performed: least(performed),
      decoded: least(decoded),
      joint: AutoMovieGeometryVector3.distance(performed[index]!.worldPosition, decoded[index]!.worldPosition),
    };
  }
}

/** Assert the scenarios on one played take. */
function read(played: checkSceneTakes.IPlayed): void {
  const label: string = played.take.label;
  for (const runner of checkParkourCourse.measure(played)) {
    const name: string = `${label} ${runner.subject}`;
    if (runner.performed !== null)
      assert(
        runner.performed.value >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
        `${name}: performed ${runner.performed.bone} enters ${runner.performed.other} by ` +
          `${(-runner.performed.value * 1000).toFixed(3)} mm at ${runner.performed.time} s`,
      );
    if (runner.tangle !== null)
      assert(
        runner.tangle.value <= AutoMovieGeometryFilmToleranceOperations.FILM_SELF,
        `${name}: ${runner.tangle.bone} crosses ${runner.tangle.other} by ` +
          `${(runner.tangle.value * 1000).toFixed(3)} mm at ${runner.tangle.time} s`,
      );
    assert(
      runner.key.value <= checkParkourCourse.KEY_ROUNDING,
      `${name}: the stored key of ${runner.key.bone} at ${runner.key.time} s is ` +
        `${(runner.key.value * 1000).toFixed(3)} mm from the performed joint`,
    );
    const { penetrations, uncertified } = runner.decoded;
    const between: string =
      `; performed-to-decoded joint error between keys reaches ` +
      `${(runner.between.value * 1000).toFixed(3)} mm at ${runner.between.bone}, ${runner.between.time} s`;
    assert.equal(
      penetrations.length,
      0,
      `${name}: decoded ` +
        penetrations
          .map(({ bone, subject, distance, time }) =>
            `${bone} enters ${subject} by ${(-distance * 1000).toFixed(3)} mm at ${time.toFixed(4)} s`)
          .join(", ") + between,
    );
    assert.equal(
      uncertified.length,
      0,
      `${name}: decoded intervals not cleared: ` +
        uncertified.map(({ from, to, bound }) =>
          `${from.toFixed(4)}-${to.toFixed(4)} s (bound ${(bound * 1000).toFixed(3)} mm)`).join(", "),
    );
  }
}

/** Every fixed prop of the take, placed where the performance holds it. */
function fixedProps(played: checkSceneTakes.IPlayed, lift: number): certifyTrackClearance.IObstacle[] {
  const composition: IPlaygroundComposition = played.composition;
  return (composition.objects ?? [])
    .filter((object: IPlaygroundComposition.IObject): boolean => object.fixed === true)
    .map((object: IPlaygroundComposition.IObject): certifyTrackClearance.IObstacle => {
      const model: SceneArchetype.Model = SceneArchetype.model(object);
      assert(SceneArchetype.physical(model), `${object.subject} has physical shapes`);
      const reader: (t: number) => IAutoMovieRigidTransform = readPerformance.prop(played.performance, object.subject);
      const start: IAutoMovieRigidTransform = reader(0);
      assert.deepEqual(reader(played.performance.interval.end), start, `${object.subject} stays fixed`);
      return {
        subject: object.subject,
        shapes: prepareGalleryModel.solids(model),
        pose: { ...start, position: { ...start.position, y: start.position.y + lift } },
      };
    });
}

function measureRunner(
  played: checkSceneTakes.IPlayed,
  subject: string,
  obstacles: readonly certifyTrackClearance.IObstacle[],
): checkParkourCourse.IRunner {
  const { composition, performance, baked, compiler } = played;
  const actions = readPerformance.actions(performance, subject, false);
  assert(actions.length > 0, `${subject} performs`);
  const body = readPerformance.bodyOf(composition, subject);
  const colliderSegments = readPerformance.colliderSegments(compiler, body, subject);
  const place = readPerformance.prepareColliderPlacement(compiler, body, subject, colliderSegments);
  const bones: (t: number) => IAutoMovieResolvedBones = readPerformance.bones(performance, subject);
  const group: number = baked.timeline.tracks.findIndex(
    ({ subject: tracked }: { subject: string }): boolean => tracked === subject,
  );
  assert(group >= 0, `${subject} has a baked track`);

  const times: number[] = sampleTimes(actions, performance.interval.end);
  const performed = searchPerformed(colliderSegments, place, bones, times, obstacles);
  const tangle = searchTangle(compiler, composition, subject);
  const { key, between } = compareDecoded(baked.track, group, bones);
  const decoded: certifyTrackClearance.IResult = certifyTrackClearance.certify({
    track: baked.track,
    group,
    segments: colliderSegments,
    obstacles,
    allowance: AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
  });
  return { subject, performed, tangle, key, between, decoded };
}

/** Ask the compiler's audit of the human for one runner's passes into the own body, with shapes and mass on demand. */
function searchTangle(
  compiler: AutoMovieCompiler,
  composition: IPlaygroundComposition,
  subject: string,
): checkParkourCourse.IWitness | null {
  const prepared = PlaygroundPerformance.prepare(composition, undefined, undefined, false, {
    performers: [subject],
    keypoints: [subject],
    shapes: [subject],
    mass: [subject],
  }, compiler);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const audited = readPerformance.humanVerdicts(compiler, prepared.value.performance, checkParkourCourse.RATE);
  assert.ok(audited.success, audited.success ? undefined : JSON.stringify(audited.errors));
  return checkParkourCourse.deepestTangle(audited.value, subject);
}

/** A 120 Hz grid over the performance with every action event added. */
function sampleTimes(actions: readonly IAutoMoviePerformanceReader.IAction[], end: number): number[] {
  const times: Set<number> = new Set();
  for (let i: number = 0; i * (1 / checkParkourCourse.RATE) < end; ++i)
    times.add(i / checkParkourCourse.RATE);
  times.add(end);
  for (const action of actions)
    for (const event of action.events) {
      const time: number = event.filmSecond;
      if (time >= 0 && time <= end) times.add(time);
    }
  return [...times].sort((a: number, b: number): number => a - b);
}

function searchPerformed(
  segments: readonly { bone: AutoMovieHumanoidBone; shapes: readonly IAutoMovieMotionHumanColliders.IPlaced["shapes"][number][] }[],
  place: (bones: IAutoMovieResolvedBones) => readonly IAutoMovieMotionHumanColliders.IPlaced[],
  bones: (t: number) => IAutoMovieResolvedBones,
  times: readonly number[],
  obstacles: readonly certifyTrackClearance.IObstacle[],
): checkParkourCourse.IWitness | null {
  const pairs: Map<
    IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
    ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapePairDistance>[][]
  > = new Map();
  for (const segment of segments)
    for (const shape of segment.shapes)
      pairs.set(shape, obstacles.map((obstacle) =>
        obstacle.shapes.map((part) => AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, part))));
  const boxes = obstacles.map((obstacle) => {
    const corners = obstacle.shapes.map((shape) =>
      AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(obstacle.pose));
    return {
      min: {
        x: Math.min(...corners.map(({ min }) => min.x)),
        y: Math.min(...corners.map(({ min }) => min.y)),
        z: Math.min(...corners.map(({ min }) => min.z)),
      },
      max: {
        x: Math.max(...corners.map(({ max }) => max.x)),
        y: Math.max(...corners.map(({ max }) => max.y)),
        z: Math.max(...corners.map(({ max }) => max.z)),
      },
    };
  });
  let performed: checkParkourCourse.IWitness | null = null;
  for (const time of times) {
    const posed: IAutoMovieResolvedBones = bones(time);
    for (const segment of place(posed))
      for (const [index, obstacle] of obstacles.entries()) {
        const box = boxes[index]!;
        const { x, y, z } = segment.pose.position;
        // Segments farther than a metre from the prop's box cannot touch it.
        const gap: number = Math.hypot(
          Math.max(box.min.x - x, 0, x - box.max.x),
          Math.max(box.min.y - y, 0, y - box.max.y),
          Math.max(box.min.z - z, 0, z - box.max.z),
        );
        if (gap > 1) continue;
        let distance: number = Infinity;
        for (const shape of segment.shapes)
          for (const reader of pairs.get(shape)![index]!)
            distance = reader(segment.pose, obstacle.pose, distance);
        if (performed === null || distance < performed.value)
          performed = { time, bone: segment.bone, other: obstacle.subject, value: distance };
      }
  }
  return performed;
}

/**
 * The largest performed-to-decoded joint error at the stored keys and halfway
 * between them, as ACL's `calculate_compression_error` samples raw and
 * decompressed tracks at the same time.
 */
function compareDecoded(
  track: SceneTrack.ITrack,
  group: number,
  bones: (t: number) => IAutoMovieResolvedBones,
): { key: checkParkourCourse.IWitness; between: checkParkourCourse.IWitness } {
  const reader: SceneTrack.IPrepared = SceneTrack.prepare(track);
  const last: number = track.frames - 1;
  const time = (frame: number): number =>
    frame === last && track.duration !== undefined ? track.duration : frame / track.fps;
  let key: checkParkourCourse.IWitness = { time: 0, bone: "", value: 0 };
  let between: checkParkourCourse.IWitness = { time: 0, bone: "", value: 0 };
  const worst = (seconds: number, best: checkParkourCourse.IWitness): checkParkourCourse.IWitness => {
    const decoded: IAutoMovieResolvedBones = certifyTrackClearance.resolve(reader.sample(seconds)[group]!);
    const performed: IAutoMovieResolvedBones = bones(seconds);
    let found: checkParkourCourse.IWitness = best;
    decoded.forEach((joint, index: number): void => {
      const source = performed[index];
      if (joint === undefined || source === undefined) return;
      const error: number = AutoMovieGeometryVector3.distance(joint.worldPosition, source.worldPosition);
      if (error > found.value) found = { time: seconds, bone: joint.bone, value: error };
    });
    return found;
  };
  for (let frame: number = 0; frame <= last; ++frame) {
    key = worst(time(frame), key);
    if (frame < last) between = worst((time(frame) + time(frame + 1)) / 2, between);
  }
  return { key, between };
}
