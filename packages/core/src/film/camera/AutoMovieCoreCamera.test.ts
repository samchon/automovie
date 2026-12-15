import { nclose, qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  IAutoMovieCamera,
  IAutoMovieCameraAction,
  type IAutoMovieCameraCoverageEntry,
  IAutoMovieCameraIntent,
  IAutoMovieClip,
  type IAutoMovieFilmOptics,
  type IAutoMovieFramedSubject,
  IAutoMovieProductionFrameRate,
  IAutoMovieQuaternion,
  type IAutoMovieResolvedCamera,
  type IAutoMovieSampledChannel,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieCoreBeat,
  AutoMovieCoreCamera,
  AutoMovieCoreFramingAimFraction,
  AutoMovieCoreFramingHeightFraction,
  AutoMovieCoreProjection,
  AutoMovieCoreQuaternion,
  AutoMovieCoreSequence,
} from "../../index";
import { bindCameraTracks } from "../../internal/camera-moves/bindCameraTracks";
import { prepareResolveCameraAt } from "../../internal/camera-moves/prepareResolveCameraAt";
import { ClipPlaybackInputError } from "../../internal/keyframes/clip-playback/ClipPlaybackInputError";
import type { IPreparedTrack } from "../../internal/keyframes/clip-playback/IPreparedTrack";
import type { IPreparedTracks } from "../../internal/keyframes/clip-playback/IPreparedTracks";
import { prepareTracks } from "../../internal/keyframes/clip-playback/prepareTracks";
import { namedFacts } from "../../internal/test/archetypes/namedFacts";
import { qunit } from "../../internal/test/archetypes/qunit";
import { test12ValuesClose } from "../../internal/test/engine/test12ValuesClose";

describe("AutoMovieCoreCamera", (): void => {
  test("selects the started lens and projects focus onto the forward axis", (): void => {
    function intent(
      start: number,
      depth: number | null,
      fNumber?: number,
    ): IAutoMovieCameraIntent {
      return {
        start,
        framing: "medium",
        move: "static",
        focus: depth === null ? null : { x: 0, y: 0, z: -depth },
        focalLength: null,
        ...(fNumber === undefined ? {} : { fNumber }),
      };
    }
    function at(
      intents: IAutoMovieCameraIntent[],
      time: number,
      z: number = 0,
    ): IAutoMovieFilmOptics.ILens | null {
      return AutoMovieCoreCamera.resolveAutoMovieLensAt({
        intents,
        time,
        position: { x: 0, y: 0, z },
        forward: { x: 0, y: 0, z: -3 },
      });
    }
    function close(
      lens: IAutoMovieFilmOptics.ILens | null,
      fNumber: number,
      depth: number,
    ): boolean {
      return (
        lens !== null &&
        lens.fNumber === fNumber &&
        nclose(lens.focusDistance, depth, 1e-12)
      );
    }

    // The active intent, listed out of order.
    const both: IAutoMovieCameraIntent[] = [intent(2, 5, 4), intent(0, 3, 2.8)];
    assert.deepEqual(
      [close(at(both, 1), 2.8, 3), close(at(both, 2), 4, 5), at(both, -0.5)],
      [true, true, null],
      "the latest started intent is active",
    );

    // Sharp intents.
    assert.deepEqual(
      [at([intent(0, 3)], 1), at([intent(0, null, 2)], 1)],
      [null, null],
      "no stop or no lens subject resolves sharp",
    );

    // Depth along the forward axis from where the camera stands.
    const aside: IAutoMovieCameraIntent = {
      ...intent(0, 3, 2),
      focus: { x: 0.5, y: 0, z: -3 },
    };
    assert.equal(
      close(at([intent(0, 3, 2)], 1, -1), 2, 2) && close(at([aside], 1), 2, 3),
      true,
      "a dolly shortens the depth and a sideways offset does not change it",
    );

    // Behind the camera.
    assert.deepEqual(
      at([intent(0, 3, 2)], 1, -4),
      null,
      "a mark behind the camera resolves sharp",
    );
  });

  test("eases focus between marks with zero endpoint rates", (): void => {
    const intent: IAutoMovieCameraIntent = {
      start: 0,
      framing: "medium",
      move: "static",
      focus: { x: 0, y: 0, z: -2 },
      focusPull: { start: 1, end: 2, to: { x: 0, y: 0, z: -4 } },
      focalLength: null,
      fNumber: 2,
    };
    function depth(time: number): number | undefined {
      return AutoMovieCoreCamera.resolveAutoMovieLensAt({
        intents: [intent],
        time,
        position: { x: 0, y: 0, z: 0 },
        forward: { x: 0, y: 0, z: -1 },
      })?.focusDistance;
    }
    assert.equal(nclose(depth(0.5)!, 2, 1e-12), true, "holds");
    assert.equal(nclose(depth(1.5)!, 3, 1e-12), true, "middle");
    assert.equal(nclose(depth(2.5)!, 4, 1e-12), true, "lands");
    // Smoothstep u * u * (3 - 2 * u) gives the quarter depth and endpoint rates.
    assert.equal(nclose(depth(1.25)!, 2.3125, 1e-12), true, "quarter");
    const h: number = 1e-4;
    function rate(seconds: number): number {
      return (depth(seconds + h)! - depth(seconds - h)!) / (2 * h);
    }
    assert.equal(Math.abs(rate(1 + h)) < 0.01, true, "rate at start");
    assert.equal(Math.abs(rate(2 - h)) < 0.01, true, "rate at end");
    assert.equal(nclose(rate(1.5), 3, 1e-3), true, "peak rate");
  });
});

describe("AutoMovieCoreCamera.lookRotation", (): void => {
  /**
   * `lookRotation` maps the camera's local -Z onto the requested direction and
   * keeps local X horizontal away from the vertical degeneracy.
   *
   * Scenarios:
   *
   * 1. For ahead (-Z), behind (+Z), the sides (+-X) and four compound diagonals, the
   *    rotation is a unit quaternion, sends -Z onto the normalized direction and
   *    keeps local X level (y component 0 within 1e-9).
   * 2. Straight ahead is the identity (w = 1).
   * 3. Straight down and straight up have free roll, so only the forward mapping is
   *    checked.
   * 4. A zero direction gives the identity, not a camera rolled upside down.
   */
  test("`lookRotation` maps the camera's local -Z onto the requested direction and keeps local X horizontal away from the vertical degeneracy", (): void => {
    const forward: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
    const right: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const level: IAutoMovieVector3[] = [
      { x: 0, y: 0, z: -1 },
      { x: 0, y: 0, z: 1 },
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 2.2, y: 0.33, z: -1.35 },
      { x: -1.35, y: 0.33, z: 2.2 },
      { x: 0.5, y: -0.8, z: 0.5 },
      { x: -0.5, y: 0.8, z: -0.5 },
    ];
    for (const direction of level) {
      const q: IAutoMovieQuaternion = AutoMovieCoreCamera.lookRotation(
        direction,
      );
      const length: number = Math.hypot(direction.x, direction.y, direction.z);
      assert.ok(qunit(q), `unit ${JSON.stringify(direction)}`);
      assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(q, forward), {
          x: direction.x / length,
          y: direction.y / length,
          z: direction.z / length,
        }), `forward ${JSON.stringify(direction)}`);
      assert.ok(nclose(AutoMovieCoreQuaternion.rotateVector(q, right).y, 0, 1e-9), `level ${JSON.stringify(direction)}`);
    }
    assert.ok(nclose(
        AutoMovieCoreCamera.lookRotation({ x: 0, y: 0, z: -1 }).w,
        1,
        1e-12,
      ), "identity");
    for (const direction of [
      { x: 0, y: -1, z: 0 },
      { x: 0, y: 1, z: 0 },
    ])
      assert.ok(vclose(
          AutoMovieCoreQuaternion.rotateVector(AutoMovieCoreCamera.lookRotation(direction), forward),
          direction,
        ), `vertical ${JSON.stringify(direction)}`);
    assert.ok(qclose(AutoMovieCoreCamera.lookRotation({ x: 0, y: 0, z: 0 }), {
        x: 0,
        y: 0,
        z: 0,
        w: 1,
      }), "zero direction");
  });
});

