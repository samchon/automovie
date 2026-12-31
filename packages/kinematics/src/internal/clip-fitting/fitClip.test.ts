import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { IAutoMovieClip, IAutoMovieRig, IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { createChain } from "../test/clip-fitting/createChain";
import { playClipFit } from "../test/clip-fitting/playClipFit";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { declaredTravel } from "./declaredTravel";
import { carryClipEnds } from "./carryClipEnds";
import { fitClip } from "./fitClip";
import { keyClipPoses } from "./keyClipPoses";
import { prepareClipLinks } from "./prepareClipLinks";
import { sweepClipLinks } from "./sweepClipLinks";
import { sweepClipPose } from "./sweepClipPose";
import { transferAttitudes } from "./transferAttitudes";

const REST = {
  translation: TRIAL_ORIGIN.position,
  rotation: AutoMovieGeometryQuaternion.identity(),
  scale: { x: 1, y: 1, z: 1 },
};

function makeRig(): IAutoMovieRig {
  return createChain([1], () => ({
    type: "axes",
    axes: [{
      id: "turn",
      motion: "turn",
      direction: { x: 0, y: 0, z: 1 },
      range: { least: -90, most: 90 },
      rest: 0,
    }],
  }));
}

/** Distinct backing ArrayBuffer bytes held by frame.places excluding `compared.places.buffer`. */
function backingPlaceBytes(
  frames: readonly { readonly places: Float64Array }[],
  sharedBuffer: ArrayBufferLike,
): number {
  const owned = new Set<ArrayBufferLike>();
  for (const { places } of frames)
    if (places.buffer !== sharedBuffer) owned.add(places.buffer);
  let bytes = 0;
  for (const buf of owned) bytes += buf.byteLength;
  return bytes;
}

describe("Direct carrier translation compact frame storage (#8530)", (): void => {
  test.each([16, 32])("allocates 24-byte backing buffers per key independent of %i source links and preserves bit parity", (linkCount): void => {
    const frameCount = linkCount;
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig() }));
    const links = Array.from({ length: linkCount }, (_, i) => ({
      id: i === 0 ? "root" : `extra-${i}`,
      parent: null,
      rest: REST,
    }));
    const times = Array.from({ length: frameCount }, (_, i) => i / (frameCount - 1));
    for (const carrierIndex of [0, linkCount - 1]) {
      const carrierId = links[carrierIndex]!.id;
      const track: IAutoMovieTrack = {
        channel: { kind: "node", node: carrierId, path: "translation" },
        interpolation: "linear",
        times,
        values: times.flatMap((t) => [t, 2 * t, -0.5 * t]),
      };
      const clip: IAutoMovieClip = { id: "move", name: null, duration: 1, loop: "none", tracks: [track] };
      const props = {
        body: "carrier",
        from: atMoment("start"),
        rig,
        links,
        clip,
        map: {
          carrier: carrierId,
          place: { in: { type: "world" as const }, root: TRIAL_ORIGIN, turn: AutoMovieGeometryQuaternion.identity() },
          pairs: [{ from: carrierId, to: rig.links[0]!.id, align: "attitude" as const }],
          slides: [],
          chains: [],
          channels: [],
          ends: [],
          contacts: [],
          scale: 1,
          pace: 1,
        },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      };
      const preparedLinks = prepareClipLinks(props, (node, path) =>
        node === carrierId && path === "translation" ? track : undefined);
      const compared = {
        time: 0,
        jumps: false,
        numbers: new Float64Array(),
        ...sweepClipLinks(preparedLinks, ({ rest, compare }) => ({ ...rest, rotation: compare })),
      };
      // Each tracked frame owns an exact 24-byte backing ArrayBuffer (not a 3-element subarray of a 3*L*8 buffer).
      const direct = declaredTravel(props, preparedLinks, compared, 1);
      assert.ok(direct !== undefined);
      assert.equal(direct.length, frameCount);
      for (const frame of direct) {
        assert.equal(frame.carrierOnly, true);
        assert.equal(frame.places.length, 3);
        assert.equal(frame.places.buffer.byteLength, 24);
      }
      assert.equal(backingPlaceBytes(direct, compared.places.buffer), 24 * frameCount);

      const fullFrames = times.map((time, k) => {
        const places = new Float64Array(3 * linkCount);
        places[3 * carrierIndex] = track.values[3 * k]!;
        places[3 * carrierIndex + 1] = track.values[3 * k + 1]!;
        places[3 * carrierIndex + 2] = track.values[3 * k + 2]!;
        return { time, jumps: false, places, turns: compared.turns, mirrors: compared.mirrors, numbers: compared.numbers };
      });
      const joint = { link: 0, sources: [carrierIndex, carrierIndex] as const, share: 1, rest: AutoMovieGeometryQuaternion.identity() };
      const fullTransfer = transferAttitudes(props, preparedLinks, [joint], compared, fullFrames, new Float64Array(1), 1);
      const compactTransfer = transferAttitudes(props, preparedLinks, [joint], compared, direct, new Float64Array(1), 1);
      assert.deepEqual(compactTransfer.poses, fullTransfer.poses);

      // End-to-end fitClip parity and playback verification.
      const fitted = fitClip(props);
      assert.equal(fitted.success, true);
      assert.deepEqual(fitted.warnings ?? [], []);
      const read = playClipFit(acceptStaged(fitted), rig);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const pos = read(t)(rig.links[0]!.id).position;
        assert.ok(Math.abs(pos.x - t) <= 0.001);
        assert.ok(Math.abs(pos.y - 2 * t) <= 0.001);
        assert.ok(Math.abs(pos.z + 0.5 * t) <= 0.001);
      }
    }
  });

  test("covers static, step, cubicspline and same-carrier rotation fallback with full pose and finding parity", (): void => {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig() }));
    const links = Array.from({ length: 16 }, (_, i) => ({
      id: i === 0 ? "root" : `extra-${i}`,
      parent: null,
      rest: REST,
    }));
    const baseProps = {
      body: "carrier",
      from: atMoment("start"),
      rig,
      links,
      map: {
        carrier: "extra-7",
        place: { in: { type: "world" as const }, root: TRIAL_ORIGIN, turn: AutoMovieGeometryQuaternion.identity() },
        pairs: [{ from: "extra-7", to: rig.links[0]!.id, align: "attitude" as const }],
        slides: [],
        chains: [],
        channels: [],
        ends: [],
        contacts: [],
        scale: 1,
        pace: 1,
      },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    };

    // Static carrier: 0 new backing bytes (shares read-only 24-byte subarray view into compared.places).
    const staticProps = { ...baseProps, clip: { id: "still", name: null, duration: 1, loop: "none" as const, tracks: [] } };
    const staticLinks = prepareClipLinks(staticProps, () => undefined);
    const compared = {
      time: 0,
      jumps: false,
      numbers: new Float64Array(),
      ...sweepClipLinks(staticLinks, ({ rest, compare }) => ({ ...rest, rotation: compare })),
    };
    const stillFrames = declaredTravel(staticProps, staticLinks, compared, 1);
    assert.ok(stillFrames !== undefined);
    assert.equal(stillFrames.length, 2);
    assert.equal(backingPlaceBytes(stillFrames, compared.places.buffer), 0);
    assert.equal(stillFrames[0]!.places.byteLength, 24);
    assert.equal(stillFrames[0]!.places, stillFrames[1]!.places);

    // Step carrier: 24 bytes per distinct key (3 * 24 = 72 bytes), preserving pre-cut and post-cut playback.
    const stepTrack: IAutoMovieTrack = {
      channel: { kind: "node", node: "extra-7", path: "translation" },
      interpolation: "step",
      times: [0, 0.5, 1],
      values: [0, 0, 0, 1, 2, 3, 2, 4, 6],
    };
    const stepProps = { ...baseProps, clip: { id: "step", name: null, duration: 1, loop: "none" as const, tracks: [stepTrack] } };
    const stepLinks = prepareClipLinks(stepProps, (node, path) =>
      node === "extra-7" && path === "translation" ? stepTrack : undefined);
    const stepFrames = declaredTravel(stepProps, stepLinks, compared, 1);
    assert.ok(stepFrames !== undefined);
    assert.ok(stepFrames.length > 3);
    assert.equal(backingPlaceBytes(stepFrames, compared.places.buffer), 3 * 24);
    const stepFit = acceptStaged(fitClip(stepProps));
    const readStep = playClipFit(stepFit, rig);
    assert.ok(Math.abs(readStep(0.25)(rig.links[0]!.id).position.x - 0) <= 0.001);
    assert.ok(Math.abs(readStep(0.75)(rig.links[0]!.id).position.x - 1) <= 0.001);

    // Cubicspline carrier: exact 24-byte backing per key and full Hermite curve parity.
    const cubicTrack: IAutoMovieTrack = {
      channel: { kind: "node", node: "extra-7", path: "translation" },
      interpolation: "cubicspline",
      times: [0, 1],
      values: [0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
    };
    const cubicProps = { ...baseProps, clip: { id: "cubic", name: null, duration: 1, loop: "none" as const, tracks: [cubicTrack] } };
    const cubicLinks = prepareClipLinks(cubicProps, (node, path) =>
      node === "extra-7" && path === "translation" ? cubicTrack : undefined);
    const cubicFrames = declaredTravel(cubicProps, cubicLinks, compared, 1);
    assert.ok(cubicFrames !== undefined);
    assert.equal(backingPlaceBytes(cubicFrames, compared.places.buffer), 2 * 24);
    const cubicFit = acceptStaged(fitClip(cubicProps));
    const readCubic = playClipFit(cubicFit, rig);
    assert.ok(Math.abs(readCubic(0.5)(rig.links[0]!.id).position.x - 0.5) <= 0.001);

    // Positive control: adding an identity rotation track on the same carrier disables declaredTravel
    // and falls back to full sampling with identical root pose and zero findings.
    const linearTrack: IAutoMovieTrack = {
      channel: { kind: "node", node: "extra-7", path: "translation" },
      interpolation: "linear",
      times: [0, 1],
      values: [0, 0, 0, 1, 2, -0.5],
    };
    const rotTrack: IAutoMovieTrack = {
      channel: { kind: "node", node: "extra-7", path: "rotation" },
      interpolation: "linear",
      times: [0, 1],
      values: [0, 0, 0, 1, 0, 0, 0, 1],
    };
    const directProps = { ...baseProps, clip: { id: "direct", name: null, duration: 1, loop: "none" as const, tracks: [linearTrack] } };
    const fallbackProps = { ...baseProps, clip: { id: "fallback", name: null, duration: 1, loop: "none" as const, tracks: [linearTrack, rotTrack] } };
    const rotLinks = prepareClipLinks(fallbackProps, (node, path) =>
      node === "extra-7" ? (path === "translation" ? linearTrack : path === "rotation" ? rotTrack : undefined) : undefined);
    assert.equal(declaredTravel(fallbackProps, rotLinks, compared, 1), undefined);
    const directRes = fitClip(directProps);
    const fallbackRes = fitClip(fallbackProps);
    assert.equal(directRes.success, true);
    assert.equal(fallbackRes.success, true);
    assert.deepEqual(directRes.warnings ?? [], fallbackRes.warnings ?? []);
    const readDirect = playClipFit(acceptStaged(directRes), rig);
    const readFallback = playClipFit(acceptStaged(fallbackRes), rig);
    for (const t of [0, 0.25, 0.5, 0.75, 1])
      assert.deepEqual(readDirect(t)(rig.links[0]!.id), readFallback(t)(rig.links[0]!.id));
  });

  test.each([8, 16])("keyClipPoses rejects on first exceeding channel among %i channels without reading trailing channels or running FK (#8231)", (channelCount): void => {
    const rawRig: IAutoMovieRig = {
      type: "rig",
      id: "multi-ch",
      materials: [],
      sites: [],
      links: [{ id: "root", mass: null, solids: [] }],
      channels: Array.from({ length: channelCount }, (_, i) => ({
        id: `ch-${i}`,
        unit: "1" as const,
        range: { least: -100, most: 100 },
        rest: 0,
      })),
    };
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: rawRig }));
    const links = [{ id: "root", parent: null, rest: REST }];
    const clip: IAutoMovieClip = {
      id: "clip-ch",
      name: null,
      duration: 2,
      loop: "none",
      tracks: [],
    };
    const map = {
      place: { in: { type: "world" as const }, root: TRIAL_ORIGIN, turn: AutoMovieGeometryQuaternion.identity() },
      pairs: [],
      chains: [],
      slides: [],
      channels: Array.from({ length: channelCount }, (_, i) => ({
        node: "root",
        path: "weights" as const,
        component: i,
        to: `ch-${i}`,
        factor: 1,
        offset: 0,
        error: 0.1,
      })),
      ends: [],
      contacts: [],
      scale: 1,
      pace: 1,
    };
    const frames = [0, 1, 2, 3, 4].map((time) => ({
      time,
      jumps: false,
      places: new Float64Array(3),
      turns: Float64Array.of(0, 0, 0, 1),
      mirrors: new Float64Array(1),
      numbers: new Float64Array(channelCount),
    }));
    const runWithFailingChannel = (failIndex: number) => {
      const midRaw = new Float64Array(channelCount);
      midRaw[failIndex] = 5;
      let midReads = 0;
      let sweeps = 0;
      const midValues = new Proxy(midRaw, {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++midReads;
          const value = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      // Five-frame spike [0, 0, 5, 0, 0]: zero slope at 0 and 4 so cubic from 0 to 4 misses index 2 by 5.
      const poses = [0, 1, 2, 3, 4].map((i) => ({
        root: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
        values: i === 2 ? midValues : new Float64Array(channelCount),
      }));
      const result = keyClipPoses(
        { body: "multi-ch", from: atMoment("start"), rig, links, clip: { ...clip, duration: 4 }, map, tolerance: { distance: 0.01, angle: 1, time: 0.01 } },
        frames,
        poses,
        () => new Float64Array(7),
        () => {
          ++sweeps;
          return new Float64Array(7);
        },
        [0, 4],
      );
      return { kept: result.kept, midReads, sweeps };
    };

    // Failing channel 0 must immediately reject on index 2 without reading channels 1..channelCount-1 or running FK.
    const firstFail = runWithFailingChannel(0);
    const lastFail = runWithFailingChannel(channelCount - 1);
    assert.ok(firstFail.kept.includes(2), "spike at frame 2 must be retained");
    assert.deepEqual(firstFail.kept, lastFail.kept);
    // Both runs share identical setup reads in measurePoseRate; failing at the last channel must read
    // at least (channelCount - 1) more entries on poses[2].values than failing immediately at channel 0.
    assert.ok(
      lastFail.midReads - firstFail.midReads >= channelCount - 1,
      `expected early reject to skip >= ${channelCount - 1} channel reads, got diff ${lastFail.midReads - firstFail.midReads}`,
    );
    assert.equal(firstFail.sweeps, 0);
    assert.equal(lastFail.sweeps, 0);
  });

  test("keyClipPoses and carryClipEnds enforce continuous derivative feasibility when interior samples fit exactly (#8487)", (): void => {
    // Seven samples t = 0..6 with firm keys [0, 1, 5, 6].
    // Values [-48.75, 0, 11.25, 0, -11.25, 0, 48.75] give 3-point Lagrange endpoint slopes r[1]=r[5]=30
    // so the [1, 5] Hermite cubic H(u) = 120 * u * (u - 1) * (2u - 1) hits samples 2, 3, 4 with zero
    // sample error, while differing from the unreduced [2, 3] cubic by 0.3515625 > 0.25 at t = 2.25.
    const values = [-48.75, 0, 11.25, 0, -11.25, 0, 48.75];
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig() }));
    const links = [{ id: "root", parent: null, rest: REST }];
    const clip: IAutoMovieClip = { id: "deriv", name: null, duration: 6, loop: "none", tracks: [] };
    const map = {
      place: { in: { type: "world" as const }, root: TRIAL_ORIGIN, turn: AutoMovieGeometryQuaternion.identity() },
      pairs: [],
      chains: [],
      slides: [],
      channels: [],
      ends: [],
      contacts: [],
      scale: 1,
      pace: 1,
    };
    const frames = values.map((_, time) => ({
      time,
      jumps: false,
      places: new Float64Array(3),
      turns: Float64Array.of(0, 0, 0, 1),
      mirrors: new Float64Array(1),
      numbers: new Float64Array(),
    }));
    const poses = values.map((deg) => ({
      root: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
      values: Float64Array.of(deg),
    }));
    const jointResult = keyClipPoses(
      { body: "deriv", from: atMoment("start"), rig, links, clip, map, tolerance: { distance: 0.05, angle: 0.25, time: 0.001 } },
      frames,
      poses,
      (i) => sweepClipPose(rig, poses[i]!),
      (pose) => sweepClipPose(rig, pose),
      [0, 1, 5, 6],
    );
    assert.ok(
      jointResult.kept.length > 4,
      `expected continuous derivative check to retain interior joint keys, got ${jointResult.kept.join(",")}`,
    );

    // Positive control: a true constant-rate linear motion on [1, 5] matches both samples and derivatives,
    // so keyClipPoses drops all interior keys [2, 3, 4] and keeps only firm [0, 1, 5, 6].
    const linearPoses = values.map((_, t) => ({
      root: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
      values: Float64Array.of(2 * t),
    }));
    const linearResult = keyClipPoses(
      { body: "deriv", from: atMoment("start"), rig, links, clip, map, tolerance: { distance: 0.05, angle: 0.25, time: 0.001 } },
      frames,
      linearPoses,
      (i) => sweepClipPose(rig, linearPoses[i]!),
      (pose) => sweepClipPose(rig, pose),
      [0, 1, 5, 6],
    );
    assert.deepEqual(linearResult.kept, [0, 1, 5, 6]);

    // Same continuous derivative witness through carryClipEnds (x-position in metres, tolerance.distance = 0.25).
    const endRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1]) }));
    const endProps = {
      body: "end-deriv",
      from: atMoment("start"),
      rig: endRig,
      links: [
        { id: "root", parent: null, rest: REST },
        { id: "link-0", parent: "root", rest: REST },
        { id: "link-1", parent: "link-0", rest: { ...REST, translation: { x: 0, y: -1, z: 0 } } },
      ],
      clip,
      map: {
        ...map,
        ends: [{ end: "chain", carrier: "root", tip: { link: "link-1", at: TRIAL_ORIGIN } }],
      },
      tolerance: { distance: 0.25, angle: 0.25, time: 0.001 },
    };
    const endLinks = prepareClipLinks(endProps);
    const comparedEnd = {
      time: 0,
      jumps: false,
      numbers: new Float64Array(),
      ...sweepClipLinks(endLinks, ({ rest, compare }) => ({ ...rest, rotation: compare })),
    };
    const restedEnd = sweepClipPose(endRig, {
      root: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
      values: new Float64Array(endRig.coordinates.length),
    });
    const endFrames = values.map((x, time) => ({
      time,
      jumps: false,
      places: Float64Array.of(0, 0, 0, 0, 0, 0, x, -1, 0),
      turns: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
      mirrors: Float64Array.of(1, 1, 1),
      numbers: new Float64Array(),
    }));
    const endFindings: Parameters<typeof carryClipEnds>[6] = [];
    const endWays = carryClipEnds(
      endProps,
      endLinks,
      comparedEnd,
      endFrames,
      restedEnd,
      [0, 1, 5, 6],
      endFindings,
    );
    assert.deepEqual(endFindings, []);
    assert.equal(endWays.length, 1);
    assert.ok(
      endWays[0]!.keys.length > 4,
      `expected carryClipEnds continuous derivative check to retain interior keys, got ${endWays[0]!.keys.length}`,
    );

    // Positive control for carryClipEnds: linear motion matches both sample positions and velocities,
    // so carryClipEnds drops all interior keys [2, 3, 4] and keeps only firm [0, 1, 5, 6].
    const linearEndFrames = values.map((_, time) => ({
      time,
      jumps: false,
      places: Float64Array.of(0, 0, 0, 0, 0, 0, 0.2 * time, -1, 0),
      turns: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
      mirrors: Float64Array.of(1, 1, 1),
      numbers: new Float64Array(),
    }));
    const linearEndWays = carryClipEnds(
      endProps,
      endLinks,
      comparedEnd,
      linearEndFrames,
      restedEnd,
      [0, 1, 5, 6],
      [],
    );
    assert.equal(linearEndWays.length, 1);
    assert.deepEqual(linearEndWays[0]!.keys.map(({ time }) => time), [0, 1, 5, 6]);
  });

  test("keyClipPoses certifies Lipschitz continuous error up to the 0.5 deg / 0.5% local extent policy without FK sweeps", (): void => {
    // 1-link arm of local characteristic extent L = 1.0 m placed far from world origin (1000, -500, 250)
    // so positional percentage error is measured strictly against local limb extent (0.5% * 1.0 m = 0.005 m),
    // never world-origin magnitude.
    const limbExtent = 1.0;
    const farOrigin = { position: { x: 1000, y: -500, z: 250 }, rotation: AutoMovieGeometryQuaternion.identity() };
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig() }));
    const links = [{ id: "root", parent: null, rest: REST }];
    const map = {
      place: { in: { type: "world" as const }, root: farOrigin, turn: AutoMovieGeometryQuaternion.identity() },
      pairs: [],
      chains: [],
      slides: [],
      channels: [],
      ends: [],
      contacts: [],
      scale: 1,
      pace: 1,
    };
    const makeFrames = (times: readonly number[]) => times.map((time) => ({
      time,
      jumps: false,
      places: new Float64Array(3),
      turns: Float64Array.of(0, 0, 0, 1),
      mirrors: new Float64Array(1),
      numbers: new Float64Array(),
    }));
    const evalCubic = (a: number, da: number, b: number, db: number, h: number, u: number): number => {
      const u2 = u * u;
      const u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * da + (-2 * u3 + 3 * u2) * b + (u3 - u2) * h * db;
    };
    const zQuat = (deg: number): readonly [number, number, number, number] => {
      const half = (deg * Math.PI) / 360;
      return [0, 0, Math.sin(half), Math.cos(half)];
    };
    const evalPublishedQAngleDeg = (
      q0: readonly [number, number, number, number],
      w0Rad: number,
      q1: readonly [number, number, number, number],
      w1Rad: number,
      h: number,
      u: number,
    ): number => {
      // Independent normalized-cubic quaternion evaluator (matching joinClipTurns without calling production helpers).
      const sign = q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3] < 0 ? -1 : 1;
      const e2 = sign * q1[2];
      const e3 = sign * q1[3];
      const dq0z = 0.5 * w0Rad * q0[3];
      const dq0w = -0.5 * w0Rad * q0[2];
      const dq1z = 0.5 * w1Rad * e3;
      const dq1w = -0.5 * w1Rad * e2;
      const pz = evalCubic(q0[2], dq0z, e2, dq1z, h, u);
      const pw = evalCubic(q0[3], dq0w, e3, dq1w, h, u);
      const norm = Math.sqrt(pz * pz + pw * pw);
      return (2 * Math.atan2(pz / norm, pw / norm) * 180) / Math.PI;
    };
    // Exact analytic link-tip position and total angle for makeRig() (Z-turn arm hanging to (0, -L, 0)).
    const analyticTip = (rx: number, ry: number, rz: number, rootDeg: number, jointDeg: number, L: number) => {
      const totalRad = ((rootDeg + jointDeg) * Math.PI) / 180;
      return {
        x: rx + L * Math.sin(totalRad),
        y: ry - L * Math.cos(totalRad),
        z: rz,
        angleDeg: rootDeg + jointDeg,
      };
    };
    // Measure max error between an independent analytic source curve and the final published piecewise cubic
    // across both sample instants AND off-grid Hermite extrema (solving cubic derivative roots + dense grid).
    const measurePublishedVsSource = (
      times: readonly number[],
      result: ReturnType<typeof keyClipPoses>,
      sourceAt: (t: number) => { readonly rx: number; readonly ry: number; readonly rz: number; readonly rootDeg: number; readonly jointDeg: number; readonly length: number },
      lengthAtPublished: (segFrom: number, segTo: number, u: number) => number,
      referenceExtent: number = limbExtent,
    ): { readonly maxAngleDeg: number; readonly maxPosErr: number; readonly withinPosition: boolean; readonly withinRotation: boolean } => {
      let maxAngleDeg = 0;
      let maxPosErr = 0;
      let withinPosition = true;
      let withinRotation = true;
      for (let s = 0; s + 1 < result.kept.length; ++s) {
        const a = result.kept[s]!;
        const b = result.kept[s + 1]!;
        const t0 = times[a]!;
        const t1 = times[b]!;
        const h = t1 - t0;
        const pa = result.poses[a]!;
        const pb = result.poses[b]!;
        const ra = result.rates[a]!;
        const rb = result.rates[b]!;
        const q0: readonly [number, number, number, number] = [pa.root[3]!, pa.root[4]!, pa.root[5]!, pa.root[6]!];
        const q1: readonly [number, number, number, number] = [pb.root[3]!, pb.root[4]!, pb.root[5]!, pb.root[6]!];
        const arrival = rb.incomingTravel ?? rb.travel;
        const sampleCount = 64;
        for (let step = 0; step <= sampleCount; ++step) {
          const u = step / sampleCount;
          const t = t0 + u * h;
          const rx = evalCubic(pa.root[0]!, ra.travel[0]!, pb.root[0]!, arrival[0]!, h, u);
          const ry = evalCubic(pa.root[1]!, ra.travel[1]!, pb.root[1]!, arrival[1]!, h, u);
          const rz = evalCubic(pa.root[2]!, ra.travel[2]!, pb.root[2]!, arrival[2]!, h, u);
          const rootDeg = evalPublishedQAngleDeg(q0, ra.turning[2]!, q1, rb.turning[2]!, h, u);
          const jointDeg = evalCubic(pa.values[0]!, ra.values[0]!, pb.values[0]!, rb.values[0]!, h, u);
          const pubTip = analyticTip(rx, ry, rz, rootDeg, jointDeg, lengthAtPublished(a, b, u));
          const src = sourceAt(t);
          const refTip = analyticTip(src.rx, src.ry, src.rz, src.rootDeg, src.jointDeg, src.length);
          const dx = pubTip.x - refTip.x;
          const dy = pubTip.y - refTip.y;
          const dz = pubTip.z - refTip.z;
          const posErr = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const angErr = Math.abs(pubTip.angleDeg - refTip.angleDeg);
          const [pqx, pqy, pqz, pqw] = zQuat(pubTip.angleDeg);
          const [rqx, rqy, rqz, rqw] = zQuat(refTip.angleDeg);
          if (!AutoMovieGeometryTolerance.withinPosition(pubTip, refTip, referenceExtent))
            withinPosition = false;
          if (
            !AutoMovieGeometryTolerance.withinRotation(
              { x: pqx, y: pqy, z: pqz, w: pqw },
              { x: rqx, y: rqy, z: rqz, w: rqw },
            )
          ) {
            withinRotation = false;
          }
          if (posErr > maxPosErr) maxPosErr = posErr;
          if (angErr > maxAngleDeg) maxAngleDeg = angErr;
        }
      }
      return { maxAngleDeg, maxPosErr, withinPosition, withinRotation };
    };

    // Source curve: smooth C^1 bump peak * sin^2(pi * t / 4) on [0, 4] (exact analytic values & slopes).
    // At t = [0, 1, 2, 3, 4], sin^2(pi*t/4) = [0, 0.5, 1, 0.5, 0]; with zero endpoint slopes,
    // exact Hermite extremum of the difference on [0, 4] occurs at t = 2 with value `peak`.
    const runBump = (
      peakDeg: number,
      peakRootX: number,
      tolerance: { readonly distance: number; readonly angle: number; readonly time: number },
      times: readonly number[] = [0, 1, 2, 3, 4],
    ) => {
      const duration = times.at(-1)!;
      const bump = (t: number): number => {
        const s = Math.sin((Math.PI * t) / duration);
        return s * s * s * s; // sin^4(pi t / T): zero value and zero derivative at 0 and T, peak 1 at T/2, values [0, 0.25, 1, 0.25, 0] at quarters
      };
      const frames = makeFrames(times);
      const poses = times.map((t) => ({
        root: Float64Array.of(1000 + peakRootX * bump(t), -500, 250, 0, 0, 0, 1),
        values: Float64Array.of(peakDeg * bump(t)),
      }));
      let bodyAtCalls = 0;
      let sweepCalls = 0;
      const clip: IAutoMovieClip = { id: "policy-clip", name: null, duration, loop: "none", tracks: [] };
      const result = keyClipPoses(
        { body: "policy-clip", from: atMoment("start"), rig, links, clip, map, tolerance },
        frames,
        poses,
        (i) => {
          ++bodyAtCalls;
          return sweepClipPose(rig, poses[i]!);
        },
        (pose) => {
          ++sweepCalls;
          return sweepClipPose(rig, pose);
        },
        [0, times.length - 1],
      );
      const published = measurePublishedVsSource(
        times,
        result,
        (t) => ({
          rx: 1000 + peakRootX * bump(t),
          ry: -500,
          rz: 250,
          rootDeg: 0,
          jointDeg: peakDeg * bump(t),
          length: limbExtent,
        }),
        () => limbExtent,
      );
      return {
        kept: result.kept,
        reportedDist: result.distance,
        reportedAngle: result.angle,
        bodyAtCalls,
        sweepCalls,
        ...published,
      };
    };

    const policyTol = { distance: 0.005 * limbExtent, angle: 0.5, time: 0.001 };
    // 1. Below & near policy limit (0.28 deg -> 0.489% of L = 1 m): drops interior keys with ZERO bodyAt and ZERO sweep calls.
    const within = runBump(0.28, 0, policyTol);
    assert.deepEqual(within.kept, [0, 4]);
    assert.equal(within.withinPosition, true);
    assert.equal(within.withinRotation, true);
    assert.ok(within.maxAngleDeg > 0.25 && within.maxAngleDeg <= 0.5);
    assert.ok(within.maxPosErr > 0.004 && within.maxPosErr <= 0.005 * limbExtent);
    assert.equal(within.bodyAtCalls, 0);
    assert.equal(within.sweepCalls, 0);
    // Reported error on Lipschitz fast path is the conservative upper bound (>= actual analytic error, <= tol).
    assert.ok(within.reportedDist >= within.maxPosErr - 1e-12 && within.reportedDist <= policyTol.distance);
    assert.ok(within.reportedAngle >= within.maxAngleDeg - 1e-12 && within.reportedAngle <= policyTol.angle);

    // 2. Exact inclusive boundaries: just below, EXACTLY AT 0.5 deg / 0.5% (0.005 m), and just above,
    // verified through the shared AutoMovieGeometryTolerance comparator (including exact 0.5 deg admission
    // and strict rejection at 0.501 deg) alongside independent analytic references.
    const zQuatObj = (deg: number) => {
      const [qx, qy, qz, qw] = zQuat(deg);
      return { x: qx, y: qy, z: qz, w: qw };
    };
    assert.equal(AutoMovieGeometryTolerance.withinRotation(zQuatObj(0.5), AutoMovieGeometryQuaternion.identity()), true);
    assert.equal(AutoMovieGeometryTolerance.withinRotation(zQuatObj(0.501), AutoMovieGeometryQuaternion.identity()), false);

    const belowAngle = runBump(0.499, 0, { distance: 0.02, angle: 0.5, time: 0.001 });
    assert.deepEqual(belowAngle.kept, [0, 4]);
    assert.equal(belowAngle.withinRotation, true);
    assert.equal(belowAngle.bodyAtCalls, 0);
    assert.equal(belowAngle.sweepCalls, 0);
    const exactAngle = runBump(0.5, 0, { distance: 0.02, angle: 0.5, time: 0.001 });
    assert.deepEqual(exactAngle.kept, [0, 4]);
    assert.equal(exactAngle.withinRotation, true);
    assert.ok(Math.abs(exactAngle.maxAngleDeg - 0.5) < 1e-12);
    const aboveAngle = runBump(0.501, 0, { distance: 0.02, angle: 0.5, time: 0.001 });
    assert.ok(aboveAngle.kept.includes(2));
    assert.equal(aboveAngle.withinRotation, true);
    assert.ok(aboveAngle.maxAngleDeg <= 0.5);

    const belowPos = runBump(0, 0.00499, policyTol);
    assert.deepEqual(belowPos.kept, [0, 4]);
    assert.equal(belowPos.withinPosition, true);
    assert.equal(belowPos.withinRotation, true);
    assert.equal(belowPos.bodyAtCalls, 0);
    assert.equal(belowPos.sweepCalls, 0);
    const exactPos = runBump(0, 0.005, policyTol);
    assert.deepEqual(exactPos.kept, [0, 4]);
    assert.equal(exactPos.withinPosition, true);
    assert.equal(exactPos.withinRotation, true);
    assert.ok(Math.abs(exactPos.maxPosErr - 0.005) < 1e-12);
    const abovePos = runBump(0, 0.00501, policyTol);
    assert.ok(abovePos.kept.includes(2));
    assert.equal(abovePos.withinPosition, true);
    assert.equal(abovePos.withinRotation, true);
    assert.ok(abovePos.maxPosErr <= 0.005);

    // 3. Explicit tighter user constraint (0.1 deg, 0.001 m) on the same 0.28 deg bump is strictly honored.
    const strict = runBump(0.28, 0, { distance: 0.001, angle: 0.1, time: 0.001 });
    assert.ok(strict.kept.includes(2));
    assert.ok(strict.maxAngleDeg <= 0.1 && strict.maxPosErr <= 0.001);

    // 4. Opposed root + joint control: root translates +0.003 m while joint turns -0.1718873 deg (-0.003 m tip move),
    // cancelling tip displacement to ~4.5e-6 m while base/part-0 translate +0.003 m and Lipschitz sums 0.006 m > 0.005 m.
    // Must force FK fallback (bodyAt > 0, sweep > 0), accept [0, 4], and report exact FK distance (0.003 m, half the 0.006 m bound).
    const opposed = runBump(-0.1718873385, 0.003, policyTol);
    assert.deepEqual(opposed.kept, [0, 4]);
    assert.equal(opposed.withinPosition, true);
    assert.equal(opposed.withinRotation, true);
    assert.ok(opposed.bodyAtCalls > 0 && opposed.sweepCalls > 0, "opposed control must fall back to FK");
    assert.ok(Math.abs(opposed.reportedDist - 0.003) < 1e-9, `FK reported distance (${opposed.reportedDist}) must equal exact 0.003 m link shift (half the 0.006 m Lipschitz bound)`);
    assert.ok(opposed.maxPosErr < 1e-4 && opposed.maxAngleDeg <= 0.5);

    // 5. Aligned root rotation rate + joint rotation rate between samples on nonuniform times:
    // On times = [0, 0.5, 1.0, 1.8, 2.0, 2.2, 3.0, 3.5, 4.0] with wave = [0, 0, 0, 0.16, 0, -0.16, 0, 0, 0]:
    // - Endpoint values and 3-point slopes at 0 and 4 are identically 0, so the merged cubic on [0, 4] is 0.
    // - At t = 1.8 (leftWidth = 0.8, rightWidth = 0.2), 3-point Lagrange slope is -0.60 deg/s per axis,
    //   giving Bernstein inner control error (0.8 / 3) * 0.60 = 0.16 deg per axis on [1.0, 1.8].
    // - Sampled error at every instant is at most 0.32 deg <= 0.5 deg.
    // - Root alone (0.32 deg) and joint alone (0.32 deg) each stay <= 0.5 deg and collapse to [0, 8] with 0 sweeps.
    // - Omitting root rotational rate would compute only 0.32 + 0.16 = 0.48 deg <= 0.5 deg and falsely collapse!
    // - Combining root + joint rotational rates yields 0.32 + 0.16 + 0.16 = 0.64 deg > 0.5 deg and rejects [0, 8].
    {
      const times = [0, 0.5, 1.0, 1.8, 2.0, 2.2, 3.0, 3.5, 4.0];
      const wave = [0, 0, 0, 0.16, 0, -0.16, 0, 0, 0];
      const frames = makeFrames(times);
      const runAligned = (rootScale: number, jointScale: number) => {
        const poses = wave.map((w) => {
          const [qx, qy, qz, qw] = zQuat(rootScale * w);
          return { root: Float64Array.of(1000, -500, 250, qx, qy, qz, qw), values: Float64Array.of(jointScale * w) };
        });
        let bodyAtCalls = 0;
        let sweepCalls = 0;
        const clip: IAutoMovieClip = { id: "aligned-rates", name: null, duration: 4, loop: "none", tracks: [] };
        const res = keyClipPoses(
          { body: "aligned-rates", from: atMoment("start"), rig, links, clip, map, tolerance: { distance: 0.05, angle: 0.5, time: 0.001 } },
          frames,
          poses,
          (i) => { ++bodyAtCalls; return sweepClipPose(rig, poses[i]!); },
          (pose) => { ++sweepCalls; return sweepClipPose(rig, pose); },
          [0, 8],
        );
        return { res, bodyAtCalls, sweepCalls };
      };
      const aligned = runAligned(1, 1);
      assert.ok(aligned.res.kept.length > 2, `aligned root + joint rotational rate error (0.64 deg > 0.5 deg) must not collapse to [0, 8], got ${aligned.res.kept.join(",")}`);
      const rootOnly = runAligned(1, 0);
      assert.deepEqual(rootOnly.res.kept, [0, 8]);
      assert.equal(rootOnly.bodyAtCalls, 0);
      assert.equal(rootOnly.sweepCalls, 0);
      const jointOnly = runAligned(0, 1);
      assert.deepEqual(jointOnly.res.kept, [0, 8]);
      assert.equal(jointOnly.bodyAtCalls, 0);
      assert.equal(jointOnly.sweepCalls, 0);
    }

    // 6. Nonuniform time spacing ([0, 0.2, 1.2, 2.2, 2.4]): verifies asymmetric leftWidth/rightWidth rate bounds.
    {
      const nonUniformTimes = [0, 0.2, 1.2, 2.2, 2.4];
      const nuWithin = runBump(0.2, 0, policyTol, nonUniformTimes);
      assert.deepEqual(nuWithin.kept, [0, 4]);
      assert.equal(nuWithin.withinPosition, true);
      assert.equal(nuWithin.withinRotation, true);
      assert.equal(nuWithin.bodyAtCalls, 0);
      assert.equal(nuWithin.sweepCalls, 0);
      assert.ok(nuWithin.maxAngleDeg > 0.19 && nuWithin.maxAngleDeg <= 0.5 && nuWithin.maxPosErr <= 0.005 * limbExtent);

      const nuAbove = runBump(0.65, 0, policyTol, nonUniformTimes);
      assert.ok(nuAbove.kept.includes(2));
      assert.equal(nuAbove.withinPosition, true);
      assert.equal(nuAbove.withinRotation, true);
      assert.ok(nuAbove.maxAngleDeg <= 0.5 && nuAbove.maxPosErr <= 0.005 * limbExtent);
    }

    // 7. Incoming slope (`incoming` map) on root travel: a corner in incomingTravel at t = 2 (not in firm)
    // creates a real Hermite excursion on [1, 2] even when root positions at [0, 1, 2, 3, 4] are all zero.
    {
      const times = [0, 1, 2, 3, 4];
      const frames = makeFrames(times);
      const poses = times.map(() => ({
        root: Float64Array.of(1000, -500, 250, 0, 0, 0, 1),
        values: Float64Array.of(0),
      }));
      const travel = times.map(() => Float64Array.of(0, 0, 0));
      const incoming = new Map<number, Float64Array>([[2, Float64Array.of(0.06, 0, 0)]]);
      const clip: IAutoMovieClip = { id: "incoming-slope", name: null, duration: 4, loop: "none", tracks: [] };
      const withIncoming = keyClipPoses(
        { body: "incoming-slope", from: atMoment("start"), rig, links, clip, map, tolerance: policyTol },
        frames,
        poses,
        (i) => sweepClipPose(rig, poses[i]!),
        (pose) => sweepClipPose(rig, pose),
        [0, 4],
        undefined,
        undefined,
        travel,
        undefined,
        undefined,
        incoming,
      );
      assert.ok(withIncoming.kept.includes(2), `incoming slope corner at t=2 must retain key 2, got ${withIncoming.kept.join(",")}`);
      // Control without incoming slope collapses to [0, 4].
      const withoutIncoming = keyClipPoses(
        { body: "incoming-slope", from: atMoment("start"), rig, links, clip, map, tolerance: policyTol },
        frames,
        poses,
        (i) => sweepClipPose(rig, poses[i]!),
        (pose) => sweepClipPose(rig, pose),
        [0, 4],
        undefined,
        undefined,
        travel,
      );
      assert.deepEqual(withoutIncoming.kept, [0, 4]);
    }

    // 8. Prismatic child with and without a range on the fast path, and offset site forcing fallback.
    {
      const makePrismaticRig = (bounded: boolean) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({
        rig: createChain([0.5, 0.5], (j) => j === 0
          ? { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -90, most: 90 }, rest: 0 }] }
          : { type: "axes", axes: [{ id: "slide", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: bounded ? { least: -0.25, most: 0.25 } : null, rest: 0 }] }),
      }));
      const times = [0, 1, 2, 3, 4];
      const frames = makeFrames(times);
      const bump = (t: number): number => {
        const s = Math.sin((Math.PI * t) / 4);
        return s * s * s * s;
      };
      const poses = times.map((t) => ({
        root: Float64Array.of(1000, -500, 250, 0, 0, 0, 1),
        values: Float64Array.of(0.12 * bump(t), 0.001 * bump(t)),
      }));
      const clip: IAutoMovieClip = { id: "prismatic", name: null, duration: 4, loop: "none", tracks: [] };

      const runPrismatic = (bounded: boolean) => {
        const pRig = makePrismaticRig(bounded);
        let bodyAtCalls = 0;
        let sweepCalls = 0;
        const res = keyClipPoses(
          { body: "prismatic", from: atMoment("start"), rig: pRig, links, clip, map, tolerance: policyTol },
          frames,
          poses,
          (i) => { ++bodyAtCalls; return sweepClipPose(pRig, poses[i]!); },
          (pose) => { ++sweepCalls; return sweepClipPose(pRig, pose); },
          [0, 4],
        );
        const pub = measurePublishedVsSource(
          times,
          res,
          (t) => ({ rx: 1000, ry: -500, rz: 250, rootDeg: 0, jointDeg: 0.12 * bump(t), length: 1 + 0.001 * bump(t) }),
          (a, b, u) => 1 + evalCubic(
            poses[a]!.values[1]!, res.rates[a]!.values[1]!,
            poses[b]!.values[1]!, res.rates[b]!.values[1]!,
            times[b]! - times[a]!, u,
          ),
        );
        return { kept: res.kept, bodyAtCalls, sweepCalls, ...pub };
      };

      // Bounded prismatic child: downstream reach = 0.5 + 0.5 + about 0.001 m; 0.12 deg * 1.001 m + 0.001 m = 0.0031 m <= 0.005 m -> 0 FK calls!
      const boundedRes = runPrismatic(true);
      assert.deepEqual(boundedRes.kept, [0, 4]);
      assert.equal(boundedRes.withinPosition, true);
      assert.equal(boundedRes.withinRotation, true);
      assert.equal(boundedRes.bodyAtCalls, 0);
      assert.equal(boundedRes.sweepCalls, 0);
      assert.ok(boundedRes.maxPosErr <= 0.005 && boundedRes.maxAngleDeg <= 0.5);

      // Unbounded prismatic child: the recorded slide of at most 0.001 m bounds the reach, not the range, so it needs no FK either.
      const unboundedRes = runPrismatic(false);
      assert.deepEqual(unboundedRes.kept, [0, 4]);
      assert.equal(unboundedRes.withinPosition, true);
      assert.equal(unboundedRes.withinRotation, true);
      assert.equal(unboundedRes.bodyAtCalls, 0);
      assert.equal(unboundedRes.sweepCalls, 0);
      assert.ok(unboundedRes.maxPosErr <= 0.005 && unboundedRes.maxAngleDeg <= 0.5);

      // Offset site along rotation axis Z at (0, 0, -4) on part-0:
      // reach = 4.0 m so every interior sample exceeds Lipschitz (0.00727 m at t=1,3; 0.01745 m at t=2 > 0.005 m),
      // forcing FK fallback on all 3 interior samples, while actual analytic displacement is 0.000 m and angle is 0.25 deg <= 0.5 deg!
      const axialRigBase = makeRig();
      const axialRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
        rig: {
          ...axialRigBase,
          sites: [{
            ...axialRigBase.sites![0]!,
            on: { type: "link", id: "part-0", frame: { position: { x: 0, y: 0, z: -4 }, rotation: AutoMovieGeometryQuaternion.identity() } },
          }],
        },
      }));
      const axialPoses = times.map((t) => ({
        root: Float64Array.of(1000, -500, 250, 0, 0, 0, 1),
        values: Float64Array.of(0.25 * bump(t)),
      }));
      let axialBodyAt = 0;
      let axialSweep = 0;
      const axialRes = keyClipPoses(
        { body: "axial-site", from: atMoment("start"), rig: axialRig, links, clip, map, tolerance: policyTol },
        frames,
        axialPoses,
        (i) => { ++axialBodyAt; return sweepClipPose(axialRig, axialPoses[i]!); },
        (pose) => { ++axialSweep; return sweepClipPose(axialRig, pose); },
        [0, 4],
      );
      assert.deepEqual(axialRes.kept, [0, 4]);
      assert.equal(axialBodyAt, 3, "axial offset site must force FK fallback at all 3 interior samples");
      assert.ok(axialSweep >= 3, "axial offset site must run FK sweeps");
      assert.ok(axialRes.distance < 1e-12, `exact on-axis site displacement should be ~0, got ${axialRes.distance}`);
      assert.ok(Math.abs(axialRes.angle - 0.25) < 1e-12);
    }
  });
});
