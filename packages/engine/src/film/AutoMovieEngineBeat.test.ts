import { nclose, qclose, throwsError, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndFootPlant,
  type IAutoMovieBeatEndState,
  IAutoMovieClip,
  IAutoMovieGaitCycle,
  IAutoMovieMotion,
  type IAutoMovieResolveBeatProps,
  IAutoMovieScene,
  type IAutoMovieSceneNode,
  IAutoMovieShot,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBeat, AutoMovieEngineQuaternion } from "../index";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { IDENTITY_TRANSFORM } from "../internal/test/engine/IDENTITY_TRANSFORM";
import { joint } from "../internal/test/engine/joint";
import { keyframe } from "../internal/test/engine/keyframe";
import { makeMotion } from "../internal/test/engine/makeMotion";
import { makePose } from "../internal/test/engine/makePose";

test("composes the sampled root with its staged placement", (): void => {
  const quarterTurn = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(90);
  const base: IAutoMovieTransform = {
    translation: { x: 3, y: 0, z: -2 },
    rotation: quarterTurn,
    scale: { x: 1, y: 1, z: 1 },
  };
  assert.equal(
    AutoMovieEngineBeat.foldRoot(base, null) === base,
    true,
    "null root",
  );
  const root: IAutoMovieTransform = {
    translation: { x: 1, y: 0, z: 0 },
    rotation: quarterTurn,
    scale: { x: 1, y: 1, z: 1 },
  };
  const folded: IAutoMovieTransform = AutoMovieEngineBeat.foldRoot(base, root);
  assert.equal(
    vclose(folded.translation, { x: 3, y: 0, z: -3 }, 1e-9),
    true,
    "travels in node space",
  );
  assert.equal(
    qclose(folded.rotation, { x: 0, y: 1, z: 0, w: 0 }, 1e-9),
    true,
    "yaw composes",
  );
  const scaled: IAutoMovieTransform = AutoMovieEngineBeat.foldRoot(base, {
    ...root,
    scale: { x: 2, y: 2, z: 2 },
  });
  assert.equal(vclose(scaled.scale, base.scale, 1e-9), true, "scale dropped");
  assert.equal(
    vclose(scaled.translation, folded.translation, 1e-9),
    true,
    "scale does not move",
  );
});

describe("AutoMovieEngineBeat.resolveBeatSnapshot", (): void => {
  /**
   * `resolveBeatSnapshot` admits unique motions and preserves the individual
   * velocity windows of actors driven by one object clip.
   *
   * Scenarios:
   *
   * 1. Two distinct motions resolve in an empty studio at the beat's start.
   * 2. A third motion repeating the id "first" is refused naming `motion "first" is
   *    duplicated`, the repeat's location `props.motions[2].id` and the first at
   *    `props.motions[0].id`.
   * 3. At one second, two baked props use the full trailing window. A third
   *    begins its performance after the translation changes speed and uses the
   *    shorter window. All three keep their baked shot-clock transforms.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify unique and duplicate motion IDs, and the full and shortened baked velocity windows.
   * @evidence contracts/development/testing.md#behavioral-verification The test calls resolveBeatSnapshot with distinct and duplicate IDs, then reads three independently driven props at one instant and inspects their world transforms, velocities and local clocks.
   * @evidence contracts/development/testing.md#independent-expectations A duplicate first at index two conflicts with index zero. The first two props move one eighth and one quarter metre over the trailing 1/24 second, producing 3 and 6 m/s. The late prop reads only the moving half of its final segment, with slope 12 m/s.
   */
  test("`resolveBeatSnapshot` admits unique motions and preserves the individual velocity windows of actors driven by one object clip", (): void => {
    const first: IAutoMovieMotion = {
      ...makeMotion([keyframe(0, makePose([]))], 1),
      id: "first",
    };
    const second: IAutoMovieMotion = { ...first, id: "second" };
    const props: IAutoMovieResolveBeatProps = {
      beat: "cut",
      scene: { id: "studio", name: null, nodes: [], cameras: [], lights: [] },
      shot: {
        id: "shot",
        name: null,
        scene: "studio",
        camera: "camera",
        cameraMotion: null,
        performances: [],
        objectMotions: [],
        duration: 1,
      },
      motions: [first, second],
    };
    AutoMovieEngineBeat.resolveBeatSnapshot(props, 0);
    assert.ok(throwsError(
        () =>
          AutoMovieEngineBeat.resolveBeatSnapshot(
            { ...props, motions: [first, second, { ...first, duration: 2 }] },
            0,
          ),
        [
          'motion "first" is duplicated',
          "props.motions[2].id",
          "props.motions[0].id",
        ],
      ), "duplicate");

    const nodes: IAutoMovieSceneNode[] = ["left", "right", "late"].map(
      (id: string): IAutoMovieSceneNode => ({
        id,
        model: "prop",
        transform: IDENTITY_TRANSFORM,
        motion: null,
        pose: null,
      }),
    );
    const tracks: IAutoMovieTrack[] = nodes.flatMap(
      ({ id }: IAutoMovieSceneNode, index: number): IAutoMovieTrack[] => [
        {
          channel: { kind: "node", node: id, path: "translation" },
          times: [0, 31 / 32, 1],
          values: [0, 0, 0, 0, 0, 0, (index + 1) / 8, 0, 0],
          interpolation: "linear",
        },
        {
          channel: { kind: "node", node: id, path: "rotation" },
          times: [0],
          values: [0, 0, 0, 1],
          interpolation: "step",
        },
      ],
    );
    const actors: IAutoMovieBeatEndActorState[] =
      AutoMovieEngineBeat.resolveBeatSnapshot(
        {
          ...props,
          scene: { ...props.scene, nodes },
          shot: {
            ...props.shot,
            performances: [{ node: "late", motion: null, startOffset: 63 / 64 }],
            objectMotions: [
              { id: "props", name: null, duration: 1, loop: "none", tracks },
            ],
          },
        },
        1,
      ).actors;
    const positions: readonly number[] = [1 / 8, 1 / 4, 3 / 8];
    const velocities: readonly number[] = [3, 6, 12];
    actors.forEach((actor: IAutoMovieBeatEndActorState, index: number): void => {
      assert.ok(vclose(actor.transform.translation, { x: positions[index]!, y: 0, z: 0 }), `${actor.node} baked transform uses the shot instant`);
      assert.ok(actor.rootVelocity !== null &&
          vclose(actor.rootVelocity, { x: velocities[index]!, y: 0, z: 0 }), `${actor.node} velocity uses its own trailing window`);
    });
    assert.ok(nclose(actors[2]!.time, 1 / 64), "the late performance has its own local clock");
  });
});