describe("AutoMovieCoreCamera.compileCameraCoverage", (): void => {
  /** The side camera covering the beat from +X (90° FOV simplifies the oracle). */
  const ALT: IAutoMovieCamera = {
    id: "cam-alt",
    transform: {
      translation: { x: 5, y: 1.44, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    fovY: 90,
    near: 0.1,
    far: 1000,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
  };

  const SUBJECT: IAutoMovieFramedSubject = {
    base: { x: 0, y: 0, z: 0 },
    height: 2,
    at: null,
  };

  function intent(
    start: number,
    over: Partial<IAutoMovieCameraIntent> = {},
  ): IAutoMovieCameraIntent {
    return {
      start,
      framing: "medium",
      move: "static",
      focus: { x: 0, y: 1.2, z: 0 },
      focalLength: 85,
      ...over,
    };
  }

  function entry(
    start: number,
    move: "static" | "push-in",
    spanIntent: IAutoMovieCameraIntent,
  ): IAutoMovieCameraCoverageEntry {
    return {
      action: {
        verb: "frame",
        actor: "cam-alt",
        start,
        duration: move === "static" ? 1 : "auto",
        framing: "medium",
        move,
        on: { kind: "point", point: { x: 0, y: 0, z: 0 } },
      },
      subject: SUBJECT,
      intent: spanIntent,
    };
  }

  /**
   * The multi-camera half of #1187 at the camera builder: one beat's coverage
   * take compiles through the SAME framing grammar as the hero take, with the
   * covering camera as the parameter, and pairs the clip with the take's per-span
   * intent records as one `IAutoMovieShotCoverage`. The grammar solves each
   * camera against its own staged bearing, so the side camera frames its own
   * angle; the intent rides as guide metadata, never back into the solve.
   *
   * The 90° FOV has a unit half-angle tangent; a height-2 medium frame shows 1.24
   * m, hence d = 0.62 and aim = 0.72 times height = y 1.44.
   *
   * Scenarios:
   *
   * 1. A `static medium` span on the +X side camera keys the camera at `(0.62, 1.44,
   *    0)` (bearing +X from the aim), yawed +90° to look −X: the covering
   *    camera's own bearing drives its own angle, not the hero's.
   * 2. Two spans (static 0–1, then push-in to shot end) compile with the same
   *    structure and exact numeric components as `compileCameraMove` on the same
   *    camera and entries, the tracks target `cam-alt`, and the two intent
   *    records ride in span order.
   * 3. The empty entries boundary is a locked-off covering camera: `cameraMotion:
   *    null`, `cameraIntent: []`, the camera id still carried.
   */
  test("the multi-camera half of #1187 at the camera builder", (): void => {
    // 1. the covering camera's own staged bearing frames its own angle.
    const side: ReturnType<typeof AutoMovieCoreCamera.compileCameraCoverage> =
      AutoMovieCoreCamera.compileCameraCoverage({
        camera: ALT,
        clipId: "cam:beat-1:cam-alt",
        entries: [entry(0, "static", intent(0))],
        shotDuration: 2,
      });
    assert.equal(side.camera, "cam-alt", "take names its camera");
    assert.ok(side.cameraMotion !== null, "a spanned take compiles a clip");
    if (side.cameraMotion !== null) {
      const [translation, rotation]: IAutoMovieTrack[] = side.cameraMotion.tracks;
      assert.ok(vclose(
          {
            x: translation!.values[0]!,
            y: translation!.values[1]!,
            z: translation!.values[2]!,
          },
          { x: 0.62, y: 1.44, z: 0 },
        ), "side angle keyed on the camera's own bearing");
      assert.ok(qclose(
          {
            x: rotation!.values[0]!,
            y: rotation!.values[1]!,
            z: rotation!.values[2]!,
            w: rotation!.values[3]!,
          },
          { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        ), "yawed +90° to look down −X");
      assert.deepEqual(side.cameraMotion.tracks.map((t: IAutoMovieTrack): string =>
          t.channel.kind === "node" ? t.channel.node : "",
        ), ["cam-alt", "cam-alt"], "tracks target the covering camera");
    }

    // 2. same grammar as the hero builder; intent rides in span order.
    const intents: IAutoMovieCameraIntent[] = [
      intent(0),
      intent(1, { move: "push-in", focus: null, focalLength: 35 }),
    ];
    const entries: IAutoMovieCameraCoverageEntry[] = [
      entry(0, "static", intents[0]!),
      entry(1, "push-in", intents[1]!),
    ];
    const take: ReturnType<typeof AutoMovieCoreCamera.compileCameraCoverage> =
      AutoMovieCoreCamera.compileCameraCoverage({
        camera: ALT,
        clipId: "cam:beat-1:cam-alt",
        entries,
        shotDuration: 3,
      });
    const hero: ReturnType<typeof AutoMovieCoreCamera.compileCameraMove> =
      AutoMovieCoreCamera.compileCameraMove({
        clipId: "cam:beat-1:cam-alt",
        camera: ALT,
        entries,
        shotDuration: 3,
      });
    assert.ok(test12ValuesClose(take.cameraMotion, hero), "the take's clip is the hero grammar on the same camera");
    assert.ok(test12ValuesClose(take.cameraIntent, [intents[0], intents[1]]), "intent records ride in span order");
    assert.ok(take.cameraIntent.length === 2 &&
        take.cameraIntent[0] === intents[0] &&
        take.cameraIntent[1] === intents[1], "intent records retain their caller-owned identities");

    // 3. no frame spans: a locked-off covering camera.
    const locked: ReturnType<typeof AutoMovieCoreCamera.compileCameraCoverage> =
      AutoMovieCoreCamera.compileCameraCoverage({
        camera: ALT,
        clipId: "cam:beat-1:cam-alt",
        entries: [],
        shotDuration: 2,
      });
    assert.deepEqual([locked.camera, locked.cameraMotion, locked.cameraIntent], ["cam-alt", null, []], "an empty take is locked off");
  });
});

describe("AutoMovieCoreCamera.compileCameraMove", (): void => {
  /** One figure's height, and the point a `wide` frame aims at on it. */
  const HEIGHT: number = 1.7;

  const AIM: number = HEIGHT * AutoMovieCoreFramingAimFraction.wide;

  /**
   * A 90 degree vertical field of view, so `tan(fovY / 2) = 1` and every distance
   * below is half its visible span. Staged straight back along +Z from the aim
   * point, so the staged bearing is +Z and the solved key's z IS the distance.
   */
  function camera(): IAutoMovieCamera {
    return {
      id: "cam",
      transform: {
        translation: { x: 0, y: AIM, z: 10 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      fovY: 90,
      near: 0.1,
      far: 10_000,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
    };
  }

  const WIDE: IAutoMovieCameraAction = {
    verb: "frame",
    actor: "cam",
    start: 0,
    duration: "auto",
    framing: "wide",
    move: "static",
    on: { kind: "group", nodes: ["left", "right"] },
  };

  /** How far back the solve stood the camera from its subject's aim point. */
  function framedDistance(
    subject: IAutoMovieFramedSubject,
    aspect?: number,
  ): number {
    const clip: ReturnType<typeof AutoMovieCoreCamera.compileCameraMove> =
      AutoMovieCoreCamera.compileCameraMove({
        clipId: "clip",
        camera: camera(),
        entries: [{ action: WIDE, subject }],
        shotDuration: 2,
        aspect,
      });
    return clip === null ? Number.NaN : clip.tracks[0]!.values[2]!;
  }

  /** One body, standing where a crowd's box would be centred. */
  const FIGURE: IAutoMovieFramedSubject = {
    base: { x: 0, y: 0, z: 0 },
    height: HEIGHT,
    at: null,
  };

  /** The same place, occupied by a mass `radius * 2` meters across. */
  function crowd(radius: number): IAutoMovieFramedSubject {
    return {
      ...FIGURE,
      radius,
    };
  }

  /** What the frame must show, as a multiple of the subject's own size. */
  const SHOWN: number = AutoMovieCoreFramingHeightFraction.wide;

  /** The vertical fit alone: the whole solve before a subject could be wide. */
  const VERTICAL: number = (HEIGHT * SHOWN) / 2;

  /** The horizontal fit for a mass `radius * 2` across, on a frame `aspect` wide. */
  function horizontal(radius: number, aspect: number = 1): number {
    return (radius * 2 * SHOWN) / 2 / aspect;
  }

  /**
   * A camera can frame a crowd: the framing distance is solved from the subject's
   * real extent, not from one figure's height.
   *
   * The defect this pins is that `wide` on two thousand figures used to solve the
   * same distance as `wide` on the one person standing at their centroid, because
   * height was the only dimension the solve could read. A mass is the opposite
   * shape from a body — a hundred meters across and one and a half tall — so the
   * frame has to hold its width, and the camera stands at whichever of the two
   * fits demands the greater distance.
   *
   * The oracle is the arithmetic itself. With `tan(fovY / 2) = 1` the framed
   * distance is half the visible span, `wide` shows four times the subject, so a
   * 1.7 m figure sits at 3.4 m and a 40 m crowd at 80 m on a square frame.
   *
   * Scenarios:
   *
   * 1. One figure is the vertical fit exactly, with or without a raster, and a
   *    subject that states a zero radius is that same figure: the shot that
   *    existed before a subject could be wide retains the same measured
   *    distance.
   * 2. A crowd at that same place frames further back than the figure, at the
   *    distance its width demands.
   * 3. A crowd twice as wide frames twice as far back again, so the solve tracks the
   *    extent rather than merely noticing that one was present.
   * 4. A wider delivery raster brings the same crowd closer, because the frame
   *    itself got wider; a raster that describes nothing (absent, zero) falls
   *    back to the square-frame assumption.
   */
  test("a camera can frame a crowd", (): void => {
    assert.deepEqual(namedFacts([
        ["figure", (): boolean => nclose(framedDistance(FIGURE), VERTICAL)],
        [
          "rasterIrrelevant",
          (): boolean => nclose(framedDistance(FIGURE, 16 / 9), 3.4),
        ],
        ["zeroRadius", (): boolean => nclose(framedDistance(crowd(0)), VERTICAL)],
      ]), { figure: true, rasterIrrelevant: true, zeroRadius: true }, "one body is framed from its height alone, exactly as before");

    assert.deepEqual(namedFacts([
        [
          "furtherThanTheFigure",
          (): boolean => framedDistance(crowd(20)) > VERTICAL,
        ],
        [
          "oracle",
          (): boolean => nclose(framedDistance(crowd(20)), horizontal(20)),
        ],
        ["eighty", (): boolean => nclose(framedDistance(crowd(20)), 80)],
      ]), { furtherThanTheFigure: true, oracle: true, eighty: true }, "a crowd is framed from the width of the crowd");

    assert.deepEqual(namedFacts([
        [
          "grew",
          (): boolean => framedDistance(crowd(40)) > framedDistance(crowd(20)),
        ],
        [
          "oracle",
          (): boolean => nclose(framedDistance(crowd(40)), horizontal(40)),
        ],
        ["twiceAsFar", (): boolean => nclose(framedDistance(crowd(40)), 160)],
      ]), { grew: true, oracle: true, twiceAsFar: true }, "a crowd that grows is framed further back still");

    assert.deepEqual(namedFacts([
        [
          "wideRasterComesCloser",
          (): boolean =>
            framedDistance(crowd(20), 16 / 9) < framedDistance(crowd(20)),
        ],
        [
          "wideRasterOracle",
          (): boolean =>
            nclose(framedDistance(crowd(20), 16 / 9), horizontal(20, 16 / 9)),
        ],
        [
          "stillFurtherThanTheFigure",
          (): boolean => framedDistance(crowd(20), 16 / 9) > VERTICAL,
        ],
        [
          "noRasterIsSquare",
          (): boolean =>
            nclose(framedDistance(crowd(20), 0), framedDistance(crowd(20))),
        ],
      ]), {
        wideRasterComesCloser: true,
        wideRasterOracle: true,
        stillFurtherThanTheFigure: true,
        noRasterIsSquare: true,
      }, "the delivery raster is the horizontal half of the fit");
  });
});

describe("AutoMovieCoreCamera.compileCameraMove", (): void => {
  /**
   * The moving camera: a 90-degree lens 5 m in front of the subject, level with
   * its aim point.
   */
  const CAMERA: IAutoMovieCamera = {
    id: "cam",
    transform: {
      translation: { x: 0, y: 1.44, z: 5 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    fovY: 90,
    near: 0.1,
    far: 1000,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
  };

  /** A two-metre subject framed `medium`: distance 0.62 m, aim at y 1.44. */
  const SUBJECT: IAutoMovieFramedSubject = {
    base: { x: 0, y: 0, z: 0 },
    height: 2,
    at: null,
  };

  /** The framed distance of {@link SUBJECT} at `medium` under a 90-degree lens. */
  const D: number = 0.62;

  /** The aim point of {@link SUBJECT} at `medium`. */
  const AIM: IAutoMovieVector3 = { x: 0, y: 1.44, z: 0 };

  /** The delivery rate the moves are keyed at, 30 fps. */
  const RATE: IAutoMovieProductionFrameRate = { numerator: 30, denominator: 1 };

  /** A `frame` action of the camera on the origin with the given move and timing. */
  function frame(
    move: IAutoMovieCameraAction["move"],
    start: number,
    duration: number | "auto" = "auto",
    framing: IAutoMovieCameraAction["framing"] = "medium",
  ): IAutoMovieCameraAction {
    return {
      verb: "frame",
      actor: "cam",
      start,
      duration,
      framing,
      move,
      on: { kind: "point", point: { x: 0, y: 0, z: 0 } },
    };
  }

  /**
   * Framed distance and aim height of {@link SUBJECT} per framing under the
   * 90-degree lens: the framing's height fraction of the 2 m subject over the
   * unit half-angle tangent, and its aim fraction of the height.
   */
  const FRAMED: Record<
    IAutoMovieCameraAction["framing"],
    { distance: number; aimY: number }
  > = {
    wide: { distance: 4, aimY: 1 },
    full: { distance: 1.15, aimY: 1 },
    medium: { distance: 0.62, aimY: 1.44 },
    close: { distance: 0.28, aimY: 1.7 },
  };

  interface IPreparedCameraClip {
    tracks: IAutoMovieClip["tracks"];
    at: (t: number) => IAutoMovieVector3;
  }

  /** Distance from the camera to one framing's aim at one instant. */
  function reachOf(
    clip: IPreparedCameraClip,
    t: number,
    framing: IAutoMovieCameraAction["framing"],
  ): number {
    const p: IAutoMovieVector3 = clip.at(t);
    return Math.hypot(p.x, p.y - FRAMED[framing].aimY, p.z);
  }

  /** Quadratic ease in and out, written from its definition. */
  function easeInOut(p: number): number {
    return p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
  }

  /** Distance from the camera to the aim at one instant. */
  function reach(clip: IPreparedCameraClip, t: number): number {
    const p: IAutoMovieVector3 = clip.at(t);
    return Math.hypot(p.x - AIM.x, p.y - AIM.y, p.z - AIM.z);
  }

  /** Swing of the camera about world up from the +Z bearing, in radians. */
  function swing(clip: IPreparedCameraClip, t: number): number {
    const p: IAutoMovieVector3 = clip.at(t);
    return Math.atan2(p.x - AIM.x, p.z - AIM.z);
  }

  /** Compile one camera's entries over a four-second shot; a null rate is omitted. */
  function compile(
    entries: Array<{
      action: IAutoMovieCameraAction;
      subject?: IAutoMovieFramedSubject;
    }>,
    frameRate: IAutoMovieProductionFrameRate | null = RATE,
  ): IPreparedCameraClip {
    const clip = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: CAMERA,
      entries: entries.map(
        (entry: {
          action: IAutoMovieCameraAction;
          subject?: IAutoMovieFramedSubject;
        }) => ({ action: entry.action, subject: entry.subject ?? SUBJECT }),
      ),
      shotDuration: 4,
      ...(frameRate === null ? {} : { frameRate }),
    })!;
    const read = AutoMovieCoreBeat.prepareBakedTransformFromClipsAt(
      [clip],
      "cam",
    );
    return {
      tracks: clip.tracks,
      at: (t: number): IAutoMovieVector3 => {
        const transform = read(t);
        if (transform === null) throw new Error("the camera clip writes no pose");
        return transform.translation;
      },
    };
  }

  /**
   * Pins that eased camera moves keep the ease's own speed at every delivered
   * frame and that a move abutting the next entry ends at its own end pose.
   *
   * Scenarios:
   *
   * 1. `push-in`, `orbit` and `truck` over 0 to 2 s at 30 fps move between every
   *    pair of adjacent frames exactly as far as the closed-form eased path does,
   *    so no frame's speed changes by sampling alone.
   * 2. Without a stated frame rate the push-in is keyed at 24 fps and matches the
   *    eased path on that grid.
   * 3. `follow` of a subject accelerating as x = t² places the camera on the
   *    subject's position at every delivered frame.
   * 4. `push-in` at `"auto"` followed by `static` never moves away from the aim, and
   *    the hold keeps the push-in's end distance of 0.8 times the framed
   *    distance.
   * 5. `orbit` at `"auto"` followed by `static` swings monotonically and holds the
   *    full 45 degrees.
   * 6. `static` at `"auto"` followed by `push-in` holds the framed distance, then
   *    dollies in from it to the push-in's own end of 0.8 times it without
   *    backing off first.
   * 7. A push-in that ends at 1.5 s before a static at 2 s re-frames back out across
   *    the authored gap, so a reversal remains available when written.
   * 8. `static` wide followed by `push-in` close starts the dolly where the wide
   *    hold stands, never backs away from the close aim, and ends framed close at
   *    0.8 times the close distance.
   * 9. `static` wide followed by `static` close keeps the wide pose up to 1e-5 s
   *    before the boundary and shows the close framing from the boundary on, a
   *    step rather than a ramp over the wide hold.
   * 10. A chain of `"auto"` entries, static wide, push-in medium, orbit close and
   *     static full, reaches every entry's own framing: wide during the first,
   *     0.8 times medium, close and full at the ends of the others.
   */
  test("pins that eased camera moves keep the ease's own speed at every delivered frame and that a move abutting the next entry ends at its own end pose", (): void => {
    const frames: number[] = Array.from(
      { length: 61 },
      (_: unknown, k: number): number => k / 30,
    );

    // 1. Every adjacent-frame step equals the eased path's step.
    const travel: Array<[string, IPreparedCameraClip, (p: number) => number]> = [
      [
        "push-in",
        compile([{ action: frame("push-in", 0, 2) }]),
        (p: number): number => D * (1.25 - 0.45 * easeInOut(p)),
      ],
      [
        "orbit",
        compile([{ action: frame("orbit", 0, 2) }]),
        (p: number): number => (Math.PI / 4) * easeInOut(p),
      ],
      [
        "truck",
        compile([{ action: frame("truck", 0, 2) }]),
        (p: number): number => D * easeInOut(p),
      ],
    ];
    for (const [name, clip, path] of travel) {
      const measure: (t: number) => number =
        name === "push-in"
          ? (t: number): number => reach(clip, t)
          : name === "orbit"
            ? (t: number): number => swing(clip, t)
            : (t: number): number => -clip.at(t).x;
      const mismatched: number[] = [];
      for (let k: number = 1; k < frames.length; ++k) {
        const played: number = Math.abs(
          measure(frames[k]!) - measure(frames[k - 1]!),
        );
        const eased: number = Math.abs(path(k / 60) - path((k - 1) / 60));
        if (!nclose(played / eased, 1, 1e-6)) mismatched.push(k);
      }
      assert.deepEqual(mismatched, [], `${name} keeps the eased speed at every frame`);
    }

    // 2. The fallback rate is 24 fps.
    const fallback: IPreparedCameraClip = compile(
      [{ action: frame("push-in", 0, 2) }],
      null,
    );
    assert.equal(fallback.tracks[0]!.times.length, 49, "an unstated rate keys at 24 fps");
    assert.ok(fallback.tracks[0]!.times.every((t: number): boolean =>
        nclose(reach(fallback, t), D * (1.25 - 0.45 * easeInOut(t / 2)), 1e-9),
      ), "the 24 fps keys sit on the eased path");

    // 3. Follow tracks an accelerating subject at every frame.
    const followed: IPreparedCameraClip = compile([
      {
        action: frame("follow", 0, 2),
        subject: {
          ...SUBJECT,
          at: (t: number): IAutoMovieVector3 => ({ x: t * t, y: 0, z: 0 }),
        },
      },
    ]);
    assert.deepEqual(frames.filter((t: number): boolean => !nclose(followed.at(t).x, t * t)), [], "follow sits on the subject at every frame");

    // 4. Push-in, then hold.
    const pushHold: IPreparedCameraClip = compile([
      { action: frame("push-in", 0) },
      { action: frame("static", 2) },
    ]);
    const shot: number[] = Array.from(
      { length: 121 },
      (_: unknown, k: number): number => k / 30,
    );
    assert.deepEqual(shot.filter(
        (t: number, k: number): boolean =>
          k > 0 && reach(pushHold, t) > reach(pushHold, shot[k - 1]!) + 1e-12,
      ), [], "push-in then static never backs away from the aim");
    assert.ok(shot
        .filter((t: number): boolean => t >= 2)
        .every((t: number): boolean => nclose(reach(pushHold, t), D * 0.8)), "the hold keeps the push-in's end distance");

    // 5. Orbit, then hold.
    const orbitHold: IPreparedCameraClip = compile([
      { action: frame("orbit", 0) },
      { action: frame("static", 2) },
    ]);
    assert.deepEqual(shot.filter(
        (t: number, k: number): boolean =>
          k > 0 && swing(orbitHold, t) < swing(orbitHold, shot[k - 1]!) - 1e-12,
      ), [], "orbit then static swings one way");
    assert.ok(nclose(swing(orbitHold, 4), Math.PI / 4) && nclose(reach(orbitHold, 4), D), "the hold keeps the full swing at the framed distance");

    // 6. Hold, then push in from where the camera stands.
    const holdPush: IPreparedCameraClip = compile([
      { action: frame("static", 0) },
      { action: frame("push-in", 2) },
    ]);
    assert.deepEqual(shot.filter(
        (t: number, k: number): boolean =>
          k > 0 && reach(holdPush, t) > reach(holdPush, shot[k - 1]!) + 1e-12,
      ), [], "static then push-in never backs away from the aim");
    assert.ok(nclose(reach(holdPush, 1), D) &&
        nclose(reach(holdPush, 2), D) &&
        nclose(reach(holdPush, 4), D * 0.8), "the hold stays framed and the push-in ends at 0.8 of it");

    // 7. An authored gap still re-frames outward.
    const gap: IPreparedCameraClip = compile([
      { action: frame("push-in", 0, 1.5) },
      { action: frame("static", 2) },
    ]);
    assert.ok(nclose(reach(gap, 1.5), D * 0.8) &&
        nclose(reach(gap, 1.75), D * 0.9) &&
        nclose(reach(gap, 2), D), "a gap re-frames from the push-in's end to the static framing");

    // 8. A wide hold, then a push-in framed close.
    const widePush: IPreparedCameraClip = compile([
      { action: frame("static", 0, "auto", "wide") },
      { action: frame("push-in", 2, "auto", "close") },
    ]);
    const wideStand: IAutoMovieVector3 = widePush.at(1);
    assert.ok(nclose(reachOf(widePush, 1, "wide"), FRAMED.wide.distance) &&
        [2 - 1 / 30, 2].every((t: number): boolean => {
          const at = widePush.at(t);
          return nclose(
            Math.hypot(at.x - wideStand.x, at.y - wideStand.y, at.z - wideStand.z),
            0,
          );
        }), "the close push-in starts where the wide hold stands");
    assert.deepEqual(shot.filter(
        (t: number, k: number): boolean =>
          t > 2 &&
          reachOf(widePush, t, "close") >
            reachOf(widePush, shot[k - 1]!, "close") + 1e-12,
      ), [], "the close push-in never backs away from the close aim");
    assert.ok(nclose(reachOf(widePush, 4, "close"), FRAMED.close.distance * 0.8), "the close push-in ends framed close");

    // 9. A wide hold, then a close hold, steps at the boundary.
    const wideClose: IPreparedCameraClip = compile([
      { action: frame("static", 0, "auto", "wide") },
      { action: frame("static", 2, "auto", "close") },
    ]);
    assert.ok([0, 1, 2 - 1 / 30, 2 - 1e-5].every((t: number): boolean =>
        nclose(reachOf(wideClose, t, "wide"), FRAMED.wide.distance),
      ), "the wide pose holds up to the boundary");
    assert.ok([2, 2 + 1 / 30, 3, 4].every((t: number): boolean =>
        nclose(reachOf(wideClose, t, "close"), FRAMED.close.distance),
      ), "the close framing holds from the boundary on");

    // 10. A chain of auto entries reaches every framing.
    const chain: IPreparedCameraClip = compile([
      { action: frame("static", 0, "auto", "wide") },
      { action: frame("push-in", 1, "auto", "medium") },
      { action: frame("orbit", 2, "auto", "close") },
      { action: frame("static", 3, "auto", "full") },
    ]);
    assert.ok(nclose(reachOf(chain, 0.5, "wide"), FRAMED.wide.distance) &&
        nclose(reachOf(chain, 2, "medium"), FRAMED.medium.distance * 0.8) &&
        nclose(reachOf(chain, 3 - 1e-5, "close"), FRAMED.close.distance) &&
        nclose(reachOf(chain, 3, "full"), FRAMED.full.distance) &&
        nclose(reachOf(chain, 4, "full"), FRAMED.full.distance), "every entry of an auto chain reaches its own framing");
  });
});

describe("AutoMovieCoreCamera.compileCameraMove", (): void => {
  const SUBJECT: IAutoMovieFramedSubject = {
    base: { x: 0, y: 0, z: 0 },
    height: 2,
    at: null,
  };

  function camera(
    translation: IAutoMovieVector3 = { x: 0, y: 1.44, z: 5 },
    rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
  ): IAutoMovieCamera {
    return {
      id: "cam",
      transform: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
      fovY: 90,
      near: 0.1,
      far: 1000,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
    };
  }

  function frame(
    move: IAutoMovieCameraAction["move"],
    framing: IAutoMovieCameraAction["framing"],
    start: number = 0,
    duration: number | "auto" = "auto",
  ): IAutoMovieCameraAction {
    return {
      verb: "frame",
      actor: "cam",
      start,
      duration,
      framing,
      move,
      on: { kind: "point", point: { x: 0, y: 0, z: 0 } },
    };
  }

  /**
   * Pins the framing grammar's arithmetic with hand-computed oracles. With a 90°
   * vertical FOV, `tan(fovY/2) = 1`, so the framed distance is exactly half the
   * visible height: a subject of height 2 framed `medium` (0.62×) gives `d = 1.24
   * / 2 = 0.62`, aimed at 0.72 × height = y 1.44.
   *
   * Scenarios:
   *
   * 1. `static medium` → one key at the framed position `(0, 1.44, 0.62)` (the
   *    staged bearing is +Z), rotation identity (−Z already faces the aim),
   *    emitted as `translation` + `rotation` node tracks on the camera.
   * 2. `push-in medium` → an eased dolly keyed at every frame of the 24 fps default
   *    (49 keys) from `0.62×1.25 = 0.775` to `0.62×0.8 = 0.496` along the
   *    bearing, easeInOut so it starts slow (the quarter-mark key sits at 0.7401,
   *    short of a linear 0.705), spanning start → shot end.
   * 3. `whip` from a 90°-yawed staged orientation → two keys 0.2 s apart, both at
   *    the STAGED position (a whip pans in place), rotating from the staged
   *    quaternion to the aim.
   */
  test("pins the framing grammar's arithmetic with hand-computed oracles", (): void => {
    const still: ReturnType<typeof AutoMovieCoreCamera.compileCameraMove> =
      AutoMovieCoreCamera.compileCameraMove({
        clipId: "clip",
        camera: camera(),
        entries: [{ action: frame("static", "medium"), subject: SUBJECT }],
        shotDuration: 2,
      });
    assert.ok(still !== null, "static compiles");
    if (still === null) return;
    assert.deepEqual(still.tracks.map((t: IAutoMovieTrack): string =>
        t.channel.kind === "node" ? t.channel.path : "",
      ), ["translation", "rotation"], "track channels");
    assert.deepEqual({
        length: still.tracks[0]!.times.length,
        atZero: nclose(still.tracks[0]!.times[0]!, 0),
      }, { length: 1, atZero: true }, "one key");
    assert.ok(vclose(
        {
          x: still.tracks[0]!.values[0]!,
          y: still.tracks[0]!.values[1]!,
          z: still.tracks[0]!.values[2]!,
        },
        { x: 0, y: 1.44, z: 0.62 },
      ), "framed position");
    assert.ok(nclose(still.tracks[1]!.values[3]!, 1) &&
        qclose(
          {
            x: still.tracks[1]!.values[0]!,
            y: still.tracks[1]!.values[1]!,
            z: still.tracks[1]!.values[2]!,
            w: still.tracks[1]!.values[3]!,
          },
          { x: 0, y: 0, z: 0, w: 1 },
        ), "aim already down −Z (identity rotation)");

    const dolly: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: camera(),
      entries: [{ action: frame("push-in", "medium"), subject: SUBJECT }],
      shotDuration: 2,
    })!;
    assert.equal(dolly.tracks[0]!.times.length, 49, "push-in keys every 24 fps frame");
    assert.deepEqual(namedFacts([
        [
          "startsAtShotOpen",
          (): boolean => nclose(dolly.tracks[0]!.times[0]!, 0),
        ],
        [
          "endsAtShotClose",
          (): boolean => nclose(dolly.tracks[0]!.times[48]!, 2),
        ],
      ]), { startsAtShotOpen: true, endsAtShotClose: true }, "push-in spans the shot (0 → 2 s)");
    assert.ok(nclose(dolly.tracks[0]!.values[2]!, 0.775), "dolly from 1.25×d");
    assert.ok(nclose(dolly.tracks[0]!.values[146]!, 0.496), "dolly to 0.8×d (the last key)");
    // Eased, not ramped: at the quarter mark easeInOut(0.25) = 0.125, so the dolly
    // has crept only 12.5% of the way (d = 0.62 × 1.19375 = 0.7401), well short of
    // a linear quarter (0.705): the camera starts slow.
    assert.ok(nclose(dolly.tracks[0]!.times[12]!, 0.5) &&
        nclose(dolly.tracks[0]!.values[38]!, 0.7401, 1e-3), "the dolly eases in (slow at the start)");

    const yawed: IAutoMovieCamera = camera(undefined, {
      x: 0,
      y: Math.SQRT1_2,
      z: 0,
      w: Math.SQRT1_2,
    });
    const whip: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: yawed,
      entries: [{ action: frame("whip", "medium"), subject: SUBJECT }],
      shotDuration: 2,
    })!;
    assert.deepEqual({
        length: whip.tracks[0]!.times.length,
        start: nclose(whip.tracks[0]!.times[0]!, 0),
        end: nclose(whip.tracks[0]!.times[1]!, 0.2),
      }, { length: 2, start: true, end: true }, "whip snaps in 0.2 s");
    assert.ok(vclose(
        {
          x: whip.tracks[0]!.values[0]!,
          y: whip.tracks[0]!.values[1]!,
          z: whip.tracks[0]!.values[2]!,
        },
        yawed.transform.translation,
      ), "whip starts at the staged position");
    assert.ok(vclose(
        {
          x: whip.tracks[0]!.values[3]!,
          y: whip.tracks[0]!.values[4]!,
          z: whip.tracks[0]!.values[5]!,
        },
        yawed.transform.translation,
      ), "whip holds the staged position");
    assert.ok(nclose(Math.abs(whip.tracks[1]!.values[1]!), Math.SQRT1_2) &&
        qclose(
          {
            x: whip.tracks[1]!.values[0]!,
            y: whip.tracks[1]!.values[1]!,
            z: whip.tracks[1]!.values[2]!,
            w: whip.tracks[1]!.values[3]!,
          },
          yawed.transform.rotation,
        ), "whip starts on the staged orientation");
    const landing: IAutoMovieQuaternion = {
      x: whip.tracks[1]!.values[4]!,
      y: whip.tracks[1]!.values[5]!,
      z: whip.tracks[1]!.values[6]!,
      w: whip.tracks[1]!.values[7]!,
    };
    assert.ok(vclose(
        AutoMovieCoreQuaternion.rotateVector(landing, { x: 0, y: 0, z: -1 }),
        {
          x: 0,
          y: 0,
          z: -1,
        },
      ), "whip lands with −Z on the aim");
  });
});

describe("AutoMovieCoreCamera.compileCameraMove", (): void => {
  const CAMERA: IAutoMovieCamera = {
    id: "cam",
    transform: {
      translation: { x: 0, y: 1, z: 4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    fovY: 90,
    near: 0.1,
    far: 1000,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
  };

  function frame(
    move: IAutoMovieCameraAction["move"],
    start: number = 0,
    duration: number | "auto" = "auto",
  ): IAutoMovieCameraAction {
    return {
      verb: "frame",
      actor: "cam",
      start,
      duration,
      framing: "full",
      move,
      on: { kind: "point", point: { x: 0, y: 0, z: 0 } },
    };
  }

  /**
   * Pins the moving paths and the builder's edge branches. Subject height 2 at
   * the origin, `full` framing (1.15×, aim at half height y = 1), 90° FOV →
   * framed distance `d = 1.15`.
   *
   * Scenarios:
   *
   * 1. `orbit` over two seconds → 49 keys, one per frame of the 24 fps default,
   *    sweeping 45°, every position at distance `d` from the aim, the last
   *    bearing swung off the initial +Z, and the swept angle **eased** in and out
   *    (the mid-arc segments turn faster than the end ones).
   * 2. `follow` with an animated base marching down +X → 25 keys over one second,
   *    one per 24 fps frame, whose X tracks the subject.
   * 3. `follow` with a static subject (`at: null`) degenerates to one static key.
   * 4. Two moves abutting on the same instant → the later framing replaces the
   *    earlier key instead of minting a zero-width span.
   * 5. A camera staged exactly on the aim point falls back to the +Z bearing.
   * 6. No entries → no clip (`null`).
   * 7. Truck movement ends screen-left at fixed depth, keeps an animated subject's
   *    endpoint shift, and has a defined lateral fallback for a vertical staged
   *    bearing.
   */
  test("pins the moving paths and the builder's edge branches", (): void => {
    const subject: IAutoMovieFramedSubject = {
      base: { x: 0, y: 0, z: 0 },
      height: 2,
      at: null,
    };
    const orbit: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: CAMERA,
      entries: [{ action: frame("orbit"), subject }],
      shotDuration: 2,
    })!;
    assert.equal(orbit.tracks[0]!.times.length, 49, "orbit keys");
    const aim: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    for (let k: number = 0; k < 49; ++k) {
      const pos: IAutoMovieVector3 = {
        x: orbit.tracks[0]!.values[k * 3]!,
        y: orbit.tracks[0]!.values[k * 3 + 1]!,
        z: orbit.tracks[0]!.values[k * 3 + 2]!,
      };
      assert.ok(nclose(
          Math.hypot(pos.x - aim.x, pos.y - aim.y, pos.z - aim.z),
          1.15,
          1e-6,
        ), `orbit key ${k} keeps the framed distance`);
    }
    assert.ok(Math.abs(orbit.tracks[0]!.values[144]!) > 0.5, "orbit swings off the initial bearing");

    // the swept angle eases in/out: consecutive keys turn slowly at the ends and
    // faster through the mid-arc (a reveal orbit, not a constant-rate turntable).
    function ang(k: number): number {
      return Math.atan2(
        orbit.tracks[0]!.values[k * 3]! - aim.x,
        orbit.tracks[0]!.values[k * 3 + 2]! - aim.z,
      );
    }
    function step(a: number, b: number): number {
      return Math.abs(ang(b) - ang(a));
    }
    assert.ok(nclose(step(0, 48), Math.PI / 4), "orbit sweeps forty-five degrees");
    assert.deepEqual(namedFacts([
        ["fasterThanOpening", (): boolean => step(24, 25) > step(0, 1) + 1e-6],
        ["fasterThanClosing", (): boolean => step(24, 25) > step(47, 48) + 1e-6],
      ]), { fasterThanOpening: true, fasterThanClosing: true }, "orbit eases: the mid-arc turns faster than either end");

    const marching: IAutoMovieFramedSubject = {
      base: { x: 0, y: 0, z: 0 },
      height: 2,
      at: (t: number): IAutoMovieVector3 => ({ x: t, y: 0, z: 0 }),
    };
    const follow: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: CAMERA,
      entries: [{ action: frame("follow", 0, 1), subject: marching }],
      shotDuration: 2,
    })!;
    assert.equal(follow.tracks[0]!.times.length, 25, "follow keys");
    for (let k: number = 0; k < 25; ++k)
      assert.ok(nclose(follow.tracks[0]!.times[k]!, k / 24) &&
          nclose(follow.tracks[0]!.values[k * 3]!, k / 24), `follow key ${k} tracks the subject position at its frame`);
    assert.ok(nclose(follow.tracks[0]!.values[0]!, 0), "follow starts on the subject");
    assert.ok(nclose(follow.tracks[0]!.values[72]!, 1), "follow ends on the subject");

    const held: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: CAMERA,
      entries: [{ action: frame("follow"), subject }],
      shotDuration: 2,
    })!;
    assert.deepEqual({
        length: held.tracks[0]!.times.length,
        atZero: nclose(held.tracks[0]!.times[0]!, 0),
      }, { length: 1, atZero: true }, "static-subject follow holds");

    const truck: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: CAMERA,
      entries: [{ action: frame("truck", 0, 2), subject }],
      shotDuration: 2,
    })!;
    assert.equal(truck.tracks[0]!.times.length, 49, "truck keys every 24 fps frame");
    assert.deepEqual(namedFacts([
        [
          "ncloseTruckTracks",
          (): boolean => nclose(truck.tracks[0]!.values[144]!, -1.15),
        ],
        [
          "ncloseTruckTracks2",
          (): boolean => nclose(truck.tracks[0]!.values[145]!, 1),
        ],
        [
          "ncloseTruckTracks3",
          (): boolean => nclose(truck.tracks[0]!.values[146]!, 1.15),
        ],
      ]), {
        ncloseTruckTracks: true,
        ncloseTruckTracks2: true,
        ncloseTruckTracks3: true,
      }, "truck finishes screen-left while holding staged depth");
    const movingTruck: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: CAMERA,
      entries: [{ action: frame("truck", 0, 1), subject: marching }],
      shotDuration: 2,
    })!;
    assert.ok(nclose(movingTruck.tracks[0]!.values[72]!, -0.15), "truck keeps tracking an animated subject");
    const verticalTruck: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: {
        ...CAMERA,
        transform: {
          ...CAMERA.transform,
          translation: { x: 0, y: 3, z: 0 },
        },
      },
      entries: [{ action: frame("truck", 0, 2), subject }],
      shotDuration: 2,
    })!;
    assert.deepEqual(namedFacts([
        [
          "ncloseVerticalTruckTracks",
          (): boolean => nclose(verticalTruck.tracks[0]!.values[144]!, -1.15),
        ],
        [
          "ncloseVerticalTruckTracks2",
          (): boolean => nclose(verticalTruck.tracks[0]!.values[145]!, 2.15),
        ],
        [
          "ncloseVerticalTruckTracks3",
          (): boolean => nclose(verticalTruck.tracks[0]!.values[146]!, 0),
        ],
      ]), {
        ncloseVerticalTruckTracks: true,
        ncloseVerticalTruckTracks2: true,
        ncloseVerticalTruckTracks3: true,
      }, "a vertical staged bearing uses the total screen-left fallback");

    const abutted: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: CAMERA,
      entries: [
        { action: frame("static", 0, "auto"), subject },
        {
          action: frame("static", 0, "auto"),
          subject: { ...subject, height: 1 },
        },
      ],
      shotDuration: 2,
    })!;
    assert.deepEqual({
        length: abutted.tracks[0]!.times.length,
        atZero: nclose(abutted.tracks[0]!.times[0]!, 0),
      }, { length: 1, atZero: true }, "same-instant keys collapse to the later framing");
    assert.ok(abutted.tracks[0]!.values[1]! < 0.8, "the later (height 1) framing won");

    const onAim: NonNullable<
      ReturnType<typeof AutoMovieCoreCamera.compileCameraMove>
    > = AutoMovieCoreCamera.compileCameraMove({
      clipId: "clip",
      camera: {
        ...CAMERA,
        transform: { ...CAMERA.transform, translation: { x: 0, y: 1, z: 0 } },
      },
      entries: [{ action: frame("static"), subject }],
      shotDuration: 2,
    })!;
    assert.ok(vclose(
        {
          x: onAim.tracks[0]!.values[0]!,
          y: onAim.tracks[0]!.values[1]!,
          z: onAim.tracks[0]!.values[2]!,
        },
        { x: 0, y: 1, z: 1.15 },
      ), "degenerate bearing falls back to +Z");

    assert.equal(AutoMovieCoreCamera.compileCameraMove({
        clipId: "clip",
        camera: CAMERA,
        entries: [],
        shotDuration: 2,
      }), null, "no entries, no clip");
  });
});

