import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieClipContact,
  IAutoMovieClipFit,
  IAutoMovieClipMap,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigJointMotion,
  IAutoMovieStagingBase,
  IAutoMovieStagingNumber,
  IAutoMovieStagingRelation,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import type { IRecordedChain } from "../internal/test/clip-fitting/IRecordedChain";
import type { IWalk } from "../internal/test/clip-fitting/IWalk";
import { createChain } from "../internal/test/clip-fitting/createChain";
import { createWalker } from "../internal/test/clip-fitting/createWalker";
import { heightOfWalk } from "../internal/test/clip-fitting/heightOfWalk";
import { mapWalk } from "../internal/test/clip-fitting/mapWalk";
import { placeWalk } from "../internal/test/clip-fitting/placeWalk";
import { playClipFit } from "../internal/test/clip-fitting/playClipFit";
import { recordChain } from "../internal/test/clip-fitting/recordChain";
import { recordWalk } from "../internal/test/clip-fitting/recordWalk";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { withTimed } from "../internal/test/trial/withTimed";
import { watchHost } from "../internal/test/watchHost";
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsClipFitting } from "./AutoMovieKinematicsClipFitting";
import { AutoMovieKinematicsPathLaying } from "./AutoMovieKinematicsPathLaying";
import { AutoMovieKinematicsPathPlaying } from "./AutoMovieKinematicsPathPlaying";
import { AutoMovieKinematicsPoseSolve } from "./AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsSolveOrder } from "./AutoMovieKinematicsSolveOrder";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const HALF: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: STILL };
const TOLERANCE = { distance: 0.002, angle: 0.2, time: 0.001 } as const;

const admit = (rig: IAutoMovieRig): IAutoMovieResolvedRig => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));

/** A turn by degrees about a direction of any length. */
function about(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { ...AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.normalize(axis), AutoMovieGeometryMath.sin(half)), w: AutoMovieGeometryMath.cos(half) };
}

const apart = (one: IAutoMovieQuaternion, other: IAutoMovieQuaternion): number => (AutoMovieGeometryQuaternion.angle(one, other) * 180) / Math.PI;

/** Numbers from 0 to 1 that depend on the seed alone. */
function drawing(seed: number): () => number {
  let state: number = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const relationsOf = (fit: IAutoMovieClipFit): readonly IAutoMovieStagingRelation[] =>
  fit.statements.flatMap((statement) => (statement.type === "relation" ? [statement] : []));
const baseOf = (fit: IAutoMovieClipFit): IAutoMovieStagingBase => {
  const base = fit.statements.find((statement) => statement.type === "base");
  if (base?.type !== "base") throw new Error("The fit has no base.");
  return base;
};
const heldAt = (hold: IAutoMovieDirections | undefined, direction: "x" | "z" | "turnY"): number => {
  const held = hold?.[direction];
  if (held?.type !== "held" || typeof held.value !== "number") throw new Error(`${direction} is not held at a number.`);
  return held.value;
};

describe("A recording on another body", (): void => {
  const turn = (degrees: number): readonly number[] => [AutoMovieGeometryMath.sin((degrees * Math.PI) / 360), 0, 0, AutoMovieGeometryMath.cos((degrees * Math.PI) / 360)];
  const rest = (z: number): IAutoMovieTransform => ({ translation: { x: 0, y: 0, z }, rotation: STILL, scale: { x: 1, y: 1, z: 1 } });
  const clip: IAutoMovieClip = {
    id: "arm", name: null, duration: 2, loop: "none",
    tracks: [
      { channel: { kind: "node", node: "upper", path: "rotation" }, times: [0, 1, 2], values: [...turn(0), ...turn(-30), ...turn(0)], interpolation: "linear" },
      { channel: { kind: "node", node: "lower", path: "rotation" }, times: [0, 2], values: [...turn(30), ...turn(60)], interpolation: "linear" },
      { channel: { kind: "node", node: "cap", path: "rotation" }, times: [0, 2], values: [...turn(0), ...turn(5)], interpolation: "linear" },
    ],
  };
  const pair = (from: string, to: string) => ({ from, to, align: "attitude" as const });
  const fit = (): IAutoMovieClipFit => acceptStaged(AutoMovieKinematicsClipFitting.fit({
    clip, rig: admit(EXCAVATOR_RIG), body: "excavator", from: { type: "instant", id: "start" },
    links: [
      { id: "chest", parent: null, rest: rest(0) }, { id: "upper", parent: "chest", rest: rest(0.2) },
      // The rig rests with its stick at 90 degrees, so the recorded arm is compared with its lower part bent as far.
      { id: "lower", parent: "upper", rest: rest(0.8), compare: about({ x: 1, y: 0, z: 0 }, 90) }, { id: "cap", parent: "chest", rest: rest(-0.2) },
    ],
    map: {
      place: { in: { type: "world" }, turn: STILL, root: ORIGIN },
      pairs: [pair("chest", "house"), pair("upper", "boom"), pair("lower", "stick")],
      chains: [], slides: [], channels: [], ends: [], contacts: [], scale: 6, pace: 1,
    },
    tolerance: { distance: 0.02, angle: 0.2, time: 0.001 },
  }));

  test("its hinges have the recorded angles", (): void => {
    const fitted: IAutoMovieClipFit = fit();
    const { start } = fitted;
    const middle = baseOf(fitted).keys.find((key) => key.at.type === "instant" && key.at.offset === 1);
    const value = (values: typeof start.values, of: string): number => Number(values?.find((one) => one.of === of)?.value);
    assert.ok(Math.abs(value(middle?.values, "boom") - -30) < 0.2);
    assert.ok(Math.abs(value(middle?.values, "stick") - 45) < 0.2);
    assert.ok(Math.abs(value(start.values, "stick") - 30) < 0.2);
  });

  test("what no entry names is reported", (): void => {
    const { report } = fit();
    assert.deepEqual(report.omitted.map((one) => [one.node, one.reason]), [["cap", "unmapped"]]);
    assert.ok(report.error.angle <= 0.2);
    assert.equal(report.gravity, 6);
  });
});

/**
 * Walkers whose joints and feet are formulas for any number of legs, so the place of
 * everything on a rig is a law as well.
 */
describe("A walk by formulas on rigs with legs", (): void => {
  const walker = (count: number): IWalk => ({
    speed: 1.2, period: 1, duty: 0.6, lift: 0.08, seconds: 2,
    legs: Array.from({ length: count }, (_, index) => ({
      id: `leg-${index}`, hip: { x: index % 2 ? 0.2 : -0.2, y: 0, z: -0.8 * Math.floor(index / 2) },
      upper: 0.5, lower: 0.5, sole: null, ahead: index % 4 < 2 ? 1 : -1, phase: (index % 2) / 2,
    })),
  });
  const stands = ({ phase }: IWalk.ILeg, { period, duty, seconds }: IWalk): IAutoMovieClipContact["when"] => ({
    type: "stated",
    spans: [-1, 0, 1, 2].map((pass) => ({ start: Math.max(0, (pass + phase) * period), end: Math.min(seconds, (pass + phase + duty) * period) }))
      .filter(({ start, end }) => end > start),
  });
  /** The map with the spans of the formula in place of found ones. */
  const stated = (walk: IWalk, map: IAutoMovieClipMap): IAutoMovieClipMap => ({
    ...map, contacts: map.contacts.map((contact, index) => ({ ...contact, when: stands(walk.legs[index]!, walk) })),
  });
  const named = (leg: string) => ({ links: [`${leg}-upper`, `${leg}-lower`], end: leg });
  const fitWalk = (walk: IWalk, rig: IAutoMovieRig, map: IAutoMovieClipMap, size: number = 1): readonly [fit: IAutoMovieClipFit, rig: IAutoMovieResolvedRig] => {
    const admitted: IAutoMovieResolvedRig = admit(rig);
    return [acceptStaged(AutoMovieKinematicsClipFitting.fit({
      ...recordWalk(walk, 60), rig: admitted, body: "walker", from: { type: "instant", id: "start" }, map,
      tolerance: { ...TOLERANCE, distance: size * TOLERANCE.distance },
    })), admitted];
  };
  /** Greatest distance of joints and ends from the formula, over the seconds of the recording. */
  const farthest = (walk: IWalk, [fit, rig]: ReturnType<typeof fitWalk>, names: (leg: string) => readonly string[], scale: number = 1): number => {
    let most: number = 0;
    const play = playClipFit(fit, rig);
    for (let frame: number = 0; frame <= 60 * walk.seconds; ++frame) {
      const at = play((frame / 60) * fit.report.pace);
      for (const leg of walk.legs) {
        const { places } = placeWalk(walk, leg, frame / 60);
        const sole: IAutoMovieVector3 = AutoMovieGeometryVector3.add(places[2], leg.sole ?? { x: 0, y: 0, z: 0 });
        [places[0], places[1], sole].forEach((place, index) => {
          most = Math.max(most, AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.scale(place, scale), at(names(leg.id)[index]!).position));
        });
      }
    }
    return most;
  };
  const parts = (leg: string): readonly string[] => [`${leg}-upper`, `${leg}-lower`, `${leg}-tip`];

  test("on a body like the recorded one every joint and foot is where it was", (): void => {
    for (const count of [2, 4, 6]) {
      const walk: IWalk = walker(count);
      const fitted = fitWalk(walk, createWalker(walk.legs), mapWalk(walk, "carrier", 1, named));
      const { report } = fitted[0];
      assert.ok(farthest(walk, fitted, parts) < TOLERANCE.distance);
      assert.ok(report.error.distance <= TOLERANCE.distance && report.error.angle <= TOLERANCE.angle);
      assert.ok(Math.abs(report.scale - 1) < 1e-12);
      assert.deepEqual([report.omitted, report.clipped, report.residual, report.seam], [[], [], [], null]);
    }
  });

  test("on a similar body of any size all places grow alike and a fall stays true", (): void => {
    for (const size of [0.01, 0.7, 1.6, 100]) {
      const walk: IWalk = walker(4);
      const legs: readonly IWalk.ILeg[] = walk.legs.map((leg) => ({ ...leg, hip: AutoMovieGeometryVector3.scale(leg.hip, size), upper: size * leg.upper, lower: size * leg.lower }));
      const fitted = fitWalk(walk, createWalker(legs), stated(walk, mapWalk(walk, "carrier", size, named)), size);
      const { report } = fitted[0];
      assert.ok(farthest(walk, fitted, parts, size) < size * TOLERANCE.distance);
      assert.ok(Math.abs(report.scale / size - 1) < 1e-12 && Math.abs(report.gravity - 1) < 1e-12);
      // Between two frames the recording turns evenly and the formula does not.
      assert.ok(report.contacts.every(({ slide }) => slide < 1e-4 * size), JSON.stringify([size, report.contacts]));
    }
  });

  test("other axes of the joints change no place", (): void => {
    const draw = drawing(7);
    const walk: IWalk = walker(4);
    const rig: IAutoMovieRig = createWalker(walk.legs, () => about(AutoMovieGeometryVector3.create(draw() - 0.5, draw() - 0.5, draw() - 0.5), 360 * draw()));
    assert.ok(farthest(walk, fitWalk(walk, rig, mapWalk(walk, "carrier", 1, named)), parts) < TOLERANCE.distance);
  });

  test("bodies of other joints and proportions follow the same formulas", (): void => {
    const [sides, corners] = [
      [["left", 0.1, 0], ["right", -0.1, 0.5]],
      [["fore-left", 0.2, 0], ["fore-right", -0.2, 0.5], ["hind-left", 0.2, 0.25], ["hind-right", -0.2, 0.75]],
    ] as const;
    const two: IWalk = {
      speed: 0.8, period: 1.1, duty: 0.62, lift: 0.04, seconds: 2.2,
      legs: sides.map(([id, x, phase]) => ({ id, hip: { x, y: -0.5, z: 0 }, upper: 0.42, lower: 0.42, sole: { x: 0, y: -0.08, z: 0.05 }, ahead: 1, phase })),
    };
    const four: IWalk = {
      // The foot goes 0.45 m behind its hip before it swings forward, which is within the 1.1 m of a leg.
      speed: 1.2, period: 1.1, duty: 0.6, lift: 0.06, seconds: 2.2,
      legs: corners.map(([id, x, phase]) => {
        const fore: boolean = id.startsWith("fore");
        return { id, hip: { x, y: -0.5, z: fore ? 1.3 : -0.3 }, upper: 0.5, lower: 0.6, sole: null, ahead: fore ? 1 : -1, phase };
      }),
    };
    const cases: readonly (readonly [walk: IWalk, rig: IAutoMovieRig, root: string, height: number, names: Parameters<typeof mapWalk>[3], sites: (leg: string) => readonly string[]])[] = [
      [two, TWO_LEGGED_RIG, "pelvis", 1.42, (leg) => ({ links: [`${leg}-thigh`, `${leg}-shank`, `${leg}-foot`], end: `${leg}-leg` }), (leg) => [`${leg}-thigh`, `${leg}-shank`, `${leg}-sole`]],
      [four, FOUR_LEGGED_RIG, "croup", 1.6, named, (leg) => [`${leg}-upper`, `${leg}-lower`, `${leg}-hoof`]],
    ];
    for (const [walk, rig, root, height, names, sites] of cases) {
      const fitted = fitWalk(walk, rig, mapWalk(walk, root, height, names));
      assert.ok(farthest(walk, fitted, sites) < TOLERANCE.distance);
      const { report } = fitted[0];
      assert.deepEqual([report.clipped, report.residual, report.omitted], [[], [], []]);
      assert.deepEqual(report.contacts.map(({ spans }) => spans.length > 0), walk.legs.map(() => true));
    }
  });

  test("legs of unequal length share one scale, and each foot slides by what its own would differ", (): void => {
    const walk: IWalk = walker(4);
    const own = (index: number): number => (index < 2 ? 0.5 : 0.6);
    const legs: readonly IWalk.ILeg[] = walk.legs.map((leg, index) => ({ ...leg, hip: AutoMovieGeometryVector3.scale(leg.hip, 0.55), upper: own(index) * leg.upper, lower: own(index) * leg.lower }));
    const [{ report }] = fitWalk(walk, createWalker(legs), stated(walk, mapWalk(walk, "carrier", 0.6, named)));
    assert.ok(Math.abs(report.scale - 0.55) < 1e-12);
    // Half the way that the carrier makes over a standing foot, times the difference: 18 mm.
    report.contacts.forEach(({ slide }, index) =>
      assert.ok(Math.abs(slide - (Math.abs(own(index) - 0.55) * walk.speed * walk.duty * walk.period) / 2) < 1e-4));
  });

  test("a deck that moves and turns gives the same footholds as still ground", (): void => {
    const walk: IWalk = walker(2);
    const deck = (second: number): IAutoMovieRigidTransform => ({
      position: { x: 0.3 * AutoMovieGeometryMath.sin(second), y: 0.1 * AutoMovieGeometryMath.sin(2 * second), z: 0.2 * second }, rotation: about({ x: 0.2, y: 1, z: 0 }, 12 * AutoMovieGeometryMath.sin(second)),
    });
    const { clip, links } = recordWalk(walk, 60);
    const times: readonly number[] = clip.tracks[0]!.times;
    const track = (path: "translation" | "rotation", row: (second: number) => readonly number[]) => ({
      channel: { kind: "node" as const, node: "deck", path }, times: [...times], values: times.flatMap(row), interpolation: "linear" as const,
    });
    const carried = {
      clip: {
        ...clip,
        tracks: [
          track("translation", (second) => AutoMovieGeometryVector3.toTuple(deck(second).position)),
          track("rotation", (second) => { const { x, y, z, w } = deck(second).rotation; return [x, y, z, w]; }),
          ...clip.tracks,
        ],
      },
      links: [{ id: "deck", parent: null, rest: { translation: AutoMovieGeometryVector3.create(0, 0, 0), rotation: STILL, scale: AutoMovieGeometryVector3.create(1, 1, 1) } }, ...links.map((link) => ({ ...link, parent: link.parent ?? "deck" }))],
    };
    const rig: IAutoMovieResolvedRig = admit(createWalker(walk.legs));
    const footholds = (scale: number, own: number | undefined, moving: boolean): readonly number[] => {
      const map: IAutoMovieClipMap = stated(walk, mapWalk(walk, "carrier", 1, named));
      const fit: IAutoMovieClipFit = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        ...(moving ? carried : { clip, links }), rig, body: "walker", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: {
          ...map, scale, carrier: "carrier",
          contacts: map.contacts.map((contact) => (moving ? {
            ...contact, stands: null, support: { link: "deck", at: ORIGIN }, ...(own !== undefined && { scale: own }), a: { type: "body", body: "deck", frame: "top" },
          } : contact)),
        },
      }));
      return relationsOf(fit).flatMap(({ hold }) => (["x", "z", "turnY"] as const).map((direction) => heldAt(hold, direction)));
    };
    // The formula: a foot stands half a stance ahead of its hip at the begin of the stance.
    const law: readonly number[] = walk.legs.flatMap((leg) => (stands(leg, walk) as Extract<IAutoMovieClipContact["when"], { type: "stated" }>).spans.flatMap(({ start }) => {
      const { x, z } = placeWalk(walk, leg, start + 1e-9).places[2];
      return [x, z, 0];
    }));
    const compare = (one: readonly number[], factor: number): void => {
      assert.equal(one.length, law.length);
      one.forEach((value, index) => assert.ok(Math.abs(value - factor * law[index]!) < 5e-4));
    };
    compare(footholds(1, undefined, false), 1);
    compare(footholds(1, undefined, true), 1);
    compare(footholds(0.5, undefined, true), 0.5);
    // A thing of true size keeps its places while the body is half as large.
    compare(footholds(0.5, 1, true), 1);
  });

  test("two bodies of one scale meet at the common thing, and others miss it by the difference", (): void => {
    const walk: IWalk = walker(2);
    const plays = new Map<number, ReturnType<typeof playClipFit>>();
    const place = (scale: number, second: number): IAutoMovieVector3 => {
      const known = plays.get(scale);
      if (known) return known(second)("carrier").position;
      const [fit, rig] = fitWalk(walk, createWalker(walk.legs), { ...mapWalk(walk, "carrier", 1, named), scale, pace: 1 });
      const play = playClipFit(fit, rig);
      plays.set(scale, play);
      return play(second)("carrier").position;
    };
    const begin: IAutoMovieVector3 = place(1, 0);
    // What a body carries lies at the same distance of its carrier's way times its factor.
    for (const [one, other] of [[1, 1], [0.8, 1]] as const) {
      const [a, b] = [place(one, 1.5), place(other, 1.5)];
      assert.ok(Math.abs(Math.abs(a.z - b.z) - Math.abs(one - other) * 1.5 * walk.speed) < TOLERANCE.distance);
    }
    assert.ok(Math.abs(begin.y - heightOfWalk(walk)) < TOLERANCE.distance);
  });

  test("no name of a link or joint counts", (): void => {
    const walk: IWalk = walker(4);
    const rig: IAutoMovieRig = createWalker(walk.legs);
    const map: IAutoMovieClipMap = mapWalk(walk, "carrier", 1, named);
    const words: readonly (readonly [string, string])[] = [["carrier", "q7"], ["upper", "zz"], ["lower", "b"], ["leg-", "tail"], ["tip", "nose"]];
    const rename = <Value>(value: Value): Value =>
      JSON.parse(words.reduce((text, [from, to]) => text.replaceAll(new RegExp(`(?<="[^":]*)${from}(?=[^":]*"(?!:))`, "g"), to), JSON.stringify(value))) as Value;
    const { clip, links } = recordWalk(walk, 60);
    const fit = (change: <Value>(value: Value) => Value): IAutoMovieClipFit => acceptStaged(AutoMovieKinematicsClipFitting.fit({
      clip: change(clip), links: change(links), rig: admit(change(rig)), map: change({ ...map, carrier: "carrier" }),
      body: "walker", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
    }));
    // The new names hold no old one, so a second change only writes both answers alike.
    assert.deepEqual(rename(fit(rename)), rename(fit((value) => value)));
  });

  test("a recording of one period that repeats goes on with the same rates", (): void => {
    const walk: IWalk = { ...walker(4), seconds: 1 };
    const { clip, links } = recordWalk(walk, 60);
    const fit: IAutoMovieClipFit = acceptStaged(AutoMovieKinematicsClipFitting.fit({
      clip: { ...clip, loop: "repeat" }, links, rig: admit(createWalker(walk.legs)), body: "walker", from: { type: "instant", id: "start" },
      map: mapWalk(walk, "carrier", 1, named), tolerance: TOLERANCE,
    }));
    const { keys } = baseOf(fit);
    const [first, last] = [keys[0]!, keys.at(-1)!];
    first.values.forEach(({ value, rate }, index) => {
      assert.ok(Math.abs(Number(value) - Number(last.values[index]!.value)) < 1e-6);
      assert.ok(Math.abs(Number(rate) - Number(last.values[index]!.rate)) < 1e-6);
    });
    assert.ok(fit.report.seam && fit.report.seam.distance < 1e-6 && fit.report.seam.angle < 1e-4);
  });
});