describe("AutoMovieEngineBeat.resolveBeatEnd", (): void => {
  function transform(
    translation: IAutoMovieTransform["translation"],
    rotation: IAutoMovieTransform["rotation"] = IDENTITY_TRANSFORM.rotation,
  ): IAutoMovieTransform {
    return {
      translation,
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    };
  }

  function rootAt(
    translation: IAutoMovieTransform["translation"],
    yaw: number = 0,
  ): IAutoMovieTransform {
    return transform(
      translation,
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
    );
  }

  const walkingMotion: IAutoMovieMotion = {
    ...makeMotion(
      [
        keyframe(0, makePose([], rootAt({ x: 0, y: 0, z: 0 }, 0))),
        keyframe(
          1,
          makePose(
            [joint("leftLowerLeg", { flexion: 30 })],
            rootAt({ x: 2, y: 0, z: 0 }, 90),
          ),
        ),
      ],
      1,
    ),
    id: "walk",
  };

  const idleMotion: IAutoMovieMotion = {
    ...makeMotion(
      [
        keyframe(0, makePose([joint("head", { twist: 0 })])),
        keyframe(1, makePose([joint("head", { twist: 20 })])),
      ],
      1,
    ),
    id: "idle",
  };

  const scene: IAutoMovieScene = {
    id: "scene",
    name: null,
    nodes: [
      {
        id: "hero",
        model: "hero",
        transform: transform({ x: 10, y: 0, z: 0 }),
        motion: null,
        pose: null,
      },
      {
        id: "guard",
        model: "guard",
        transform: transform(
          { x: 0, y: 0, z: 2 },
          AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
        ),
        motion: null,
        pose: makePose([joint("leftLowerArm", { flexion: 45 })]),
      },
      {
        id: "crowd",
        model: "crowd",
        transform: transform({ x: -3, y: 0, z: 1 }),
        motion: "idle",
        pose: null,
      },
      {
        id: "extra",
        model: "extra",
        transform: transform({ x: 4, y: 0, z: -1 }),
        motion: null,
        pose: null,
      },
    ],
    cameras: [],
    lights: [],
  };

  const shot: IAutoMovieShot = {
    id: "shot:beat-1",
    name: null,
    scene: "scene",
    camera: "cam",
    cameraMotion: null,
    performances: [
      { node: "hero", motion: "walk", startOffset: 1 },
      { node: "guard", motion: null, startOffset: 0 },
    ],
    objectMotions: [],
    duration: 2,
  };

  /**
   * Beat-end snapshots sample performed actors at shot end, fold pose root motion
   * into world-space transforms, preserve held actors, and refuse a referenced
   * clip that was not supplied.
   *
   * Scenarios:
   *
   * 1. A performed hero samples one second after its offset, folds two metres of
   *    root travel and ninety degrees of yaw into staged state, and clears the
   *    pose root while retaining its bone.
   * 2. A held guard retains its staged position and one-joint pose.
   * 3. An unperformed crowd node samples its scene motion at shot time and clamps to
   *    its last joint pose.
   * 4. A resting unperformed extra retains null motion and pose; all actors remain
   *    in scene order under the supplied beat and shot ids.
   * 5. A referenced walk missing from the supplied motions throws its named
   *    missing-motion Error.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios cover each actor motion case, folded root transform, missing clip refusal and stable snapshot order and IDs.
   * @evidence contracts/development/testing.md#behavioral-verification The test calls resolveBeatEnd with performed, held, scene-motion and resting nodes. It checks the resulting transform, pose and clock records, then removes the referenced walk to check the boundary error.
   * @evidence contracts/development/testing.md#independent-expectations The shot duration and offset set the hero's local time to one second. The authored walk reaches two metres and a 90-degree turn there. The held guard has one authored joint and the crowd clip clamps to its last joint pose at the sampled scene time.
   */
  test("beat-end snapshots sample performed actors at shot end, fold pose root motion into world-space transforms, preserve held actors, and refuse a referenced clip that was not supplied", (): void => {
    const end: IAutoMovieBeatEndState = AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot,
      motions: [walkingMotion, idleMotion],
    });
    assert.equal(end.beat, "beat-1", "beat id");
    assert.equal(end.shot, "shot:beat-1", "shot id");
    assert.deepEqual(end.actors.map((a: IAutoMovieBeatEndActorState): string => a.node), ["hero", "guard", "crowd", "extra"], "actors stay in scene order");

    const hero: IAutoMovieBeatEndActorState = end.actors[0]!;
    assert.equal(hero.motion, "walk", "hero motion id");
    assert.ok(nclose(hero.time, 1), "hero clip-local time");
    assert.ok(vclose(hero.transform.translation, { x: 12, y: 0, z: 0 }), "hero root folded into world position");
    assert.ok(vclose(hero.facing, { x: 1, y: 0, z: 0 }, 1e-6), "hero facing follows sampled root yaw");
    assert.equal(hero.pose?.root, null, "hero pose root is cleared");
    assert.equal(hero.pose?.joints[0]?.bone, "leftLowerLeg", "hero articulation remains");

    const guard: IAutoMovieBeatEndActorState = end.actors[1]!;
    assert.equal(guard.motion, null, "guard is held");
    assert.ok(vclose(guard.transform.translation, { x: 0, y: 0, z: 2 }), "guard stays at staged position");
    assert.equal(guard.pose?.joints.length, 1, "guard held pose remains");

    const crowd: IAutoMovieBeatEndActorState = end.actors[2]!;
    assert.equal(crowd.motion, "idle", "scene-level motion is sampled");
    assert.ok(nclose(crowd.time, 2), "crowd clip-local time");
    assert.deepEqual({
        bone: crowd.pose?.joints[0]?.bone,
        flexion: crowd.pose?.joints[0]?.flexion,
        abduction: crowd.pose?.joints[0]?.abduction,
      }, {
        bone: "head",
        flexion: null,
        abduction: null,
      }, "crowd clip clamps to last pose");
    assert.ok(nclose(crowd.pose?.joints[0]?.twist ?? Number.NaN, 20), "crowd clip clamps to last twist");

    const extra: IAutoMovieBeatEndActorState = end.actors[3]!;
    assert.equal(extra.motion, null, "unperformed rest actor keeps no motion");
    assert.equal(extra.pose, null, "unperformed rest actor keeps no pose");

    assert.ok(throwsError(
        (): IAutoMovieBeatEndState =>
          AutoMovieEngineBeat.resolveBeatEnd({
            beat: "beat-1",
            scene,
            shot,
            motions: [idleMotion],
          }),
        'motion "walk" was not provided',
      ), "missing motion throws");
  });
});

