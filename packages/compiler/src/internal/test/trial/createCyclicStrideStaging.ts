import type {
  IAutoMovieInstantReference,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingKeys,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { atEdge } from "./atEdge";
import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { goalOnLevel } from "./goalOnLevel";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { spanOf } from "./spanOf";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

import { turnBy } from "./turnBy";

/** Segment lengths (m) and root height (m) for the planar stride rigs. */
const SEGMENT: number = 0.35;
const ROOT_HEIGHT: number = 0.6;
const SPEED: number = 0.6;
const PERIOD: number = 1.0;

/** Build a small planar multi-leg articulated rig with 3 hinges per leg (`Hip`, `Knee`, `Ankle`). */
function createPlanarLegsRig(
  id: string,
  legs: readonly { readonly name: string; readonly x: number; readonly z: number }[],
): IAutoMovieRig {
  const axisX = { x: 1, y: 0, z: 0 } as const;
  return {
    type: "rig",
    id,
    materials: [{ id: "pad", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      { id: "trunk", mass: null, solids: [] },
      ...legs.flatMap(({ name }) => [
        { id: `${name}Thigh`, mass: null, solids: [] },
        { id: `${name}Shank`, mass: null, solids: [] },
        { id: `${name}Foot`, mass: null, solids: [] },
      ]),
    ],
    joints: legs.flatMap(({ name, x, z }) => [
      {
        id: `${name}Hip`,
        parent: "trunk",
        child: `${name}Thigh`,
        frame: { position: { x, y: 0, z }, rotation: TRIAL_ORIGIN.rotation },
        motion: {
          type: "axes",
          axes: [{ id: "x", motion: "turn", direction: axisX, range: { least: -90, most: 90 }, rest: 0 }],
        },
      },
      {
        id: `${name}Knee`,
        parent: `${name}Thigh`,
        child: `${name}Shank`,
        frame: { position: { x: 0, y: -SEGMENT, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: {
          type: "axes",
          axes: [{ id: "bend", motion: "turn", direction: axisX, range: { least: -120, most: 120 }, rest: 0 }],
        },
      },
      {
        id: `${name}Ankle`,
        parent: `${name}Shank`,
        child: `${name}Foot`,
        frame: { position: { x: 0, y: -SEGMENT, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        motion: {
          type: "axes",
          axes: [{ id: "lift", motion: "turn", direction: axisX, range: { least: -90, most: 90 }, rest: 0 }],
        },
      },
    ]),
    sites: legs.map(({ name }) => ({
      id: `${name}Pad`,
      on: {
        type: "link",
        id: `${name}Foot`,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: turnBy("z", 180) },
      },
      surface: { type: "point" },
      material: "pad",
    })),
  };
}

/**
 * Pure-animator cyclic stride staging on a small 2-leg or 4-leg articulated rig.
 *
 * Uses an authored root `path`, cyclic ground contacts with exact analytical reachability,
 * authored swing `base` curves, and zero gravity, mass, or balance simulation.
 */
export function createCyclicStrideStaging(kind: "biped" | "quadruped"): IAutoMovieStaging {
  const stride: number = SPEED * PERIOD;
  if (kind === "biped") {
    const stance: number = 0.62;
    const close: number = 2.5 * PERIOD;
    const legs = [
      { name: "left", x: 0.1, z: 0, phase: 0 },
      { name: "right", x: -0.1, z: 0, phase: 0.5 },
    ] as const;
    const padZ = (landed: number): number => (landed + stance / 2) * stride;
    const contact = (
      id: string,
      name: string,
      x: number,
      during: IAutoMovieStagingRelation["during"],
      z: number,
    ): IAutoMovieStagingRelation => meetAt(
      id,
      during,
      offsetFrom(onBody("ground", "floor"), { x, y: 0, z }),
      onBody("walker", `${name}Pad`),
      { hold: {} },
    );
    const landing = (share: number): IAutoMovieInstantReference => atEdge("walk", "begin", share * PERIOD);
    const inFirst = (share: number): IAutoMovieInstantReference => atMoment("begin", share * PERIOD);
    const swingBase = (
      id: string,
      name: string,
      at: (share: number) => IAutoMovieInstantReference,
      shares: readonly { readonly share: number; readonly bend: number }[],
    ): IAutoMovieStagingStatement => baseOf(
      id,
      "walker",
      spanOf(at(shares[0]!.share), at(shares[shares.length - 1]!.share)),
      shares.map(({ share, bend }) => ({
        at: at(share),
        values: [{ of: `${name}Knee`, axis: "bend", value: bend }],
      })),
    );
    return {
      ...TRIAL_SETTING,
      gravity: { x: 0, y: 0, z: 0 },
      id: "cyclic-biped",
      end: atMoment("close"),
      bodies: [
        placeGround(),
        placeBody("walker", createPlanarLegsRig("walker", legs), {
          place: { position: { x: 0, y: ROOT_HEIGHT, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
          velocity: { linear: { x: 0, y: 0, z: SPEED } },
        }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("last", 2 * PERIOD),
        momentAt("close", close),
        {
          type: "path",
          id: "travels",
          during: spanOf(atMoment("begin"), atMoment("close")),
          pace: { type: "even", ramp: 0 },
          course: {
            type: "points",
            frame: onBody("walker"),
            in: TRIAL_WORLD,
            points: [
              { place: { x: 0, y: ROOT_HEIGHT, z: 0 }, velocity: { x: 0, y: 0, z: SPEED } },
              { place: { x: 0, y: ROOT_HEIGHT, z: close * SPEED }, velocity: { x: 0, y: 0, z: SPEED } },
            ],
            attitude: { type: "keyed", keys: [{ at: atMoment("begin"), rotation: TRIAL_ORIGIN.rotation }] },
          },
        },
        {
          type: "cycle",
          id: "walk",
          from: atMoment("begin"),
          until: { type: "passes", count: 2 },
          period: { least: PERIOD, most: PERIOD },
          shift: { in: onBody("ground", "floor"), by: { position: { x: 0, y: 0, z: stride }, rotation: TRIAL_ORIGIN.rotation } },
          members: legs.map(({ name, x, phase }) => ({
            phase,
            statements: [
              contact(`${name}Pad`, name, x, spanOf(landing(0), landing(stance)), padZ(phase)),
              swingBase(`${name}Swing`, name, landing, [
                { share: 0, bend: 35 },
                { share: stance, bend: 35 },
                { share: (stance + 1) / 2, bend: 65 },
                { share: 1, bend: 35 },
              ]),
            ],
          })),
        },
        contact("rightPadBefore", "right", -0.1, spanOf(atMoment("begin"), inFirst(stance - 0.5)), padZ(-0.5)),
        swingBase("rightSwingBefore", "right", (share) => inFirst(share - 0.5), [
          { share: 0.5, bend: 35 },
          { share: stance, bend: 35 },
          { share: (stance + 1) / 2, bend: 65 },
          { share: 1, bend: 35 },
        ]),
        contact("leftPadAfter", "left", 0.1, spanOf(atMoment("last")), padZ(2)),
        goalOnLevel("trunkUpright", spanOf(atMoment("begin"), atMoment("close")), onBody("walker")),
      ],
    };
  }

  const stance: number = 0.61;
  const last: number = 0.75 + stance;
  const legs = [
    { name: "leftFore", x: 0.1, z: 0.3, share: 0 },
    { name: "rightHind", x: -0.1, z: -0.3, share: 0.25 },
    { name: "rightFore", x: -0.1, z: 0.3, share: 0.5 },
    { name: "leftHind", x: 0.1, z: -0.3, share: 0.75 },
  ] as const;
  const padZ = (hipZ: number, landed: number): number => hipZ + (landed + stance / 2) * stride;
  const cut = (
    index: number,
    id: string,
    landed: number,
    during: IAutoMovieStagingRelation["during"],
  ): IAutoMovieStagingRelation => {
    const leg = legs[index]!;
    return meetAt(
      id,
      during,
      offsetFrom(onBody("ground", "floor"), { x: leg.x, y: 0, z: padZ(leg.z, landed) }),
      onBody("carrier", `${leg.name}Pad`),
      { hold: {} },
    );
  };
  const folds: readonly IAutoMovieStagingKeys.IKey[] = legs.flatMap(({ name, share }) => {
    const swing: number = 1 - stance;
    const key = (at: number, value: number): IAutoMovieStagingKeys.IKey => ({
      at: atMoment("begin", at * PERIOD),
      values: [{ of: `${name}Knee`, axis: "bend", value }],
    });
    return [share - 1, share, share + 1].flatMap((landed) => {
      const lifted: number = landed - swing;
      const whole = [
        { at: lifted, value: 35 },
        { at: lifted + swing / 2, value: 68 },
        { at: landed, value: 35 },
      ];
      return whole.filter(({ at }) => at >= 0 && at <= last).map(({ at, value }) => key(at, value));
    });
  });
  return {
    ...TRIAL_SETTING,
    gravity: { x: 0, y: 0, z: 0 },
    id: "cyclic-quadruped",
    end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("carrier", createPlanarLegsRig("carrier", legs), {
        place: { position: { x: 0, y: ROOT_HEIGHT, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        velocity: { linear: { x: 0, y: 0, z: SPEED } },
      }),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("end", last * PERIOD),
      {
        type: "cycle",
        id: "walk",
        from: atMoment("begin"),
        until: { type: "passes", count: 1 },
        period: { least: PERIOD, most: PERIOD },
        members: legs.map(({ name, x, z, share }) => ({
          phase: share,
          statements: [meetAt(
            `${name}Stands`,
            spanOf(atEdge("walk", "begin"), atEdge("walk", "begin", stance * PERIOD)),
            offsetFrom(onBody("ground", "floor"), { x, y: 0, z: padZ(z, share) }),
            onBody("carrier", `${name}Pad`),
            { hold: {} },
          )],
        })),
      },
      cut(3, "leftHindBefore", -0.25, spanOf(atMoment("begin"), atMoment("begin", (stance - 0.25) * PERIOD))),
      cut(2, "rightForeBefore", -0.5, spanOf(atMoment("begin"), atMoment("begin", (stance - 0.5) * PERIOD))),
      cut(0, "leftForeAfter", 1, spanOf(atMoment("begin", PERIOD))),
      cut(1, "rightHindAfter", 1.25, spanOf(atMoment("begin", 1.25 * PERIOD))),
      {
        type: "path",
        id: "travels",
        during: spanOf(atMoment("begin"), atMoment("end")),
        pace: { type: "even", ramp: 0 },
        course: {
          type: "points",
          frame: onBody("carrier"),
          in: TRIAL_WORLD,
          points: [
            { place: { x: 0, y: ROOT_HEIGHT, z: 0 }, velocity: { x: 0, y: 0, z: SPEED } },
            { place: { x: 0, y: ROOT_HEIGHT, z: last * PERIOD * SPEED }, velocity: { x: 0, y: 0, z: SPEED } },
          ],
          attitude: { type: "keyed", keys: [{ at: atMoment("begin"), rotation: TRIAL_ORIGIN.rotation }] },
        },
      },
      baseOf("strides", "carrier", spanOf(atMoment("begin")), folds),
    ],
  };
}