describe("AutoMovieCoreCamera.prepareResolveCameraAt", (): void => {
  function move(
    interpolation: IAutoMovieTrack["interpolation"],
    loop: IAutoMovieClip["loop"],
    rotationTimes: number[] = [0.25, 1, 2],
  ): IAutoMovieClip {
    function values(keys: number[][]): number[] {
      if (interpolation !== "cubicspline") return keys.flat();
      return keys.flatMap((key: number[]): number[] => {
        const zero: number[] = key.map((): number => 0);
        return [...zero, ...key, ...zero];
      });
    }
    return {
      id: "move", name: null, duration: 2, loop,
      tracks: [
        {
          channel: { kind: "node", node: "cam", path: "rotation" },
          interpolation,
          times: rotationTimes,
          values: values([[0, 0, 0, 1], [0, 0, 0.6, 0.8], [0, 0, 1, 0]]),
        },
        {
          channel: { kind: "node", node: "other", path: "translation" },
          interpolation: "linear",
          times: [0, 0.5, 2],
          values: [0, 0, 0, 1, 1, 1, 2, 2, 2],
        },
        {
          channel: { kind: "node", node: "cam", path: "translation" },
          interpolation,
          times: [0.25, 1, 2],
          values: values([[1, 0, -1], [2, -3, 0], [0, 1, 4]]),
        },
      ],
    };
  }

  test("searches only the distinct selected clocks and reads each camera value once", (): void => {
    const base: IAutoMovieCamera["transform"] = camera().transform;
    for (const shared of [true, false]) {
      const clip: IPreparedTracks = prepareTracks(
        move("linear", "repeat", shared ? [0.25, 1, 2] : [0, 1.5, 2]),
      );
      const reads: number[] = [0, 0, 0];
      const searches: number[] = [0, 0, 0];
      const counted: IPreparedTracks = {
        ...clip,
        tracks: clip.tracks.map((track: IPreparedTrack, i: number): IPreparedTrack => ({
          ...track,
          read(time: number, segment: number): number[] {
            ++reads[i]!;
            return track.read(time, segment);
          },
        })),
        clocks: clip.clocks.map(
          (clock: (time: number) => number, i: number): ((time: number) => number) =>
            (time: number): number => {
              ++searches[i]!;
              return clock(time);
            },
        ),
      };
      const read: ReturnType<typeof bindCameraTracks> = bindCameraTracks(base, counted, "cam");
      const other: ReturnType<typeof bindCameraTracks> = bindCameraTracks(base, counted, "missing");
      for (const t of [1, 0.75, -1, 2, 0, 1, 0.75]) {
        reads.fill(0);
        searches.fill(0);
        read(t);
        other(t);
        assert.deepEqual(reads, [1, 0, 1]);
        assert.deepEqual(searches, [1, 0, shared ? 0 : 1]);
      }
    }
  });

  test("matches full playback on pre-key holds, exact keys and loop seams", (): void => {
    const live: IAutoMovieCamera = camera();
    for (const mode of ["step", "linear", "cubicspline"] as const)
      for (const loop of ["none", "repeat", "mirror"] as const) {
        const clip: IAutoMovieClip = move(mode, loop, [0.25, 1.5, 2]);
        const read: ReturnType<typeof prepareResolveCameraAt> =
          AutoMovieCoreCamera.prepareResolveCameraAt(live.transform, clip, live.id);
        const full: ReturnType<typeof AutoMovieCoreSequence.prepareSampleClip> =
          AutoMovieCoreSequence.prepareSampleClip(clip);
        for (const t of [1.5, -0.25, 0, 2, 1, 0.25, -2, 1.25, 4, 0.1, 1.5]) {
          const sample: IAutoMovieSampledChannel[] = full.sample(t);
          const actual: IAutoMovieResolvedCamera = read(t);
          const p: number[] = sample[2]!.value;
          const q: number[] = sample[0]!.value;
          // The same interpolants must preserve even the authored quaternion sign.
          for (const [i, axis] of (["x", "y", "z", "w"] as const).entries()) {
            assert.ok(nclose(actual.rotation[axis], q[i]!, 0));
            if (axis !== "w") assert.ok(nclose(actual.position[axis], p[i]!, 0));
          }
          p[0] = 99;
          assert.notEqual(full.sample(t)[2]!.value[0], 99);
        }
      }
  });

  /**
   * Preparation owns copies of the authored clip. Samples in any order read no
   * clip or track field again, so a later edit to the authored keys leaves the
   * reader unchanged until the clip is prepared again.
   */
  test("reads the authored clip only while preparing and samples from its own copies", (): void => {
    let reads: number = 0;
    function watched<T extends object>(value: T): T {
      const out: T = {} as T;
      for (const [key, field] of Object.entries(value))
        Object.defineProperty(out, key, {
          enumerable: true,
          get: (): unknown => {
            ++reads;
            return field;
          },
        });
      return out;
    }
    const live: IAutoMovieCamera = camera();
    const times: number[] = [1.5, -0.25, 0, 2, 1, 0.25, -2, 1.25, 4, 0.1, 1.5];
    for (const mode of ["step", "linear", "cubicspline"] as const)
      for (const loop of ["none", "repeat", "mirror"] as const) {
        const authored: IAutoMovieClip = move(mode, loop, [0.25, 1.5, 2]);
        reads = 0;
        const read: ReturnType<typeof prepareResolveCameraAt> =
          AutoMovieCoreCamera.prepareResolveCameraAt(
            live.transform,
            watched({ ...authored, tracks: authored.tracks.map(watched) }),
            live.id,
          );
        assert.ok(reads > 0, "preparation reads the clip");
        reads = 0;
        const full: ReturnType<typeof AutoMovieCoreSequence.prepareSampleClip> =
          AutoMovieCoreSequence.prepareSampleClip(move(mode, loop, [0.25, 1.5, 2]));
        const before: IAutoMovieResolvedCamera[] = times.map(read);
        assert.equal(reads, 0, `${mode} ${loop} samples reread the clip`);
        for (const [i, t] of times.entries()) {
          const sample: IAutoMovieSampledChannel[] = full.sample(t);
          assert.ok(vclose(before[i]!.position, {
            x: sample[2]!.value[0]!,
            y: sample[2]!.value[1]!,
            z: sample[2]!.value[2]!,
          }, 0), `${mode} ${loop} position at ${t}`);
        }
        for (const track of authored.tracks) {
          track.values.fill(99);
          track.times.reverse();
        }
        assert.deepEqual(times.map(read), before, `${mode} ${loop} keeps its copies`);
        assert.equal(reads, 0);
        for (const track of authored.tracks) track.times.reverse();
        // Every edited key holds 99, so a linear or step reader holds 99 too.
        const edited: IAutoMovieResolvedCamera =
          AutoMovieCoreCamera.prepareResolveCameraAt(live.transform, authored, live.id)(1);
        assert.notDeepEqual(edited.position, before[4]!.position);
        if (mode !== "cubicspline")
          assert.ok(vclose(edited.position, { x: 99, y: 99, z: 99 }, 0));
      }
  });

  test("borrows missing components and still normalizes a non-null clip with no matches", (): void => {
    const base: IAutoMovieCamera["transform"] = camera().transform;
    const clip: IAutoMovieClip = move("linear", "none");
    clip.tracks = [
      { ...clip.tracks[2]!, times: [0, 2], values: [0, 0, 0, 2, 0, 0] },
      { ...clip.tracks[0]!, times: [1], values: [0, 0, 1, 0] },
    ];
    for (const tracks of [clip.tracks, clip.tracks.slice(0, 1), clip.tracks.slice(1)]) {
      const result: IAutoMovieResolvedCamera =
        AutoMovieCoreCamera.prepareResolveCameraAt(base, { ...clip, tracks }, "cam")(1);
      if (tracks.includes(clip.tracks[0]!)) assert.equal(result.position.x, 1);
      else assert.equal(result.position, base.translation);
      if (tracks.includes(clip.tracks[1]!)) assert.equal(result.rotation.z, 1);
      else assert.equal(result.rotation, base.rotation);
    }
    const absent: IAutoMovieResolvedCamera =
      AutoMovieCoreCamera.prepareResolveCameraAt(base, null, "cam")(NaN);
    assert.equal(absent.position, base.translation);
    assert.equal(absent.rotation, base.rotation);
    const refused: Error = new Error("invalid sample time");
    const read: ReturnType<typeof bindCameraTracks> = bindCameraTracks(base, {
      ...prepareTracks(clip),
      normalize(): never { throw refused; },
    }, "missing");
    assert.throws((): IAutoMovieResolvedCamera => read(-1), (error: unknown): boolean => error === refused);
  });

  test("reports admission faults on unrelated tracks at their original clip paths", (): void => {
    const clip: IAutoMovieClip = move("linear", "none");
    const other: IAutoMovieTrack = clip.tracks[1]!;
    const cases: [IAutoMovieTrack, string][] = [
      [other, "channel"],
      [{ ...other, times: [0, 0, 2] }, "times[1]"],
      [{ ...other, values: [0] }, "values"],
    ];
    for (const [track, field] of cases) {
      const duplicate: boolean = field === "channel";
      const tracks: IAutoMovieTrack[] = duplicate ? [...clip.tracks, track] : [clip.tracks[0]!, track];
      assert.throws(
        (): ReturnType<typeof prepareResolveCameraAt> =>
          prepareResolveCameraAt(camera().transform, { ...clip, tracks }, "cam", "$shot.move"),
        (error: unknown): boolean =>
          error instanceof ClipPlaybackInputError &&
          error.path === `$shot.move.tracks[${duplicate ? 3 : 1}].${field}`,
      );
    }
  });

  /**
   * A malformed selected track is refused at its own clip path, as an
   * unrelated one is. The rotation is track 0 and the translation track 2.
   */
  test("reports admission faults on the selected camera tracks at their clip paths", (): void => {
    const clip: IAutoMovieClip = move("linear", "none");
    for (const index of [0, 2]) {
      const track: IAutoMovieTrack = clip.tracks[index]!;
      const cases: [IAutoMovieTrack, string][] = [
        [{ ...track, times: [0.25, 0.25, 2] }, "times[1]"],
        [{ ...track, values: [0] }, "values"],
      ];
      for (const [broken, field] of cases) {
        const tracks: IAutoMovieTrack[] = clip.tracks.map(
          (other: IAutoMovieTrack, i: number): IAutoMovieTrack => (i === index ? broken : other),
        );
        assert.throws(
          (): ReturnType<typeof prepareResolveCameraAt> =>
            prepareResolveCameraAt(camera().transform, { ...clip, tracks }, "cam", "$shot.move"),
          (error: unknown): boolean =>
            error instanceof ClipPlaybackInputError &&
            error.path === `$shot.move.tracks[${index}].${field}`,
          `track ${index} ${field}`,
        );
      }
    }
  });

  /**
   * At a time that is not a finite second, the camera answers as the full
   * clip sampler does: the same refusal, or the same values, NaN included.
   */
  test("answers invalid times as full playback does", (): void => {
    const live: IAutoMovieCamera = camera();
    function attempt<T>(read: () => T): { value: T } | { error: string } {
      try {
        return { value: read() };
      } catch (error: unknown) {
        return { error: error instanceof Error ? error.message : String(error) };
      }
    }
    for (const loop of ["none", "repeat", "mirror"] as const) {
      const clip: IAutoMovieClip = move("linear", loop);
      const read: ReturnType<typeof prepareResolveCameraAt> =
        AutoMovieCoreCamera.prepareResolveCameraAt(live.transform, clip, live.id);
      const full: ReturnType<typeof AutoMovieCoreSequence.prepareSampleClip> =
        AutoMovieCoreSequence.prepareSampleClip(clip);
      for (const t of [NaN, Infinity, -Infinity]) {
        const expected = attempt((): IAutoMovieSampledChannel[] => full.sample(t));
        const actual = attempt((): IAutoMovieResolvedCamera => read(t));
        if ("error" in expected) {
          assert.deepEqual(actual, expected, `${loop} at ${t}: the same refusal`);
          continue;
        }
        assert.ok("value" in actual, `${loop} at ${t}: ${"error" in actual ? actual.error : ""}`);
        const q: number[] = expected.value[0]!.value;
        const p: number[] = expected.value[2]!.value;
        for (const [i, axis] of (["x", "y", "z", "w"] as const).entries()) {
          assert.ok(Object.is(actual.value.rotation[axis], q[i]), `${loop} at ${t}: rotation.${axis}`);
          if (axis !== "w")
            assert.ok(Object.is(actual.value.position[axis], p[i]), `${loop} at ${t}: position.${axis}`);
        }
      }
    }
  });

  const HEIGHT: number = 1.7;

  const ASPECT: number = 16 / 9;

  function camera(): IAutoMovieCamera {
    return {
      id: "cam",
      transform: {
        translation: { x: 0, y: 1, z: 6 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      fovY: 40,
      near: 0.1,
      far: 200,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
    };
  }

  function frame(
    framing: IAutoMovieCameraAction["framing"],
  ): IAutoMovieCameraAction {
    return {
      verb: "frame",
      actor: "cam",
      start: 0,
      duration: "auto",
      framing,
      move: "static",
      on: { kind: "node", node: "hero" },
    };
  }

  /** Solve the camera at shot second 2 for a subject standing at the origin. */
  function solved(
    live: IAutoMovieCamera,
    framing: IAutoMovieCameraAction["framing"],
  ): IAutoMovieResolvedCamera {
    const clip: ReturnType<typeof AutoMovieCoreCamera.compileCameraMove> =
      AutoMovieCoreCamera.compileCameraMove({
        clipId: "clip",
        camera: live,
        entries: [
          {
            action: frame(framing),
            subject: { base: ORIGIN, height: HEIGHT, at: null },
          },
        ],
        shotDuration: 4,
      });
    const read = AutoMovieCoreCamera.prepareResolveCameraAt(
      live.transform,
      clip,
      live.id,
    );
    return read(2);
  }

  const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /**
   * A required subject reads when the camera's frame contains part of the
   * subject, not when it contains the subject's ground point.
   *
   * The intended shot sizes provide the semantic oracle: wide and full include
   * the ground point, while medium and close can include the body without its
   * ground point. The staged camera has a slightly tilted bearing; no exact
   * world-height band is inferred from a perpendicular pinhole approximation.
   *
   * Scenarios:
   *
   * 1. All four framings read a correctly staged subject, including the cropped
   *    medium and close shot sizes.
   * 2. The negative twin: with the camera still framed on the origin, a subject
   *    displaced 1,000 m sideways reads at no framing, so widening the test did
   *    not make readability unconditional.
   * 3. The ground point alone still fails `medium` and `close` and still passes
   *    `wide` and `full`, which is exactly the asymmetry that made the point test
   *    wrong. This case tests point projection, not a separate zero-height
   *    solve.
   * 4. A subject behind the camera fails on the near plane, and one past `far` fails
   *    on the far plane, at a framing that otherwise reads.
   * 5. Horizontal segments at body height and far above the frame distinguish
   *    intersection from unconditional acceptance.
   */
  test("a required subject reads when the camera's frame contains part of the subject, not when it contains the subject's ground point", (): void => {
    const framings: readonly ["wide", "full", "medium", "close"] = [
      "wide",
      "full",
      "medium",
      "close",
    ];
    const live: IAutoMovieCamera = camera();
    const { near, far, fovY } = live;
    const halfY: number = Math.tan((fovY * Math.PI) / 360);
    const framed: [string, IAutoMovieResolvedCamera][] = framings.map(
      (framing) => [framing, solved(live, framing)],
    );

    function intersects(
      resolved: IAutoMovieResolvedCamera,
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
    ): boolean {
      return AutoMovieCoreProjection.intersectsPerspectiveFrustumSegment({
        camera: resolved,
        from,
        to,
        near,
        far,
        halfY,
        aspect: ASPECT,
      });
    }

    assert.deepEqual(namedFacts(
        framed.map(([name, resolved]) => [
          name,
          () => intersects(resolved, ORIGIN, { x: 0, y: HEIGHT, z: 0 }),
        ]),
      ), { wide: true, full: true, medium: true, close: true }, "every shot size reads a correctly staged subject");
    assert.deepEqual(
      Object.fromEntries(
        framed.map(([name, resolved]) => [
          name,
          intersects(
            resolved,
            { x: 1_000, y: 0, z: 0 },
            { x: 1_000, y: HEIGHT, z: 0 },
          ),
        ]),
      ),
      { wide: false, full: false, medium: false, close: false },
      "a displaced subject reads at no shot size",
    );

    function groundOnly(resolved: IAutoMovieResolvedCamera): boolean {
      const projection: ReturnType<typeof AutoMovieCoreProjection.projectToNdc> =
        AutoMovieCoreProjection.projectToNdc(resolved, ORIGIN, halfY, ASPECT);
      return (
        projection.depth >= near &&
        projection.depth <= far &&
        Math.abs(projection.ndcX) <= 1 &&
        Math.abs(projection.ndcY) <= 1
      );
    }
    assert.deepEqual(
      Object.fromEntries(
        framed.map(([name, resolved]) => [name, groundOnly(resolved)]),
      ),
      { wide: true, full: true, medium: false, close: false },
      "the ground point alone is what the cropped shot sizes exclude",
    );

    const wide: IAutoMovieResolvedCamera = framed[0]![1];
    const behind: number = wide.position.z + 1;
    assert.deepEqual(
      {
        behindTheLens: intersects(
          wide,
          { x: 0, y: 0, z: behind },
          { x: 0, y: HEIGHT, z: behind },
        ),
        beyondFar: intersects(
          wide,
          { x: 0, y: 0, z: -1_000 },
          { x: 0, y: HEIGHT, z: -1_000 },
        ),
      },
      { behindTheLens: false, beyondFar: false },
      "depth bounds still refuse a subject the frame cannot show",
    );

    // Fixed horizontal segments distinguish body-height intersection from a
    // segment far above the frame without assuming a particular clipping branch.
    assert.deepEqual(namedFacts([
        [
          "insideTheFrame",
          (): boolean =>
            intersects(
              wide,
              { x: -0.2, y: 0.85, z: 0 },
              { x: 0.2, y: 0.85, z: 0 },
            ),
        ],
        [
          "outsideTheFrame",
          (): boolean =>
            intersects(
              wide,
              { x: -0.2, y: 1_000, z: 0 },
              { x: 0.2, y: 1_000, z: 0 },
            ),
        ],
      ]), { insideTheFrame: true, outsideTheFrame: false }, "a horizontal segment is decided by its own position");
  });
});