describe("AutoMovieEngineBeat.resolveBeatEnd", (): void => {
  const motion: IAutoMovieMotion = {
    ...makeMotion([keyframe(0, makePose([])), keyframe(1, makePose([]))], 1),
    id: "walk",
  };

  const scene: IAutoMovieScene = {
    id: "scene",
    name: null,
    nodes: [
      {
        id: "hero",
        model: "hero",
        transform: IDENTITY_TRANSFORM,
        motion: null,
        pose: null,
      },
    ],
    cameras: [],
    lights: [],
  };

  const shot: IAutoMovieShot = {
    id: "shot:beat-1",
    name: null,
    scene: "scene",
    camera: "cam",
    cameraMotion: null,
    performances: [
      { node: "hero", motion: "walk", startOffset: 0 },
      { node: "hero", motion: null, startOffset: 0 },
    ],
    objectMotions: [],
    duration: 1,
  };

  /**
   * Beat-end resolution refuses duplicate performance nodes instead of choosing
   * between performed and held state by input order.
   *
   * Scenarios:
   *
   * 1. A walk performance and a held performance both target hero; resolution throws
   *    an Error naming the duplicate node and both performance source positions.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenario identifies the duplicate hero performance pair and both source addresses expected in the error.
   * @evidence contracts/development/testing.md#behavioral-verification The test calls the public beat-end owner with a walk and a held performance targeting one node and checks the thrown Error and its distinct addresses.
   * @evidence contracts/development/testing.md#independent-expectations The two declarations have the same hero node but occupy separate known positions in the input list. Both addresses identify the conflict without relying on a chosen motion result.
   */
  test("beat-end resolution refuses duplicate performance nodes instead of choosing between performed and held state by input order", (): void => {
    let thrown: unknown = null;
    try {
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot,
        motions: [motion],
      });
    } catch (error) {
      thrown = error;
    }

    assert.ok(thrown instanceof Error, "duplicate performance nodes throw");
    assert.deepEqual(namedFacts([
        ["thrownError", (): boolean => thrown instanceof Error],
        [
          "thrownMessageIncludes",
          (): boolean =>
            thrown instanceof Error &&
            thrown.message.includes('performance for node "hero" is duplicated'),
        ],
        [
          "thrownMessageIncludes2",
          (): boolean =>
            thrown instanceof Error &&
            thrown.message.includes("props.shot.performances[0].node"),
        ],
        [
          "thrownMessageIncludes3",
          (): boolean =>
            thrown instanceof Error &&
            thrown.message.includes("props.shot.performances[1].node"),
        ],
      ]), {
        thrownError: true,
        thrownMessageIncludes: true,
        thrownMessageIncludes2: true,
        thrownMessageIncludes3: true,
      }, "duplicate performance node names both entries");
  });
});