describe("A recorded chain on a chain", (): void => {
  const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const hanging = (lengths: readonly number[]): number => lengths.reduce((sum, length) => sum + length, 0);
  const mapOf = (lengths: readonly number[], more: Partial<IAutoMovieClipMap>): IAutoMovieClipMap => ({
    place: { in: { type: "world" }, turn: STILL, root: { position: { x: 0, y: hanging(lengths), z: 0 }, rotation: STILL } },
    pairs: [{ from: "root", to: "base", align: "attitude" }], chains: [], slides: [], channels: [], ends: [], contacts: [], scale: 1, pace: 1, ...more,
  });
  const ask = (recorded: IRecordedChain, rig: IAutoMovieResolvedRig, map: IAutoMovieClipMap) => AutoMovieKinematicsClipFitting.fit({
    ...recordChain(recorded), rig, body: "chain", from: { type: "instant", id: "start" }, map, tolerance: TOLERANCE,
  });
  const straight = (place: IRecordedChain["place"], seconds: number, more: Partial<IRecordedChain> = {}): IRecordedChain => ({
    lengths: [1], turn: () => STILL, place, seconds, rate: 10, interpolation: "linear", ...more,
  });
  const touch = (when: IAutoMovieClipContact["when"], hold: IAutoMovieDirections): IAutoMovieClipContact => ({
    id: "touches", chain: "chain", carrier: "root", when, hold, meet: "surfaces",
    point: { link: "link-0", at: { position: { x: 0, y: -1, z: 0 }, rotation: HALF } },
    support: { link: null, at: ORIGIN }, stands: ORIGIN, a: { type: "body", body: "ground", frame: "top" },
  });
  /** Turns about drawn axes that swing evenly around 0. */
  const drawTurns = (seed: number, count: number, most: number): IRecordedChain["turn"] => {
    const draw = drawing(seed);
    const rows = Array.from({ length: count }, () => ({ axis: AutoMovieGeometryVector3.create(draw() - 0.5, draw() - 0.5, draw() - 0.5), most: most * draw(), phase: 2 * Math.PI * draw() }));
    return (link, second) => about(rows[link]!.axis, rows[link]!.most * AutoMovieGeometryMath.sin(2 * second + rows[link]!.phase));
  };
  const attitude = (turn: IRecordedChain["turn"], link: number, second: number): IAutoMovieQuaternion =>
    Array.from({ length: link + 1 }, (_, index) => turn(index, second)).reduce(AutoMovieGeometryQuaternion.multiply);

  test("chains with other numbers of links share the turn, and those of equal shares go link for link", (): void => {
    const cases: readonly (readonly [source: readonly number[], target: readonly number[]])[] = [
      [[0.2, 0.35, 0.15, 0.3], [0.7, 0.4]], [[0.6, 0.3], [0.1, 0.4, 0.2, 0.25]], [[0.3, 0.1, 0.5], [0.8]], [[0.3, 0.1, 0.5], [0.2, 0.6, 0.1]],
      [[0.3, 0.1, 0.5], [0.6, 0.2, 1]],
    ];
    for (const [lengths, own] of cases) {
      const turn = drawTurns(31 * lengths.length + own.length, lengths.length, 120 / lengths.length);
      const recorded: IRecordedChain = { lengths, turn, place: () => AutoMovieGeometryVector3.create(0, hanging(lengths), 0), seconds: 2, rate: 60, interpolation: "linear" };
      const rig: IAutoMovieResolvedRig = admit(createChain(own));
      const fit: IAutoMovieClipFit = acceptStaged(ask(recorded, rig, mapOf(own, {
        chains: [{ from: ["link-0", `link-${lengths.length - 1}`], to: ["part-0", `part-${own.length - 1}`], align: "attitude" }],
      })));
      assert.deepEqual([fit.report.residual, fit.report.omitted, fit.report.clipped], [[], [], []]);
      const play = playClipFit(fit, rig);
      for (let frame: number = 0; frame <= 120; frame += 3) {
        const at = play(frame / 60);
        assert.ok(apart(at(`part-${own.length - 1}`).rotation, attitude(turn, lengths.length - 1, frame / 60)) < TOLERANCE.angle);
        // A link of another share of its chain ends where a part of the next turn is done already.
        if (own.length === lengths.length && own.every((length, link) => Math.abs(length * hanging(lengths) - lengths[link]! * hanging(own)) < 1e-9))
          own.forEach((_, link) => assert.ok(apart(at(`part-${link}`).rotation, attitude(turn, link, frame / 60)) < TOLERANCE.angle));
      }
    }
  });

  test("a recording that is written in mirrored axes moves the rig as the same one without them", (): void => {
    const turn = drawTurns(29, 2, 50);
    const rig: IAutoMovieResolvedRig = admit(createChain([0.5, 0.5]));
    const { clip, links } = recordChain({ lengths: [0.5, 0.5], turn, place: () => AutoMovieGeometryVector3.create(0, 1, 0), seconds: 2, rate: 60, interpolation: "linear" });
    // Behind a mirror along +X a turn is written with the opposite parts about +Y and +Z.
    const written: IAutoMovieClip = {
      ...clip,
      tracks: clip.tracks.map((track) => (track.channel.kind === "node" && track.channel.path === "rotation"
        ? { ...track, values: track.values.map((value, index) => (index % 4 === 1 || index % 4 === 2 ? -value : value)) } : track)),
    };
    const fit: IAutoMovieClipFit = acceptStaged(AutoMovieKinematicsClipFitting.fit({
      clip: written, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
      links: links.map((link, index) => (index ? link : { ...link, rest: { ...link.rest, scale: { x: -1, y: 1, z: 1 } } })),
      map: mapOf([0.5, 0.5], { chains: [{ from: ["link-0", "link-1"], to: ["part-0", "part-1"], align: "attitude" }] }),
    }));
    const play = playClipFit(fit, rig);
    for (let frame: number = 0; frame <= 120; frame += 3) {
      const at = play(frame / 60);
      for (const link of [0, 1])
        assert.ok(apart(at(`part-${link}`).rotation, attitude(turn, link, frame / 60)) < TOLERANCE.angle);
    }
  });

  test("a joint without a partner leaves the attitudes below it as they were", (): void => {
    const turn = drawTurns(5, 3, 50);
    const rig: IAutoMovieResolvedRig = admit(createChain([0.4, 0.4]));
    const fit: IAutoMovieClipFit = acceptStaged(ask(
      { lengths: [0.3, 0.2, 0.3], turn, place: () => AutoMovieGeometryVector3.create(0, 0.8, 0), seconds: 2, rate: 60, interpolation: "linear" }, rig,
      mapOf([0.4, 0.4], { pairs: [["root", "base"], ["link-0", "part-0"], ["link-2", "part-1"]].map(([from, to]) => ({ from: from!, to: to!, align: "attitude" })) }),
    ));
    assert.deepEqual(fit.report.omitted, []);
    const play = playClipFit(fit, rig);
    for (let frame: number = 0; frame <= 120; frame += 3)
      assert.ok(apart(play(frame / 60)("part-1").rotation, attitude(turn, 2, frame / 60)) < TOLERANCE.angle);
  });

  test("what a range cuts from one joint is taken by the next one below", (): void => {
    const hinge = (most: number): IAutoMovieRigJointMotion => ({ type: "axes", axes: [{ id: "bend", motion: "turn", direction: X, range: { least: -most, most }, rest: 0 }] });
    const rig: IAutoMovieResolvedRig = admit(createChain([0.5, 0.5], (joint) => hinge(joint ? 90 : 100)));
    const fit: IAutoMovieClipFit = acceptStaged(ask(
      { lengths: [0.5, 0.5], turn: (link, second) => about(X, link ? 0 : 60 - 60 * AutoMovieGeometryMath.cos(Math.PI * second)), place: () => AutoMovieGeometryVector3.create(0, 1, 0), seconds: 2, rate: 60, interpolation: "linear" }, rig,
      mapOf([0.5, 0.5], { pairs: [["root", "base"], ["link-0", "part-0"], ["link-1", "part-1"]].map(([from, to]) => ({ from: from!, to: to!, align: "attitude" })) }),
    ));
    const at = playClipFit(fit, rig)(1);
    assert.ok(apart(at("part-0").rotation, about(X, 100)) < TOLERANCE.angle && apart(at("part-1").rotation, about(X, 120)) < TOLERANCE.angle);
    const { clipped, residual } = fit.report;
    assert.deepEqual(clipped.map(({ coordinate }) => coordinate.of), ["part-0"]);
    assert.ok(Math.abs(clipped[0]!.most - 20) < 1e-6 && Math.abs(clipped[0]!.at - 1) < 1e-9);
    assert.deepEqual(residual.map(({ link }) => link), ["part-0"]);
    assert.ok(Math.abs(residual[0]!.most - 20) < 1e-6);
  });

  test.each([[1, 1], [-1, 10]] as const)("a mapped cubic with equal slopes %i and factor %i keeps both excursions", (slope, factor) => {
    const rig = admit({
      ...createChain([1]), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }],
    });
    const { clip, links } = recordChain(straight(() => AutoMovieGeometryVector3.create(0, 1, 0), 1, { rate: 1 }));
    const fit = (mapped: boolean): IAutoMovieClipFit => acceptStaged(AutoMovieKinematicsClipFitting.fit({
      links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
      clip: { ...clip, tracks: [...clip.tracks, {
        channel: { kind: "node", node: "root", path: "weights" }, times: [0, 1],
        values: [slope, 0, slope, slope, 0, slope], interpolation: "cubicspline",
      }] },
      map: mapOf([1], {
        pace: 2,
        channels: mapped ? [{ node: "root", path: "weights", component: 0, to: "glow", factor, offset: 2, error: 0.01 }] : [],
      }),
    }));
    const missing = fit(false).report.omitted;
    assert.equal(missing.length, 1);
    assert.ok(Math.abs(missing[0]!.most - Math.sqrt(3) / 18) < 1e-12);
    const answer = fit(true);
    assert.deepEqual(answer.report.omitted, []);
    const keys = baseOf(answer).keys.map(({ at, values }) => {
      const value = values.find(({ of }) => of === "glow");
      assert.ok(value && at.type === "instant" && typeof at.offset !== "object");
      return { time: at.offset ?? 0, value: Number(value.value), rate: Number(value.rate) };
    });
    const piece = new Float64Array(4);
    for (const second of [0.25, 0.5, 0.75]) {
      const index = keys.findIndex(({ time }) => time > 2 * second);
      assert.ok(index > 0);
      const a = keys[index - 1]!;
      const b = keys[index]!;
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(piece, 0, b.time - a.time, a.value, a.rate, b.value, b.rate);
      const expected = 2 + factor * slope * second * (1 - second) * (1 - 2 * second);
      assert.ok(Math.abs(AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 0, 2 * second - a.time) - expected) <= 0.01);
    }
  });

  test.each(["translation", "rotation"] as const)("a cubic root %s that returns at the middle keeps both sides", (path) => {
    const rig = admit(createChain([1]));
    const { clip, links } = recordChain(straight(() => AutoMovieGeometryVector3.create(0, 1, 0), 1, { rate: 1 }));
    const row = path === "translation" ? [1, 0, 0, 0, 1, 0, 1, 0, 0] : [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0];
    const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
      clip: { ...clip, tracks: [{
        channel: { kind: "node", node: "root", path }, times: [0, 1], values: [...row, ...row], interpolation: "cubicspline",
      }] },
      links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE, map: mapOf([1], {}),
    }));
    const play = playClipFit(answer, rig);
    for (const second of [0.25, 0.5, 0.75]) {
      const base = play(second)("base");
      const value = second * (1 - second) * (1 - 2 * second);
      if (path === "translation") assert.ok(Math.abs(base.position.x - value) <= TOLERANCE.distance);
      else assert.ok(apart(base.rotation, AutoMovieGeometryQuaternion.normalize({ ...STILL, z: value })) <= TOLERANCE.angle);
    }
  });

  test("a slide follows its link by its own factor up to its range, and a channel one number of a track", (): void => {
    const slide: IAutoMovieRigJointMotion = {
      type: "axes", axes: [{ id: "out", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 1.5 }, rest: 0 }],
    };
    const rig: IAutoMovieResolvedRig = admit({
      ...createChain([1], () => slide), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }],
    });
    // The link goes out by 2 m along its own +Z and back, while its root goes 0.2 m along that of the recording.
    const out = (second: number): number => 1 - AutoMovieGeometryMath.cos(Math.PI * second);
    const { clip, links } = recordChain(straight((second) => AutoMovieGeometryVector3.create(0, 1, 0.1 * second), 2, { rate: 60 }));
    const times: readonly number[] = clip.tracks[0]!.times;
    const quarter: IAutoMovieQuaternion = about({ x: 0, y: 1, z: 0 }, 90);
    const fit: IAutoMovieClipFit = acceptStaged(AutoMovieKinematicsClipFitting.fit({
      links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
      clip: {
        ...clip,
        tracks: [
          ...clip.tracks,
          { channel: { kind: "node", node: "link-0", path: "translation" }, times: [...times], values: times.flatMap((second) => [0, 0, out(second)]), interpolation: "linear" },
          { channel: { kind: "node", node: "root", path: "weights" }, times: [...times], values: times.flatMap((second) => [0.25 * second, 7 + second]), interpolation: "linear" },
        ],
      },
      map: mapOf([1], {
        // The recording lies a quarter turn about the vertical from the staging, so its +Z is +X here.
        place: { in: { type: "world" }, turn: quarter, root: { position: { x: 0, y: 1, z: 0 }, rotation: quarter } },
        slides: [{ from: "link-0", to: "part-0", scale: 0.8 }],
        channels: [{ node: "root", path: "weights", component: 0, to: "glow", factor: 10, offset: 2, error: 0.01 }],
      }),
    }));
    const play = playClipFit(fit, rig);
    for (let frame: number = 0; frame <= 120; ++frame) {
      const second: number = frame / 60;
      const { position } = play(second)("part-0");
      assert.ok(AutoMovieGeometryVector3.distance(position, AutoMovieGeometryVector3.create(0.1 * second + Math.min(1.5, 0.8 * out(second)), 1, 0)) < 1.5 * TOLERANCE.distance);
    }
    const { clipped, omitted, residual } = fit.report;
    assert.deepEqual([clipped.map(({ coordinate }) => coordinate.of), residual], [["part-0"], []]);
    assert.ok(Math.abs(clipped[0]!.most - 0.1) < 1e-9 && Math.abs(clipped[0]!.at - 1) < 1e-9);
    // The other number of the weights has no taker, and it changed by 2.
    assert.deepEqual(omitted.map(({ node, path, reason }) => [node, path, reason]), [["root", "weights", "unmapped"]]);
    assert.ok(Math.abs(omitted[0]!.most - 2) < 1e-9);
    for (const { at, values } of baseOf(fit).keys) {
      const glow = values.find(({ of }) => of === "glow");
      assert.ok(at.type === "instant" && glow && typeof at.offset !== "object");
      assert.ok(Math.abs(Number(glow.value) - (2 + 2.5 * (at.offset ?? 0))) < 0.01 && Math.abs(Number(glow.rate) - 2.5) < 1e-6);
    }
  });

  test("an end that keeps its place goes the recorded way in the lengths of its own chain", (): void => {
    const [lengths, own] = [[0.3, 0.5], [0.4, 0.8]];
    const turn = drawTurns(23, 2, 50);
    const rig: IAutoMovieResolvedRig = admit(createChain(own));
    const fit: IAutoMovieClipFit = acceptStaged(ask(
      { lengths, turn, place: (second) => AutoMovieGeometryVector3.create(0, 0.8, 0.3 * second), seconds: 2, rate: 60, interpolation: "linear" }, rig,
      mapOf(own, { ends: [{ end: "chain", carrier: "root", tip: { link: "link-1", at: { position: { x: 0, y: -0.5, z: 0 }, rotation: HALF } } }] }),
    ));
    const path = fit.statements.find(({ id }) => id === "chain-chain");
    assert.ok(path?.type === "path" && path.course.type === "points");
    assert.deepEqual([path.course.in, path.course.frame], [{ type: "body", body: "chain", frame: "base" }, { type: "body", body: "chain", frame: "tip" }]);
    const { points } = path.course;
    assert.deepEqual([points[0]?.at, points.at(-1)?.at], [{ type: "instant", id: "start", offset: 0 }, { type: "instant", id: "start", offset: 2 }]);
    // 1.2 m of chain for 0.8 m, seen from the carrier. How the carrier itself goes is not in it.
    const tip = (second: number): IAutoMovieVector3 => AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(
      AutoMovieGeometryQuaternion.rotateVector(attitude(turn, 0, second), AutoMovieGeometryVector3.create(0, -0.3, 0)), AutoMovieGeometryQuaternion.rotateVector(attitude(turn, 1, second), AutoMovieGeometryVector3.create(0, -0.5, 0)),
    ), 1.5);
    for (const { at, place } of points) {
      assert.ok(at?.type === "instant" && typeof at.offset !== "object");
      assert.ok(AutoMovieGeometryVector3.distance(place, tip(at.offset ?? 0)) < TOLERANCE.distance);
    }
    // The angles are left to the compilation, so no base states them and nothing of the recording is lost.
    assert.ok(!fit.statements.some(({ type }) => type === "base"));
    assert.deepEqual(fit.report.omitted, []);
  });

  test("an end on loose matter goes the way of a site that is fixed where the matter rests", (): void => {
    const own: readonly number[] = [0.4, 0.8];
    const plain: IAutoMovieRig = createChain(own);
    const fitted = (rig: IAutoMovieRig): IAutoMovieClipFit => acceptStaged(ask(
      { lengths: [0.3, 0.5], turn: drawTurns(29, 2, 50), place: () => AutoMovieGeometryVector3.create(0, 0.8, 0), seconds: 2, rate: 30, interpolation: "linear" }, admit(rig),
      mapOf(own, { ends: [{ end: "chain", carrier: "root", tip: { link: "link-1", at: { position: { x: 0, y: -0.5, z: 0 }, rotation: HALF } } }] }),
    ));
    const at: IAutoMovieRigidTransform = { position: { x: 0.1, y: -0.9, z: 0 }, rotation: STILL };
    const rigid: IAutoMovieClipFit = fitted({ ...plain, sites: [{ id: "tip", surface: { type: "point" }, on: { type: "link", id: "part-1", frame: at } }] });
    const loose: IAutoMovieClipFit = fitted({
      ...plain, materials: [{ id: "stuff" }],
      loose: [{
        type: "cord", id: "cord", material: "stuff", damping: 0.1, fixed: [{ link: "part-1", points: Uint32Array.of(0) }], closed: false,
        radius: 0.01, density: 0.1, stretch: null, bend: 0, twist: 0, rest: Float64Array.of(0, -1.2, 0, 0.1, -1.3, 0),
      }],
      sites: [{ id: "tip", surface: { type: "point" }, on: { type: "loose", id: "cord", points: [{ index: 1, weight: 1 }] } }],
    });
    const [one, other] = [rigid, loose].map((fit) => {
      const path = fit.statements.find(({ id }) => id === "chain-chain");
      if (path?.type !== "path" || path.course.type !== "points") throw new Error("The end has no way.");
      return path.course;
    });
    assert.equal(one!.points.length, other!.points.length);
    one!.points.forEach(({ place }, index) => assert.ok(AutoMovieGeometryVector3.distance(place, other!.points[index]!.place) < 1e-9));
    // The joints get a frame that they can move, and the cord follows by itself.
    const { frame } = other!;
    assert.ok(frame.type === "offset" && AutoMovieGeometryVector3.distance(frame.by.position, at.position) < 1e-12);
    assert.deepEqual(frame.from, { type: "body", body: "chain", frame: "part-1" });
  });

  test("a link that takes over a direction points as the recorded one, from any compared posture", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    const turn = (_: number, second: number): IAutoMovieQuaternion =>
      AutoMovieGeometryQuaternion.multiply(about(X, 40 * AutoMovieGeometryMath.sin(second)), about({ x: 0, y: 0, z: 1 }, 25 * AutoMovieGeometryMath.sin(2 * second)));
    const { clip, links } = recordChain(straight(() => AutoMovieGeometryVector3.create(0, 1, 0), 2, { rate: 60, turn }));
    const points = (align: "attitude" | "direction") => {
      const fit: IAutoMovieClipFit = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        // The recorded body is compared with its link raised by 30 degrees, and the rig hangs straight.
        links: links.map((link) => (link.id === "link-0" ? { ...link, compare: about(X, 30) } : link)),
        map: mapOf([1], {
          pairs: [{ from: "root", to: "base", align: "attitude" }, { from: "link-0", to: "part-0", align }],
          ends: [{ end: "chain", carrier: "root", tip: { link: "link-0", at: { position: { x: 0, y: -1, z: 0 }, rotation: HALF } } }],
        }),
      }));
      const down: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, -1, 0);
      const play = playClipFit(fit, rig);
      return (second: number): number => {
        const own = AutoMovieGeometryQuaternion.rotateVector(play(second)("part-0").rotation, down);
        const recorded = AutoMovieGeometryQuaternion.rotateVector(turn(0, second), down);
        return (AutoMovieGeometryMath.acos(Math.min(1, AutoMovieGeometryVector3.dot(own, recorded))) * 180) / Math.PI;
      };
    };
    const direction = points("direction");
    for (const second of [0, 0.5, 1, 1.5, 2]) assert.ok(direction(second) < TOLERANCE.angle);
    // An attitude is counted from the compared poses, so the difference between both postures stays.
    assert.ok(Math.abs(points("attitude")(0) - 30) < TOLERANCE.angle);
  });

  test("a recording that jumps is told, and nothing moves before the jump", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    const { clip, links } = recordChain(straight((second) => AutoMovieGeometryVector3.create(0, 1, second < 1 ? 0 : 0.1), 2));
    const result = AutoMovieKinematicsClipFitting.fit({
      clip: { ...clip, tracks: clip.tracks.map((track, index) => (index ? track : { ...track, interpolation: "step" as const })) },
      links, rig, body: "chain", from: { type: "instant", id: "start" }, map: mapOf([1], {}), tolerance: TOLERANCE,
    });
    assert.ok(result.success);
    assert.deepEqual(result.warnings?.map(({ kind, segments }) => [kind, segments]), [["conflict", ["clip"]]]);
    const [distance, angle] = result.warnings![0]!.value as readonly number[];
    assert.ok(Math.abs(distance! - 0.1) < 1e-9 && Math.abs(angle!) < 1e-4);
    const play = playClipFit(result.value, rig);
    for (const [second, along] of [[0.5, 0], [0.95, 0], [1 - TOLERANCE.time, 0], [1, 0.1], [1.05, 0.1], [2, 0.1]] as const)
      assert.ok(Math.abs(play(second)("base").position.z - along) < 1e-9);
  });

  test("a stated touch that slides is told with its distance from the middle, and found or open it is not", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    const recorded: IRecordedChain = straight((second) => AutoMovieGeometryVector3.create(0, 1, 0.1 * second), 2);
    const both: IAutoMovieDirections = { x: { type: "rested" }, z: { type: "rested" } };
    const fit = (contact: IAutoMovieClipContact) => ask(recorded, rig, mapOf([1], { contacts: [contact] }));

    const stated = fit(touch({ type: "stated", spans: [{ start: 0, end: 2 }] }, both));
    assert.ok(stated.success && stated.warnings?.length === 1);
    assert.ok(Math.abs(stated.value.report.contacts[0]!.slide - 0.1) < 1e-9);
    assert.ok(Math.abs(heldAt(relationsOf(stated.value)[0]!.hold, "z") - 0.1) < 1e-9);

    const found = acceptStaged(fit(touch({ type: "found", speed: 0.05, distance: 0.01, gap: 0, least: 0.05 }, both)));
    assert.deepEqual([relationsOf(found), found.report.contacts[0]!.spans], [[], []]);

    const open = fit(touch({ type: "stated", spans: [{ start: 0, end: 2 }] }, { ...both, z: { type: "open" } }));
    assert.ok(open.success && !open.warnings);
    assert.deepEqual(relationsOf(open.value)[0]!.hold, { x: { type: "held", value: 0 }, z: { type: "open" } });
  });

  test.each([0, 0.5, 1])("a touch shorter than the clock keeps both ends near %s and fits the held direction", (centre) => {
    const rig = admit(createChain([1]));
    const { clip, links } = recordChain(straight(() => AutoMovieGeometryVector3.create(0, 1, 0), 1, { rate: 1 }));
    const times = [...new Set([0, centre - 0.00075, centre, centre + 0.00075, 1])]
      .filter((time) => time >= 0 && time <= 1);
    const fit = (least: number): IAutoMovieClipFit => acceptStaged(AutoMovieKinematicsClipFitting.fit({
      clip: { ...clip, tracks: [{
        ...clip.tracks[0]!, times,
        values: times.flatMap((time) => [0.25 + time, 1 + Math.abs(centre - time), time]),
      }] },
      links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
      map: mapOf([1], { contacts: [touch(
        { type: "found", speed: 3, distance: 0.0004, gap: 0, least },
        { x: { type: "rested" }, z: { type: "open" } },
      )] }),
    }));
    const answer = fit(0);
    const start = Math.max(0, centre - 0.000375);
    const end = Math.min(1, centre + 0.000375);
    const report = answer.report.contacts[0]!;
    assert.equal(report.spans.length, 1);
    assert.ok(Math.abs(report.spans[0]!.start - start) < 1e-12);
    assert.ok(Math.abs(report.spans[0]!.end - end) < 1e-12);
    assert.ok(Math.abs(report.slide - (end - start) / 2) < 1e-12);
    assert.ok(Math.abs(report.lift - 0.000375) < 1e-12);
    assert.ok(Math.abs(report.arrives - (centre === 0 ? 0 : 1)) < 1e-9);
    const relation = relationsOf(answer)[0]!;
    assert.equal(relation.meet, "frames");
    assert.deepEqual(relation.hold?.z, { type: "open" });
    assert.ok(Math.abs(heldAt(relation.hold, "x") - (0.25 + (start + end) / 2)) < 1e-12);
    const { from, to } = relation.during;
    assert.ok(from.type === "instant" && to?.type === "instant");
    assert.equal(from.offset, report.spans[0]!.start);
    assert.equal(to.offset, report.spans[0]!.end);
    const absent = fit(TOLERANCE.time);
    assert.deepEqual([relationsOf(absent), absent.report.contacts[0]!.spans], [[], []]);
  });

  describe("Contact inside source pieces", (): void => {
    // Clip fitting writes literal positions, velocities and offsets. Route
    // those numbers through the same keyed course and reader as staging.
    const laid = (answer: IAutoMovieClipFit, downstream = false) => {
      const path = answer.statements.find((s) => s.type === "path");
      assert.ok(path?.type === "path" && path.course.type === "points" && path.course.attitude.type === "keyed");
      const { course } = path;
      const seconds = Float64Array.from(course.points, ({ at }) => {
        assert.ok(at?.type === "instant" && typeof at.offset === "number");
        return at.offset;
      });
      const duration = seconds.at(-1)!;
      const motion = acceptStaged(AutoMovieKinematicsPathLaying.lay({
        tolerance: TOLERANCE, way: {
          type: "course", course: course as AutoMovieKinematicsPathLaying.ICourse["course"],
          seconds, keys: seconds, duration, heights: null, surface: null, solid: null,
          start: { at: { position: AutoMovieGeometryVector3.create(0, 1, 0), rotation: STILL }, rate: null, along: null, bend: null },
        },
      }));
      const played = downstream ? acceptStaged(AutoMovieKinematicsPathPlaying.play({
        place: motion.place, attitude: motion.attitude, heading: null, bank: null, balance: null,
        begin: 0, tolerance: TOLERANCE, progress: {
          kind: "scalar", width: 1, times: Float64Array.of(0, duration), coefficients: Float64Array.of(0, 1 / duration, 0, 0),
        },
      })) : undefined;
      return (t: number) => {
        const p = new Float64Array(3);
        const q = new Float64Array(4);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(played?.place ?? motion.place, played ? t : t / duration, "right", p);
        const attitude = played?.attitude ?? motion.attitude;
        assert.ok(attitude);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, played ? t : t / duration, "right", q);
        return { x: p[0]!, turn: AutoMovieGeometryQuaternion.normalize({ x: q[0]!, y: q[1]!, z: q[2]!, w: q[3]! }) };
      };
    };
    const source = recordChain(straight(() => AutoMovieGeometryVector3.create(0, 1, 0), 2, { rate: 1 }));
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    const ground: IAutoMovieClipContact = touch({
      type: "found", speed: 1 / 4, distance: 1 / 64, gap: 0, least: 1 / 8,
    }, {});
    const fit = (
      tracks: IAutoMovieClip["tracks"],
      contact: IAutoMovieClipContact = ground,
      links: typeof source.links = source.links,
      target: IAutoMovieResolvedRig = rig,
    ) => AutoMovieKinematicsClipFitting.fit({
      clip: { ...source.clip, tracks }, links, rig: target, body: "chain",
      from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
      map: mapOf([1], { carrier: "root", contacts: [contact] }),
    });
    const curve = (
      row: (second: number) => readonly [number, number, number, number],
      times: number[] = [0, 1, 2],
    ): IAutoMovieClip["tracks"] => [{
      ...source.clip.tracks[0]!, times, interpolation: "cubicspline",
      values: times.flatMap((t) => {
        const [x, h, dx, dy] = row(t);
        return [dx, dy, 0, x, 1 + h, 0, dx, dy, 0];
      }),
    }];
    const check = (
      result: ReturnType<typeof fit>,
      expected: readonly (readonly [number, number])[],
      warnings: readonly string[] = [],
    ): IAutoMovieClipFit => {
      assert.ok(result.success);
      assert.deepEqual((result.warnings ?? []).map(({ kind }) => kind), warnings);
      const { value } = result;
      const spans = value.report.contacts[0]!.spans;
      assert.equal(spans.length, expected.length, JSON.stringify(spans));
      const relations = relationsOf(value);
      assert.equal(relations.length, expected.length);
      expected.forEach(([a, b], index) => {
        const { start, end } = spans[index]!;
        assert.ok(Math.abs(start - a) <= TOLERANCE.time && Math.abs(end - b) <= TOLERANCE.time, JSON.stringify(spans));
        const { from, to } = relations[index]!.during;
        assert.ok(from.type === "instant" && to?.type === "instant");
        assert.deepEqual([from.offset, to.offset], [start, end]);
      });
      return value;
    };
    test.each([{ times: [0, 1, 2] }, { times: [0, 0.5, 1, 2] }])("a parabola with keys $times has one complete plant", ({ times }) => {
      const tracks = curve((t) => [0, (t - 0.5) * (t - 0.5), 0, 2 * t - 1], times);
      let reads: number = 0;
      const watched = tracks.map((track) => ({
        ...track, values: new Proxy(track.values, {
          get(target, key, receiver) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(target, key, receiver);
          },
        }),
      }));
      const value = check(fit(watched), [[3 / 8, 5 / 8]]);
      assert.ok(reads > 0);
      reads = 0;
      assert.deepEqual(value.report.omitted, []);
      assert.ok(Math.abs(value.report.contacts[0]!.arrives - 0.25) <= 2 * TOLERANCE.time);
      let visits = 0;
      const statements = new Proxy(value.statements, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
          return Reflect.get(target, key, receiver);
        },
      });
      const watchedFit = { ...value, statements };
      const play = playClipFit(watchedFit, rig);
      for (const at of [0.6251, 0.3749, 0.5, 0.3751, 0.6249]) {
        const tip = play(at)("tip");
        assert.ok(Math.abs(tip.position.y - (at - 0.5) * (at - 0.5)) <= TOLERANCE.distance);
      }
      assert.equal(reads, 0);
      assert.ok(visits > 0 && visits <= 2 * statements.length, `${visits} visits for ${statements.length} statements`);
    });
    const deck = [...source.links, { ...source.links[0]!, id: "deck", rest: {
      ...source.links[0]!.rest, translation: ORIGIN.position,
    } }];
    const movingGround: IAutoMovieClipContact = {
      ...ground, stands: null, support: { link: "deck", at: ORIGIN },
      a: { type: "body", body: "deck", frame: "top" },
    };
    const step: IAutoMovieClip["tracks"][number] = {
      ...source.clip.tracks[0]!, interpolation: "step", values: [0, 1, 0, 1, 1, 0, 1, 1, 0],
    };
    const sign: IAutoMovieClip["tracks"][number] = {
      ...source.clip.tracks[1]!, interpolation: "step", values: [0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0, -1],
    };
    const linear = (heights: number[]): IAutoMovieClip["tracks"][number] => ({
      ...source.clip.tracks[0]!, values: heights.flatMap((h) => [0, h + 1, 0]),
    });
    // Exercise scheduling, keyed progress, path laying and path playing together.
    const staged = (answer: IAutoMovieClipFit) => {
      const path = answer.statements.find((s) => s.type === "path");
      assert.ok(path?.type === "path" && path.during.to);
      const way = withTimed({
        type: "staging", id: "fitted", gravity: AutoMovieGeometryVector3.create(0, -9.81, 0), clearance: null,
        tolerance: TOLERANCE, end: path.during.to,
        bodies: [{ id: "chain", rig: createChain([1]), start: answer.start }],
        statements: [{ type: "instant", id: "start", at: { type: "second", second: 0 } }, path],
      }, ({ ways, schedule: { seconds } }) => {
        const clock = [...seconds];
        assert.ok(ways[0], JSON.stringify(clock.slice(0, 10)));
        const result = ways[0];
        assert.ok(path.course.type === "points");
        const moments = new Set(clock);
        for (const { at } of path.course.points) {
          assert.ok(at?.type === "instant" && typeof at.offset === "number");
          assert.ok(moments.has(at.offset), JSON.stringify({
            wanted: at.offset, schedule: clock.slice(0, 10), phase: [...result.place.times.slice(0, 10)],
          }));
        }
        return result;
      });
      return (t: number, side: "left" | "right" = "right") => {
        const p = new Float64Array(3);
        const q = new Float64Array(4);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(way.place, t, side, p);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(way.attitude!, t, side, q);
        return { x: p[0]!, turn: AutoMovieGeometryQuaternion.normalize({ x: q[0]!, y: q[1]!, z: q[2]!, w: q[3]! }) };
      };
    };
    // Use the same channel accuracy when fitting and laying the base.
    const scalarRig = (): IAutoMovieRig => ({
      ...createChain([1]),
      channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1, tolerance: 0.001 }],
    });
    const playGlow = (answer: IAutoMovieClipFit) => {
      const base = baseOf(answer);
      assert.ok(base.during.to);
      const curve = withTimed({
        type: "staging", id: "scalar", gravity: AutoMovieGeometryVector3.create(0, -9.81, 0), clearance: null,
        tolerance: TOLERANCE, end: base.during.to,
        bodies: [{ id: "chain", start: answer.start, rig: scalarRig() }],
        statements: [{ type: "instant", id: "start", at: { type: "second", second: 0 } }, base],
      }, ({ staging, schedule }) => {
        const moments = new Set(schedule.seconds);
        for (const { at } of base.keys) {
          assert.ok(at.type === "instant" && typeof at.offset === "number");
          assert.ok(moments.has(at.offset), JSON.stringify({ wanted: at.offset, actual: [...moments] }));
        }
        const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ staging, schedule, carried: [] }));
        const index = staging.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === "glow");
        return pieces.find(({ body }) => body === 0)!.coordinates[index];
      });
      assert.ok(curve);
      return (t: number, side: "left" | "right" = "right") => {
        const value = new Float64Array(1);
        const rate = new Float64Array(1);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, t, side, value, rate);
        return { value: value[0]!, rate: rate[0]! };
      };
    };
    const recording = (tracks: IAutoMovieClip["tracks"], duration: number, offset = 0, time: number = TOLERANCE.time) =>
      AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration, tracks }, links: source.links, rig, body: "chain",
        from: { type: "instant", id: "start", offset }, tolerance: { ...TOLERANCE, time },
        map: mapOf([1], { carrier: "root" }),
      });
    test.each([[1, 2], [3, 10], [2, 2]])("a staged event at %s of %s owns two limits", (event, duration) => {
      const times = event === duration ? [0, event] : [0, event, duration];
      const answer = acceptStaged(recording([
        { ...step, times, values: step.values.slice(0, times.length * 3) },
        { ...sign, channel: { kind: "node", node: "root", path: "rotation" },
          times, values: times.flatMap((t) => t ? [0, 0, 1, 0] : [0, 0, 0, 1]) },
      ], duration));
      const play = staged(answer);
      const direct = playClipFit(answer, rig);
      for (const t of [event - TOLERANCE.time / 2, AutoMovieGeometryMath.adjacentFloat64(event, false), event]) {
        if (t < event) assert.ok(Math.abs(direct(t)("base").position.x) <= TOLERANCE.distance);
        const before = play(t, t === event ? "left" : "right");
        assert.ok(Math.abs(before.x) <= TOLERANCE.distance, String(before.x));
        assert.ok(apart(before.turn, STILL) <= TOLERANCE.angle);
      }
      assert.equal(play(event).x, 1);
      assert.ok(apart(play(event).turn, { ...STILL, w: 0, z: 1 }) <= TOLERANCE.angle);
    });
    test("a staged event does not hide a continuous half-turn on another track", () => {
      const times = [0.5 - 1 / 4096, 0.5 + 1 / 4096];
      const result = recording([
        { ...step, times: [0, 1], interpolation: "linear", channel: { kind: "node", node: "root", path: "scale" },
          values: [1, 1, 1, -1, 1, 1] },
        { ...sign, times, interpolation: "cubicspline", channel: { kind: "node", node: "root", path: "rotation" },
          values: [8192, -8192].flatMap((v) => [0, 0, v, -v, 0, 0, 0, 1, 0, 0, v, -v]) },
      ], 1, 0, 1 / 1024);
      const play = staged(acceptStaged(result));
      for (const u of [0.5, 0.25, 0.125, 0.75, 0.875]) {
        const z = 4 * u * (1 - u);
        const miss = apart(play(times[0]! + u / 2048).turn, AutoMovieGeometryQuaternion.normalize({ ...STILL, z, w: 1 - z }));
        assert.ok(miss <= TOLERANCE.angle, String(miss));
      }
    });
    test("the event clock keeps motion inside a span whose endpoint rates vanish", () => {
      const start = 4398046511104;
      const h = 3 / 2048;
      const result = recording(curve((t) => [t ? 1 : 0, 0, 0, 0], [0, h]), h, start);
      const play = staged(acceptStaged(result));
      const x = play(start + 1 / 1024).x;
      assert.ok(Math.abs(x - 20 / 27) <= TOLERANCE.distance, String(x));
    });
    test("the event clock preserves a mapped cubic between its stationary keys", () => {
      const start = 4398046511104;
      const h = 3 / 2048;
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: h, tracks: [{
          channel: { kind: "node", node: "root", path: "weights" }, times: [0, h],
          interpolation: "cubicspline", values: [0, 0, 0, 0, 1, 0],
        }] }, links: source.links,
        rig: admit(scalarRig()),
        body: "chain", from: { type: "instant", id: "start", offset: start }, tolerance: TOLERANCE,
        map: mapOf([1], { channels: [
          { node: "root", path: "weights", component: 0, to: "glow", factor: 1, offset: 0, error: 0.001 },
        ] }),
      }));
      const key = baseOf(answer).keys.find(({ at }) => at.type === "instant" && at.offset === start + 1 / 1024);
      const value = key?.values.find(({ of }) => of === "glow");
      assert.ok(typeof value?.value === "number" && Math.abs(value.value - 20 / 27) <= 0.001);
      assert.ok(typeof value.rate === "number" && Math.abs(value.rate * h - 4 / 3) <= 0.001);
      const actual = playGlow(answer)(start + 1 / 1024);
      assert.ok(Math.abs(actual.value - 20 / 27) <= 0.001);
      assert.ok(Math.abs(actual.rate * h - 4 / 3) <= 0.001);
    });
    test("the staged base preserves a tiny mapped cubic before its hold", () => {
      const h = 1e-110;
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, tracks: [{
          channel: { kind: "node", node: "root", path: "weights" }, times: [0, h, 2],
          interpolation: "cubicspline", values: [0, 0, 0, 0, 1, 0, 0, 1, 0],
        }] }, links: source.links,
        rig: admit(scalarRig()),
        body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { channels: [
          { node: "root", path: "weights", component: 0, to: "glow", factor: 1, offset: 0, error: 0.001 },
        ] }),
      }));
      const keys = baseOf(answer).keys;
      assert.deepEqual(keys.map(({ at }) => at.type === "instant" && at.offset), [0, h, 2]);
      assert.deepEqual(keys.map(({ values }) => values.find(({ of }) => of === "glow")?.value), [0, 1, 1]);
      const play = playGlow(answer);
      for (const u of [0, 0.125, 0.25, 0.5, 0.75, 1]) {
        const { value, rate } = play(u * h);
        assert.ok(Math.abs(value - u * u * (3 - 2 * u)) <= 0.001, String(value));
        assert.ok(Math.abs(rate * h - 6 * u * (1 - u)) <= 0.001, String(rate));
      }
      assert.equal(play(1).value, 1);
    });
    test("a mapped cut leaves the incoming speed of a stated contact intact", () => {
      const result = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, tracks: [linear([1, 0, 0]), sign] }, links: source.links,
        rig: admit({ ...createChain([1]), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }] }),
        body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root", contacts: [{ ...ground,
          when: { type: "stated", spans: [{ start: 1, end: 2 }] } }], channels: [
          { node: "link-0", path: "rotation", component: 3, to: "glow", factor: 1, offset: 1, error: 0.01 },
        ] }),
      });
      assert.equal(acceptStaged(result).report.contacts[0]!.arrives, 1);
    });
    test.each([16, 32])("end lookup visits each declaration a bounded number of times for %i contacts", (count) => {
      const body = createChain([1]);
      const ends = Array.from({ length: count }, (_, i) => ({ ...body.ends![0]!, id: `chain-${i}` }));
      const resolved = admit({ ...body, ends });
      let visits = 0;
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: source.clip, links: source.links, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        rig: { ...resolved, rig: { ...resolved.rig, ends: ends.map((end) => ({
          ...end, get id() { ++visits; return end.id; },
        })) } },
        map: mapOf([1], { contacts: ends.map(({ id }) => ({
          ...ground, id, chain: id, when: { type: "stated", spans: [{ start: 0, end: 1 }] },
        })) }),
      }));
      assert.equal(answer.report.contacts.length, count);
      assert.ok(visits <= 8 * count, String(visits));
    });
    test("positive scale controls need no uncertain rotation", () => {
      const result = recording([{ ...step, times: [0, 1], interpolation: "cubicspline",
        channel: { kind: "node", node: "root", path: "scale" },
        values: [0.1, 1].flatMap((y) => [0, 0.5, 0, 1, y, 1, 0, 0.5, 0]) }], 1);
      assert.ok(result.success);
      assert.ok(!result.warnings?.some(({ kind }) => kind === "undecided"));
    });
    test.each(["linear", "step"] as const)("an antipodal %s key keeps its incoming mapped value", (interpolation) => {
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, tracks: [{ ...sign, interpolation }] }, links: source.links,
        rig: admit({ ...createChain([1]), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }] }),
        body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { channels: [
          { node: "link-0", path: "rotation", component: 3, to: "glow", factor: 1, offset: 1, error: 0.01 },
        ] }),
      }));
      const key = baseOf(answer).keys.find(({ at }) => at.type === "instant" && at.offset === 1);
      const value = key?.values.find(({ of }) => of === "glow");
      assert.deepEqual(value?.incoming, { value: 2, rate: 0 });
      assert.equal(value?.value, 0);
      assert.equal(value?.rate, 0);
      const play = playGlow(answer);
      assert.equal(play(1, "left").value, 2);
      assert.equal(play(1).value, 0);
    });
    test.each([1, 16, 32])("a declared carrier needs no sampler or rig sweeps for %i native pieces", (count) => {
      const times = Array.from({ length: count + 1 }, (_, i) => i / count);
      const [track] = curve((t) => [t * t * t, 0, 3 * t * t, 0], times);
      let copies = 0;
      let joints = 0;
      const channel = new Proxy(track!.channel, {
        ownKeys(target) { ++copies; return Reflect.ownKeys(target); },
      });
      const watched = { ...rig, rig: { ...rig.rig, joints: rig.rig.joints!.map((joint) => ({
        ...joint, get frame() { ++joints; return joint.frame; },
      })) } };
      const run = (tracks: IAutoMovieClip["tracks"]) => watchHost(Set.prototype, "add", () =>
        acceptStaged(AutoMovieKinematicsClipFitting.fit({
          clip: { ...source.clip, duration: 1, tracks }, links: source.links, rig: watched, body: "chain",
          from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
          map: mapOf([1], { carrier: "root" }),
        })));
      const direct = { ...track!, channel };
      const read = run([direct]);
      const stretches = read.calls.filter(([item]) => item && typeof item === "object" &&
        "frame" in item && "middle" in item).length;
      const cold = { copies, joints, stretches };
      const fit = read.value;
      // Endpoints are mandatory. Their Hermite cubic already is the entire path.
      assert.equal(fit.report.keys, 2);
      assert.deepEqual(fit.report.error, { distance: 0, angle: 0, time: 0 });
      assert.deepEqual(fit.report.omitted, []);
      const play = staged(fit);
      for (let i = 2 * count; i >= 0; --i) {
        const t = i / (2 * count);
        assert.ok(Math.abs(play(t).x - t * t * t) <= TOLERANCE.distance);
      }
      assert.deepEqual({ copies, joints }, { copies: cold.copies, joints: cold.joints });
      copies = 0;
      const changed = run([direct, {
        channel: { kind: "node", node: "root", path: "rotation" }, times: [0, 1],
        interpolation: "linear", values: [0, 0, 0, 1, 0, 0, 1, 0],
      }]);
      assert.ok(copies > 0);
      assert.ok(apart(staged(changed.value)(0.5).turn, about({ x: 0, y: 0, z: 1 }, 90)) <= TOLERANCE.angle);
      copies = 0;
      joints = 0;
      assert.deepEqual(run([direct]).value, fit);
      assert.deepEqual(cold, { copies: 0, joints: 0, stretches: 0 });
      assert.deepEqual({ copies, joints }, { copies: 0, joints: 0 });
    });
    test.each([16, 32])("a direct cut keeps both limits without probing %i holds", (count) => {
      const times = Array.from({ length: count + 1 }, (_, i) => i / count);
      let copies = 0;
      const channel = new Proxy(step.channel, {
        ownKeys(target) { ++copies; return Reflect.ownKeys(target); },
      });
      const answer = acceptStaged(recording([{
        ...step, channel, times, values: times.flatMap((_, i) => [i % 2, 1, 0]),
      }], 1));
      const play = staged(answer);
      for (let i = 1; i <= count; ++i) {
        assert.equal(play(times[i]!, "left").x, (i - 1) % 2);
        assert.equal(play(times[i]!).x, i % 2);
      }
      assert.equal(copies, 0);
    });
    test.each([16, 32])("Bound retained clip keys as well as error callback work for smooth spans of %i pieces", (count) => {
      const times = Array.from({ length: count + 1 }, (_, i) => i / 1024);
      const unit = 1 / 32768;
      const answer = acceptStaged(recording(curve((t) => {
        const u = t * 1024;
        return [unit * AutoMovieGeometryMath.pow(u, 4), 0, unit * 4096 * AutoMovieGeometryMath.pow(u, 3), 0];
      }, times), count / 1024));
      assert.ok(answer.report.error.distance <= TOLERANCE.distance);
      assert.equal(answer.report.error.angle, 0);
      const play = staged(answer);
      for (let i = 0; i <= 4 * count; ++i) {
        const expected = unit * AutoMovieGeometryMath.pow(i / 4, 4);
        assert.ok(Math.abs(play(i / 4096).x - expected) <= TOLERANCE.distance);
      }
      const path = answer.statements.find((s) => s.type === "path");
      assert.ok(path?.type === "path" && path.course.type === "points");
      let prior = 0;
      for (const { at, place, velocity } of path.course.points) {
        assert.ok(at?.type === "instant" && typeof at.offset === "number");
        const u = at.offset * 1024;
        assert.equal(place.x, unit * AutoMovieGeometryMath.pow(u, 4));
        assert.equal(velocity?.x, unit * 4096 * AutoMovieGeometryMath.pow(u, 3));
        // Both the original and reduced Hermite cubics differ from the
        // quartic by the product of the two squared endpoint distances.
        assert.ok(unit * AutoMovieGeometryMath.pow((u - prior) / 2, 4) <= TOLERANCE.distance);
        prior = u;
      }
      assert.equal(prior, count);
      assert.equal(answer.report.keys, count / 4 + 1);
    });
    test.each([16, 32])("a mapped affine track preserves both velocities at %i short corners", (count) => {
      const h = 1 / 4096;
      const times = Array.from({ length: count + 1 }, (_, i) => (i + 1) * h);
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: (count + 2) * h, tracks: [{
          channel: { kind: "node", node: "root", path: "weights" },
          interpolation: "linear", times, values: times.map((_, i) => i % 2),
        }] }, links: source.links, body: "chain", rig: admit(scalarRig()),
        from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { pace: 2, channels: [
          { node: "root", path: "weights", component: 0, to: "glow", factor: -2, offset: 3, error: 0.001 },
        ] }),
      }));
      const play = playGlow(answer);
      for (const [i, time] of times.entries()) {
        const rate = (i % 2 ? 1 : -1) / h;
        assert.equal(play(time * 2, "left").rate, i ? -rate : 0);
        assert.equal(play(time * 2).rate, i === count ? 0 : rate);
        if (i < count) assert.equal(play((time + h / 4) * 2).value, i % 2 ? 1.5 : 2.5);
      }
      assert.equal(answer.report.keys, count + 3);
    });
    test.each([16, 32])("a mapped step below angular rounding survives %i held intervals", (count) => {
      const delta = AutoMovieGeometryMath.pow(2, -30);
      const times = Array.from({ length: count + 1 }, (_, i) => i / count);
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: 1, tracks: [{
          channel: { kind: "node", node: "root", path: "weights" },
          interpolation: "step", times, values: times.map((_, i) => i % 2),
        }] }, links: source.links, body: "chain", rig: admit(scalarRig()),
        from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { channels: [
          { node: "root", path: "weights", component: 0, to: "glow", factor: delta, offset: 1, error: delta / 4 },
        ] }),
      }));
      const keys = baseOf(answer).keys;
      const events = keys.flatMap(({ values }) => values.filter((v) => v.of === "glow" && v.incoming));
      assert.equal(events.length, count);
      for (const [i, event] of events.entries()) {
        assert.deepEqual(event.incoming, { value: 1 + (i % 2) * delta, rate: 0 });
        assert.equal(event.value, 1 + (1 - i % 2) * delta);
        assert.equal(event.rate, 0);
      }
    });
    test("a short mapped cubic has its two rates even with equal values", () => {
      const h = 1 / 2048;
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: h, tracks: [{
          channel: { kind: "node", node: "root", path: "weights" }, times: [0, h],
          interpolation: "cubicspline", values: [0, 0, 4 / h, -4 / h, 0, 0],
        }] }, links: source.links,
        rig: admit({ ...createChain([1]), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }] }),
        body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { channels: [
          { node: "root", path: "weights", component: 0, to: "glow", factor: 1, offset: 0, error: 0.01 },
        ] }),
      }));
      const keys = baseOf(answer).keys;
      assert.deepEqual([keys[0], keys.at(-1)].map((k) => k?.values.find(({ of }) => of === "glow")?.rate),
        [4 / h, -4 / h]);
    });
    test("two short mapped cubics meet with independent incoming and outgoing rates", () => {
      const h = 1 / 2048;
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: h * 2, tracks: [{
          channel: { kind: "node", node: "root", path: "weights" }, times: [0, h, h * 2],
          interpolation: "cubicspline", values: [0, 0, 4 / h, -4 / h, 0, 8 / h, -8 / h, 0, 0],
        }] }, links: source.links,
        rig: admit({ ...createChain([1]), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }] }),
        body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { channels: [
          { node: "root", path: "weights", component: 0, to: "glow", factor: 1, offset: 0, error: 0.01 },
        ] }),
      }));
      const key = baseOf(answer).keys.find(({ at }) => at.type === "instant" && at.offset === h);
      const value = key?.values.find(({ of }) => of === "glow");
      assert.deepEqual(value?.incoming, { value: 0, rate: -4 / h });
      assert.equal(value?.rate, 8 / h);
      const play = playGlow(answer);
      assert.equal(play(h / 2).value, 1);
      assert.equal(play(h * 1.5).value, 2);
      assert.equal(play(h, "left").rate, -4 / h);
      assert.equal(play(h).rate, 8 / h);
    });
    test.each(["linear", "cubicspline"] as const)("a %s carrier reverses at the key with both native velocities", (interpolation) => {
      const track = {
        ...step, interpolation,
        values: [0, 1, 0].flatMap((x, i) => interpolation === "linear" ? [x, 1, 0] :
          [i === 2 ? -1 : 1, 0, 0, x, 1, 0, i === 0 ? 1 : -1, 0, 0]),
      };
      const result = recording([track], 2);
      assert.ok(result.success);
      const answer = result.value;
      const path = answer.statements.find((s) => s.type === "path");
      assert.ok(path?.type === "path" && path.course.type === "points");
      const key = path.course.points.find(({ at }) => at?.type === "instant" && at.offset === 1);
      assert.equal(key?.incoming?.velocity.x, 1);
      assert.equal(key?.velocity?.x, -1);
      assert.equal(path.course.points.length, 3);
      assert.ok(!result.warnings?.some(({ kind }) => kind === "conflict"));
      const play = staged(answer);
      for (const t of [0.5, 0.99975, 1, 1.00025, 1.5])
        assert.ok(Math.abs(play(t).x - (1 - Math.abs(1 - t))) <= TOLERANCE.distance);
    });
    test("a staged event preserves a velocity cut even where the carrier place agrees", () => {
      const links = [deck.at(-1)!, { ...source.links[0]!, parent: "deck" }, source.links[1]!];
      const result = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, tracks: [
          { ...step, channel: { kind: "node", node: "deck", path: "scale" }, values: [1, 1, 1, 2, 1, 1, 2, 1, 1] },
          { ...linear([]), times: [0, 2], values: [-1, 1, 0, 1, 1, 0] },
        ] }, links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root" }),
      });
      const path = acceptStaged(result).statements.find(({ type }) => type === "path");
      assert.ok(path?.type === "path" && path.course.type === "points");
      const key = path.course.points.find(({ at }) => at?.type === "instant" && at.offset === 1);
      assert.equal(key?.incoming?.velocity.x, 1);
      assert.equal(key?.velocity?.x, 2);
      assert.deepEqual(key?.incoming?.place, key?.place);
    });
    test.each([128, 256])("key reduction bounds site placements for %i alternating intervals", (n) => {
      const model = createChain([1]);
      const site = model.sites![0]!;
      const { on } = site;
      assert.ok(on.type === "link");
      let placements = 0;
      const target = admit({ ...model, sites: [{ ...site, on: { ...on, frame: {
        ...on.frame, get position() { ++placements; return on.frame.position; },
      } } }] });
      const times = Array.from({ length: n + 1 }, (_, i) => i / 1024);
      const answer = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: n / 1024, tracks: curve((t) => [(t * 1024) % 2, 0, 0, 0], times) },
        links: source.links, rig: target, body: "chain", from: { type: "instant", id: "start" },
        tolerance: TOLERANCE, map: mapOf([1], { carrier: "root" }),
      });
      assert.ok(answer.success);
      assert.deepEqual(answer.warnings ?? [], []);
      assert.equal(answer.value.report.keys, times.length);
      assert.ok(placements > 0 && placements <= n * (2 + 2 * Math.ceil(AutoMovieGeometryMath.log(n) / Math.LN2)), String(placements));
      const play = staged(answer.value);
      for (const t of times) assert.equal(play(t).x, (t * 1024) % 2);
    });
    test.each([1e-6, 1 / 8192, 1 / 2048])("short cubic clocks preserve both sides of a hold at %s", (width) => {
      for (const tail of [false, true]) {
        const edge = tail ? 2 - width : width;
        const result = fit(curve((t) => [t === (tail ? 2 : 0) ? 0 : 1, 0, 0, 0], [0, edge, 2]));
        assert.ok(result.success);
        const play = playClipFit(result.value, rig);
        for (const at of [width / 4, width / 2, width, 0.001, 0.0015, 0.5, 1.25]) {
          const time = tail ? 2 - at : at;
          const u = Math.min(1, at / width);
          const x = play(time)("base").position.x;
          assert.ok(Math.abs(x - u * u * (3 - 2 * u)) <= TOLERANCE.distance, `at ${time} got ${x}`);
        }
      }
    });
    test.each(["linear", "cubicspline"] as const)("clamped %s carrier tangents end on their own side", (interpolation) => {
      const width = 1e-6;
      for (const loop of ["none", "repeat"] as const) for (const tail of [false, true]) {
        const times = tail ? [2 - width, 2] : [0, width];
        const slope = (tail ? -1 : 1) / (times[1]! - times[0]!);
        const track = {
          ...step, interpolation, times,
          values: (tail ? [1, 0] : [0, 1]).flatMap((x) => interpolation === "linear"
            ? [x, 1, 0] : [slope, 0, 0, x, 1, 0, slope, 0, 0]),
        };
        const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
          clip: { ...source.clip, tracks: [track], loop }, links: source.links, rig, body: "chain",
          from: { type: "instant", id: "start" }, tolerance: TOLERANCE, map: mapOf([1], { carrier: "root" }),
        }));
        const play = playClipFit(answer, rig);
        for (const t of [0.001, 0.5, width / 4, width / 2, width, 1.5, 0.0015]) {
          const actual = play(tail ? 2 - t : t)("base").position.x;
          assert.ok(Math.abs(actual - Math.min(1, t / width)) < TOLERANCE.distance, `${loop}, ${tail}, ${t}: ${actual}`);
        }
      }
    });
    test("unequal affine clocks retain an inclusive relative speed tie", () => {
      for (const times of [[0, 2], [0, 1, 2], [0, 0.5, 1, 2]]) {
        const track = { ...linear([]), times: [0, 2], values: [0, 1, 0, 1, 1, 0] };
        check(fit([track, {
          channel: { kind: "node", node: "deck", path: "translation" }, interpolation: "linear",
          times, values: times.flatMap((t) => [-t / 2, 0, 0]),
        }], { ...movingGround, when: { type: "found", speed: 1, distance: 0, least: 1.5, gap: 0 } }, deck), [[0, 2]]);
      }
    });
    test("nested point and support steps cancel before an offset is rounded", () => {
      const fixed = deck.at(-1)!;
      const links = [{ ...fixed, id: "left" }, { ...fixed, id: "right" },
        { ...source.links[0]!, parent: "left" }, source.links[1]!, { ...fixed, parent: "right" }];
      check(fit([step, { ...step, channel: { kind: "node", node: "deck", path: "translation" },
        values: [0, 0, 0, 1, 0, 0, 1, 0, 0] }], { ...movingGround,
        point: { ...ground.point, at: { ...ground.point.at, position: AutoMovieGeometryVector3.create(0.1, -1, 0) } },
        when: { type: "found", speed: 1, distance: 0, gap: 0, least: 1.5 },
      }, links), [[0, 2]], ["conflict"]);
    });
    test("an unrelated scalar cut preserves a moving site on a fixed surface", () => {
      const duration = 1 / 1024;
      const times = [0, duration];
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration, tracks: [
          { ...linear([]), times, values: [0, 1, 0, 1, 1, 0] },
          { ...sign, times, values: sign.values.slice(0, 8) },
        ] }, links: source.links,
        rig: admit({ ...createChain([1]), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }] }),
        body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root", contacts: [{
          ...ground, hold: { x: { type: "rested" } },
          when: { type: "found", speed: 2048, distance: 0, gap: 0, least: 0 },
        }], channels: [{ node: "link-0", path: "rotation", component: 3, to: "glow", factor: 1, offset: 1, error: 0.01 }] }),
      }));
      assert.ok(Math.abs(heldAt(relationsOf(answer)[0]!.hold, "x") - 0.5) < 1e-12);
      assert.ok(Math.abs(answer.report.contacts[0]!.slide - 0.5) < 1e-12);
    });
    test.each(["found", "stated"] as const)("a hidden root turn reaches the %s hold and playback", (type) => {
      // A stated interval must be at least the declared time tolerance.
      const duration = type === "found" ? 1 / 1024 : TOLERANCE.time;
      const tangent = 1 / (4 * duration);
      const result = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration, tracks: [{
          channel: { kind: "node", node: "root", path: "rotation" }, interpolation: "cubicspline",
          times: [0, duration], values: [0, 1].flatMap(() => [0, 0, tangent, 0, 0, 0, 0, 1, 0, 0, tangent, 0]),
        }] }, links: source.links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root", contacts: [{
          ...ground, hold: { x: { type: "rested" } }, when: type === "found"
            ? { type, speed: 1e5, distance: 1, gap: 0, least: 0 }
            : { type, spans: [{ start: 0, end: duration }] },
        }] }),
      });
      assert.ok(result.success);
      const z = 3 / 128;
      const x = 2 * z / (1 + z * z);
      const slide = result.value.report.contacts[0]!.slide;
      assert.ok(slide >= x - TOLERANCE.distance, String(slide));
      const play = playClipFit(result.value, rig);
      for (const u of [0.25, 0.75, 0.5]) {
        const w = u * (1 - u) * (1 - 2 * u) / 4;
        assert.ok(Math.abs(play(duration * u)("tip").position.x - 2 * w / (1 + w * w)) <= TOLERANCE.distance);
      }
      assert.ok(result.warnings?.some(({ kind }) => kind === "undecided"));
    });
    test.each([16, 32])("constant cubic playback discards %i redundant intervals", (count) => {
      const times = Array.from({ length: count + 1 }, (_, i) => i / 2048);
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: times.at(-1)!, tracks: curve(() => [0, 0, 0, 0], times) },
        links: source.links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root" }),
      }));
      assert.equal(answer.report.keys, 2);
      const play = playClipFit(answer, rig);
      assert.deepEqual(play(times.at(-1)! / 3)("base").position, AutoMovieGeometryVector3.create(0, 1, 0));
    });
    test.each(["linear", "cubicspline"] as const)("a child carrier keeps the incoming %s displacement and its stand", (interpolation) => {
      const h = 1 / 1024;
      for (const loop of ["none", "repeat"] as const) for (const width of [1, -2]) {
        const frame = deck.at(-1)!;
        const links = [{ ...frame, rest: { ...frame.rest, scale: AutoMovieGeometryVector3.create(width, 1, 1) } },
          { ...source.links[0]!, parent: "deck" }, source.links[1]!];
        const track = { ...step, interpolation, times: [0, h],
          values: [0, 1].flatMap((x) => interpolation === "linear" ? [x, 1, 0] : [1 / h, 0, 0, x, 1, 0, 1 / h, 0, 0]) };
        const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
          clip: { ...source.clip, tracks: [track], loop, duration: 2 * h }, links, rig, body: "chain",
          from: { type: "instant", id: "start" }, tolerance: TOLERANCE, map: mapOf([1], { carrier: "root", pace: 2 }),
        }));
        const read = laid(answer);
        const play = staged(answer);
        for (const u of [1.5, 0.5, 1 / 3, 1, 1.25]) {
          const x = read(2 * h * u).x;
          assert.ok(Math.abs(x - width * Math.min(u, 1)) < TOLERANCE.distance, String(x));
          assert.ok(Math.abs(play(2 * h * u).x - width * Math.min(u, 1)) < TOLERANCE.distance);
        }
      }
    });
    test("a normalized cubic crossing the equator twice survives production playback", () => {
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: 1, tracks: [{
          channel: { kind: "node", node: "root", path: "rotation" }, interpolation: "cubicspline", times: [0, 1],
          values: [1, -1].flatMap((s) => [0, 0, s / 1024, -16 * s, 0, 0, 0, 1, 0, 0, s / 1024, -16 * s]),
        }] }, links: source.links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root" }),
      }));
      const read = laid(answer);
      for (const sign of [-1, 1]) for (const offset of [0, 0.000001, -0.000001, 0.000005, -0.00001]) {
        const t = (2 + sign * Math.sqrt(3)) / 4 + offset;
        const v = t * (1 - t);
        const exact = AutoMovieGeometryQuaternion.normalize({ x: 0, y: 0, z: v / 1024, w: 1 - 16 * v });
        const miss = apart(read(t).turn, exact);
        assert.ok(miss <= TOLERANCE.angle, String(miss));
      }
    });
    test("a tangential half-turn under a noncommuting parent reaches a keyed course", () => {
      const q = about(X, 60);
      const parent = deck.at(-1)!;
      const links = [{ ...parent, rest: { ...parent.rest, rotation: q } },
        { ...source.links[0]!, parent: "deck" }, source.links[1]!];
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: 1, tracks: [{
          channel: { kind: "node", node: "root", path: "rotation" }, interpolation: "cubicspline", times: [0, 1],
          values: [-16 - 48 / 49, 16 / 7 - 48].flatMap((dw, i) => {
            const dz = (1 - 2 * i) / 4096;
            return [0, 0, dz, dw, 0, 0, 0, 1, 0, 0, dz, dw];
          }),
        }] }, links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root" }),
      }));
      const read = laid(answer);
      const play = staged(answer);
      for (const t of [1 / 8, 0.126, 0.124, 0.1251]) {
        const raw = AutoMovieGeometryQuaternion.normalize({ x: 0, y: 0, z: t * (1 - t) / 4096, w: AutoMovieGeometryMath.pow(1 - 8 * t, 2) * (1 - 48 * t / 49) });
        const expected = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.multiply(q, raw), AutoMovieGeometryQuaternion.inverse(q));
        assert.ok(apart(play(t).turn, expected) <= TOLERANCE.angle);
        const miss = apart(read(t).turn, expected);
        assert.ok(miss <= TOLERANCE.angle, String(miss));
      }
    });
    test("a singular raw quaternion cannot certify a stationary attitude", () => {
      const answer = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: 1, tracks: [{
          channel: { kind: "node", node: "root", path: "rotation" }, interpolation: "cubicspline", times: [0, 1],
          values: [-4, 4].flatMap((dw) => [0, 0, 0, dw, 0, 0, 0, 1, 0, 0, 0, dw]),
        }] }, links: source.links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root" }),
      });
      assert.ok(answer.success);
      assert.ok(answer.warnings?.some(({ kind }) => kind === "undecided"));
    });
    test("fractional simultaneous jumps before a point offset leave the whole span", () => {
      const point = { ...step, values: [0.1, 1, 0, 1, 1, 0, 1, 1, 0] };
      check(fit([point, { ...step, channel: { kind: "node", node: "deck", path: "translation" },
        values: [0.1, 0, 0, 1, 0, 0, 1, 0, 0] }], { ...movingGround,
        point: { ...ground.point, at: { ...ground.point.at, position: AutoMovieGeometryVector3.create(0.1, -1, 0) } },
        when: { type: "found", speed: 1, distance: 0, gap: 0, least: 1.5 },
      }, deck), [[0, 2]], ["conflict"]);
    });
    test("stated holds exclude a final step on either side of the site", () => {
      for (const moving of [false, true]) {
        const result = fit([moving ? { ...step, channel: { kind: "node", node: "deck", path: "translation" },
          values: [0, 0, 0, 1, 0, 0, 1, 0, 0] } : step], {
          ...(moving ? movingGround : ground), hold: { x: { type: "rested" } },
          when: { type: "stated", spans: [{ start: 0, end: 1 }] },
        }, moving ? deck : source.links);
        assert.ok(result.success);
        assert.equal(result.value.report.contacts[0]!.slide, 0);
        assert.equal(heldAt(relationsOf(result.value)[0]!.hold, "x"), 0);
        assert.ok(!result.warnings?.some(({ segments }) => segments[0] === "map"));
      }
    });
    test.each([16, 32])("negligible slope changes need only the two ends over %i pieces", (count) => {
      const times = Array.from({ length: count + 1 }, (_, i) => i / 2048);
      const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: times.at(-1)!, tracks: [{
          ...linear([]), times, values: times.flatMap((_, i) => [(i % 2) * AutoMovieGeometryMath.pow(2, -20), 1, 0]),
        }] }, links: source.links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root" }),
      }));
      assert.equal(answer.report.keys, 2);
      const read = laid(answer);
      for (const t of times) assert.ok(Math.abs(read(t).x) < TOLERANCE.distance);
    });
    test.each([false, true])("adjacent stated spans keep their own side of a step on a moving support %s", (moving) => {
      const track = moving ? { ...step, channel: { kind: "node" as const, node: "deck", path: "translation" as const },
        values: [0, 0, 0, 1, 0, 0, 1, 0, 0] } : step;
      const result = fit([track], { ...(moving ? movingGround : ground), hold: { x: { type: "rested" } },
        when: { type: "stated", spans: [{ start: 0, end: 1 }, { start: 1, end: 2 }] },
      }, moving ? deck : source.links);
      assert.ok(result.success);
      assert.deepEqual(relationsOf(result.value).map((r) => heldAt(r.hold, "x")), [0, moving ? -1 : 1]);
      assert.equal(result.value.report.contacts[0]!.slide, 0);
      assert.ok(!result.warnings?.some(({ segments }) => segments[0] === "map"));
    });
    test("a carrier below a scale step has a left limit for stated and found holds", () => {
      const links = [deck.at(-1)!, { ...source.links[0]!, parent: "deck" }, source.links[1]!];
      for (const type of ["stated", "found"] as const) {
        const result = fit([{ ...step, channel: { kind: "node", node: "deck", path: "scale" },
          values: [1, 1, 1, 2, 1, 1, 2, 1, 1] },
        { ...linear([]), times: [0, 2], values: [1, 1, 0, 1, 1, 0] }], {
          ...ground, hold: { x: { type: "rested" } }, when: type === "stated"
            ? { type, spans: [{ start: 0, end: 1 }] } : { type, speed: 1, distance: 0, least: 0, gap: 0 },
        }, links);
        assert.ok(result.success);
        assert.equal(heldAt(relationsOf(result.value)[0]!.hold, "x"), 1);
        assert.equal(result.value.report.contacts[0]!.slide, 0);
      }
    });
    test("a sign reversal in an unrotated scale produces both half-turn cuts", () => {
      const result = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: 1, tracks: [{
          channel: { kind: "node", node: "root", path: "scale" }, interpolation: "cubicspline", times: [0, 1],
          values: [0, 1].flatMap((t) => {
            const v = 8 * t - 1;
            return [0, 16 * v, 0, 1, v * v - 0.25, 1, 0, 16 * v, 0];
          }),
        }] }, links: source.links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root" }),
      });
      assert.ok(result.success);
      const play = laid(result.value, true);
      for (const t of [0.125, 0.25, 0, 0.1, 0.18]) {
        const expected = t > 1 / 16 && t < 3 / 16 ? { ...STILL, z: 1, w: 0 } : STILL;
        assert.ok(apart(play(t).turn, expected) < TOLERANCE.angle, String(t));
      }
      assert.ok(result.warnings?.some(({ kind }) => kind === "conflict" || kind === "undecided"));
    });
    test("distinct rounded instants report the actual loss on a large staging clock", () => {
      const begin = 4503599627370496;
      const result = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration: 1.5, tracks: [{ ...linear([]), times: [0, 1.5], values: [0, 1, 0, 1, 1, 0] }] },
        links: source.links, rig, body: "chain", from: { type: "instant", id: "start", offset: begin }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root" }),
      });
      assert.ok(result.success);
      assert.ok(result.warnings?.some(({ kind }) => kind === "undecided"));
      assert.ok(result.value.report.error.time >= 0.5);
      assert.ok(Math.abs(staged(result.value)(begin + 1).x - 2 / 3) <= TOLERANCE.distance);
    });
    test("a sign partition keeps the native affine speed", () => {
      const track = { ...step, times: [0, 2], interpolation: "linear" as const, values: [0, 1, 0, 1, 1, 0] };
      check(fit([track, sign], { ...ground, when: {
        type: "found", speed: 0.5, distance: 0, least: 1.5, gap: 0,
      } }), [[0, 2]]);
    });
    test("a mapped antipodal component has a cut while its contact stays continuous", () => {
      const answer = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, tracks: [linear([0, 0, 0]), sign] }, links: source.links,
        rig: admit({ ...createChain([1]), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }] }),
        body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root", contacts: [ground], channels: [
          { node: "link-0", path: "rotation", component: 3, to: "glow", factor: 1, offset: 1, error: 0.01 },
        ] }),
      });
      assert.ok(answer.success);
      assert.deepEqual(answer.value.report.contacts[0]!.spans, [{ start: 0, end: 2 }]);
      const keys = baseOf(answer.value).keys.map(({ at, values }) => {
        const glow = values.find(({ of }) => of === "glow");
        assert.ok(glow && at.type === "instant" && typeof at.offset !== "object");
        return [at.offset ?? 0, Number(glow.value), Number(glow.rate)];
      });
      assert.deepEqual(keys, [[0, 2, 0], [1 - TOLERANCE.time, 2, 0], [1, 0, 0], [2, 0, 0]]);
      const curve = new Float64Array(4);
      for (const i of [0, 2]) {
        const [a, x, v] = keys[i]!;
        const [b, y, w] = keys[i + 1]!;
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(curve, 0, b! - a!, x!, v!, y!, w!);
        assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(curve, 0, (b! - a!) / 3), i === 0 ? 2 : 0);
      }
    });
    test("a short affine hold keeps its width across a redundant key", () => {
      for (const times of [[0, 2], [0, 1, 2]]) {
        const answer = check(fit([{ ...linear([]), times, values: times.flatMap((t) => [0, t, 0]) }], {
          ...ground, when: { type: "found", speed: 2, distance: 0.00001, gap: 0, least: 0.000019 },
        }), [[0.99999, 1.00001]]);
        const { start, end } = answer.report.contacts[0]!.spans[0]!;
        assert.ok(Math.abs(end - start - 0.00002) < 1e-12, JSON.stringify([start, end]));
      }
    });
    test("a common step cancels before the non-dyadic point offset", () => {
      check(fit([step, { ...step, channel: { kind: "node", node: "deck", path: "translation" },
        values: [0, 0, 0, 1, 0, 0, 1, 0, 0] }], { ...movingGround,
        point: { ...ground.point, at: { ...ground.point.at, position: AutoMovieGeometryVector3.create(0.1, -1, 0) } },
        when: { type: "found", speed: 1, distance: 0, gap: 0, least: 1.5 },
      }, deck), [[0, 2]], ["conflict"]);
    });
    test("a moving support continues to the left limit of a point step", () => {
      const result = fit([step, {
        channel: { kind: "node", node: "deck", path: "translation" }, interpolation: "linear",
        times: [0, 1, 2], values: [0, -1, 0, 20, 0, 0, 40, 0, 0],
      }], { ...movingGround, hold: { x: { type: "rested" } },
        when: { type: "found", speed: 21, distance: 0.0004, gap: 0, least: 0 },
      }, deck);
      const answer = check(result, [[0.9996, 1], [1, 2]], ["conflict"]);
      const { start } = answer.report.contacts[0]!.spans[0]!;
      const mean = heldAt(relationsOf(answer)[0]!.hold, "x");
      assert.ok(Math.abs(mean + 10 * (start + 1)) < 1e-12, String(mean));
    });
    test.each(["translation", "rotation"] as const)("sub-clock support %s keeps the moment and extremes", (path) => {
      const duration = 1 / 1024;
      const tracks: IAutoMovieClip["tracks"] = [{
        ...step, times: [0], values: [path === "rotation" ? 1 : 0, 1, 0],
      }, {
        channel: { kind: "node", node: "deck", path }, interpolation: "cubicspline", times: [0, duration],
        values: [0, 1].flatMap((u) => path === "translation"
          ? [1024, 1024, 0, 0, 0, 0, 1024, 1024, 0]
          : [0, 1024, 0, 0, 0, u, 0, 1, 0, 1024, 0, 0]),
      }];
      const answer = check(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration, tracks }, links: deck, rig, body: "chain",
        from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root", contacts: [{
          ...movingGround, hold: { x: { type: "rested" }, z: { type: "rested" } },
          when: { type: "found", speed: 1e5, distance: 10, gap: 0, least: 0 },
        }] }),
      }), [[0, duration]]);
      const { hold } = relationsOf(answer)[0]!;
      const { slide, lift } = answer.report.contacts[0]!;
      if (path === "translation") {
        for (const value of [slide, lift]) assert.ok(Math.abs(value - Math.sqrt(3) / 18) <= TOLERANCE.distance, String(value));
      } else {
        assert.ok(Math.abs(heldAt(hold, "x") - (Math.PI / 2 - 1)) <= TOLERANCE.distance);
        assert.ok(Math.abs(heldAt(hold, "z") - Math.LN2) <= TOLERANCE.distance);
      }
    });
    test("a radial slide can peak between the extrema of its components", () => {
      const duration = 1 / 1024;
      const answer = check(AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, duration, tracks: [{
          ...source.clip.tracks[0]!, times: [0, duration], interpolation: "cubicspline",
          values: [0, 1].flatMap((u) => [
            20 / duration, 0, 4 / duration, 0, 1, 4 * u, 20 / duration, 0, 4 / duration,
          ]),
        }] },
        links: source.links, rig, body: "chain", from: { type: "instant", id: "start" },
        tolerance: TOLERANCE, map: mapOf([1], { carrier: "root", contacts: [{
          ...ground, hold: { x: { type: "rested" }, z: { type: "rested" } },
          when: { type: "found", speed: 1e5, distance: 0, gap: 0, least: 0 },
        }] }),
      }), [[0, duration]]);
      // With s = (1 - 2u)^2, the squared slide is 25s(1-s)^2 + 4s.
      const s = (2 - Math.sqrt(0.52)) / 3;
      const radius = Math.sqrt(25 * s * (1 - s) * (1 - s) + 4 * s);
      assert.ok(radius > 2);
      assert.ok(Math.abs(answer.report.contacts[0]!.slide - radius) <= TOLERANCE.distance);
    });
    test("repeated moving holds share source rows through the last moment calculation", () => {
      for (const count of [16, 32]) {
        let reads = 0;
        const times = Array.from({ length: count + 1 }, (_, i) => 2 * i / count);
        const values = new Proxy(times.flatMap((t) => [t, 0, 0]), {
          get(target, key, receiver) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(target, key, receiver);
          },
        });
        const answer = AutoMovieKinematicsClipFitting.fit({
          clip: { ...source.clip, tracks: [linear([0, 0, 0]), {
            channel: { kind: "node", node: "deck", path: "translation" }, interpolation: "linear", times, values,
          }] }, links: deck, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
          map: mapOf([1], { carrier: "root", contacts: Array.from({ length: count }, (_, i) => ({
            ...movingGround, id: `hold-${i}`, hold: { x: { type: "rested" } },
            when: { type: "found", speed: 2, distance: 0, least: 1, gap: 0 },
          })) }),
        });
        assert.ok(answer.success);
        assert.equal(relationsOf(answer.value).length, count);
        for (const relation of relationsOf(answer.value)) assert.ok(Math.abs(heldAt(relation.hold, "x") + 1) < 1e-12);
        assert.ok(reads > 0 && reads <= 12 * values.length, `${reads} reads for ${values.length} numbers`);
      }
    });
    test("an inferred edge in the jump bracket keeps the true cut and both one-sided rates", () => {
      const result = fit([step, {
        channel: { kind: "node", node: "deck", path: "translation" }, interpolation: "linear",
        times: [0, 1, 2], values: [0, -1, 0, 0, 0, 0, 0, 0, 0],
      }], { ...movingGround, when: { type: "found", speed: 2, distance: 0.0004, gap: 0, least: 0 } }, deck);
      const answer = check(result, [[0.9996, 1], [1, 2]], ["conflict"]);
      const play = playClipFit(answer, rig);
      const at = (t: number) => play(t)("base").position.x;
      assert.equal(at(1.5), 1);
      assert.deepEqual([at(0.5), at(0.999), at(1), at(1.25), at(2)], [0, 0, 1, 1, 1]);
      assert.ok(result.success);
      assert.deepEqual(result.warnings!.map(({ kind, segments, value }) => [kind, segments, value]),
        [["conflict", ["clip"], [1, 0]]]);
      assert.match(result.warnings![0]!.reason, /At 1 s/u);
      const path = answer.statements.find((s) => s.type === "path");
      assert.ok(path?.type === "path" && path.course.type === "points");
      for (const key of path.course.points) assert.equal(key.velocity?.x, 0);
    });
    test("an affine speed tie over two seconds is invariant to a redundant key", () => {
      for (const times of [[0, 2], [0, 1, 2]]) {
        const track = { ...source.clip.tracks[0]!, times, values: times.flatMap((t) => [t / 2, 1, 0]) };
        check(fit([track], { ...ground, when: {
          type: "found", speed: 0.5, distance: 0, least: 0, gap: 0,
        } }), [[0, 2]]);
      }
    });
    test.each([16, 32])("a static attitude stays finite over %i tiny affine intervals", (count) => {
      const times = Array.from({ length: count + 1 }, (_, i) => i * 1e-170);
      const duration = times.at(-1)!;
      const answer = acceptStaged(recording([{
        ...step, interpolation: "linear", times, values: times.flatMap((_, i) => [i / count, 1, 0]),
      }], duration));
      const path = answer.statements.find((s) => s.type === "path");
      assert.ok(path?.type === "path" && path.course.type === "points" && path.course.attitude.type === "keyed");
      for (const key of path.course.attitude.keys) assert.deepEqual(key.rate, ORIGIN.position);
      assert.equal(answer.report.keys, 2);
      const play = playClipFit(answer, rig);
      for (let i = 0; i <= 2 * count; ++i) {
        const u = i / (2 * count);
        const pose = play(u * duration)("base");
        assert.ok(Math.abs(pose.position.x - u) <= TOLERANCE.distance);
        assert.ok(apart(pose.rotation, STILL) <= TOLERANCE.angle);
      }
    });
    test("the staged curve plays a tiny cubic and then stands", () => {
      const width = 1e-110;
      const result = fit(curve((t) => [t === 0 ? 0 : 1, 0, 0, 0], [0, width, 2]));
      assert.ok(result.success);
      const read = laid(result.value);
      const play = laid(result.value, true);
      const timed = staged(result.value);
      for (const u of [0.125, 0.375, 0.5, 0.875, 1]) {
        const x = read(width * u).x;
        assert.ok(Math.abs(x - u * u * (3 - 2 * u)) <= TOLERANCE.distance, String(x));
        assert.ok(Math.abs(timed(width * u).x - u * u * (3 - 2 * u)) <= TOLERANCE.distance);
        const y = play(width * u).x;
        assert.ok(Math.abs(y - u * u * (3 - 2 * u)) <= TOLERANCE.distance, String(y));
      }
      assert.equal(read(1).x, 1);
      assert.equal(play(1).x, 1);
      assert.equal(timed(1).x, 1);
    });
    test("a bounded cubic with a tiny first interval preserves the following hold", () => {
      const tracks = curve((t) => [t === 0 ? 0 : 1, 0, 0, 0], [0, 1e-110, 2]);
      const result = fit(tracks);
      assert.ok(result.success);
      assert.deepEqual(result.value.report.contacts[0]!.spans, [{ start: 1e-110, end: 2 }]);
      assert.deepEqual(result.warnings?.map(({ kind, segments }) => [kind, segments]),
        [["undecided", ["map", "contacts", 0, "when"]]]);
      const play = playClipFit(result.value, rig);
      for (const t of [0.001, 0.0015, 0.5, 1.5]) {
        const x = play(t)("base").position.x;
        assert.ok(Math.abs(x - 1) <= TOLERANCE.distance, `root x at ${t} was ${x}`);
      }
    });
    test("repeated and distinct probe pairs keep every finding in map order", () => {
      const tracks = curve((t) => [t === 0 ? 0 : 1, 0, 0, 0], [0, 1e-110, 2]);
      const request = (contacts: IAutoMovieClipContact[]) => AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, tracks }, links: source.links, rig, body: "chain",
        from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([1], { carrier: "root", contacts }),
      });
      const contacts = [ground, { ...ground, id: "other", point: { ...ground.point, link: "root" } },
        { ...ground, id: "again" }];
      const single = request([ground]);
      assert.ok(single.success && single.warnings?.length === 1);
      const all = request(contacts);
      assert.ok(all.success);
      assert.deepEqual(all.warnings, contacts.map((_, index) => ({
        ...single.warnings![0]!, segments: ["map", "contacts", index, "when"],
      })));
      assert.deepEqual(all.value.report.contacts.map(({ id }) => id), contacts.map(({ id }) => id));
    });
    test("an entire affine plant inside one clock interval keeps both true edges", () => {
      const centre = 1365 / 4096;
      const course = linear([-centre, 1 - centre, 2 - centre]);
      const value = check(fit([course], { ...ground, when: {
        type: "found", speed: 2, distance: 0.00001, gap: 0, least: 0.000019,
      } }), [[centre - 0.00001, centre + 0.00001]]);
      const { start, end } = value.report.contacts[0]!.spans[0]!;
      assert.ok(Math.abs(start - (centre - 0.00001)) < 1e-12 && Math.abs(end - (centre + 0.00001)) < 1e-12);
    });
    test.each([
      { heights: [0, 1, 0], gap: 0.9995, least: 1.5 },
      { heights: [0, 1, 0], gap: 0, least: 0.5001 },
      { heights: [1.5, 0.5, 1.5], gap: 0, least: 0 },
    ])("topology at $heights uses actual durations for gap $gap and least $least", ({ heights, gap, least }) => {
      check(fit([linear(heights)], { ...ground, when: { type: "found", speed: 2, distance: 0.5, gap, least } }), []);
    });
    test("a quaternion sign step preserves the incoming normal speed", () => {
      const answer = check(fit([linear([1, 0, 0]), sign], { ...ground, when: {
        type: "found", speed: 0.5, distance: 0, gap: 0, least: 0,
      } }), [[1, 2]]);
      assert.equal(answer.report.contacts[0]!.arrives, 1);
    });
    test.each([sign, { ...step, channel: { kind: "node" as const, node: "link-0", path: "scale" as const },
      values: [1, 1, 1, 2, 3, 4, 2, 3, 4] }])("a physically unchanged step on $channel.path leaves one hold", (track) => {
      check(fit([linear([0, 0, 0]), track], { ...ground, when: {
        type: "found", speed: 1, distance: 0, gap: 0, least: 1.5,
      } }), [[0, 2]]);
    });
    test("equal steps on the point and support leave one relative hold", () => {
      check(fit([step, { ...step, channel: { kind: "node", node: "deck", path: "translation" },
        values: [0, 0, 0, 1, 0, 0, 1, 0, 0] }], { ...movingGround, when: {
        type: "found", speed: 1, distance: 0, gap: 0, least: 1.5,
      } }, deck), [[0, 2]], ["conflict"]);
    });
    test.each([{ times: [0, 1, 2] }, { times: [0, 0.5, 1, 2] }])("a rested slide includes the interior moment with $times", ({ times }) => {
      const tracks = curve((t) => [(t - 0.5) * (t - 0.5), 0, 2 * t - 1, 0], times);
      const answer = check(fit(tracks, { ...ground, hold: { x: { type: "rested" } } }), [[3 / 8, 5 / 8]]);
      const { start, end } = answer.report.contacts[0]!.spans[0]!;
      const a = start - 0.5;
      const b = end - 0.5;
      const mean = (a * a + a * b + b * b) / 3;
      assert.ok(Math.abs(heldAt(relationsOf(answer)[0]!.hold, "x") - mean) < 1e-12);
      assert.ok(Math.abs(answer.report.contacts[0]!.slide - Math.max(mean, a * a - mean, b * b - mean)) < 1e-12);
    });

    test("a plant misses the midpoint and both quarters", (): void => {
      const tracks = curve((t) => [0, (t - 3 / 8) * (t - 3 / 8), 0, 2 * t - 3 / 4]);
      check(fit(tracks, { ...ground, when: {
        type: "found", speed: 1 / 8, distance: 1 / 256, gap: 0, least: 1 / 16,
      } }), [[5 / 16, 7 / 16]]);
    });
    test("relative speed alone enters and leaves on the plane", (): void => {
      check(fit(curve((t) => [(t - 0.5) * (t - 0.5), 0, 2 * t - 1, 0])), [[3 / 8, 5 / 8]]);
      check(fit(curve((t) => [t, (t - 0.5) * (t - 0.5), 1, 2 * t - 1])), []);
    });
    test("interior releases and three crossings survive until gap and least are applied", (): void => {
      const limits = (distance: number, gap: number, least: number): IAutoMovieClipContact => ({
        ...ground, when: { type: "found", speed: 3, distance, gap, least },
      });
      check(fit(curve((t) => [0, t * (1 - t), 0, 1 - 2 * t]), limits(3 / 16, 0, 0)),
        [[0, 0.25], [0.75, (2 + Math.sqrt(7)) / 4]]);
      const three = curve((t) => [0, t * (t - 0.5), 0, 2 * t - 0.5]);
      const last: number = (2 + Math.sqrt(7)) / 8;
      check(fit(three, limits(3 / 64, 0, 0)), [[0, 1 / 8], [3 / 8, last]]);
      check(fit(three, limits(3 / 64, 1 / 4, 1 / 2)), [[0, last]]);
    });
    test("linear reversals obey one-sided speed and steps retain their exact clock", (): void => {
      const track = source.clip.tracks[0]!;
      check(fit([{ ...track, values: [-1, 1, 0, 0, 1, 0, -1, 1, 0] }]), []);
      const stepped = check(fit([{ ...track, interpolation: "step", times: [0, 0.321, 1, 2],
        values: [0, 2, 0, 0, 1, 0, 0, 2, 0, 0, 2, 0] }]), [[0.321, 1]], ["conflict"]);
      assert.deepEqual(stepped.report.contacts[0]!.spans, [{ start: 0.321, end: 1 }]);
    });
    test("a step between two planted positions carries separate holds on the two sides", (): void => {
      const result = check(fit([{
        ...source.clip.tracks[0]!, interpolation: "step",
        values: [0, 1, 0, 1, 1, 0, 1, 1, 0],
      }], { ...ground, hold: { x: { type: "rested" } } }), [[0, 1], [1, 2]], ["conflict"]);
      assert.deepEqual(relationsOf(result).map(({ hold }) => heldAt(hold, "x")), [0, 1]);
      assert.equal(result.report.contacts[0]!.slide, 0);
    });
    test("a contact on a shared rotating carrier respects a shorter target chain and the support scale", (): void => {
      const links = [
        { ...source.links[0]!, id: "deck", rest: { ...source.links[0]!.rest, translation: AutoMovieGeometryVector3.create(0, 0, 0) } },
        { ...source.links[0]!, parent: "deck" }, source.links[1]!,
      ];
      const tracks: IAutoMovieClip["tracks"] = [
        { ...source.clip.tracks[0]!, values: [0.5, 1, 0, 0.5, 1, 0, 0.5, 1, 0] },
        { channel: { kind: "node", node: "deck", path: "rotation" }, interpolation: "linear",
          times: [0, 2], values: [0, 0, 0, 1, 0, 1, 0, 0] },
      ];
      const result = check(fit(tracks, {
        ...ground, stands: null, support: { link: "deck", at: ORIGIN }, scale: 0.5,
        a: { type: "body", body: "deck", frame: "top" }, hold: { x: { type: "rested" } },
      }, links, admit(createChain([0.5]))), [[0, 2]]);
      assert.ok(Math.abs(heldAt(relationsOf(result)[0]!.hold, "x") - 0.25) <= TOLERANCE.distance);
      assert.ok(result.report.contacts[0]!.slide <= TOLERANCE.distance);
      const short = admit(createChain([0.5]));
      const target = AutoMovieKinematicsClipFitting.fit({
        clip: { ...source.clip, tracks }, links, rig: short, body: "chain",
        from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
        map: mapOf([0.5], { carrier: "root", scale: 0.5, contacts: [{
          ...movingGround, scale: 0.5, hold: { x: { type: "rested" }, z: { type: "rested" } },
        }] }),
      });
      const aligned = check(target, [[0, 2]]);
      const held = relationsOf(aligned)[0]!.hold;
      const play = playClipFit(aligned, short);
      for (const t of [1.375, 0.375, 1.875, 0.375]) {
        const tip = play(t)("tip");
        const local = AutoMovieGeometryQuaternion.rotateVector(about(AutoMovieGeometryVector3.create(0, 1, 0), -90 * t), tip.position);
        assert.ok(AutoMovieGeometryVector3.distance(local, AutoMovieGeometryVector3.create(heldAt(held, "x"), 0, heldAt(held, "z"))) <= TOLERANCE.distance);
      }
    });
    test("a rotating support changes both normal distance and tangential speed", (): void => {
      const links = [...source.links, { ...source.links[0]!, id: "deck", rest: {
        ...source.links[0]!.rest, translation: AutoMovieGeometryVector3.create(0, 0, 0),
      } }];
      const tracks: IAutoMovieClip["tracks"] = [
        { ...source.clip.tracks[0]!, values: [1, 1, 0, 1, 1, 0, 1, 1, 0] },
        { channel: { kind: "node", node: "deck", path: "rotation" }, interpolation: "linear",
          times: [0, 2], values: [0, 0, -Math.SQRT1_2, Math.SQRT1_2, 0, 0, Math.SQRT1_2, Math.SQRT1_2] },
      ];
      const moving: IAutoMovieClipContact = {
        ...ground, stands: null, support: { link: "deck", at: ORIGIN },
        a: { type: "body", body: "deck", frame: "top" },
        when: { type: "found", speed: 2, distance: 0.5, gap: 0, least: 0 },
      };
      check(fit(tracks, moving, links), [[2 / 3, 4 / 3]]);
      check(fit(tracks, { ...moving, when: ground.when }, links), []);
    });
  });

  test("bijective retargeting round trips off-key root, parent and tip through changed rest axes and units", (): void => {
    const source: IAutoMovieResolvedRig = admit(createChain([1]));
    const other: IAutoMovieRig = createChain([2]);
    const rest: IAutoMovieQuaternion = about(AutoMovieGeometryVector3.create(0, 0, 1), 30);
    const target: IAutoMovieResolvedRig = admit({
      ...other,
      joints: other.joints!.map((joint) => ({ ...joint, frame: { ...joint.frame, rotation: rest } })),
    });
    const axes: IAutoMovieQuaternion = about(AutoMovieGeometryVector3.create(1, 0, 0), 90);
    const origin: IAutoMovieRigidTransform = { position: AutoMovieGeometryVector3.create(2, -1, 3), rotation: about(AutoMovieGeometryVector3.create(0, 1, 0), 15) };
    const times: number[] = Array.from({ length: 17 }, (_, i) => i / 16);
    const row = (q: IAutoMovieQuaternion): number[] => [q.x, q.y, q.z, q.w];
    const root = (t: number): IAutoMovieQuaternion => about(AutoMovieGeometryVector3.create(0, 0, 1), 20 * t);
    const local = (t: number): IAutoMovieQuaternion => about(X, 35 * t);
    const position = (t: number): IAutoMovieVector3 => AutoMovieGeometryVector3.create(t / 4, 1, -t / 8);
    const original = recordChain(straight(position, 1, { rate: 16, turn: (_, t) => local(t) }));
    const first = acceptStaged(AutoMovieKinematicsClipFitting.fit({
      ...original, rig: target, body: "other", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
      clip: { ...original.clip, tracks: [...original.clip.tracks, {
        channel: { kind: "node", node: "root", path: "rotation" }, interpolation: "linear", times,
        values: times.flatMap((t) => row(root(t))),
      }] },
      map: mapOf([2], {
        place: { in: { type: "world" }, turn: axes, root: origin }, scale: 2,
        pairs: [
          { from: "root", to: "base", align: "attitude" },
          { from: "link-0", to: "part-0", align: "attitude" },
        ],
      }),
    }));
    const outward = playClipFit(first, target);
    const samples = times.map((t) => {
      const pose = outward(t);
      const base = pose("base");
      return { base, local: AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(base.rotation), pose("part-0").rotation) };
    });
    const returned = acceptStaged(AutoMovieKinematicsClipFitting.fit({
      rig: source, body: "source", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
      links: [
        { id: "carrier", parent: null, rest: { translation: origin.position, rotation: origin.rotation, scale: AutoMovieGeometryVector3.create(1, 1, 1) } },
        { id: "member", parent: "carrier", rest: { translation: ORIGIN.position, rotation: rest, scale: AutoMovieGeometryVector3.create(1, 1, 1) } },
      ],
      clip: { ...original.clip, tracks: [
        { channel: { kind: "node", node: "carrier", path: "translation" }, interpolation: "linear", times,
          values: samples.flatMap(({ base }) => AutoMovieGeometryVector3.toTuple(base.position)) },
        { channel: { kind: "node", node: "carrier", path: "rotation" }, interpolation: "linear", times,
          values: samples.flatMap(({ base }) => row(base.rotation)) },
        { channel: { kind: "node", node: "member", path: "rotation" }, interpolation: "linear", times,
          values: samples.flatMap((sample) => row(sample.local)) },
      ] },
      map: mapOf([1], {
        place: { in: { type: "world" }, turn: AutoMovieGeometryQuaternion.inverse(axes), root: { position: position(0), rotation: STILL } },
        scale: 0.5, pairs: [
          { from: "carrier", to: "base", align: "attitude" },
          { from: "member", to: "part-0", align: "attitude" },
        ],
      }),
    }));
    for (const fit of [first, returned])
      assert.deepEqual([fit.report.omitted, fit.report.clipped, fit.report.residual], [[], [], []]);
    const back = playClipFit(returned, source);
    for (const t of [0.981, 0.017, 0.523, 0.123, 0.523]) {
      const pose = back(t);
      const world = AutoMovieGeometryQuaternion.multiply(root(t), local(t));
      const forward = outward(t);
      const expectedPosition = AutoMovieGeometryVector3.add(origin.position, AutoMovieGeometryVector3.create(t / 2, t / 4, 0));
      const inTarget = (q: IAutoMovieQuaternion) => AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.multiply(axes, q), AutoMovieGeometryQuaternion.inverse(axes));
      const expectedBase = AutoMovieGeometryQuaternion.multiply(inTarget(root(t)), origin.rotation);
      const expectedPart = AutoMovieGeometryQuaternion.multiply(inTarget(world), AutoMovieGeometryQuaternion.multiply(origin.rotation, rest));
      assert.ok(AutoMovieGeometryVector3.distance(forward("base").position, expectedPosition) <= TOLERANCE.distance);
      assert.ok(apart(forward("base").rotation, expectedBase) <= TOLERANCE.angle);
      assert.ok(apart(forward("part-0").rotation, expectedPart) <= TOLERANCE.angle);
      assert.ok(AutoMovieGeometryVector3.distance(forward("tip").position, AutoMovieGeometryVector3.add(expectedPosition,
        AutoMovieGeometryQuaternion.rotateVector(expectedPart, AutoMovieGeometryVector3.create(0, -2, 0)))) <= TOLERANCE.distance);
      assert.ok(apart(pose("base").rotation, root(t)) <= TOLERANCE.angle);
      assert.ok(apart(pose("part-0").rotation, world) <= TOLERANCE.angle);
      assert.ok(AutoMovieGeometryVector3.distance(pose("base").position, position(t)) <= TOLERANCE.distance);
      assert.ok(AutoMovieGeometryVector3.distance(pose("tip").position, AutoMovieGeometryVector3.add(position(t), AutoMovieGeometryQuaternion.rotateVector(world, AutoMovieGeometryVector3.create(0, -1, 0)))) <= TOLERANCE.distance);
    }
  });

  test("a found touch begins and ends where the formula crosses the thresholds", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    // A height that falls from 0.2 m by a cubic of one second, stays at 0 and rises again.
    const height = (second: number): number => {
      const away: number = Math.max(0, 1 - second, second - 3);
      return away < 1 ? 0.2 * away * away * (3 - 2 * away) : 0.2;
    };
    const spans = (place: IRecordedChain["place"], speed: number, distance: number) => acceptStaged(ask(
      straight(place, 4, { rate: 1, interpolation: "cubicspline" }), rig,
      mapOf([1], { contacts: [touch({ type: "found", speed, distance, gap: 0.02, least: 0.1 }, { x: { type: "rested" } })] }),
    )).report.contacts[0]!.spans;
    const agree = (found: ReturnType<typeof spans>, away: number): void => {
      assert.equal(found.length, 1);
      assert.ok(Math.abs(found[0]!.start - (1 - away)) <= TOLERANCE.time && Math.abs(found[0]!.end - (3 + away)) <= TOLERANCE.time);
    };
    const drop = (second: number): IAutoMovieVector3 => AutoMovieGeometryVector3.create(0, 1 + height(second), 0);
    // The speed 1.2 a (1 - a) reaches 0.05 at the smaller root.
    agree(spans(drop, 0.05, 0.05), (1 - Math.sqrt(1 - 4 * (0.05 / 1.2))) / 2);
    // The height reaches 5 mm at a root of its cubic.
    let [near, far] = [0, 0.5];
    for (let round: number = 0; round < 60; ++round) {
      const middle: number = (near + far) / 2;
      if (height(1 - middle) < 0.005) near = middle;
      else far = middle;
    }
    agree(spans(drop, 1, 0.005), near);
    assert.deepEqual(spans(() => AutoMovieGeometryVector3.create(0, 1.05, 0), 0.05, 0.005), []);
    assert.deepEqual(spans((second) => AutoMovieGeometryVector3.create(0, 1, 0.2 * second), 0.05, 0.005), []);
  });

  test("a found touch reports the two adjacent seconds when a finer clock cannot split them", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    const recorded: IRecordedChain = straight((second: number): IAutoMovieVector3 => AutoMovieGeometryVector3.create(0, 1 + second, 0), 1, { rate: 1, interpolation: "linear" });
    const contact: IAutoMovieClipContact = touch({ type: "found", speed: 3, distance: 0.5, gap: 0, least: 0 }, {});
    const answer: ReturnType<typeof AutoMovieKinematicsClipFitting.fit> = AutoMovieKinematicsClipFitting.fit({
      ...recordChain(recorded), rig, body: "chain", from: { type: "instant", id: "start" },
      map: mapOf([1], { contacts: [contact] }),
      tolerance: { ...TOLERANCE, time: Number.EPSILON / 16 },
    });
    assert.ok(answer.success);
    const spans: readonly IAutoMovieMotionInterval[] = answer.value.report.contacts[0]!.spans;
    assert.equal(spans.length, 1);
    assert.equal(spans[0]!.start, 0);
    assert.ok(Math.abs(spans[0]!.end - 0.5) <= Number.EPSILON);
    type Warning = NonNullable<typeof answer.warnings>[number];
    assert.deepEqual(answer.warnings?.map(({ kind, segments }: Warning): [Warning["kind"], Warning["segments"]] => [kind, segments]), [
      ["undecided", ["map", "contacts", 0, "when"]],
    ]);
    const [before, after]: readonly [number, number] = answer.warnings![0]!.value as readonly [number, number];
    assert.ok(before <= spans[0]!.end && spans[0]!.end <= after);
    assert.ok(before < after && (before + after) / 2 === spans[0]!.end);
  });

  test("simultaneous contact edges keep the same joint rate in every order", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1], () => ({
      type: "axes", axes: [{ id: "bend", motion: "turn", direction: X, range: { least: -90, most: 90 }, rest: 0 }],
    })));
    const turn = AutoMovieGeometryQuaternion.prepareAxisAngle(X);
    const recorded: IRecordedChain = straight(() => AutoMovieGeometryVector3.create(0, 1, 0), 2, {
      rate: 4, turn: (_, second) => turn(10 * Math.abs(second - 1)),
    });
    const edge = (id: string, start: number, end: number): IAutoMovieClipContact => ({
      ...touch({ type: "stated", spans: [{ start, end }] }, {}), id,
    });
    const check = (expected: number, ...contacts: IAutoMovieClipContact[]): void => {
      const answer = ask(recorded, rig, mapOf([1], {
        pairs: [{ from: "root", to: "base", align: "attitude" }, { from: "link-0", to: "part-0", align: "attitude" }],
        contacts,
      }));
      const fit: IAutoMovieClipFit = acceptStaged(answer);
      // Each moving tip leaves its plane. Every warning keeps its authored position.
      assert.deepEqual(answer.warnings?.map(({ segments }) => segments),
        contacts.map((_, index) => ["map", "contacts", index, "when"]));
      const key = baseOf(fit).keys.find(({ at }) => at.type === "instant" && at.offset === 1);
      const rate = key?.values[0]?.rate;
      assert.ok(typeof rate === "number" && Math.abs(rate - expected) < 1e-9, `${contacts.map(({ id }) => id)}: ${rate}`);
    };
    const left = edge("left", 0, 1);
    const right = edge("right", 1, 2);
    // The turn has opposite slopes of equal magnitude, so the centered rate is zero.
    for (const [same, other, extra, slope] of [
      [left, right, edge("early", 0.5, 1), -10],
      [right, left, edge("late", 1, 1.5), 10],
    ] as const) {
      check(slope, same, extra);
      check(0, same, extra, other);
      check(0, same, other, extra);
      check(0, other, same, extra);
    }
  });

  test("two sites of one link that touch in turn and together get places as far apart as they are", (): void => {
    const draw = drawing(11);
    const own: IAutoMovieRig = createChain([1]);
    const site = own.sites![0]!;
    const sites: readonly (readonly [id: string, z: number, start: number, end: number])[] = [["heel", -0.1, 0, 2], ["toe", 0.15, 1, 3]];
    if (site.on.type !== "link") throw new Error("The site of a chain is on its link.");
    const { on } = site;
    const rig: IAutoMovieResolvedRig = admit({
      ...own,
      sites: sites.map(([id, z]) => ({ ...site, id, on: { ...on, frame: { ...on.frame, position: { x: 0, y: -1, z } } } })),
      ends: sites.map(([id, z]) => ({ id, from: "base", site: id, rest: { position: { x: 0, y: -1, z }, rotation: HALF } })),
    });
    const noise: readonly (readonly number[])[] = Array.from({ length: 31 }, () => [0.01 * draw() - 0.005, 0.01 * draw() - 0.005, 3 * draw() - 1.5]);
    const row = (second: number): readonly number[] => noise[Math.min(30, Math.max(0, Math.round(10 * second)))]!;
    const fit: IAutoMovieClipFit = acceptStaged(ask(
      straight((second) => AutoMovieGeometryVector3.create(row(second)[0]!, 1, row(second)[1]!), 3, { turn: (_, second) => about({ x: 0, y: 1, z: 0 }, row(second)[2]!) }), rig,
      mapOf([1], {
        pairs: [["root", "base"], ["link-0", "part-0"]].map(([from, to]) => ({ from: from!, to: to!, align: "attitude" })),
        contacts: sites.map(([id, z, start, end]) => ({
          ...touch({ type: "stated", spans: [{ start, end }] }, { x: { type: "rested" }, z: { type: "rested" } }), id, chain: id,
          point: { link: "link-0", at: { position: { x: 0, y: -1, z }, rotation: HALF } },
        })),
      }),
    ));
    const held = relationsOf(fit).map(({ hold }) => ({ x: heldAt(hold, "x"), z: heldAt(hold, "z") }));
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(held[1]!.x - held[0]!.x, held[1]!.z - held[0]!.z) - 0.25) < 1e-9);

    // The mean square distance of both sites over their spans, from the recording's own keys.
    const miss = (places: typeof held): number => sites.reduce((before, [, z, start, end], index) => {
      let sum: number = before;
      for (let step: number = 100 * start; step <= 100 * end; ++step) {
        const [from, to, part] = [row(Math.floor(step / 10) / 10), row(Math.ceil(step / 10) / 10), (step % 10) / 10];
        const [x, along, turned] = from.map((value, axis) => value + part * (to[axis]! - value)) as [number, number, number];
        const angle: number = (turned * Math.PI) / 180;
        const weight: number = step === 100 * start || step === 100 * end ? 0.5 : 1;
        const dx = x + z * AutoMovieGeometryMath.sin(angle) - places[index]!.x;
        const dz = along + z * AutoMovieGeometryMath.cos(angle) - places[index]!.z;
        sum += weight * (dx * dx + dz * dz);
      }
      return sum;
    }, 0);
    const centre = { x: (held[0]!.x + held[1]!.x) / 2, z: (held[0]!.z + held[1]!.z) / 2 };
    const least: number = miss(held);
    for (const [dx, dz, turned] of [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((c) => [a, b, c] as const)))) {
      if (dx === 0 && dz === 0 && turned === 0) continue;
      const [sine, cosine] = [AutoMovieGeometryMath.sin(0.004 * turned), AutoMovieGeometryMath.cos(0.004 * turned)];
      assert.ok(miss(held.map(({ x, z }) => ({
        x: centre.x + 0.0005 * dx + cosine * (x - centre.x) + sine * (z - centre.z),
        z: centre.z + 0.0005 * dz - sine * (x - centre.x) + cosine * (z - centre.z),
      }))) > least);
    }
  });

  test("a thrown body of half the size falls as a small one does, or in the given time under half the weight", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([0.5]));
    const thrown: IRecordedChain = straight((second) => AutoMovieGeometryVector3.create(0, 1 + 4 * second - 4.905 * second * second, 2 * second), 1, { rate: 2, interpolation: "cubicspline" });
    for (const [pace, gravity] of [[null, 1], [1, 0.5]] as const) {
      const fit: IAutoMovieClipFit = acceptStaged(ask(thrown, rig, mapOf([0.5], { scale: 0.5, pace })));
      assert.ok(Math.abs(fit.report.gravity - gravity) < 1e-12);
      const step: number = 0.1;
      const play = playClipFit(fit, rig);
      const height = (second: number): number => play(second)("base").position.y;
      for (const second of [0.1, 0.3, 0.5])
        assert.ok(Math.abs((height(second + step) - 2 * height(second) + height(second - step)) / (step * step) - -9.81 * gravity) < 1e-3);
    }
  });

  test("the number and kind of the keys of a file change nothing", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([0.5, 0.5]));
    const turn = drawTurns(17, 2, 60);
    for (const [rate, interpolation] of [[24, "linear"], [60, "linear"], [120, "linear"], [10, "cubicspline"]] as const) {
      const fit: IAutoMovieClipFit = acceptStaged(ask(
        { lengths: [0.5, 0.5], turn, place: (second) => AutoMovieGeometryVector3.create(0, 1, 0.5 * AutoMovieGeometryMath.sin(second)), seconds: 2, rate, interpolation }, rig,
        mapOf([0.5, 0.5], { chains: [{ from: ["link-0", "link-1"], to: ["part-0", "part-1"], align: "attitude" }] }),
      ));
      const play = playClipFit(fit, rig);
      for (let second: number = 0; second <= 2; second += 0.0625) {
        const at = play(second);
        // An even turn between two keys is off by an eighth of the acceleration times their distance squared.
        const chord: number = interpolation === "linear" ? (2 * 60 * 4) / (8 * rate * rate) : 0.01;
        // Between its samples a fit may be off by half of a tolerance more than at them.
        assert.ok(apart(at("part-1").rotation, attitude(turn, 1, second)) < 1.5 * TOLERANCE.angle + chord);
        assert.ok(Math.abs(at("base").position.z - 0.5 * AutoMovieGeometryMath.sin(second)) < 1.5 * TOLERANCE.distance + 0.5 / (8 * rate * rate));
      }
    }
  });

  test("a name that is not there and a touch that never comes are told with their place, and the rest is fitted", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    const recorded: IRecordedChain = straight(() => AutoMovieGeometryVector3.create(0, 1.5, 0), 1);
    const contact: IAutoMovieClipContact = touch({ type: "found", speed: 0.05, distance: 0.01, gap: 0, least: 0.05 }, {});
    const refused = (map: Partial<IAutoMovieClipMap>) => refuseStaged(ask(recorded, rig, mapOf([1], map))).map(({ kind, segments }) => [kind, segments]);
    // No touch tells the size, and one mapped link alone has no size either.
    const sized = ask(recorded, rig, mapOf([1], { scale: null, contacts: [contact] }));
    assert.deepEqual([sized.success, sized.warnings?.map(({ kind, segments }) => [kind, segments])], [true, [["missing", ["map", "scale"]]]]);
    assert.equal(sized.value.report.scale, 1);
    // Links of 1 m stand for links of 0.5 m.
    const twice = ask({ ...recorded, lengths: [0.5, 0.5] }, admit(createChain([1, 1])), mapOf([1, 1], {
      scale: null, contacts: [], chains: [{ from: ["link-0", "link-1"], to: ["part-0", "part-1"], align: "attitude" }],
    }));
    assert.ok(twice.success && Math.abs(twice.value.report.scale - 2) < 1e-9);
    assert.deepEqual(refused({ contacts: [{ ...contact, chain: "tail" }] }), [["reference", ["map", "contacts", 0, "chain"]]]);
    assert.deepEqual(refused({ pairs: [{ from: "root", to: "head", align: "attitude" }] }), [["reference", ["map", "pairs", 0, "to"]]]);
    // The entry that names nothing is as if it had never been written, and the numbers of the others are those of the request.
    const whole = mapOf([1], {});
    const stray = { from: "root", to: "head", align: "attitude" } as const;
    assert.deepEqual(ask(recorded, rig, { ...whole, pairs: [stray, ...whole.pairs] }).value, ask(recorded, rig, whole).value);
    const late = touch({ type: "stated", spans: [{ start: 0.5, end: 9 }] }, {});
    assert.deepEqual(refused({ contacts: [{ ...late, chain: "tail" }, late] }), [["reference", ["map", "contacts", 0, "chain"]], ["range", ["map", "contacts", 1, "when", "spans", 0]]]);
    const { clip, links } = recordChain(recorded);
    // Four zeros are the numbers of a key without an attitude. It is the fifth key of the turn of `link-0`.
    const broken: IAutoMovieClip = { ...clip, tracks: clip.tracks.map((track, index) => (index === 1 ? { ...track, values: track.values.map((value, at) => (Math.floor(at / 4) === 4 ? 0 : value)) } : track)) };
    assert.deepEqual(
      refuseStaged(AutoMovieKinematicsClipFitting.fit({ clip: broken, links, rig, body: "chain", from: { type: "instant", id: "start" }, map: mapOf([1], {}), tolerance: TOLERANCE }))
        .map(({ kind, segments, value }) => [kind, segments, value]),
      [["range", ["clip", "tracks", 1, "values"], 4]],
    );
  });

  test("links and keys out of order give the fit of those in order", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([0.5, 0.5]));
    const recorded: IRecordedChain = { lengths: [0.5, 0.5], turn: drawTurns(5, 2, 40), place: (second) => AutoMovieGeometryVector3.create(0, 1, second), seconds: 1, rate: 30, interpolation: "linear" };
    const map: IAutoMovieClipMap = mapOf([0.5, 0.5], { chains: [{ from: ["link-0", "link-1"], to: ["part-0", "part-1"], align: "attitude" }] });
    const { clip, links } = recordChain(recorded);
    const fit = (request: { readonly clip: IAutoMovieClip; readonly links: readonly AutoMovieKinematicsClipFitting.ILink[] }) =>
      AutoMovieKinematicsClipFitting.fit({ ...request, rig, body: "chain", from: { type: "instant", id: "start" }, map: { ...map, carrier: links[0]!.id }, tolerance: TOLERANCE });
    const ordered = fit({ clip, links });
    assert.ok(ordered.success);
    const mixed = fit({
      links: [...links].reverse(),
      clip: { ...clip, tracks: clip.tracks.map((track) => {
        const width: number = track.values.length / track.times.length;
        const keys: readonly number[] = [...track.times.keys()].reverse();
        return { ...track, times: keys.map((key) => track.times[key]!), values: keys.flatMap((key) => track.values.slice(width * key, width * (key + 1))) };
      }) },
    });
    assert.ok(mixed.success && (mixed.warnings?.length ?? 0) > 0);
    assert.deepEqual(mixed.value.statements, ordered.value.statements);
    // A doubled attitude names the same turn.
    const doubled = fit({ links, clip: { ...clip, tracks: clip.tracks.map((track) => (track.channel.kind === "node" && track.channel.path === "rotation" ? { ...track, values: track.values.map((value) => 2 * value) } : track)) } });
    assert.ok(doubled.success && (doubled.warnings?.length ?? 0) > 0);
    assert.equal(doubled.value.statements.length, ordered.value.statements.length);
    const expected = playClipFit(ordered.value, rig);
    const actual = playClipFit(doubled.value, rig);
    for (const t of [1, 0.125, 0, 0.51, 0.75]) {
      const reference = expected(t);
      const played = actual(t);
      for (const id of ["base", "part-0", "part-1", "tip"]) {
        const one = reference(id);
        const other = played(id);
        assert.ok(AutoMovieGeometryVector3.distance(one.position, other.position) <= TOLERANCE.distance);
        assert.ok(apart(one.rotation, other.rotation) <= TOLERANCE.angle);
      }
    }
  });

  test("the compared pose divides a share as a staging does and reads a number that follows from the rig", (): void => {
    const hinge = (least: number, most: number, below?: number): IAutoMovieRigJointMotion => ({
      type: "axes", axes: [{ id: "bend", motion: "turn", direction: X, range: { least, most }, rest: 0, ...(below !== undefined && { comfort: { type: "square", below, above: below } }) }],
    });
    const parts = (shares: readonly [number, number] | null): IAutoMovieRig["shares"] =>
      [{ id: "both", parts: ["part-0", "part-1"].map((of, index) => ({ coordinate: { of }, ...(shares && { share: shares[index]! }) })) }];
    const { clip, links } = recordChain(straight(() => AutoMovieGeometryVector3.create(0, 1, 0), 1));
    // Nothing of the recording bends the joints, so they keep the compared pose.
    const bent = (motion: (joint: number) => IAutoMovieRigJointMotion, shares: readonly [number, number] | null, value: IAutoMovieStagingNumber) => {
      const rig: IAutoMovieResolvedRig = admit({ ...createChain([0.5, 0.5], motion), shares: parts(shares)! });
      const map: IAutoMovieClipMap = mapOf([0.5, 0.5], {});
      const result = AutoMovieKinematicsClipFitting.fit({
        clip, links, rig, body: "chain", from: { type: "instant", id: "start" }, tolerance: TOLERANCE, map: { ...map, place: { ...map.place, values: [{ of: "both", value }] } },
      });
      const named = (of: string): number => Number(result.value?.start.values?.find((one) => one.of === of)?.value ?? 0);
      const told = [...(result.success ? [] : result.errors), ...(result.warnings ?? [])].filter(({ segments }) => segments[1] === "place").map(({ kind, segments }) => [kind, segments]);
      return { parts: [named("part-0"), named("part-1")], told };
    };
    const near = (found: ReturnType<typeof bent>, first: number, second: number): void => {
      assert.ok(Math.abs(found.parts[0]! - first) < 1e-9 && Math.abs(found.parts[1]! - second) < 1e-9);
      assert.deepEqual(found.told, []);
    };
    const wide = (): IAutoMovieRigJointMotion => hinge(-90, 90);
    near(bent(wide, null, 40), 20, 20);
    near(bent(wide, [0.25, 0.75], 40), 10, 30);
    // The first part meets its range at 10, and the other one takes up the rest.
    near(bent((joint) => (joint ? wide() : hinge(-10, 10)), [0.5, 0.5], 40), 10, 30);
    // Of two costs 1 a^2 and 3 b^2 with a + b = 40 the least sum has a = 3 b.
    near(bent((joint) => hinge(-90, 90, joint ? 3 : 1), null, 40), 30, 10);
    // From -180 to 180 a share of 0.6 is 36.
    near(bent(wide, null, { type: "range", coordinate: { body: "chain", of: "both" }, share: 0.6 }), 18, 18);
    // Both joints are 0.5 m apart.
    const frame = (name: string) => ({ type: "body" as const, body: "chain", frame: name });
    near(bent(wide, null, { type: "length", from: frame("part-0"), to: frame("part-1"), share: 40 }), 10, 10);
    near(bent(wide, null, { type: "drawn", law: "normal", mean: 12, deviation: 3, per: "body" }), 6, 6);
    assert.deepEqual(bent((joint) => (joint ? wide() : hinge(-90, 90, 1)), null, 40), { parts: [20, 20], told: [["missing", ["map", "place", "values", 0]]] });
    assert.deepEqual(bent(wide, null, { type: "pendulum", as: "time", length: 1, share: 1 }), { parts: [0, 0], told: [["unsupported", ["map", "place", "values", 0, "value"]]] });
  });

  test("a ring among the links is opened at its last one, and a recording without links stands still", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    const { clip, links } = recordChain(straight(() => AutoMovieGeometryVector3.create(0, 1.5, 0), 1));
    const fit = (own: readonly AutoMovieKinematicsClipFitting.ILink[], map: IAutoMovieClipMap) =>
      AutoMovieKinematicsClipFitting.fit({ clip, links: own, rig, body: "chain", from: { type: "instant", id: "start" }, map, tolerance: TOLERANCE });
    const ring = fit(links.map((link, index) => (index ? link : { ...link, parent: links.at(-1)!.id })), mapOf([1], { carrier: "root" }));
    assert.deepEqual(refuseStaged(ring).map(({ kind, segments }) => [kind, segments]), [["cycle", ["links", links.length - 1, "parent"]]]);
    const map: IAutoMovieClipMap = mapOf([1], {});
    const { carrier: _, ...rest } = map;
    const none = fit([], { ...rest, pairs: [], chains: [], slides: [], channels: [], ends: [], contacts: [] });
    assert.deepEqual(refuseStaged(none).map(({ kind, segments }) => [kind, segments]), [["missing", ["links"]]]);
    assert.ok(none.value && AutoMovieGeometryVector3.distance(none.value.start.place.position, map.place.root.position) < TOLERANCE.distance);
  });
});

