import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAreaLight,
  IAutoMovieChannel,
  IAutoMovieSceneSky,
  IAutoMovieTransform,
  IAutoMovieClip,
  IAutoMovieDirectionalLight,
  IAutoMoviePointLight,
} from "@automovie/interface";

import { prepareSceneSky } from "./prepareSceneSky";
import { resolveShotLighting } from "./resolveShotLighting";
import { solarAnglesFromEquatorial } from "./solarAnglesFromEquatorial";

const IDENTITY_TRANSFORM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};


const key: IAutoMoviePointLight = {
  id: "key/blue~fill",
  type: "point",
  transform: IDENTITY_TRANSFORM,
  color: { r: 0.5, g: 0.6, b: 0.7, a: null, hex: null },
  intensity: 3,
  range: 9,
  castShadow: true,
};
const sun: IAutoMovieDirectionalLight = {
  id: "sun",
  type: "directional",
  transform: IDENTITY_TRANSFORM,
  color: { r: 1, g: 1, b: 1, a: null, hex: null },
  intensity: 2,
};

function pointer(pointer: string): IAutoMovieChannel {
  return { kind: "pointer", pointer, valueType: "scalar" };
}

describe("shot lighting resolution", () => {
  test("decodes a canonical light ID and accumulates tracks across seeks", () => {
    const clip: IAutoMovieClip = {
      id: "adjust-key",
      name: null,
      duration: 2,
      loop: "none",
      tracks: [
        {
          channel: pointer("/lights/key~1blue~0fill/intensity"),
          interpolation: "linear",
          times: [0, 2],
          values: [2, 6],
        },
        {
          channel: pointer("/lights/key~1blue~0fill/range"),
          interpolation: "step",
          times: [0, 1],
          values: [8, 5],
        },
      ],
    };
    for (const [seconds, intensity, range] of [
      [2, 6, 5],
      [0, 2, 8],
      [1, 4, 5],
      [0, 2, 8],
    ] as const) {
      const result = resolveShotLighting({
        lights: [sun, key],
        clips: [clip],
        seconds,
      });
      assert.ok(result.success);
      const [unchanged, adjusted] = result.value;
      assert.equal(unchanged, sun);
      assert.ok(adjusted?.type === "point");
      assert.equal(adjusted.id, key.id);
      assert.equal(adjusted.intensity, intensity);
      assert.equal(adjusted.range, range);
      assert.equal(adjusted.transform, key.transform);
      assert.equal(adjusted.color, key.color);
      assert.equal(adjusted.castShadow, true);
    }
    assert.equal(key.intensity, 3);
    assert.equal(key.range, 9);
  });

  const refused: {
    title: string;
    channel: IAutoMovieChannel;
    value: number[];
    message: RegExp;
  }[] = [
    {
      title: "a node channel on the light clock",
      channel: { kind: "node", node: "sun", path: "translation" },
      value: [0, 1, 2],
      message: /track must address \/lights\/<id>\/<property>/,
    },
    {
      title: "a noncanonical escape in a light ID",
      channel: pointer("/lights/key~2blue/intensity"),
      value: [1],
      message: /track must address \/lights\/<id>\/<property>/,
    },
    {
      title: "a light absent from staging",
      channel: pointer("/lights/missing/intensity"),
      value: [1],
      message: /addresses missing light "missing"/,
    },
    {
      title: "a property absent from the staged light kind",
      channel: pointer("/lights/sun/range"),
      value: [1],
      message: /addresses "range".*directional light does not carry/,
    },
  ];
  for (const { title, channel, value, message } of refused)
    test("refuses " + title, () => {
      const clip: IAutoMovieClip = {
        id: "invalid-lamp-target",
        name: null,
        duration: 1,
        loop: "none",
        tracks: [
          { channel, times: [0], values: value, interpolation: "step" },
        ],
      };

      const result = resolveShotLighting({ lights: [sun], clips: [clip], seconds: 0 });
      assert.ok(!result.success);
      assert.equal(result.value[0], sun);
      assert.equal(result.errors.length, 1);
      assert.equal(result.errors[0]!.path, "$shot.lightMotions[0].tracks[0].channel");
      assert.deepEqual(result.errors[0]!.value, channel);
      assert.match(result.errors[0]!.reason, message);
    });

  test("sizes an area light over time and refuses the size on a light without an area", () => {
    const panel: IAutoMovieAreaLight = {
      id: "panel", type: "area", transform: IDENTITY_TRANSFORM, color: sun.color, intensity: 5, width: 2, height: 1,
    };
    const closing: IAutoMovieClip = {
      id: "close", name: null, duration: 2, loop: "none",
      tracks: [{ channel: pointer("/lights/panel/width"), interpolation: "linear", times: [0, 2], values: [2, 0.5] }],
    };
    const sized = resolveShotLighting({ lights: [panel], clips: [closing], seconds: 1 });
    assert.ok(sized.success);
    assert.deepEqual(sized.value, [{ ...panel, width: 1.25 }]);
    const refused = resolveShotLighting({ lights: [{ ...key, id: "panel" }], clips: [closing], seconds: 1 });
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, /addresses "width".*which a point light does not carry/);

    const reach: IAutoMovieClip = {
      ...closing, tracks: [{ ...closing.tracks[0]!, channel: pointer("/lights/panel/range") }],
    };
    const unreached = resolveShotLighting({ lights: [panel], clips: [reach], seconds: 1 });
    assert.ok(!unreached.success);
    assert.match(unreached.errors[0]!.reason, /addresses "range".*which an area light does not carry/);
  });

  test("retains an independent sampled write from a clip with a refused channel", () => {
    const valid = pointer("/lights/sun/intensity");
    const missing = pointer("/lights/missing/intensity");
    const result = resolveShotLighting({
      lights: [sun],
      seconds: 0,
      clips: [{
        id: "mixed",
        name: null,
        duration: 1,
        loop: "none",
        tracks: [
          { channel: missing, times: [0], values: [7], interpolation: "step" },
          { channel: valid, times: [0], values: [6], interpolation: "step" },
        ],
      }],
    });
    assert.ok(!result.success);
    assert.equal(result.value[0]!.intensity, 6);
    assert.equal(sun.intensity, 2);
    assert.deepEqual(
      result.errors.map(({ path, value, location }) => [path, value, location]),
      [["$shot.lightMotions[0].tracks[0].channel", missing, { subject: "missing" }]],
    );
  });

  test("derives sun and sky from one declaration", () => {
    // 1. Exact four rows of the spherical astronomy table (delta = 0, no refraction):
    const row00 = solarAnglesFromEquatorial(0, 0, 0);
    assert.ok(Math.abs(row00.elevationDeg - 90) < 1e-9);
    const row015 = solarAnglesFromEquatorial(0, 0, 15);
    assert.ok(Math.abs(row015.elevationDeg - 75) < 1e-9);
    const rowS0 = solarAnglesFromEquatorial(-40, 0, 0);
    assert.ok(Math.abs(rowS0.elevationDeg - 50) < 1e-9);
    assert.ok(rowS0.azimuthDeg < 1e-9 || Math.abs(rowS0.azimuthDeg - 360) < 1e-9); // due north!
    const rowS15 = solarAnglesFromEquatorial(-40, 0, 15);
    assert.ok(Math.abs(rowS15.elevationDeg - 47.726) < 0.001);

    // 2. Two places at 40 deg south differing by 15 deg longitude on the same UTC clock:
    //    eastern site has hour angle +15 deg ahead of western site; calendar date derives
    //    declination and equation of time via Spencer (1971).
    const westClock: IAutoMovieSceneSky = {
      type: "clock",
      latitudeDeg: -40,
      longitudeDeg: 0,
      date: "2026-03-20",
      clockHours: 12,
      utcOffsetMinutes: 0,
    };
    const eastClock: IAutoMovieSceneSky = {
      ...westClock,
      longitudeDeg: 15,
    };
    const westPrepared = prepareSceneSky({ sky: westClock });
    const eastPrepared = prepareSceneSky({ sky: eastClock });
    const westSample = westPrepared.read(0);
    const eastSample = eastPrepared.read(0);
    assert.equal(westSample.success, true);
    assert.equal(eastSample.success, true);
    assert.ok(westSample.solar !== null && eastSample.solar !== null);
    assert.ok(
      Math.abs((eastSample.solar.hourAngleDeg! - westSample.solar.hourAngleDeg!) - 15) < 1e-9,
    );
    // Calendar equinox declination is near 0 deg (within 1 deg) and EoT is around -7.5 min.
    assert.ok(Math.abs(westSample.solar.declinationDeg!) < 1.0);
    assert.ok(Math.abs(westSample.solar.equationOfTimeMinutes! - -7.6) < 1.0);

    // 3. Work proof: constant sky is prepared ONCE across N=8 and 2N=16 frame reads!
    assert.equal(westPrepared.constant, true);
    for (let i: number = 0; i < 16; ++i) westPrepared.read(i / 24);
    assert.equal(westPrepared.evaluations, 1);

    // 4. Dynamic sky: 1-hour morning take at 40 deg south (timeScale=3600) raises sun toward noon.
    const morningTake = prepareSceneSky({
      sky: {
        type: "solar-time",
        latitudeDeg: -40,
        date: "2026-03-20",
        apparentSolarHours: 9,
        timeScale: 3600,
      },
    });
    assert.equal(morningTake.constant, false);
    const startSun = morningTake.read(0);
    const endSun = morningTake.read(1);
    assert.ok(endSun.solar!.elevationDeg > startSun.solar!.elevationDeg);
    assert.ok(endSun.sources[0]!.illuminance > startSun.sources[0]!.illuminance);

    // 5. Absolute north bearing from +Z toward +X (IAutoMovieEnvironmentDeclaration.northBearingDeg, #8924)
    //    plus turning environment by 90 deg keeps shadows consistent against houses:
    const absNorth0 = prepareSceneSky({
      sky: { type: "angles", elevationDeg: 0, azimuthDeg: 0 },
      northBearingDeg: 0,
    }).read(0);
    const absNorth90 = prepareSceneSky({
      sky: { type: "angles", elevationDeg: 0, azimuthDeg: 0 },
      northBearingDeg: 90,
    }).read(0);
    assert.ok(Math.abs(absNorth0.sources[0]!.direction.x) < 1e-12);
    assert.ok(Math.abs(absNorth0.sources[0]!.direction.y) < 1e-12);
    assert.ok(Math.abs(absNorth0.sources[0]!.direction.z - 1) < 1e-12);
    assert.ok(Math.abs(absNorth90.sources[0]!.direction.x - 1) < 1e-12);
    assert.ok(Math.abs(absNorth90.sources[0]!.direction.y) < 1e-12);
    assert.ok(Math.abs(absNorth90.sources[0]!.direction.z) < 1e-12);

    const north0 = prepareSceneSky({
      sky: { type: "angles", elevationDeg: 45, azimuthDeg: 30 },
      northBearingDeg: 0,
    }).read(0);
    const north90 = prepareSceneSky({
      sky: { type: "angles", elevationDeg: 45, azimuthDeg: 30 },
      northBearingDeg: 90,
    }).read(0);
    const d0 = north0.sources[0]!.direction;
    const d90 = north90.sources[0]!.direction;
    // Rotating +90 deg from +Z toward +X maps (x, y, z) -> (z, y, -x).
    assert.ok(Math.abs(d90.x - d0.z) < 1e-12);
    assert.ok(Math.abs(d90.y - d0.y) < 1e-12);
    assert.ok(Math.abs(d90.z - -d0.x) < 1e-12);

    // 6. Authored directional sun replaces derived sun AND reports direction mismatch > 0.5 deg;
    //    authored sky image replaces derived sky background.
    const authoredSun: IAutoMovieDirectionalLight = {
      ...sun,
      id: "authored-sun",
      transform: {
        ...IDENTITY_TRANSFORM,
        rotation: {
          x: 0,
          y: AutoMovieGeometryMath.sin(0.5),
          z: 0,
          w: AutoMovieGeometryMath.cos(0.5),
        },
      },
    };
    const overridden = prepareSceneSky({
      sky: { type: "angles", elevationDeg: 45, azimuthDeg: 0 },
      authoredLights: [authoredSun],
      authoredImage: "hdr/overcast.exr",
    }).read(0);
    assert.equal(overridden.sources[0]!.authoredOverride, true);
    assert.equal(overridden.skyImageOverride, "hdr/overcast.exr");
    assert.ok(
      overridden.findings.some((f) => f.path === "lights.authored-sun" && f.reason.includes("differs")),
    );

    // 7. Clock without valid longitude is refused cleanly.
    const missingLon = prepareSceneSky({
      sky: {
        type: "clock",
        latitudeDeg: -40,
        longitudeDeg: undefined as unknown as number,
        date: "2026-03-20",
        clockHours: 12,
        utcOffsetMinutes: 0,
      },
    }).read(0);
    assert.equal(missingLon.success, false);
    assert.ok(missingLon.findings.some((f) => f.path === "sky.longitudeDeg"));

    // 8. Custom airless two-sun black sky preserves both sources and black background.
    const binaryStar = prepareSceneSky({
      sky: {
        type: "custom",
        sources: [
          { direction: { x: 1, y: 1, z: 0 }, radiance: { r: 1.0, g: 0.9, b: 0.7, a: 1, hex: null } },
          { direction: { x: -1, y: 0.5, z: 0 }, radiance: { r: 0.5, g: 0.7, b: 1.0, a: 1, hex: null } },
        ],
      },
    }).read(0);
    assert.equal(binaryStar.success, true);
    assert.equal(binaryStar.sources.length, 2);
    assert.deepEqual(binaryStar.background, { r: 0, g: 0, b: 0, a: 1, hex: null });
  });
});
