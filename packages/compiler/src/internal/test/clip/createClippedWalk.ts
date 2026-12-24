import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigidTransform, IAutoMovieTrack, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsClipFitting, AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";

import { placeGround } from "../trial/placeGround";
import { TRIAL_LOCATION } from "../trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../trial/TRIAL_ORIGIN";
import type { IClippedWalk } from "./IClippedWalk";

const SECONDS: number = 3;
const RATE: number = 60;
/** Metres per second of the recorded carrier, and the seconds of one pass of a leg. */
const SPEED: number = 1.2;
const PERIOD: number = 1;
/** Part of a pass for which a leg stands. */
const DUTY: number = 0.6;
/** Metres that a foot rises in its swing. */
const LIFT: number = 0.08;
/** Metres of each of both links of a recorded leg, and the height of its first joint while it walks. */
const LINK: number = 0.5;
const HEIGHT: number = 0.9;
const REACH: number = SPEED * DUTY * PERIOD;

const TOLERANCE = { distance: 0.001, angle: 0.1, time: 0.001 } as const;

/**
 * Record a walk by formulas, fit it to a rig whose legs have other lengths, and stage it on
 * level ground.
 *
 * A recorded foot stands while the carrier passes over it and swings on a sine arc between.
 * The rig stands on straight legs in the compared pose, so the first joint of a short leg
 * lies lower on its carrier.
 */