describe("AutoMovieEngineBeat.resolveBeatEnd", (): void => {
  /** Where the stone sits in the thrower's hand, and where it is staged. */
  const HAND: IAutoMovieVector3 = { x: -0.71, y: 1.35, z: 0 };

  /** Where the flight ends: the stone on the ground, five metres out. */
  const LANDED: IAutoMovieVector3 = { x: 0, y: 0, z: 5 };

  /** Somewhere else entirely, for the clip whose id follows no convention. */
  const SLID: IAutoMovieVector3 = { x: 2, y: 0, z: -1 };

  /** The shot's own clock: grab at 0, release at 2.2, contact at 2.83625…. */
  const RELEASE: number = 2.2;

  const CONTACT: number = 2.836250052458314;

  function drives(
    id: string,
    times: number[],
    points: IAutoMovieVector3[],
    rotation: boolean = true,
  ): IAutoMovieClip {
    const translation: IAutoMovieTrack = {
      channel: { kind: "node", node: "stone", path: "translation" },
      times,
      values: points.flatMap((point: IAutoMovieVector3): number[] => [
        point.x,
        point.y,
        point.z,
      ]),
      interpolation: "linear",
    };
    const upright: IAutoMovieTrack = {
      channel: { kind: "node", node: "stone", path: "rotation" },
      times,
      values: times.flatMap((): number[] => [0, 0, 0, 1]),
      interpolation: "linear",
    };
    return {
      id,
      name: null,
      // The launch pass stretches its clip over the whole shot, so a sample past
      // contact clamps to the landed value rather than falling off the clip.
      duration: 5,
      loop: "none",
      tracks: rotation ? [translation, upright] : [translation],
    };
  }

  /** Authored attachment-shaped tracks holding the hand point until release. */
  const HELD: IAutoMovieClip = drives("attach:stone", [0, RELEASE], [HAND, HAND]);

  /**
   * Authored release and landing endpoints; this linear fixture does not model
   * the flight's interior ballistic arc.
   */
  const FLIGHT: IAutoMovieClip = drives(
    "trajectory:stone",
    [RELEASE, CONTACT],
    [HAND, LANDED],
  );

  /** A clip driving the same node under an id no consumer knows to look for. */
  const SLIDE: IAutoMovieClip = drives("slide:stone", [3, 4], [LANDED, SLID]);

  /** Translation-only late authority; rotation remains owned by the flight. */
  const PARTIAL: IAutoMovieClip = drives(
    "drift:stone",
    [4, 4.5],
    [SLID, HAND],
    false,
  );

  /** An authority that begins exactly at the requested beat-end instant. */
  const JUST_STARTED: IAutoMovieClip = drives("arrival:stone", [5], [LANDED]);

  const scene: IAutoMovieScene = {
    id: "scene",
    name: null,
    nodes: [
      {
        id: "thrower",
        model: "hero",
        transform: IDENTITY_TRANSFORM,
        motion: null,
        pose: null,
      },
      {
        id: "stone",
        model: "stone",
        transform: {
          ...IDENTITY_TRANSFORM,
          translation: HAND,
        },
        motion: null,
        pose: null,
      },
    ],
    cameras: [],
    lights: [],
  };

  function shotOf(
    duration: number,
    objectMotions: IAutoMovieClip[],
  ): IAutoMovieShot {
    return {
      id: "shot:beat-1",
      name: null,
      scene: "scene",
      camera: "cam",
      cameraMotion: null,
      performances: [],
      objectMotions,
      duration,
    };
  }

  function stoneAt(
    duration: number,
    objectMotions: IAutoMovieClip[],
  ): IAutoMovieVector3 {
    return AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot: shotOf(duration, objectMotions),
      motions: [],
    }).actors.find(
      (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "stone",
    )!.transform.translation;
  }

  /**
   * A beat end reports a driven prop where the shot's own clips leave it.
   *
   * A producer-id prefix cannot choose the final transform: flight or slide
   * channels may acquire authority after an attachment releases. The snapshot
   * follows the shot's started channel tracks, so a later beat receives the
   * prop's final placement rather than its old hand position.
   *
   * The geometry is the reproduction's: grab at 0, release at 2.2 from `(-0.71,
   * 1.35, 0)`, contact at 2.836250052458314 at `(0, 0, 5)`.
   *
   * Scenarios:
   *
   * 1. Past the landing, the beat end reports the stone where the flight left it,
   *    `(0, 0, 5)`, not the hand it was released from. The clip's last keyframe
   *    is the oracle, reached by clamping, exactly as the committed shot reads.
   * 2. Before the release the same pair of clips resolves to the hand, so the flight
   *    does not win by merely existing.
   * 3. The flight alone (no attach bake, a prop thrown from rest) is honoured too,
   *    which is the case the id prefix could never reach.
   * 4. Selection is id-agnostic: a clip called `slide:stone`, matching neither
   *    convention, drives the end state because it drives the node.
   * 5. Negative twin: a shot carrying no clip for the node retains its authored
   *    staged placement within the vector tolerance.
   * 6. A landed prop's end velocity is zero: the flight clip is clamped past
   *    contact, so nothing reports the stone as still travelling.
   * 7. A later translation-only clip supplies position while an earlier rotation
   *    track keeps a complete baked transform available; the identical rotation
   *    keys do not distinguish which rotation producer won.
   * 8. Reversing these two clips leaves the flight authoritative because its track
   *    starts later; equal-start producer-order ties are outside this case.
   * 9. A transform authority that starts exactly at beat end has no preceding sample
   *    window, so its derived velocity is honestly zero.
   * 10. A clip that also writes the node's scale reports that scale at beat end, the
   *     value playback draws, instead of a unit scale.
   * 11. A nonzero performer startOffset changes the pose clock, while object
   *     transforms and their derived velocities still read the shot clock.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify release, landing and controlled changes to clip order, channel ownership, source clock, scale and velocity.
   * @evidence contracts/development/testing.md#behavioral-verification The test resolves beat snapshots before and after launch and compares actual stone transforms and carried velocity. It varies producer IDs, input order, missing or partial channels, start time and performer offset.
   * @evidence contracts/development/testing.md#independent-expectations The hand starts the authored attachment, and the flight ends at (0, 0, 5) after release at 2.2 seconds. The latest started translation wins independent of input order. Clamping after landing and the zero-length window at an exact start each give zero velocity. Staged input supplies the unanimated control.
   */
  test("a beat end reports a driven prop where the shot's own clips leave it", (): void => {
    const offsetShot: IAutoMovieShot = {
      ...shotOf(3, [HELD, FLIGHT]),
      performances: [{ node: "stone", motion: null, startOffset: 1 }],
    };
    const offsetEnd: IAutoMovieBeatEndActorState =
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot: offsetShot,
        motions: [],
      }).actors.find(
        (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "stone",
      )!;
    assert.ok(nclose(offsetEnd.time, 2, 1e-12), "performer offset shifts only the actor's pose-local sample time");
    assert.ok(vclose(offsetEnd.transform.translation, LANDED, 1e-9), "performer offset does not rewind a landed object's shot clock");
    assert.ok(offsetEnd.rootVelocity !== null &&
        vclose(offsetEnd.rootVelocity, { x: 0, y: 0, z: 0 }, 1e-9), "performer offset does not rewind object velocity");
    // 1. the contradiction, resolved: the shot's clip decides.
    assert.ok(vclose(stoneAt(5, [HELD, FLIGHT]), LANDED, 1e-9), "a launched prop ends where its flight landed it");

    // 2. before the release the hand still owns it.
    assert.ok(vclose(stoneAt(1, [HELD, FLIGHT]), HAND, 1e-9), "before the release the attach bake is the authority");

    // 3. a flight with no attach bake in front of it.
    assert.ok(vclose(stoneAt(5, [FLIGHT]), LANDED, 1e-9), "a flight alone drives the end state");

    // 4. the id spelling stopped deciding anything.
    assert.ok(vclose(stoneAt(5, [HELD, FLIGHT, SLIDE]), SLID, 1e-9), "a clip under an unconventional id still drives the node");

    // 5. no clip for the node: the staged placement, unchanged.
    assert.ok(vclose(stoneAt(5, []), HAND, 1e-9), "a node no clip drives keeps its staged placement");

    // 6. the landed stone is not still flying.
    const landed: IAutoMovieBeatEndActorState =
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot: shotOf(5, [HELD, FLIGHT]),
        motions: [],
      }).actors.find(
        (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "stone",
      )!;
    assert.deepEqual(namedFacts([
        ["velocityReported", (): boolean => landed.rootVelocity !== null],
        [
          "velocityZero",
          // The null check is restated because the previous fact's narrowing of
          // the nullable field does not reach inside this closure.
          (): boolean =>
            landed.rootVelocity !== null &&
            vclose(landed.rootVelocity, { x: 0, y: 0, z: 0 }, 1e-9),
        ],
      ]), { velocityReported: true, velocityZero: true }, "a landed prop reports no residual velocity");

    // 7. disjoint channel authorities compose into one transform.
    assert.ok(vclose(stoneAt(5, [HELD, FLIGHT, PARTIAL]), HAND, 1e-9), "a later translation composes with the earlier rotation authority");

    // 8. The later track start wins for these unequal-start clips.
    assert.ok(vclose(stoneAt(5, [FLIGHT, HELD]), LANDED, 1e-9), "listing the flight first changes nothing");

    const justStarted: IAutoMovieBeatEndActorState =
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot: shotOf(5, [JUST_STARTED]),
        motions: [],
      }).actors.find(
        (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "stone",
      )!;
    assert.deepEqual(namedFacts([
        ["velocityReported", (): boolean => justStarted.rootVelocity !== null],
        [
          "velocityZero",
          // The null check is restated because the previous fact's narrowing of
          // the nullable field does not reach inside this closure.
          (): boolean =>
            justStarted.rootVelocity !== null &&
            vclose(justStarted.rootVelocity, { x: 0, y: 0, z: 0 }, 1e-9),
        ],
      ]), { velocityReported: true, velocityZero: true }, "an authority starting at beat end has no prior velocity sample");

    // 10. an authored scale track is the scale the beat ends with.
    const grown: IAutoMovieClip = {
      ...FLIGHT,
      id: "grow:stone",
      tracks: [
        ...FLIGHT.tracks,
        {
          channel: { kind: "node", node: "stone", path: "scale" },
          times: [RELEASE, CONTACT],
          values: [1, 1, 1, 2, 3, 4],
          interpolation: "linear",
        },
      ],
    };
    assert.ok(vclose(
        AutoMovieEngineBeat.resolveBeatEnd({
          beat: "beat-1",
          scene,
          shot: shotOf(5, [grown]),
          motions: [],
        }).actors.find(
          (actor: IAutoMovieBeatEndActorState): boolean => actor.node === "stone",
        )!.transform.scale,
        { x: 2, y: 3, z: 4 },
        1e-9,
      ), "an authored scale reaches the beat end");
  });
});

