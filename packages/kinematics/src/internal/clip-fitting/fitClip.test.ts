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
import { fitClip } from "./fitClip";
import { prepareClipLinks } from "./prepareClipLinks";
import { sweepClipLinks } from "./sweepClipLinks";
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

describe("Direct carrier translation compact frame storage (#8530)", (): void => {
  test.each([16, 32])("allocates O(T) carrier places independent of %i source links and preserves bit parity", (linkCount): void => {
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
      // Direct carrier travel must store only 3 doubles per frame (total 3*T, independent of linkCount L).
      const direct = declaredTravel(props, preparedLinks, compared, 1);
      assert.ok(direct !== undefined);
      assert.equal(direct.length, frameCount);
      let totalDoubles = 0;
      for (const frame of direct) {
        assert.equal(frame.carrierOnly, true);
        assert.equal(frame.places.length, 3);
        totalDoubles += frame.places.length;
      }
      assert.equal(totalDoubles, 3 * frameCount);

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
      const fitted = acceptStaged(fitClip(props));
      const read = playClipFit(fitted, rig);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const pos = read(t)(rig.links[0]!.id).position;
        assert.ok(Math.abs(pos.x - t) <= 0.001);
        assert.ok(Math.abs(pos.y - 2 * t) <= 0.001);
        assert.ok(Math.abs(pos.z + 0.5 * t) <= 0.001);
      }
    }
  });

  test("reuses compact 3-double buffers for static and step carriers and rejects rotated carriers", (): void => {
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

    // Static carrier: shares a single 3-double subarray view across endpoints.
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
    assert.equal(stillFrames[0]!.places.length, 3);
    assert.equal(stillFrames[0]!.places, stillFrames[1]!.places);

    // Step carrier: pre-cut and post-cut frames sharing a step key share the same 3-double array.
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
    const distinctBuffers = new Set(stepFrames.map((f) => f.places));
    assert.equal(distinctBuffers.size, 3);
    for (const frame of stepFrames) {
      assert.equal(frame.carrierOnly, true);
      assert.equal(frame.places.length, 3);
    }

    // Positive control: adding a rotation track disables declaredTravel.
    const rotTrack: IAutoMovieTrack = {
      channel: { kind: "node", node: "extra-7", path: "rotation" },
      interpolation: "linear",
      times: [0, 1],
      values: [0, 0, 0, 1, 0, 0, 0, 1],
    };
    const rotProps = { ...baseProps, clip: { id: "rot", name: null, duration: 1, loop: "none" as const, tracks: [rotTrack] } };
    const rotLinks = prepareClipLinks(rotProps, (node, path) =>
      node === "extra-7" && path === "rotation" ? rotTrack : undefined);
    assert.equal(declaredTravel(rotProps, rotLinks, compared, 1), undefined);
  });
});
