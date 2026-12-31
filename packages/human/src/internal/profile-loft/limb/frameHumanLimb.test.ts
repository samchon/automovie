import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { frameHumanLimb } from "./frameHumanLimb";
import { turnHumanLimbSections } from "./turnHumanLimbSections";

const JOINTS: readonly AutoMovieVector3Tuple[] = [[0, 0, 0], [10, -300, 0], [0, -560, 60], [30, -640, 90]];
const frame: (place: number) => IHumanRigFrame = frameHumanLimb(JOINTS, [0, 0, 1]);

const near = (actual: number, expected: number, tolerance: number): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

test("the sections of a bent limb are square and follow each other without a jump", (): void => {
  let last: IHumanRigFrame = frame(-0.2);
  for (let place: number = -0.2; place <= 3.2; place += 0.01) {
    const now: IHumanRigFrame = frame(place);
    for (const axis of [now.along, now.front, now.side]) near(AutoMovieGeometrySolidVector.norm(axis), 1, 1e-9);
    near(AutoMovieGeometrySolidVector.dot(now.along, now.front), 0, 1e-9);
    near(AutoMovieGeometrySolidVector.dot(now.along, now.side), 0, 1e-9);
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(now.origin, last.origin)) < 3.1, `${place}`);
    assert.ok(AutoMovieGeometrySolidVector.dot(now.along, last.along) > 0.999 && AutoMovieGeometrySolidVector.dot(now.front, last.front) > 0.999, `${place}`);
    last = now;
  }
});

test("the middle runs through the middle of each bone and along it", (): void => {
  for (const bone of [0, 1, 2]) {
    const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [JOINTS[bone]!, JOINTS[bone + 1]!];
    const { origin, along }: IHumanRigFrame = frame(bone + 0.5);
    near(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(origin, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(from, to), 0.5))), 0, 1e-9);
    near(AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(to, from))!), 1, 1e-9);
  }
});

test("joints that coincide are refused", (): void => {
  assert.throws(() => frameHumanLimb([[0, 0, 0], [0, 0, 0]], [0, 0, 1]), RangeError);
});

test("a section search uses the same plane as the drawing at bends, on bones and beyond the ends", (): void => {
  const path: ReturnType<typeof frameHumanLimb> = frameHumanLimb(JOINTS, [0, 0, 1]);
  const point: AutoMovieVector3Tuple = [7, -326, 2];
  for (const place of [3.2, -0.2, 1.5, 0.5, 1.2, 2, 1.2]) {
    const { along, origin }: IHumanRigFrame = path(place);
    assert.equal(path.ahead(point, place), AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.sub(point, origin)));
  }
});

test("a bend reads the three joint positions once without drawing the straight segment underneath", (): void => {
  let reads: number = 0;
  const counted: AutoMovieVector3Tuple[] = JOINTS.map((point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => new Proxy(point, {
    get(target: AutoMovieVector3Tuple, key: string | symbol, receiver: unknown): unknown {
      if (key === "0" || key === "1" || key === "2") ++reads;
      return Reflect.get(target, key, receiver);
    },
  }));
  const drawn: ReturnType<typeof frameHumanLimb> = frameHumanLimb(counted, [0, 0, 1]);
  const point: AutoMovieVector3Tuple = [5, -280, 4];
  for (const [place, joints] of [[1.25, 3], [2.8, 2]] as const) {
    const { origin, along }: IHumanRigFrame = frame(place);
    reads = 0;
    assert.equal(drawn.ahead(point, place), AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.sub(point, origin)));
    assert.equal(reads, 3 * joints);
  }

  // A rejected plane has no contact. An accepted one supplies the whole
  // transported frame without a second read of the three joint positions.
  const accepted: [number, IHumanRigFrame][] = [];
  const contact = {
    tolerance: 0.01,
    keep(place: number, section: IHumanRigFrame): void { accepted.push([place, section]); },
  };
  for (const place of [0.75, 1.25, 1.75, 2.25]) {
    const section = frame(place);
    const missed = AutoMovieGeometrySolidVector.add(section.origin, AutoMovieGeometrySolidVector.scale(section.along, 2 * contact.tolerance));
    const before = accepted.length;
    reads = 0;
    assert.ok(drawn.ahead(missed, place, contact) > contact.tolerance);
    assert.equal(accepted.length, before);
    assert.equal(reads, 9);
    reads = 0;
    assert.equal(drawn.ahead(section.origin, place, contact), 0);
    assert.equal(accepted.length, before + 1);
    assert.equal(reads, 9);
  }
  assert.deepEqual(accepted, [0.75, 1.25, 1.75, 2.25].map((place) => [place, frame(place)]));
});