describe("AutoMovieEngineBeat.resolveBeatEnd", (): void => {
  /** A one-shot (non-looping) dash whose root advances x = 2t over 1 second. */
  const dash: IAutoMovieMotion = {
    ...makeMotion(
      [
        keyframe(
          0,
          makePose([], {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          }),
        ),
        keyframe(
          1,
          makePose([], {
            translation: { x: 2, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          }),
        ),
      ],
      1,
    ),
    id: "dash",
  };

  const scene: IAutoMovieScene = {
    id: "scene",
    name: null,
    nodes: [
      {
        id: "hero",
        model: "hero",
        transform: IDENTITY_TRANSFORM,
        motion: null,
        pose: null,
      },
      {
        id: "guard",
        model: "guard",
        transform: IDENTITY_TRANSFORM,
        motion: null,
        pose: makePose([joint("leftLowerArm", { flexion: 45 })]),
      },
    ],
    cameras: [],
    lights: [],
  };

  function shotOf(duration: number): IAutoMovieShot {
    return {
      id: "shot:beat-1",
      name: null,
      scene: "scene",
      camera: "cam",
      cameraMotion: null,
      performances: [{ node: "hero", motion: "dash", startOffset: 0 }],
      objectMotions: [],
      duration,
    };
  }

  function plant(
    foot: IAutoMovieBeatEndFootPlant["foot"],
    start: number,
    x: number,
    end: number = start + 0.4,
  ): IAutoMovieBeatEndFootPlant {
    return {
      foot,
      start,
      end,
      position: { x, y: 0, z: 0 },
    };
  }

  /**
   * A one-shot snapshot carries velocity until the clip end and selects supplied
   * active plants and rider mounts. Actors without motion-derived state keep
   * nullable phase and velocity.
   *
   * Scenarios:
   *
   * 1. A non-looping clip mid-flight (0.5 s of 1 s): gaitPhase null (no cycle),
   *    rootVelocity = the clip's true 2 m/s.
   * 2. At the exact 1 s cut, the non-looping clip keeps its incoming 2 m/s left-hand
   *    velocity.
   * 3. The same clip past its end (2 s > 1 s) clamps and holds at zero velocity.
   * 4. A held actor: gaitPhase, rootVelocity, footPlants, and mount all null.
   * 5. Plants carry the latest active run per foot: a run beginning exactly at the
   *    cut supersedes an earlier overlapping run, a run ending exactly at the cut
   *    remains active, equal starts go to the later input, and past/future runs
   *    are filtered.
   * 6. No plant entry for a node, an empty entry, and an entry with only past/future
   *    runs all yield null.
   * 7. A staged mount is carried onto its rider; unmounted actors get null.
   * 8. Duplicated plant/mount node entries throw loudly.
   * 9. A degenerate zero-duration looping clip has no cycle to resume (null phase,
   *    zero velocity) instead of dividing by its empty period.
   * 10. A performance that starts exactly at shot end (local time 0) has an empty
   *     velocity window: zero, not NaN.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios state incoming and clamped velocity, active foot-plant boundaries and tie rules, mounted and absent state and duplicate-data refusals.
   * @evidence contracts/development/testing.md#behavioral-verification The test samples prepared beat-end snapshots with a one-shot clip and supplied simulation data. It inspects velocities, phase, held state, plants and mount records and calls the same owner with malformed duplicate inputs.
   * @evidence contracts/development/testing.md#independent-expectations A two-metre move over one second gives 2 m/s before and at the cut, then a held zero once time lies beyond its end. Input run endpoints and ordering identify active and later-equal-start plants. A zero-duration cycle or zero-width velocity window supplies no motion interval.
   */
  test("a one-shot snapshot carries velocity until the clip end and selects supplied active plants and rider mounts", (): void => {
    const flight: IAutoMovieBeatEndActorState =
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot: shotOf(0.5),
        motions: [dash],
      }).actors[0]!;
    assert.equal(flight.gaitPhase, null, "one-shot clip has no phase");
    assert.ok(vclose(flight.rootVelocity!, { x: 2, y: 0, z: 0 }, 1e-9), "one-shot velocity mid-flight");

    const atCut: IAutoMovieBeatEndActorState = AutoMovieEngineBeat.resolveBeatEnd(
      {
        beat: "beat-1",
        scene,
        shot: shotOf(1),
        motions: [dash],
      },
    ).actors[0]!;
    assert.ok(vclose(atCut.rootVelocity!, { x: 2, y: 0, z: 0 }, 1e-9), "one-shot velocity at the exact cut uses the incoming left derivative");

    const ended: IAutoMovieBeatEndActorState = AutoMovieEngineBeat.resolveBeatEnd(
      {
        beat: "beat-1",
        scene,
        shot: shotOf(2),
        motions: [dash],
      },
    ).actors[0]!;
    assert.equal(ended.gaitPhase, null, "ended clip has no phase");
    assert.ok(vclose(ended.rootVelocity!, { x: 0, y: 0, z: 0 }), "ended clip holds still");

    const withData: IAutoMovieBeatEndState = AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot: shotOf(2),
      motions: [dash],
      mounts: [{ node: "hero", binding: { parent: "horse", bone: "spine" } }],
      plants: [
        {
          node: "hero",
          plants: [
            plant("leftFoot", 2, 3),
            plant("leftFoot", 1.2, 1, 2.1),
            plant("leftFoot", 0.1, 8),
            plant("rightFoot", 1.6, 7),
            plant("rightFoot", 2, 4, 2),
            plant("rightFoot", 2, 2, 2),
            plant("rightFoot", 99, 9),
          ],
        },
        { node: "guard", plants: [] },
      ],
    });
    const hero: IAutoMovieBeatEndActorState = withData.actors[0]!;
    const guard: IAutoMovieBeatEndActorState = withData.actors[1]!;

    assert.equal(guard.motion, null, "guard is held");
    assert.equal(guard.gaitPhase, null, "held actor has no phase");
    assert.equal(guard.rootVelocity, null, "held actor has no velocity");
    assert.equal(guard.footPlants, null, "empty plant entry yields null");
    assert.equal(guard.mount, null, "unmounted actor has no mount");

    assert.deepEqual(hero.footPlants?.map(
        (value: IAutoMovieBeatEndFootPlant): IAutoMovieBeatEndFootPlant["foot"] =>
          value.foot,
      ), ["leftFoot", "rightFoot"], "latest active plant per foot carried with inclusive cut bounds");
    const expectedPlants: readonly IAutoMovieBeatEndFootPlant[] = [
      plant("leftFoot", 2, 3),
      plant("rightFoot", 2, 2, 2),
    ];
    for (const [index, expected] of expectedPlants.entries()) {
      const actual: IAutoMovieBeatEndFootPlant | undefined =
        hero.footPlants?.[index];
      assert.ok(actual !== undefined &&
          nclose(actual.start, expected.start, 1e-12) &&
          nclose(actual.end, expected.end, 1e-12) &&
          vclose(actual.position, expected.position, 1e-12), `plant ${expected.foot} keeps its inclusive times and position`);
    }
    assert.deepEqual(hero.mount, {
      parent: "horse",
      bone: "spine",
    }, "mount carried to its rider");

    const noData: IAutoMovieBeatEndActorState =
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot: shotOf(2),
        motions: [dash],
      }).actors[0]!;
    assert.equal(noData.footPlants, null, "no plant data yields null");
    assert.equal(noData.mount, null, "no mount data yields null");

    const inactive: IAutoMovieBeatEndActorState =
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot: shotOf(2),
        motions: [dash],
        plants: [
          {
            node: "hero",
            plants: [plant("leftFoot", 0.1, 1), plant("rightFoot", 3, 2)],
          },
        ],
      }).actors[0]!;
    assert.equal(inactive.footPlants, null, "past and future plant runs yield no opening pin");

    assert.ok(throwsError(
        (): IAutoMovieBeatEndState =>
          AutoMovieEngineBeat.resolveBeatEnd({
            beat: "beat-1",
            scene,
            shot: shotOf(2),
            motions: [dash],
            plants: [
              { node: "hero", plants: [] },
              { node: "hero", plants: [] },
            ],
          }),
        'plants for node "hero" are duplicated at props.plants[1].node',
      ), "duplicated plant node throws");
    assert.ok(throwsError(
        (): IAutoMovieBeatEndState =>
          AutoMovieEngineBeat.resolveBeatEnd({
            beat: "beat-1",
            scene,
            shot: shotOf(2),
            motions: [dash],
            mounts: [
              { node: "hero", binding: { parent: "horse", bone: "spine" } },
              { node: "hero", binding: { parent: "cart", bone: "hips" } },
            ],
          }),
        'mount for node "hero" is duplicated at props.mounts[1].node',
      ), "duplicated mount node throws");

    const still: IAutoMovieMotion = {
      ...makeMotion([keyframe(0, makePose([]))], 0, "repeat"),
      id: "dash",
    };
    const degenerate: IAutoMovieBeatEndActorState =
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot: shotOf(2),
        motions: [still],
      }).actors[0]!;
    assert.equal(degenerate.gaitPhase, null, "zero-duration loop has no phase");
    assert.ok(vclose(degenerate.rootVelocity!, { x: 0, y: 0, z: 0 }), "zero-duration loop holds still");

    const unstarted: IAutoMovieBeatEndActorState =
      AutoMovieEngineBeat.resolveBeatEnd({
        beat: "beat-1",
        scene,
        shot: {
          ...shotOf(1),
          performances: [{ node: "hero", motion: "dash", startOffset: 1 }],
        },
        motions: [dash],
      }).actors[0]!;
    assert.ok(vclose(unstarted.rootVelocity!, { x: 0, y: 0, z: 0 }), "a clip at local time 0 has an empty velocity window");
  });
});

