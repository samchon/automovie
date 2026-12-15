import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { auditStanceMotion } from "../test/motions/auditStanceMotion";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import { prepareEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/prepareEnteringFrame";
import { prepareTravel } from "./auto-movie-motion-human-audit-tangle-margin/prepareTravel";
import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";
import type { IHumanAuditPartners } from "./IHumanAuditPartners";
import { measureHumanAuditPartnerPair } from "./measureHumanAuditPartnerPair";
import { placeHumanAuditPartners } from "./placeHumanAuditPartners";
import { prepareHumanAuditPartnerGrid } from "./prepareHumanAuditPartnerGrid";

describe("placeHumanAuditPartners", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Twelve average men in the quiet stance for 1 s, read at 4 Hz: a row of
  // ten two metres apart, and two beside it of whom the first walks into the
  // second at 1 m/s from a metre away, standing in its place at the end.
  const times: number[] = readHumanAuditSampleTimes(0, 1, 4);
  const people: IAutoMovieMotionHumanAuditPartner.IPerson[] = Array.from(
    { length: 12 },
    (_: unknown, i: number): IAutoMovieMotionHumanAuditPartner.IPerson => ({
      subject: `p${i}`,
      body,
    }),
  );
  const at = (i: number, t: number) =>
    i === 0
      ? { x: 1 - t, y: 0, z: -3 }
      : i === 1
        ? { x: 0, y: 0, z: -3 }
        : { x: 2 * (i - 2), y: 0, z: 0 };
  const reads: Map<string, number> = new Map();
  const motion: IAutoMovieMotionHumanAuditMotion = {
    end: 1,
    segments: () => [],
    bones: (subject: string): ((t: number) => IAutoMovieResolvedBones) => {
      const i: number = Number(subject.slice(1));
      const read = auditStanceMotion(body, { shift: (t: number) => at(i, t) }).bones(subject);
      return (t: number): IAutoMovieResolvedBones => {
        reads.set(subject, (reads.get(subject) ?? 0) + 1);
        return read(t);
      };
    },
  };
  const { placed, candidates }: IHumanAuditPartners = placeHumanAuditPartners(motion, people, times);

  test("reads and places each person once per sample, however many partners", () => {
    assert.deepEqual(
      people.map(({ subject }) => reads.get(subject)),
      people.map(() => times.length),
    );
  });

  test("measures the meeting pairs as every sample read densely would, and finds no other", () => {
    // The dense reading every pair once read: both people placed at every
    // sample, every sample read.
    const dense: IHumanAuditPartnerPlaced[] = people.map((person: IAutoMovieMotionHumanAuditPartner.IPerson) => {
      const frame = prepareEnteringFrame(body.tangle);
      const place = prepareHumanColliderPlacement(body);
      const bones = motion.bones(person.subject);
      const frames: IEnteringFrame[] = times.map((t: number) => frame(place(bones(t))));
      return {
        person,
        model: body.tangle,
        frames,
        travelled: prepareTravel(body.tangle)(frames.map(({ placed }) => placed)),
      };
    });
    const every: Uint8Array = new Uint8Array(times.length).fill(1);
    const met: Map<string, IAutoMovieMotionHumanAuditPartner.IResult> = new Map(
      candidates.map(({ one, other, meets }) => {
        const result: ReturnType<typeof measureHumanAuditPartnerPair> =
          measureHumanAuditPartnerPair(placed[one]!, placed[other]!, times, meets);
        assert.ok(result.success);
        return [`${one}+${other}`, result.value];
      }),
    );
    let deep: number = 0;
    for (let i: number = 0; i < people.length; ++i)
      for (let j: number = i + 1; j < people.length; ++j) {
        const result: ReturnType<typeof measureHumanAuditPartnerPair> =
          measureHumanAuditPartnerPair(dense[i]!, dense[j]!, times, every);
        assert.ok(result.success);
        const reference: IAutoMovieMotionHumanAuditPartner.IResult = result.value;
        assert.deepEqual(met.get(`${i}+${j}`) ?? { worst: { value: 0, time: 0, where: "none" }, pairs: [] }, reference);
        deep = Math.max(deep, reference.worst.value);
      }
    // The two who meet pass deeper than a quarter of the chest's depth, the
    // row's neighbours two metres apart never meet.
    assert.ok(deep > body.measure.chestDepth / 4);
    assert.deepEqual(
      candidates.map(({ one, other }) => [one, other]),
      [[0, 1]],
    );
  });

  test("keeps a placed frame only where its person meets another", () => {
    const pair = candidates[0]!;
    for (let k: number = 0; k < times.length; ++k) {
      assert.equal(placed[0]!.frames[k] !== undefined, pair.meets[k] === 1);
      for (let p: number = 2; p < people.length; ++p) assert.equal(placed[p]!.frames[k], undefined);
    }
  });

  test("never prepares the solids of a segment outside every partner's reach", () => {
    const left: IHumanAuditPartnerPlaced = placed[0]!;
    const right: IHumanAuditPartnerPlaced = placed[1]!;
    const first: number = candidates[0]!.meets.indexOf(1);
    const frame: IEnteringFrame = left.frames[first]!;
    // Keep a single target near the feet. The highest segment cannot touch
    // it even as the other person walks horizontally through the stance.
    const heights: number[] = frame.centres.map(({ y }) => y);
    const high: number = heights.indexOf(Math.max(...heights));
    const low: number = heights.indexOf(Math.min(...heights));
    const part: IAutoMovieMotionHumanAuditTangleModel.IPart = left.model.parts[high]!;
    const foot: IAutoMovieMotionHumanAuditTangleModel.IPart = right.model.parts[low]!;
    assert.ok(heights[high]! - heights[low]! > part.radius + foot.radius);
    let reads: number = 0;
    const watched: IAutoMovieMotionHumanAuditTangleModel.IPart = {
      ...part,
      get shapes(): readonly IAutoMoviePhysicalShape[] {
        ++reads;
        return part.shapes;
      },
    };
    const target: IHumanAuditPartnerPlaced = {
      ...right,
      model: { ...right.model, parts: [foot] },
      frames: right.frames.map((current: IEnteringFrame | undefined) =>
        current && { centres: [current.centres[low]!], placed: [current.placed[low]!] }),
      travelled: right.travelled.map((row: Float64Array): Float64Array => row.slice(low, low + 1)),
    };
    const result: ReturnType<typeof measureHumanAuditPartnerPair> = measureHumanAuditPartnerPair(
      { ...left, model: { ...left.model, parts: left.model.parts.map((p, i) => i === high ? watched : p) } },
      target,
      times,
      candidates[0]!.meets,
    );
    assert.ok(result.success);
    assert.ok(result.value.worst.value > 0);
    assert.equal(reads, 0);
  });

  test("a detour outside all meetings adds no travel between equal retained poses", () => {
    const still: IAutoMovieMotionHumanAuditMotion = auditStanceMotion(body);
    const away: IAutoMovieMotionHumanAuditMotion = auditStanceMotion(body, {
      shift: (t: number) => ({ x: t === 0 || t === 1 ? 0.44 : 3, y: 0, z: 0 }),
    });
    const both: IHumanAuditPartners = placeHumanAuditPartners(
      { ...still, bones: (s: string) => (s === "p0" ? still : away).bones(s) },
      people.slice(0, 2),
      times,
    );
    assert.deepEqual(both.candidates[0]!.meets, Uint8Array.of(1, 0, 0, 0, 1));
    const partner: IHumanAuditPartnerPlaced = both.placed[1]!;
    assert.equal(partner.travelled[2], undefined);
    assert.ok(partner.travelled[4]!.every((distance: number) => distance === 0));
  });

  test("a common translation need not prepare any additional segment pairs", () => {
    const side = (x: number) => auditStanceMotion(body, {
      shift: (t: number) => ({ x: x + t, y: 0, z: 0 }),
    });
    const a: IAutoMovieMotionHumanAuditMotion = side(0);
    const b: IAutoMovieMotionHumanAuditMotion = side(0.44);
    const both: IHumanAuditPartners = placeHumanAuditPartners(
      { ...a, bones: (s: string) => (s === "p0" ? a : b).bones(s) },
      people.slice(0, 2),
      times,
    );
    const left: IHumanAuditPartnerPlaced = both.placed[0]!;
    const right: IHumanAuditPartnerPlaced = both.placed[1]!;
    const initial = prepareHumanAuditPartnerGrid(left, right, Uint8Array.of(1));
    const moving = prepareHumanAuditPartnerGrid(left, right, both.candidates[0]!.meets);
    assert.ok(initial.forward.includes(1));
    assert.equal(moving.samples.length, times.length);
    assert.deepEqual(moving.forward, initial.forward);
    assert.deepEqual(moving.backward, initial.backward);
  });

  test("keeps the first held sample, an interior crossing and the return after a gap", () => {
    const moving: IHumanAuditPartnerPlaced = placed[0]!;
    const still: IHumanAuditPartnerPlaced = placed[1]!;
    const first: number = candidates[0]!.meets.indexOf(1);
    const enter: IEnteringFrame = moving.frames[first]!;
    const cross: IEnteringFrame = moving.frames[times.length - 1]!;
    const hold: IEnteringFrame = still.frames[first]!;
    const meets: Uint8Array = Uint8Array.of(1, 1, 1, 0, 1);
    const { samples, forward, backward }: ReturnType<typeof prepareHumanAuditPartnerGrid> =
      prepareHumanAuditPartnerGrid(
        { ...moving, frames: [enter, enter, cross, undefined, enter] },
        { ...still, frames: [hold, hold, hold, undefined, hold] },
        meets,
      );
    assert.deepEqual(samples, [0, 2, 4]);
    // All matching segments coincide at the crossing, including those
    // whose spheres are apart at both ends.
    const n: number = moving.model.parts.length;
    for (let i: number = 0; i < n; ++i) {
      assert.equal(forward[i * n + i], 1);
      assert.equal(backward[i * n + i], 1);
    }
  });
});