/**
 * One act recorded three times, with its end at three heights. The nearest recording is
 * the base, and what is left to the target is corrected.
 */
describe("The nearest of several recordings", (): void => {
  const HEIGHTS: readonly number[] = [0.7, 1, 1.3];
  const REACH: number = 0.8;
  const rig: IAutoMovieRig = createChain([0.5, 0.5]);
  /** The two angles about +X that bring the end of the chain from hanging to a height in front of it. */
  const reach = (height: number): IAutoMovieClipFit => {
    const along: number = AutoMovieGeometryMath.hypot(REACH, height - 1);
    const lift: number = AutoMovieGeometryMath.atan2(REACH, 1 - height);
    const bend: number = AutoMovieGeometryMath.acos(along);
    const turn = (link: number, second: number): IAutoMovieQuaternion =>
      about({ x: 1, y: 0, z: 0 }, ((1 - AutoMovieGeometryMath.cos(Math.PI * second)) / 2) * ((link ? -2 * bend : bend - lift) * 180) / Math.PI);
    return acceptStaged(AutoMovieKinematicsClipFitting.fit({
      ...recordChain({ lengths: [0.5, 0.5], turn, place: () => AutoMovieGeometryVector3.create(0, 1, 0), seconds: 1, rate: 60, interpolation: "linear" }),
      rig: admit(rig), body: "arm", from: { type: "instant", id: "start" }, tolerance: TOLERANCE,
      map: {
        place: { in: { type: "world" }, turn: STILL, root: { position: { x: 0, y: 1, z: 0 }, rotation: STILL } },
        pairs: [{ from: "root", to: "base", align: "attitude" }],
        chains: [{ from: ["link-0", "link-1"], to: ["part-0", "part-1"], align: "attitude" }],
        slides: [], channels: [], ends: [], contacts: [], scale: 1, pace: 1,
      },
    }));
  };
  const endOf = (fit: IAutoMovieClipFit): IAutoMovieVector3 => playClipFit(fit, admit(rig))(1)("tip").position;
  /** Which end is nearest to the target. This is the author's choice and no part of the fit. */
  const nearest = (ends: readonly IAutoMovieVector3[], target: IAutoMovieVector3): number =>
    ends.reduce((best, end, index) => (AutoMovieGeometryVector3.distance(end, target) < AutoMovieGeometryVector3.distance(ends[best]!, target) ? index : best), 0);
  const targets: readonly number[] = [0.65, 0.8, 0.84, 0.86, 1, 1.14, 1.16, 1.3];

  test("each base ends at its own height and the recorded midpoint lies on the analytic arc", (): void => {
    const read = HEIGHTS.map((height) => playClipFit(reach(height), admit(rig)));
    const ends = read.map((play) => play(1)("tip").position);
    ends.forEach((end, index) => assert.ok(AutoMovieGeometryVector3.distance(end, AutoMovieGeometryVector3.create(0, HEIGHTS[index]!, REACH)) < TOLERANCE.distance));
    for (const [i, height] of HEIGHTS.entries()) {
      const length = AutoMovieGeometryMath.hypot(REACH, height - 1);
      const half = AutoMovieGeometryMath.atan2(REACH, 1 - height) / 2;
      const radius = Math.sqrt((1 + length) / 2);
      const middle = read[i]!(0.5)("tip").position;
      assert.ok(AutoMovieGeometryVector3.distance(middle, AutoMovieGeometryVector3.create(0, 1 - radius * AutoMovieGeometryMath.cos(half), radius * AutoMovieGeometryMath.sin(half))) < TOLERANCE.distance);
    }
    // A border lies in the middle of two heights. There the base changes and the way to the target does not grow.
    for (const height of targets) {
      const target: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, height, REACH);
      const chosen: number = nearest(ends, target);
      assert.equal(chosen, height < 0.85 ? 0 : height < 1.15 ? 1 : 2);
      assert.ok(AutoMovieGeometryVector3.distance(ends[chosen]!, target) <= 0.15 + TOLERANCE.distance);
    }
  });

  test("the pose correction brings each base to its target, on both sides of a border", (): void => {
    const fits: readonly IAutoMovieClipFit[] = HEIGHTS.map(reach);
    const ends: readonly IAutoMovieVector3[] = fits.map(endOf);
    for (const height of targets) {
      const target: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, height, REACH);
      const base: IAutoMovieClipFit = fits[nearest(ends, target)]!;
      const at = { type: "instant" as const, id: "there" };
      const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
        type: "staging", id: "reach", gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, tolerance: TOLERANCE,
        bodies: [{ id: "arm", rig, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 0 }, rotation: STILL } } }],
        statements: [
          { type: "instant", id: "there", at: { type: "second", second: 1 } },
          {
            type: "goal", id: "reaches", when: { type: "moment", at },
            aim: {
              type: "frame", in: { type: "world" }, frame: { type: "body", body: "arm", frame: "tip" },
              hold: {
                x: { type: "held", value: target.x }, y: { type: "held", value: target.y }, z: { type: "held", value: target.z },
                turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
              },
            },
          },
        ],
      }));
      const active: Int32Array = Int32Array.from(staging.statements.flatMap(({ statement }, index) => (statement.type === "goal" ? [index] : [])));
      const { parts } = acceptStaged(AutoMovieKinematicsSolveOrder.order({
        staging, active, open: null, rows: active, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
      }));
      const part: IAutoMovieResolvedPart = parts[0]!;
      const values: Float64Array = Float64Array.from(staging.bodies[0]!.rig.coordinates, ({ of, axis }) =>
        Number(baseOf(base).keys.at(-1)!.values.find((value) => value.of === of && value.axis === axis)?.value ?? 0));
      const near: IAutoMovieResolvedPose = { bodies: [{ body: 0, root: staging.bodies[0]!.start!.place, values, velocity: null, rates: null }] };
      const { answers, stopped } = acceptStaged(AutoMovieKinematicsPoseSolve.solve({
        staging, part, near, second: 1, side: "left", seconds: new Float64Array(staging.moments.length).fill(1),
        costs: new Float64Array(part.unknowns.reduce((sum, one) => sum + (one.root ? 6 : 0) + one.coordinates.length, 0)).fill(1),
        guess: null, kept: [], ways: [], moved: [], solids: null, bases: null, habits: new Int32Array(), masses: [], reach: null, rates: null, rounds: 60,
      }));
      assert.equal(stopped, "settled");
      assert.ok(answers.length > 0 && answers.every(({ outcome }) => outcome.type === "met"));
    }
  });
});