describe("AutoMovieEngineBeat.resolveBeatOpening", (): void => {
  const scene: IAutoMovieScene = {
    id: "scene",
    name: null,
    nodes: [
      {
        id: "hero",
        model: "hero",
        transform: IDENTITY_TRANSFORM,
        motion: null,
        pose: null,
      },
    ],
    cameras: [],
    lights: [],
  };

  /** A looping travel clip whose root advances x = 2t over a 1 s cycle. */
  const walk: IAutoMovieMotion = {
    ...makeMotion(
      [
        keyframe(
          0,
          makePose([joint("leftLowerLeg", { flexion: 0 })], {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          }),
        ),
        keyframe(
          1,
          makePose([joint("leftLowerLeg", { flexion: 40 })], {
            translation: { x: 2, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          }),
        ),
      ],
      1,
      "repeat",
    ),
    id: "walk",
  };

  const shot: IAutoMovieShot = {
    id: "shot:beat-1",
    name: null,
    scene: "scene",
    camera: "cam",
    cameraMotion: null,
    performances: [{ node: "hero", motion: "walk", startOffset: 0 }],
    objectMotions: [],
    duration: 0.5,
  };

  /**
   * `resolveBeatOpening` is the mirror of `resolveBeatEnd` at the shot's opening
   * instant (t = 0): where an actor stands and faces before any motion plays. The
   * continuity linter compares it against the previous beat's end-state, so it
   * must sample the clip at its start, not its end.
   *
   * Scenarios:
   *
   * 1. A hero performing the x = 2t walk from the staged origin opens at x = 0 (the
   *    clip's first frame) with gait phase 0, the walk clip named, and local time
   *    0.
   * 2. The same beat's end (duration 0.5) sits at x = 1.0, distinguishing the
   *    opening instant from the closing state.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the starting versus ending sample of the same walk, including the opening clock, clip and gait phase.
   * @evidence contracts/development/testing.md#behavioral-verification The test resolves the opening and ending through the public beat owners and observes position, local time, motion identity and phase in the returned actor records.
   * @evidence contracts/development/testing.md#independent-expectations The fixture's displacement is x = 2t from the staged origin. The opening at local time zero stays at x = 0 and the half-second ending reaches x = 1, so exchanging those instants fails.
   */
  test("`resolveBeatOpening` is the mirror of `resolveBeatEnd` at the shot's opening instant (t = 0)", (): void => {
    const opening: IAutoMovieBeatEndActorState = AutoMovieEngineBeat.resolveBeatOpening(
      {
        beat: "beat-1",
        scene,
        shot,
        motions: [walk],
      },
    ).actors[0]!;
    assert.ok(vclose(opening.transform.translation, { x: 0, y: 0, z: 0 }), "opening sits at the clip start (x = 0)");
    assert.ok(nclose(opening.gaitPhase!, 0), "opening gait phase is 0");
    assert.equal(opening.motion, "walk", "opening names the walk clip");
    assert.ok(nclose(opening.time, 0), "opening local time is 0");

    const end: IAutoMovieBeatEndActorState = AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot,
      motions: [walk],
    }).actors[0]!;
    assert.ok(vclose(end.transform.translation, { x: 1, y: 0, z: 0 }), "the beat end has advanced to x = 1.0, so opening != end");
  });
});