export function createClippedWalk(legs: readonly IClippedWalk.ILeg[]): IClippedWalk {
  const stances: readonly IClippedWalk.IStance[] = legs.flatMap(({ id, hip, phase }) =>
    Array.from({ length: Math.ceil(SECONDS / PERIOD) + 1 }, (_, pass) => (pass - 1 + phase) * PERIOD)
      .map((begin) => ({
        leg: id, start: Math.max(0, begin), end: Math.min(SECONDS, begin + DUTY * PERIOD),
        place: { x: hip.x, z: hip.z + SPEED * begin + REACH / 2 },
      }))
      .filter(({ start, end }) => end - start > TOLERANCE.time)
      .map((stance) => ({ ...stance, above: hip.z + (SPEED * (stance.start + stance.end)) / 2 })));

  const factor: number = legs.reduce((sum, { length }) => sum + length, 0) / legs.length;
  const rig: IAutoMovieRig = createLeggedRig(legs, factor);
  const admitted = AutoMovieKinematicsRigAdmission.admit({ rig });
  assert.ok(admitted.success, "the rig is refused");

  const times: readonly number[] = Array.from({ length: SECONDS * RATE + 1 }, (_, frame) => frame / RATE);
  const turning = (node: string, degrees: (second: number) => number): IAutoMovieTrack => ({
    channel: { kind: "node", node, path: "rotation" }, times: [...times], interpolation: "linear",
    values: times.flatMap((time) => [Math.sin((degrees(time) * Math.PI) / 360), 0, 0, Math.cos((degrees(time) * Math.PI) / 360)]),
  });
  const rest = (translation: IAutoMovieVector3): IAutoMovieTransform => ({ translation, rotation: TRIAL_ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 } });
  const under: IAutoMovieRigidTransform["rotation"] = { x: 1, y: 0, z: 0, w: 0 };
  const fitted = AutoMovieKinematicsClipFitting.fit({
    clip: {
      id: "walk", name: null, duration: SECONDS, loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: "carrier", path: "translation" }, times: [...times], interpolation: "linear",
          values: times.flatMap((time) => [0, HEIGHT, SPEED * time]),
        },
        ...legs.flatMap((leg) => [
          turning(`${leg.id}-upper`, (second) => bendLeg(leg, second)[0]), turning(`${leg.id}-lower`, (second) => bendLeg(leg, second)[1]),
        ]),
      ],
    },
    links: [
      { id: "carrier", parent: null, rest: rest({ x: 0, y: 2 * LINK, z: 0 }) },
      ...legs.flatMap(({ id, hip }) => [
        { id: `${id}-upper`, parent: "carrier", rest: rest({ x: hip.x, y: 0, z: hip.z }) },
        { id: `${id}-lower`, parent: `${id}-upper`, rest: rest({ x: 0, y: -LINK, z: 0 }) },
      ]),
    ],
    rig: admitted.value, body: "walker", from: { type: "instant", id: "begin" }, tolerance: TOLERANCE,
    map: {
      place: { in: { type: "world" }, turn: TRIAL_ORIGIN.rotation, root: { position: { x: 0, y: tallest(legs), z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
      pairs: ["carrier", ...legs.flatMap(({ id }) => [`${id}-upper`, `${id}-lower`])].map((id) => ({ from: id, to: id, align: "attitude" })),
      chains: [], slides: [], channels: [], ends: [], scale: null, pace: 1,
      contacts: legs.map(({ id }) => ({
        id: `${id}-stands`, chain: id, carrier: "carrier",
        point: { link: `${id}-lower`, at: { position: { x: 0, y: -LINK, z: 0 }, rotation: under } },
        support: { link: null, at: TRIAL_ORIGIN }, stands: TRIAL_ORIGIN,
        a: { type: "body", body: "ground", frame: "floor" }, meet: "surfaces",
        hold: { x: { type: "rested" }, z: { type: "rested" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        when: { type: "stated", spans: stances.filter(({ leg }) => leg === id).map(({ start, end }) => ({ start, end })) },
      })),
    },
  });
  assert.ok(fitted.success, "the recording is refused");
  return {
    fit: fitted.value, stances,
    staging: {
      type: "staging", id: "walk", location: TRIAL_LOCATION, tolerance: TOLERANCE, gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
      end: { type: "instant", id: "begin", offset: SECONDS },
      bodies: [placeGround(), { id: "walker", location: TRIAL_LOCATION, rig, start: fitted.value.start }],
      statements: [{ type: "instant", id: "begin", location: TRIAL_LOCATION, at: { type: "second", second: 0 } }, ...fitted.value.statements],
    },
  };
}

/** Height of the root over the ground when every leg is straight. */
function tallest(legs: readonly IClippedWalk.ILeg[]): number {
  return Math.max(...legs.map(({ length }) => length));
}

/** Degrees of both joints of a recorded leg about +X, by the triangle of its links. */
function bendLeg({ ahead, phase }: IClippedWalk.ILeg, second: number): readonly [upper: number, lower: number] {
  const passes: number = second / PERIOD - phase;
  const part: number = passes - Math.floor(passes);
  const share: number = (part - DUTY) / (1 - DUTY);
  const stands: boolean = part < DUTY;
  const z: number = stands ? REACH / 2 - SPEED * PERIOD * part : -REACH / 2 + REACH * (share - Math.sin(2 * Math.PI * share) / (2 * Math.PI * DUTY));
  const y: number = HEIGHT - (stands ? 0 : LIFT * Math.sin(Math.PI * share) ** 2);
  const inner: number = Math.acos(Math.hypot(y, z) / (2 * LINK));
  return [((Math.atan2(-z, y) - ahead * inner) * 180) / Math.PI, (2 * ahead * inner * 180) / Math.PI];
}

/** Hinged legs of two equal links under one carrier, each with a point at its lower end. */
function createLeggedRig(legs: readonly IClippedWalk.ILeg[], factor: number): IAutoMovieRig {
  const joint = (id: string, parent: string, position: IAutoMovieVector3): IAutoMovieRigJoint => ({
    id, parent, child: id, frame: { position, rotation: TRIAL_ORIGIN.rotation },
    motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -170, most: 170 }, rest: 0 }] },
  });
  const place = ({ hip, length }: IClippedWalk.ILeg): IAutoMovieVector3 => ({ x: factor * hip.x, y: length - tallest(legs), z: factor * hip.z });
  const under: IAutoMovieRigidTransform["rotation"] = { x: 1, y: 0, z: 0, w: 0 };
  return {
    type: "rig", id: "walker", location: TRIAL_LOCATION,
    materials: [{ id: "sole", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: ["carrier", ...legs.flatMap(({ id }) => [`${id}-upper`, `${id}-lower`])].map((id) => ({ id, mass: null, solids: [] })),
    joints: legs.flatMap((leg) => [
      joint(`${leg.id}-upper`, "carrier", place(leg)), joint(`${leg.id}-lower`, `${leg.id}-upper`, { x: 0, y: -leg.length / 2, z: 0 }),
    ]),
    sites: legs.map(({ id, length }) => ({
      id: `${id}-tip`, material: "sole", surface: { type: "point" },
      on: { type: "link", id: `${id}-lower`, frame: { position: { x: 0, y: -length / 2, z: 0 }, rotation: under } },
    })),
    ends: legs.map((leg) => {
      const { x, y, z } = place(leg);
      return { id: leg.id, from: "carrier", site: `${leg.id}-tip`, rest: { position: { x, y: y - leg.length, z }, rotation: under } };
    }),
  };
}
