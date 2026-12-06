import {
  AutoMovieEngineCamera,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import {
  IAutoMovieCamera,
  IAutoMovieCameraAction,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
  type IAutoMovieFramedSubject,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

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

const SUBJECT: IAutoMovieFramedSubject = {
  base: { x: 0, y: 0, z: 0 },
  height: 2,
  at: null,
};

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
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify a static framed camera, eased dolly and staged in-place pan, with known tracks, endpoints and times.
 * @evidence contracts/development/testing.md#behavioral-verification The test compiles static, push-in and whip requests and evaluates their actual node track keys, sampled positions and forward direction.
 * @evidence contracts/development/testing.md#independent-expectations For a 90-degree field of view the medium span 1.24 metres requires distance 0.62 and aim height 1.44. Applying the authored dolly multipliers gives 0.775 and 0.496 metres and the closed-form easing fixes the quarter key. A whip's authored pan changes orientation at the same position.
 */
export function test_engine_film_camera_move_grammar(): void {
  const still: ReturnType<typeof AutoMovieEngineCamera.compileCameraMove> =
    AutoMovieEngineCamera.compileCameraMove({
      clipId: "clip",
      camera: camera(),
      entries: [{ action: frame("static", "medium"), subject: SUBJECT }],
      shotDuration: 2,
    });
  TestValidator.predicate("static compiles", still !== null);
  if (still === null) return;
  TestValidator.equals(
    "track channels",
    still.tracks.map((t: IAutoMovieTrack): string =>
      t.channel.kind === "node" ? t.channel.path : "",
    ),
    ["translation", "rotation"],
  );
  TestValidator.equals(
    "one key",
    {
      length: still.tracks[0]!.times.length,
      atZero: nclose(still.tracks[0]!.times[0]!, 0),
    },
    { length: 1, atZero: true },
  );
  TestValidator.predicate(
    "framed position",
    vclose(
      {
        x: still.tracks[0]!.values[0]!,
        y: still.tracks[0]!.values[1]!,
        z: still.tracks[0]!.values[2]!,
      },
      { x: 0, y: 1.44, z: 0.62 },
    ),
  );
  TestValidator.predicate(
    "aim already down −Z (identity rotation)",
    nclose(still.tracks[1]!.values[3]!, 1) &&
      qclose(
        {
          x: still.tracks[1]!.values[0]!,
          y: still.tracks[1]!.values[1]!,
          z: still.tracks[1]!.values[2]!,
          w: still.tracks[1]!.values[3]!,
        },
        { x: 0, y: 0, z: 0, w: 1 },
      ),
  );

  const dolly: NonNullable<
    ReturnType<typeof AutoMovieEngineCamera.compileCameraMove>
  > = AutoMovieEngineCamera.compileCameraMove({
    clipId: "clip",
    camera: camera(),
    entries: [{ action: frame("push-in", "medium"), subject: SUBJECT }],
    shotDuration: 2,
  })!;
  TestValidator.equals(
    "push-in keys every 24 fps frame",
    dolly.tracks[0]!.times.length,
    49,
  );
  TestValidator.equals(
    "push-in spans the shot (0 → 2 s)",
    namedFacts([
      [
        "startsAtShotOpen",
        (): boolean => nclose(dolly.tracks[0]!.times[0]!, 0),
      ],
      [
        "endsAtShotClose",
        (): boolean => nclose(dolly.tracks[0]!.times[48]!, 2),
      ],
    ]),
    { startsAtShotOpen: true, endsAtShotClose: true },
  );
  TestValidator.predicate(
    "dolly from 1.25×d",
    nclose(dolly.tracks[0]!.values[2]!, 0.775),
  );
  TestValidator.predicate(
    "dolly to 0.8×d (the last key)",
    nclose(dolly.tracks[0]!.values[146]!, 0.496),
  );
  // Eased, not ramped: at the quarter mark easeInOut(0.25) = 0.125, so the dolly
  // has crept only 12.5% of the way (d = 0.62 × 1.19375 = 0.7401), well short of
  // a linear quarter (0.705): the camera starts slow.
  TestValidator.predicate(
    "the dolly eases in (slow at the start)",
    nclose(dolly.tracks[0]!.times[12]!, 0.5) &&
      nclose(dolly.tracks[0]!.values[38]!, 0.7401, 1e-3),
  );

  const yawed: IAutoMovieCamera = camera(undefined, {
    x: 0,
    y: Math.SQRT1_2,
    z: 0,
    w: Math.SQRT1_2,
  });
  const whip: NonNullable<
    ReturnType<typeof AutoMovieEngineCamera.compileCameraMove>
  > = AutoMovieEngineCamera.compileCameraMove({
    clipId: "clip",
    camera: yawed,
    entries: [{ action: frame("whip", "medium"), subject: SUBJECT }],
    shotDuration: 2,
  })!;
  TestValidator.equals(
    "whip snaps in 0.2 s",
    {
      length: whip.tracks[0]!.times.length,
      start: nclose(whip.tracks[0]!.times[0]!, 0),
      end: nclose(whip.tracks[0]!.times[1]!, 0.2),
    },
    { length: 2, start: true, end: true },
  );
  TestValidator.predicate(
    "whip starts at the staged position",
    vclose(
      {
        x: whip.tracks[0]!.values[0]!,
        y: whip.tracks[0]!.values[1]!,
        z: whip.tracks[0]!.values[2]!,
      },
      yawed.transform.translation,
    ),
  );
  TestValidator.predicate(
    "whip holds the staged position",
    vclose(
      {
        x: whip.tracks[0]!.values[3]!,
        y: whip.tracks[0]!.values[4]!,
        z: whip.tracks[0]!.values[5]!,
      },
      yawed.transform.translation,
    ),
  );
  TestValidator.predicate(
    "whip starts on the staged orientation",
    nclose(Math.abs(whip.tracks[1]!.values[1]!), Math.SQRT1_2) &&
      qclose(
        {
          x: whip.tracks[1]!.values[0]!,
          y: whip.tracks[1]!.values[1]!,
          z: whip.tracks[1]!.values[2]!,
          w: whip.tracks[1]!.values[3]!,
        },
        yawed.transform.rotation,
      ),
  );
  const landing: IAutoMovieQuaternion = {
    x: whip.tracks[1]!.values[4]!,
    y: whip.tracks[1]!.values[5]!,
    z: whip.tracks[1]!.values[6]!,
    w: whip.tracks[1]!.values[7]!,
  };
  TestValidator.predicate(
    "whip lands with −Z on the aim",
    vclose(
      AutoMovieEngineQuaternion.rotateVector(landing, { x: 0, y: 0, z: -1 }),
      {
        x: 0,
        y: 0,
        z: -1,
      },
    ),
  );
}