describe("AutoMovieEngineBeat.resolveBeatEnd", (): void => {
  const scene: IAutoMovieScene = {
    id: "scene",
    name: null,
    nodes: [
      {
        id: "hero",
        model: "hero",
        transform: IDENTITY_TRANSFORM,
        motion: null,
        pose: null,
      },
    ],
    cameras: [],
    lights: [],
  };

  function withCycle(gaitCycle: IAutoMovieGaitCycle): IAutoMovieMotion {
    return {
      ...makeMotion(
        [
          keyframe(0, makePose([joint("leftUpperLeg", { flexion: 0 })])),
          keyframe(1, makePose([joint("leftUpperLeg", { flexion: 20 })])),
        ],
        1,
      ),
      id: "clip",
      gaitCycle,
    };
  }

  const shot: IAutoMovieShot = {
    id: "shot:beat-1",
    name: null,
    scene: "scene",
    camera: "cam",
    cameraMotion: null,
    performances: [{ node: "hero", motion: "clip", startOffset: 0 }],
    objectMotions: [],
    duration: 0.5,
  };

  function phaseOf(
    gaitCycle: IAutoMovieGaitCycle,
    duration: number = shot.duration,
  ): number | null {
    return AutoMovieEngineBeat.resolveBeatEnd({
      beat: "beat-1",
      scene,
      shot: { ...shot, duration },
      motions: [withCycle(gaitCycle)],
    }).actors.find(
      (a: IAutoMovieBeatEndActorState): boolean => a.node === "hero",
    )!.gaitPhase;
  }

  /**
   * A carried cycle determines beat-end phase and invalid cycle scalars return
   * null.
   *
   * Scenarios:
   *
   * 1. Preserve an in-range phase at zero and one whole period.
   * 2. Wrap the authored .7+.5 time over period .8 to .4.
   * 3. Return null for a zero or negative period.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify phase retention, wrapping of the supplied offset and null result for nonpositive periods.
   * @evidence contracts/development/testing.md#behavioral-verification The test resolves actual beat-end samples for authored cycles with zero, full-period and shifted elapsed times and for invalid period values.
   * @evidence contracts/development/testing.md#independent-expectations The supplied carried phase returns after exactly one period. The literal elapsed sum 0.7 + 0.5 modulo 0.8 is 0.4. A path with zero or negative period has no valid phase interval.
   */
  test("a carried cycle determines beat-end phase and invalid cycle scalars return null", (): void => {
    assert.ok(nclose(phaseOf({ period: 1, phaseAt: 0.4 }, 0) ?? Number.NaN, 0.4), "an in-range carried phase is preserved at the opening instant");
    assert.ok(nclose(phaseOf({ period: 1, phaseAt: 0.4 }, 1) ?? Number.NaN, 0.4), "a whole-cycle carry preserves the phase");
    const phase: number | null = phaseOf({ period: 0.8, phaseAt: 0.7 });
    assert.ok(phase !== null && nclose(phase, 0.4), "valid cycle: (0.7 + 0.5) mod 0.8 = 0.4");

    assert.equal(phaseOf({ period: 0, phaseAt: 0 }), null, "zero period answers null");
    assert.equal(phaseOf({ period: -1, phaseAt: 0 }), null, "negative period answers null");
  });
});
