import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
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
import { prepareClipBody } from "./prepareClipBody";
import { prepareClipLinks } from "./prepareClipLinks";
import { sweepClipLinks } from "./sweepClipLinks";
import { sweepClipPose } from "./sweepClipPose";
import { transferAttitudes } from "./transferAttitudes";

const REST = {
  translation: TRIAL_ORIGIN.position,
  rotation: Q.identity(),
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
          place: { in: { type: "world" as const }, root: TRIAL_ORIGIN, turn: Q.identity() },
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
      const joint = { link: 0, sources: [carrierIndex, carrierIndex] as const, share: 1, rest: Q.identity() };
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
        place: { in: { type: "world" as const }, root: TRIAL_ORIGIN, turn: Q.identity() },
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
      place: { in: { type: "world" as const }, root: TRIAL_ORIGIN, turn: Q.identity() },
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
      place: { in: { type: "world" as const }, root: TRIAL_ORIGIN, turn: Q.identity() },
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
    const farOrigin = { position: { x: 1000, y: -500, z: 250 }, rotation: Q.identity() };
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: makeRig() }));
    const links = [{ id: "root", parent: null, rest: REST }];
    const clip: IAutoMovieClip = { id: "policy-clip", name: null, duration: 4, loop: "none", tracks: [] };
    const map = {
      place: { in: { type: "world" as const }, root: farOrigin, turn: Q.identity() },
      pairs: [],
      chains: [],
      slides: [],
      channels: [],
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
      numbers: new Float64Array(),
    }));
    // Smooth bump of amplitude `peakDeg` at t = 2 with zero endpoint angles and slopes at 0 and 4:
    // values = [0, 0.25 * peakDeg, peakDeg, 0.25 * peakDeg, 0] gives:
    // - at t = 2: diff = peakDeg, rate = 0, slope = 0 -> contAngle = peakDeg, contDist = peakDeg * pi/180 * 1.0
    // - at t = 1, 3: diff = 0.25 * peakDeg, rate = ±0.5 * peakDeg, slope = 0 -> contAngle = (0.25 + 0.5/3) * peakDeg ≈ 0.4167 * peakDeg.
    // Note: 0.28 deg moves a 1 m tip by 0.28 * pi/180 = 0.004887 m (0.4887% <= 0.5% of limbExtent)
    // and sits in (0.5 * tol, 1.0 * tol] for policy tol = { distance: 0.005, angle: 0.5 }.
    const runBump = (peakDeg: number, tolerance: { readonly distance: number; readonly angle: number; readonly time: number }) => {
      const angles = [0, 0.25 * peakDeg, peakDeg, 0.25 * peakDeg, 0];
      const poses = angles.map((deg) => ({
        root: Float64Array.of(1000, -500, 250, 0, 0, 0, 1),
        values: Float64Array.of(deg),
      }));
      let sweeps = 0;
      const result = keyClipPoses(
        { body: "policy-clip", from: atMoment("start"), rig, links, clip, map, tolerance },
        frames,
        poses,
        (i) => {
          ++sweeps;
          return sweepClipPose(rig, poses[i]!);
        },
        (pose) => {
          ++sweeps;
          return sweepClipPose(rig, pose);
        },
        [0, 4],
      );
      // Independent FK reference accuracy check across all samples against the kept piecewise cubic.
      const placeBody = prepareClipBody(rig);
      let maxAngleDeg = 0;
      let maxPosErr = 0;
      for (let i = 0; i < poses.length; ++i) {
        const ref = sweepClipPose(rig, poses[i]!);
        const refPlaced = placeBody(ref);
        // Find kept segment containing sample i
        let seg = 0;
        while (seg + 1 < result.kept.length && result.kept[seg + 1]! < i) ++seg;
        const a = result.kept[seg]!;
        const b = result.kept[seg + 1]!;
        const u = b === a ? 0 : (i - a) / (b - a);
        const h00 = 2 * u * u * u - 3 * u * u + 1;
        const h10 = (u * u * u - 2 * u * u + u) * (b - a);
        const h01 = -2 * u * u * u + 3 * u * u;
        const h11 = (u * u * u - u * u) * (b - a);
        const approxDeg =
          h00 * poses[a]!.values[0]! +
          h10 * result.rates[a]!.values[0]! +
          h01 * poses[b]!.values[0]! +
          h11 * result.rates[b]!.values[0]!;
        const approx = sweepClipPose(rig, { root: poses[i]!.root, values: Float64Array.of(approxDeg) });
        const approxPlaced = placeBody(approx);
        const dx = approxPlaced.sites[0]! - refPlaced.sites[0]!;
        const dy = approxPlaced.sites[1]! - refPlaced.sites[1]!;
        const dz = approxPlaced.sites[2]! - refPlaced.sites[2]!;
        const tipDist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const angDeg = (Q.angle(
          { x: approx[10]!, y: approx[11]!, z: approx[12]!, w: approx[13]! },
          { x: ref[10]!, y: ref[11]!, z: ref[12]!, w: ref[13]! },
        ) * 180) / Math.PI;
        if (tipDist > maxPosErr) maxPosErr = tipDist;
        if (angDeg > maxAngleDeg) maxAngleDeg = angDeg;
      }
      return { kept: result.kept, sweeps, maxAngleDeg, maxPosErr };
    };

    const policyTol = { distance: 0.005 * limbExtent, angle: 0.5, time: 0.001 };
    // Below & near policy limit (0.28 deg -> 0.489% of L = 1 m, strictly inside (0.5*tol, 1.0*tol]):
    // drops all interior keys with nonzero approximation and ZERO FK sweeps!
    const within = runBump(0.28, policyTol);
    assert.deepEqual(within.kept, [0, 4]);
    assert.ok(within.maxAngleDeg > 0.25 && within.maxAngleDeg <= 0.5);
    assert.ok(within.maxPosErr > 0.004 && within.maxPosErr <= 0.005 * limbExtent);
    assert.equal(within.sweeps, 0, `expected 0 FK sweeps when Lipschitz bound certifies <= policy tol, got ${within.sweeps}`);

    // At rotation policy limit with larger distance budget (0.499 deg <= 0.5 deg): still 0 FK sweeps and nonzero approximation.
    const atAngleLimit = runBump(0.499, { distance: 0.05, angle: 0.5, time: 0.001 });
    assert.deepEqual(atAngleLimit.kept, [0, 4]);
    assert.ok(atAngleLimit.maxAngleDeg > 0.49 && atAngleLimit.maxAngleDeg <= 0.5);
    assert.equal(atAngleLimit.sweeps, 0);

    // Above policy limit (0.65 deg > 0.5 deg and 0.0113 m > 0.005 m): rejects merge and retains key 2.
    const above = runBump(0.65, policyTol);
    assert.ok(above.kept.includes(2), `expected > 0.5 deg bump to keep key 2, got ${above.kept.join(",")}`);
    assert.ok(above.maxAngleDeg <= 0.5 && above.maxPosErr <= 0.005 * limbExtent);

    // Explicit tighter user constraint (0.1 deg, 0.001 m) on the same 0.28 deg bump is strictly honored.
    const strict = runBump(0.28, { distance: 0.001, angle: 0.1, time: 0.001 });
    assert.ok(strict.kept.includes(2), `expected tighter user tolerance to keep key 2, got ${strict.kept.join(",")}`);
    assert.ok(strict.maxAngleDeg <= 0.1 && strict.maxPosErr <= 0.001);
  });
});