test("a turned single bone searches every plane without drawing a trial frame", (): void => {
  const bone = [JOINTS[0]!, JOINTS[1]!] as const;
  const raw = frameHumanLimb(bone, [0, 0, 1]);
  const lean = { from: 0.2, to: 1.05 };
  const lines: AutoMovieVector3Tuple[] = [[21, 7, 1], [-28, -7, 5], raw(0).side];
  for (const line of lines) {
    let draws = 0;
    const turned = turnHumanLimbSections((place) => {
      ++draws;
      return raw(place);
    }, lean, line, bone);
    const reference = turnHumanLimbSections(raw, lean, line);
    const accepted: IHumanRigFrame[] = [];
    const contact: frameHumanLimb.IContact = {
      tolerance: 0.01,
      keep: (_, section) => { accepted.push(section); },
    };
    for (const place of [-0.1, lean.from, 0.61, lean.to, 1.1]) {
      const section = reference(place);
      assert.deepEqual(turned(place), section);
      const miss = AutoMovieGeometrySolidVector.add(section.origin, AutoMovieGeometrySolidVector.scale(section.along, 0.1));
      const before = accepted.length;
      assert.equal(turned.ahead(miss, place, contact), AutoMovieGeometrySolidVector.dot(section.along, AutoMovieGeometrySolidVector.sub(miss, section.origin)));
      assert.equal(accepted.length, before);
      assert.ok(turned.ahead(section.origin, place, contact) === 0);
      assert.equal(accepted.length, before + 1);
      assert.deepEqual(accepted.at(-1), section);
    }
    // One frame fixes the angle and basis for the entire bone.
    assert.equal(draws, 1);
  }
});

test("private section destinations are written only on a hit and never change a published basis", () => {
  const raw = frameHumanLimb(JOINTS, [0, 0, 1]);
  const bone = [JOINTS[0]!, JOINTS[1]!] as const;
  const turned = turnHumanLimbSections(frameHumanLimb(bone, [0, 0, 1]), { from: 0.25, to: 1 }, [1, 1, 0], bone);
  for (const draw of [raw, turned]) {
    const publicFrame = draw(-0);
    const snapshot = structuredClone(publicFrame);
    const out = structuredClone(publicFrame);
    let hits = 0;
    const contact: frameHumanLimb.IContact = {
      tolerance: 0.001,
      destination: () => { ++hits; return out; },
      keep: (_, section) => { assert.equal(section, out); },
    };
    for (const place of [-0, 0, 0.6, 1.25, 2.05, 2.9]) {
      const expected = draw(place);
      assert.equal(draw.into!(place, out), out);
      assert.deepEqual(out, expected);
      const before = hits;
      draw.ahead(AutoMovieGeometrySolidVector.add(expected.origin, expected.along), place, contact);
      assert.equal(hits, before);
      assert.deepEqual(out, expected);
      draw.ahead(expected.origin, place, contact);
      assert.equal(hits, before + (draw === raw && (place < 0.5 || place >= 2.5) ? 0 : 1));
      assert.deepEqual(out, expected);
    }
    assert.deepEqual(publicFrame, snapshot);
  }
});

test("a turned joint keeps the basis of each moving section", (): void => {
  const turns = turnHumanLimbSections(frame, { from: 0.25, to: 2.1 }, [41, -6, 5]);
  const point: AutoMovieVector3Tuple = [20, -505, 32];
  for (const place of [0.1, 0.65, 1.4, 2.4]) {
    const section = turns(place);
    assert.deepEqual(section.origin, frame(place).origin);
    assert.deepEqual(section.front, frame(place).front);
    assert.equal(turns.ahead(point, place), AutoMovieGeometrySolidVector.dot(section.along, AutoMovieGeometrySolidVector.sub(point, section.origin)));
  }
});
