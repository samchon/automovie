import assert from "node:assert/strict";
import { namedFacts, nclose, vclose } from "@automovie/config";
import type { AutoMovieChannelValueType, IAutoMovieChannel, IAutoMovieClip, IAutoMovieLight, IAutoMovieLightShadow, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { IDENTITY_TRANSFORM } from "../internal/test/engine/IDENTITY_TRANSFORM";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { resolveShotLighting } from "../internal/lighting/resolveShotLighting";
import { AutoMovieFilmLighting } from "../index";

const applyLightOverride = AutoMovieFilmLighting.override;

function readShotLighting(
  input: Parameters<typeof resolveShotLighting>[0],
): IAutoMovieLight[] {
  const result = resolveShotLighting(input);
  assert.ok(result.success);
  return result.value;
}

function hasLightRefusal(
  input: Parameters<typeof resolveShotLighting>[0],
  fragment: string,
): boolean {
  const result = resolveShotLighting(input);
  return !result.success &&
    result.value.every((light, index) => light === input.lights[index]) &&
    result.errors.some((finding) =>
      finding.path === "$shot.lightMotions[0].tracks[0].channel" &&
      finding.reason.includes(fragment)
    );
}

describe("applyLightOverride", (): void => {
  /** A point light with every other field at rest. */
  const POINT: IAutoMovieLight = {
    id: "lamp",
    type: "point",
    transform: {
      translation: { x: 0, y: 2, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    color: { r: 1, g: 1, b: 1, a: null, hex: null },
    intensity: 1,
    range: 5,
  };

  /**
   * Light overrides replace selected point light fields and preserve the tested
   * identity and transform fields.
   *
   * Scenarios:
   *
   * 1. An intensity and range override replace those fields and keep the id, color
   *    and transform records.
   * 2. A position override changes the tested Y coordinate and keeps rotation
   *    and scale.
   * 3. A directional light receives the intensity override and retains its type
   *    and identifier when a range also appears in the override.
   */
  test("light overrides replace selected point light fields and preserve the tested identity and transform fields", (): void => {
    const dimmed: IAutoMovieLight = applyLightOverride(
      POINT,
      {
        intensity: 0.25,
        range: 9,
      },
    );
    assert.ok(dimmed.type === "point" &&
        dimmed.range === 9 &&
        dimmed.intensity === 0.25 &&
        dimmed.id === "lamp" &&
        dimmed.color === POINT.color &&
        dimmed.transform === POINT.transform, "replaced and carried");
    const moved: IAutoMovieLight = applyLightOverride(
      POINT,
      {
        position: { x: 4, y: 5, z: 6 },
      },
    );
    assert.ok(moved.transform.translation.y === 5 &&
        moved.transform.rotation === POINT.transform.rotation &&
        moved.transform.scale === POINT.transform.scale, "a position");
    const sun: IAutoMovieLight = applyLightOverride(
      {
        id: "sun",
        type: "directional",
        transform: POINT.transform,
        color: POINT.color,
        intensity: 1,
      },
      { range: 9, intensity: 3 },
    );
    assert.ok(sun.type === "directional" && sun.intensity === 3 && sun.id === "sun", "a directional light takes the intensity and stays directional");
    const panel: IAutoMovieLight = AutoMovieFilmLighting.override(
      {
        id: "panel",
        type: "area",
        transform: POINT.transform,
        color: POINT.color,
        intensity: 2,
        width: 1.5,
        height: 0.8,
      },
      { intensity: 4.5, position: { x: -2, y: 3, z: 1 } },
    );
    assert.ok(
      panel.type === "area" &&
        panel.intensity === 4.5 &&
        panel.width === 1.5 &&
        panel.height === 0.8 &&
        panel.transform.translation.x === -2,
      "an area light takes intensity and position while keeping width and height",
    );
  });
});

describe("AutoMovieFilmLighting.transmittance", (): void => {
  test("computes transmittance over unrelated densities, media, depths, ray lengths and null fog", (): void => {
    assert.equal(AutoMovieFilmLighting.transmittance(null, 10), 1);
    assert.equal(AutoMovieFilmLighting.transmittance(undefined, 25, 30), 1);

    const fogColor = { r: 0.7, g: 0.8, b: 0.9, a: null, hex: null };
    // Density-only squared exponential law: exp(-(density * depth)^2).
    for (const [density, depth] of [[0.05, 10], [0.2, 4], [0, 50]] as const) {
      const expected = Math.exp(-((density * depth) ** 2));
      assert.ok(
        nclose(
          AutoMovieFilmLighting.transmittance({ color: fogColor, density }, depth),
          expected,
          1e-12,
        ),
        `density=${density} depth=${depth}`,
      );
    }

    // Beer-Lambert medium along ray length (distinct from camera-axis depth).
    const medium = {
      color: fogColor,
      density: 0.1,
      medium: { absorption: 0.04, scattering: 0.06, asymmetry: 0 },
    };
    assert.ok(
      nclose(
        AutoMovieFilmLighting.transmittance(medium, 8, 12),
        Math.exp(-0.1 * 12),
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        AutoMovieFilmLighting.transmittance(medium, 8),
        Math.exp(-0.1 * 8),
        1e-12,
      ),
    );
  });
});

describe("applyLightOverride shadow folding", (): void => {
  /** Order field names by their UTF-16 code units, independent of object insertion order. */
  function fieldOrder(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
  }

  const SHADOW: IAutoMovieLightShadow = {
    mapSize: 2048,
    bias: -0.0005,
    normalBias: 0.03,
    near: 0.5,
    far: 120,
  };

  const KEY: IAutoMovieLight = {
    id: "key",
    type: "spot",
    transform: {
      translation: { x: 0, y: 4, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    color: { r: 1, g: 0.96, b: 0.9, a: null, hex: null },
    intensity: 8,
    range: 0,
    coneAngle: 35,
    castShadow: true,
    shadow: SHADOW,
  };

  /**
   * Folding animated light values preserves staged shadow policy.
   *
   * Reconstructing a light must retain unanimated castShadow and shadow fields rather than silently losing them when intensity changes. This test observes the returned records and references, not rendered occlusion.
   *
   * Scenarios:
   *
   * 1. A shadow-casting key whose intensity a clip drives keeps `castShadow` and the
   *    exact staged shadow settings, by identity rather than by copy.
   * 2. A light staged without either keeps both keys absent while its range
   *    changes from 6 to 9. This checks optional-key shape, not serialized bytes
   *    or a content digest.
   * 3. Calling the direct helper with an empty override rebuilds the same staged
   *    field values. Untouched whole-light identity is a shot-resolver contract
   *    tested by test_resolve_shot_lighting, not this direct helper.
   */
  test("folding animated light values preserves staged shadow policy", (): void => {
    const dimmed: IAutoMovieLight = applyLightOverride(
      KEY,
      { intensity: 2 },
    );
    assert.deepEqual(namedFacts([
        ["dimmed", (): boolean => nclose(dimmed.intensity, 2, 0)],
        ["casts", (): boolean => dimmed.castShadow === true],
        ["sameSettings", (): boolean => dimmed.shadow === SHADOW],
        ["stillSpot", (): boolean => dimmed.type === "spot"],
        [
          "coneKept",
          (): boolean =>
            dimmed.type === "spot" && nclose(dimmed.coneAngle, 35, 0),
        ],
      ]), {
        dimmed: true,
        casts: true,
        sameSettings: true,
        stillSpot: true,
        coneKept: true,
      }, "an animated key keeps casting exactly the shadow it was staged with");

    const legacy: IAutoMovieLight = {
      id: "lamp",
      type: "point",
      transform: KEY.transform,
      color: KEY.color,
      intensity: 1,
      range: 6,
    };
    const folded: IAutoMovieLight = applyLightOverride(
      legacy,
      { range: 9 },
    );
    assert.deepEqual(Object.keys(folded).sort(fieldOrder), ["color", "id", "intensity", "range", "transform", "type"], "a legacy light gains neither optional key");
    assert.ok(folded.type === "point" && nclose(folded.range, 9, 0), "legacy range override applies");

    const empty: IAutoMovieLight = applyLightOverride(
      KEY,
      {},
    );
    assert.deepEqual([
        empty.id,
        empty.type,
        empty.castShadow,
        empty.color.a,
        empty.color.hex,
        Object.keys(empty).sort(fieldOrder),
        Object.keys(empty.transform).sort(fieldOrder),
        Object.keys(empty.color).sort(fieldOrder),
        Object.keys(empty.shadow ?? {}).sort(fieldOrder),
        empty.shadow?.mapSize,
      ], [
        KEY.id,
        KEY.type,
        KEY.castShadow,
        KEY.color.a,
        KEY.color.hex,
        Object.keys(KEY).sort(fieldOrder),
        Object.keys(KEY.transform).sort(fieldOrder),
        Object.keys(KEY.color).sort(fieldOrder),
        Object.keys(SHADOW).sort(fieldOrder),
        SHADOW.mapSize,
      ], "empty override retains staged discrete fields and keys");
    assert.deepEqual([
        Object.keys(empty.transform.translation).sort(fieldOrder),
        Object.keys(empty.transform.rotation).sort(fieldOrder),
        Object.keys(empty.transform.scale).sort(fieldOrder),
      ], [
        Object.keys(KEY.transform.translation).sort(fieldOrder),
        Object.keys(KEY.transform.rotation).sort(fieldOrder),
        Object.keys(KEY.transform.scale).sort(fieldOrder),
      ], "empty override retains transform component keys");
    assert.ok(empty.type === "spot" &&
        vclose(empty.transform.translation, KEY.transform.translation, 0) &&
        vclose(empty.transform.scale, KEY.transform.scale, 0) &&
        nclose(empty.transform.rotation.x, KEY.transform.rotation.x, 0) &&
        nclose(empty.transform.rotation.y, KEY.transform.rotation.y, 0) &&
        nclose(empty.transform.rotation.z, KEY.transform.rotation.z, 0) &&
        nclose(empty.transform.rotation.w, KEY.transform.rotation.w, 0) &&
        nclose(empty.color.r, KEY.color.r, 0) &&
        nclose(empty.color.g, KEY.color.g, 0) &&
        nclose(empty.color.b, KEY.color.b, 0) &&
        nclose(empty.intensity, 8, 0) &&
        nclose(empty.range, 0, 0) &&
        nclose(empty.coneAngle, 35, 0) &&
        empty.shadow !== undefined &&
        nclose(empty.shadow.bias!, SHADOW.bias!, 0) &&
        nclose(empty.shadow.normalBias!, SHADOW.normalBias!, 0) &&
        nclose(empty.shadow.near!, SHADOW.near!, 0) &&
        nclose(empty.shadow.far!, SHADOW.far!, 0), "empty override retains all staged numerical fields");
  });
});

describe("resolveShotLighting", (): void => {
  const WARM: { r: number; g: number; b: number; a: null; hex: string } = {
    r: 1,
    g: 0.8,
    b: 0.5,
    a: null,
    hex: "#ffcc80",
  };

  const candle: IAutoMovieLight = {
    id: "candleGlow",
    type: "point",
    transform: IDENTITY_TRANSFORM,
    color: WARM,
    intensity: 1.4,
    range: 4,
  };

  const sun: IAutoMovieLight = {
    id: "sun",
    type: "directional",
    transform: IDENTITY_TRANSFORM,
    color: { r: 1, g: 1, b: 1, a: null, hex: null },
    intensity: 3,
  };

  const lamp: IAutoMovieLight = {
    id: "lamp",
    type: "spot",
    transform: IDENTITY_TRANSFORM,
    color: { r: 1, g: 1, b: 1, a: null, hex: null },
    intensity: 2,
    range: 10,
    coneAngle: 40,
  };

  const LIGHTS: IAutoMovieLight[] = [candle, sun, lamp];

  /** A one-track light clip over `channel`, on the beat's three-second clock. */
  function clip(
    id: string,
    channel: IAutoMovieChannel,
    times: number[],
    values: number[],
    interpolation: "step" | "linear" = "step",
  ): IAutoMovieClip {
    return {
      id,
      name: null,
      duration: 3,
      loop: "none",
      tracks: [{ channel, times, values, interpolation }],
    };
  }

  function pointer(
    target: string,
    valueType: AutoMovieChannelValueType,
  ): IAutoMovieChannel {
    return { kind: "pointer", pointer: target, valueType };
  }

  /** A resolved light's falloff range, or `-1` when its kind carries none. */
  function rangeOf(light: IAutoMovieLight): number {
    return light.type === "point" || light.type === "spot" ? light.range : -1;
  }

  /** A resolved light's cone half-angle, or `-1` when it is not a spot. */
  function coneOf(light: IAutoMovieLight): number {
    return light.type === "spot" ? light.coneAngle : -1;
  }

  /** The candle blowout S-03 asked for: warm, then near-black at the cue. */
  const BLOWOUT: IAutoMovieClip = clip(
    "candleOut",
    pointer("/lights/candleGlow/intensity", "scalar"),
    [0, 1.55, 1.6, 3],
    [1.4, 1.4, 0.04, 0.04],
  );

  /** Intensity of one light in a resolved set, by id. */
  function intensityOf(lights: IAutoMovieLight[], id: string): number {
    return lights.find((light: IAutoMovieLight): boolean => light.id === id)!
      .intensity;
  }

  /** Compare array length and finite scalar values with zero absolute tolerance. */
  function sameValues(actual: number[], expected: number[]): boolean {
    return (
      actual.length === expected.length &&
      actual.every((value: number, index: number): boolean =>
        nclose(value, expected[index]!, 0),
      )
    );
  }

  /**
   * Shot-lighting resolution applies authored cue values and preserves
   * unaddressed staged light references.
   *
   * Step interpolation holds the key value from its time until the next key, so
   * the cue instant uses the new value. Linear interpolation at a segment
   * midpoint gives the endpoint mean.
   *
   * Unsupported channels, absent lights and property-kind mismatches must throw
   * rather than silently skipping a track.
   *
   * Scenarios:
   *
   * 1. S-03 realized. The blowout clip evaluates to 1.4 at `t = 0` (the lower
   *    boundary), 1.4 at the key `t = 1.55`, 1.4 at frame 38 of 72 (`38/24`),
   *    0.04 exactly AT the cue `t = 1.6`, 0.04 at frame 39 (`39/24`), and 0.04 at
   *    `t = duration` (the upper boundary). The one-keyframe hold the guide tells
   *    an author to write on the FOLLOWING beat (lighting does not inherit across
   *    a cut the way placement does) reads the same value at every instant.
   * 2. The negative twin the mission requires: a light no clip addresses comes back
   *    by IDENTITY, and so does every light when the shot carries no clips at
   *    all. A film that never changes its light gets the lights it staged,
   *    unchanged.
   * 3. The four authored value properties apply on a kind that carries them: a
   *    linear colour ramp read at its exact midpoint (`(1,0.8,0.5)` → `(0,0,0)`
   *    at `t = 1` of `[0, 2]` is `(0.5, 0.4, 0.25)`), a point light's `range`,
   *    and a spot's `coneAngle`. An animated colour drops the staged `hex` label,
   *    which describes a value the light no longer holds. The three punctual
   *    kinds rebuild with the checked parameters their discriminators carry: a
   *    dimmed directional has no falloff to keep, and a dimmed spot keeps the
   *    range and cone it was staged with rather than losing them to the write.
   * 4. Two tracks on ONE light both land (intensity and range together), so the pass
   *    accumulates per light rather than letting the last track win.
   * 5. Four loud refusals, one per way an artifact can address something the pass
   *    cannot write: a node channel, a pointer that is not a light pointer, a
   *    light the scene does not stage, and `range` on a directional light (a kind
   *    that carries no falloff). Each throws instead of skipping.
   */
  test("Shot-lighting resolution applies authored cue values and preserves unaddressed staged light references", (): void => {
    // 1. S-03, at the instants that decide the beat.
    function at(seconds: number): number {
      return intensityOf(
        readShotLighting({
          lights: LIGHTS,
          clips: [BLOWOUT],
          seconds,
        }),
        "candleGlow",
      );
    }
    assert.ok(sameValues(
        [at(0), at(1.55), at(38 / 24), at(1.6), at(39 / 24), at(3)],
        [1.4, 1.4, 1.4, 0.04, 0.04, 0.04],
      ), "the candle holds warm, then reads dark from the cue instant onward");

    // The hold the guide tells an author to write when a light must STAY changed
    // across a cut: one keyframe, read the same at every instant of the beat.
    const held: IAutoMovieClip = clip(
      "candleStaysOut",
      pointer("/lights/candleGlow/intensity", "scalar"),
      [0],
      [0.04],
    );
    assert.ok(sameValues(
        [0, 1.7, 3].map((seconds: number): number =>
          intensityOf(
            readShotLighting({
              lights: LIGHTS,
              clips: [held],
              seconds,
            }),
            "candleGlow",
          ),
        ),
        [0.04, 0.04, 0.04],
      ), "a one-keyframe track holds its value for the whole beat");

    // 2. the negative twin: untouched lights are the SAME objects.
    const resolved: IAutoMovieLight[] =
      readShotLighting({
        lights: LIGHTS,
        clips: [BLOWOUT],
        seconds: 3,
      });
    assert.deepEqual(namedFacts([
        ["resolvedSun", (): boolean => resolved[1] === sun],
        ["resolvedLamp", (): boolean => resolved[2] === lamp],
        ["resolvedCandle", (): boolean => resolved[0] !== candle],
      ]), { resolvedSun: true, resolvedLamp: true, resolvedCandle: true }, "a light no clip addresses comes back by identity");
    assert.ok(readShotLighting({
        lights: LIGHTS,
        clips: [],
        seconds: 1.7,
      }).every(
        (light: IAutoMovieLight, i: number): boolean => light === LIGHTS[i],
      ), "and a shot with no light clips changes nothing at all");

    // 3. four authored value properties, on kinds that carry them.
    const ramp: IAutoMovieLight = readShotLighting({
      lights: LIGHTS,
      clips: [
        clip(
          "warmToBlack",
          pointer("/lights/candleGlow/color", "vec3"),
          [0, 2],
          [1, 0.8, 0.5, 0, 0, 0],
          "linear",
        ),
      ],
      seconds: 1,
    })[0]!;
    assert.deepEqual(namedFacts([
        ["ncloseRampColor", (): boolean => nclose(ramp.color.r, 0.5, 1e-6)],
        ["ncloseRampColor2", (): boolean => nclose(ramp.color.g, 0.4, 1e-6)],
        ["ncloseRampColor3", (): boolean => nclose(ramp.color.b, 0.25, 1e-6)],
        ["rampColorHex", (): boolean => ramp.color.hex === null],
      ]), {
        ncloseRampColor: true,
        ncloseRampColor2: true,
        ncloseRampColor3: true,
        rampColorHex: true,
      }, "a linear colour ramp reads its midpoint, and drops the stale hex label");
    const widened: IAutoMovieLight[] = readShotLighting(
      {
        lights: LIGHTS,
        clips: [
          clip(
            "candleReach",
            pointer("/lights/candleGlow/range", "scalar"),
            [0, 3],
            [4, 9],
            "linear",
          ),
          clip(
            "lampOpens",
            pointer("/lights/lamp/coneAngle", "scalar"),
            [0, 3],
            [40, 70],
            "linear",
          ),
        ],
        seconds: 3,
      },
    );
    assert.ok(sameValues([rangeOf(widened[0]!), coneOf(widened[2]!)], [9, 70]), "range and coneAngle apply on the kinds that carry them");
    // The directional and spot kinds rebuild, including the one with no falloff at
    // all: a sunset dims the directional light, and a spot dimmed without a cone
    // track keeps the cone it was staged with.
    const dusk: IAutoMovieLight[] = readShotLighting({
      lights: LIGHTS,
      clips: [
        clip(
          "sunset",
          pointer("/lights/sun/intensity", "scalar"),
          [0, 3],
          [3, 0.5],
          "linear",
        ),
        clip(
          "lampDown",
          pointer("/lights/lamp/intensity", "scalar"),
          [0, 3],
          [2, 1],
          "linear",
        ),
      ],
      seconds: 3,
    });
    assert.ok(sameValues(
        [
          dusk[1]!.intensity,
          rangeOf(dusk[1]!),
          dusk[2]!.intensity,
          rangeOf(dusk[2]!),
          coneOf(dusk[2]!),
        ],
        [0.5, -1, 1, 10, 40],
      ), "a directional and a spot rebuild with the parameters their kinds carry");

    // 4. two tracks, one light.
    const both: IAutoMovieLight = readShotLighting({
      lights: LIGHTS,
      clips: [
        BLOWOUT,
        clip(
          "candleReach",
          pointer("/lights/candleGlow/range", "scalar"),
          [0, 3],
          [4, 9],
          "linear",
        ),
      ],
      seconds: 3,
    })[0]!;
    assert.ok(sameValues([both.intensity, rangeOf(both)], [0.04, 9]), "intensity and range both land on the same light");

    // 5. every way to address what the pass cannot write, refused loudly.
    function refusesLightTrack(clips: IAutoMovieClip[], fragment: string): boolean {
      return hasLightRefusal({ lights: LIGHTS, clips, seconds: 1 }, fragment);
    }
    assert.deepEqual(namedFacts([
        [
          "throwsOnClipNodeTrack",
          (): boolean =>
            refusesLightTrack(
              [
                clip(
                  "nodeTrack",
                  { kind: "node", node: "candleGlow", path: "translation" },
                  [0, 3],
                  [0, 0, 0, 1, 0, 0],
                ),
              ],
              "must address /lights/<id>/<property>",
            ),
        ],
        [
          "throwsOnClipMaterialTrack",
          (): boolean =>
            refusesLightTrack(
              [
                clip(
                  "materialTrack",
                  pointer("/materials/2/baseColor", "vec3"),
                  [0, 3],
                  [1, 1, 1, 0, 0, 0],
                ),
              ],
              "must address /lights/<id>/<property>",
            ),
        ],
        [
          "throwsOnClipGhostTrack",
          (): boolean =>
            refusesLightTrack(
              [
                clip(
                  "ghostTrack",
                  pointer("/lights/ghost/intensity", "scalar"),
                  [0, 3],
                  [1, 0],
                ),
              ],
              'addresses missing light "ghost"',
            ),
        ],
        [
          "throwsOnClipSunRange",
          (): boolean =>
            refusesLightTrack(
              [
                clip(
                  "sunRange",
                  pointer("/lights/sun/range", "scalar"),
                  [0, 3],
                  [1, 0],
                ),
              ],
              "which a directional light does not carry",
            ),
        ],
      ]), {
        throwsOnClipNodeTrack: true,
        throwsOnClipMaterialTrack: true,
        throwsOnClipGhostTrack: true,
        throwsOnClipSunRange: true,
      }, "a node channel, a foreign pointer, a missing light, and a kind mismatch all throw");
  });
});

describe("resolveShotLighting transform channels", (): void => {
  /**
   * An offset lamp with nonidentity rotation and nonuniform scale distinguishes
   * retained staged fields from accidental identity defaults.
   */
  const lamp: IAutoMovieLight = {
    id: "lamp",
    type: "spot",
    transform: {
      translation: { x: 2, y: 4, z: 0 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
      scale: { x: 1.5, y: 0.5, z: 2 },
    },
    color: { r: 1, g: 1, b: 1, a: null, hex: null },
    intensity: 2,
    range: 10,
    coneAngle: 40,
  };

  const sun: IAutoMovieLight = {
    id: "sun",
    type: "directional",
    transform: IDENTITY_TRANSFORM,
    color: { r: 1, g: 1, b: 1, a: null, hex: null },
    intensity: 3,
  };

  const bulb: IAutoMovieLight = {
    id: "bulb",
    type: "point",
    transform: IDENTITY_TRANSFORM,
    color: { r: 1, g: 1, b: 1, a: null, hex: null },
    intensity: 1,
    range: 5,
  };

  const LIGHTS: IAutoMovieLight[] = [lamp, sun, bulb];

  function pointer(
    target: string,
    valueType: AutoMovieChannelValueType,
  ): IAutoMovieChannel {
    return { kind: "pointer", pointer: target, valueType };
  }

  /** A one-track light clip on a four-second beat. */
  function clip(
    id: string,
    channel: IAutoMovieChannel,
    times: number[],
    values: number[],
    interpolation: "step" | "linear" = "linear",
  ): IAutoMovieClip {
    return {
      id,
      name: null,
      duration: 4,
      loop: "none",
      tracks: [{ channel, times, values, interpolation }],
    };
  }

  /** A quaternion as the flat `[x, y, z, w]` a keyframe stores. */
  function keyed(q: IAutoMovieQuaternion): number[] {
    return [q.x, q.y, q.z, q.w];
  }

  /** Rotation of `deg` about world Y, the axis a light swings across a sky on. */
  function aboutY(deg: number): IAutoMovieQuaternion {
    return AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(deg);
  }

  /** The direction a light shines: its local −Z, carried by its rotation. */
  function directionOf(light: IAutoMovieLight): IAutoMovieVector3 {
    return AutoMovieGeometryQuaternion.rotateVector(light.transform.rotation, {
      x: 0,
      y: 0,
      z: -1,
    });
  }

  /** Angle in degrees between two unit vectors. */
  function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    const dot: number = a.x * b.x + a.y * b.y + a.z * b.z;
    return (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI;
  }

  /** One light of a resolved set, by id. */
  function lightOf(lights: IAutoMovieLight[], id: string): IAutoMovieLight {
    return lights.find((light: IAutoMovieLight): boolean => light.id === id)!;
  }

  /** The lamp resolved at `seconds` under `clips`. */
  function lampAt(clips: IAutoMovieClip[], seconds: number): IAutoMovieLight {
    return lightOf(
      readShotLighting({
        lights: LIGHTS,
        clips,
        seconds,
      }),
      "lamp",
    );
  }

  /** A lamp turning a quarter turn about Y across the beat. */
  const SWING: IAutoMovieClip = clip(
    "lampSwings",
    pointer("/lights/lamp/rotation", "quaternion"),
    [0, 4],
    [...keyed(aboutY(0)), ...keyed(aboutY(90))],
  );

  /**
   * Light position and rotation tracks change placement while retaining
   * unaddressed staged values.
   *
   * Existing placement/value tracks accumulate on one light through the
   * shot-lighting pass, and property-kind mismatches must reject.
   *
   * A positive quarter-turn about Y carries local negative Z to negative X, with
   * midpoint direction (-sin45,0,-cos45). Endpoints and the symmetric midpoint
   * also match normalized lerp, so these checks do not independently establish
   * constant angular speed.
   *
   * Scenarios:
   *
   * 1. The declared amount, at two times. A lamp keyed from 0° to 90° about Y faces
   *    `(0, 0, -1)` at the start and `(-1, 0, 0)` at the end — 90° apart, the
   *    amount declared — and passes through exactly 45° at the midpoint.
   * 2. Position travels, and everything the track did not address is left alone: the
   *    lamp keeps the scale it was staged with (a punctual light has no extent,
   *    so scale is deliberately not an axis) and keeps its staged rotation, while
   *    a light whose intensity alone is keyed keeps its staged transform BY
   *    IDENTITY, so nothing downstream can read a re-boxed copy as a move.
   * 3. Position and rotation accumulate onto one light together with the older axes,
   *    since they are entries in the same table and not a second pass.
   * 4. A point light can turn its pattern but has no cone angle. A directional
   *    light is infinitely distant and has no position.
   */
  test("light position and rotation tracks change placement while retaining unaddressed staged values", (): void => {
    // 1. the declared amount, at two times.
    const start: IAutoMovieVector3 = directionOf(lampAt([SWING], 0));
    const middle: IAutoMovieVector3 = directionOf(lampAt([SWING], 2));
    const end: IAutoMovieVector3 = directionOf(lampAt([SWING], 4));
    assert.deepEqual(namedFacts([
        [
          "startsFacingMinusZ",
          (): boolean => vclose(start, { x: 0, y: 0, z: -1 }, 1e-6),
        ],
        [
          "sweepsHalfwayAtTheMidpoint",
          (): boolean =>
            vclose(middle, {
              x: -Math.SQRT1_2,
              y: 0,
              z: -Math.SQRT1_2,
            }, 1e-6),
        ],
        ["endsFacingMinusX", (): boolean => vclose(end, { x: -1, y: 0, z: 0 }, 1e-6)],
        [
          "turnsNinetyDegreesInAll",
          (): boolean => nclose(angleBetween(start, end), 90, 1e-6),
        ],
        [
          "turnsFortyFiveByTheMidpoint",
          (): boolean => nclose(angleBetween(start, middle), 45, 1e-6),
        ],
      ]), {
        startsFacingMinusZ: true,
        sweepsHalfwayAtTheMidpoint: true,
        endsFacingMinusX: true,
        turnsNinetyDegreesInAll: true,
        turnsFortyFiveByTheMidpoint: true,
      }, "a keyed light faces where it was keyed to, and turns by the declared amount");

    // 2. position travels; everything unaddressed is untouched.
    const walked: IAutoMovieLight = lampAt(
      [
        clip(
          "lampWalks",
          pointer("/lights/lamp/position", "vec3"),
          [0, 4],
          [2, 4, 0, 6, 4, -8],
        ),
      ],
      2,
    );
    const dimmed: IAutoMovieLight = lampAt(
      [
        clip(
          "lampDims",
          pointer("/lights/lamp/intensity", "scalar"),
          [0, 4],
          [2, 0.5],
        ),
      ],
      4,
    );
    assert.deepEqual(namedFacts([
        [
          "travelsToTheMidpoint",
          (): boolean =>
            vclose(walked.transform.translation, { x: 4, y: 4, z: -4 }, 1e-6),
        ],
        [
          "keepsStagedRotation",
          (): boolean => vclose(directionOf(walked), { x: 0, y: 0, z: 1 }, 1e-6),
        ],
        [
          "keepsStagedScale",
          (): boolean => vclose(walked.transform.scale, { x: 1.5, y: 0.5, z: 2 }, 1e-6),
        ],
        ["dimmedIsANewLight", (): boolean => dimmed !== lamp],
        [
          "dimmedKeepsTransformByIdentity",
          (): boolean => dimmed.transform === lamp.transform,
        ],
      ]), {
        travelsToTheMidpoint: true,
        keepsStagedRotation: true,
        keepsStagedScale: true,
        dimmedIsANewLight: true,
        dimmedKeepsTransformByIdentity: true,
      }, "a moved light travels, keeps its staged rotation and scale, and an unmoved one keeps its transform by identity");

    // 3. placement accumulates beside the older axes, on one light.
    const both: IAutoMovieLight = lampAt(
      [
        SWING,
        clip(
          "lampWalks",
          pointer("/lights/lamp/position", "vec3"),
          [0, 4],
          [2, 4, 0, 6, 4, -8],
        ),
        clip(
          "lampOpens",
          pointer("/lights/lamp/coneAngle", "scalar"),
          [0, 4],
          [40, 70],
        ),
      ],
      4,
    );
    assert.deepEqual(namedFacts([
        [
          "turned",
          (): boolean => vclose(directionOf(both), { x: -1, y: 0, z: 0 }, 1e-6),
        ],
        [
          "travelled",
          (): boolean =>
            vclose(both.transform.translation, { x: 6, y: 4, z: -8 }, 1e-6),
        ],
        [
          "opened",
          (): boolean => both.type === "spot" && nclose(both.coneAngle, 70, 1e-6),
        ],
      ]), { turned: true, travelled: true, opened: true }, "rotation, position and cone all land on the same light");

    // 4. Point lights can turn, including before a pattern is assigned.
    const turn: IAutoMovieClip = clip(
      "bulbTurns",
      pointer("/lights/bulb/rotation", "quaternion"),
      [0, 4],
      [...keyed(aboutY(0)), ...keyed(aboutY(90))],
    );
    const patterned: IAutoMovieLight = {
      ...bulb,
      distribution: { polar: [0, 90], shares: [[1, 0]] },
    };
    for (const light of [bulb, patterned]) {
      const [turned] = readShotLighting({ lights: [light], clips: [turn], seconds: 4 });
      assert.ok(turned?.type === "point");
      assert.ok(vclose(directionOf(turned), { x: -1, y: 0, z: 0 }, 1e-6));
      assert.equal(turned.distribution, light.distribution);
    }
    function refusesLightTrack(clips: IAutoMovieClip[], fragment: string): boolean {
      return hasLightRefusal({ lights: LIGHTS, clips, seconds: 1 }, fragment);
    }
    assert.deepEqual(namedFacts([
        [
          "throwsOnSunPosition",
          (): boolean =>
            refusesLightTrack(
              [
                clip(
                  "sunWalks",
                  pointer("/lights/sun/position", "vec3"),
                  [0, 4],
                  [0, 0, 0, 1, 1, 1],
                ),
              ],
              "which a directional light does not carry",
            ),
        ],
        [
          "throwsOnBulbCone",
          (): boolean =>
            refusesLightTrack(
              [
                clip(
                  "bulbOpens",
                  pointer("/lights/bulb/coneAngle", "scalar"),
                  [0, 4],
                  [40, 70],
                ),
              ],
              "which a point light does not carry",
            ),
        ],
      ]), { throwsOnSunPosition: true, throwsOnBulbCone: true }, "a directional light has no position and a point light has no cone angle");
  });
});
