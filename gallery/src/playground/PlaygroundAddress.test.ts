import { AutoMovieKinematicsScheduleCut } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import LZString from "lz-string";

import { PlaygroundAddress } from "./PlaygroundAddress";
import type { IPlaygroundComposition } from "./structures/IPlaygroundComposition";

/** A fragment holding any JSON value, as a page saved before the current format. */
function saved(value: unknown): string {
  return `#c=${LZString.compressToEncodedURIComponent(JSON.stringify(value))}`;
}

/** One performer at the origin whose actions are given. */
function performer(actions: unknown[]): Record<string, unknown> {
  return { subject: "ana", body: "adult", x: 0, z: 0, yaw: 0, proficiency: "trained", actions };
}

/** A saved composition of the given version around one performer's actions. */
function composition(version: number, actions: unknown[], extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { version, seed: "s", performers: [performer(actions)], mutuals: [], ...extra };
}

/** The first action of the decoded composition's only performer. */
function firstAction(hash: string): IPlaygroundComposition.IAction {
  return PlaygroundAddress.decode(hash)!.performers[0]!.actions[0]!;
}

describe("PlaygroundAddress", (): void => {
  test("reads no composition from a fragment without one and round-trips a current composition with or without #", (): void => {
    for (const hash of ["", "#", "#view=front", "#c="]) assert.equal(PlaygroundAddress.decode(hash), null, hash);
    const current: IPlaygroundComposition = composition(3, [
      { name: "walk", params: { distance: 2 } },
    ], {
      objects: [
        {
          subject: "crate",
          producer: "box",
          seed: 4,
          params: { length: 1, widths: [0.2, 0.4, 0.3], fittings: { radii: [0.01, 0.02] } },
          x: 1,
          z: -2,
          yaw: 90,
        },
        {
          subject: "scull",
          producer: "createDoubleScull",
          x: 0,
          z: 0,
          yaw: 0,
          trajectory: {
            cruise: 1.3,
            legs: [{ kind: "straight", length: 12 }],
            row: {
              stroke: 2.4,
              driveEnd: 0.7,
              recoveryStart: 0.25,
              bladeClearance: 0.04,
              catch: 62,
              finish: 43.5,
              slip: { catch: 7.7, finish: 14.1 },
              rhythm: { slope: 0.0084, intercept: 0.251, minimum: 26, maximum: 36.5 },
            },
          },
        },
      ],
    }) as unknown as IPlaygroundComposition;
    const hash: string = PlaygroundAddress.encode(current);
    assert.ok(hash.startsWith("#c="));
    assert.deepEqual(PlaygroundAddress.decode(hash), current);
    assert.deepEqual(PlaygroundAddress.decode(hash.slice(1)), current);
  });

  test("names the version it needs and refuses text that is no composition", (): void => {
    for (const version of [1, 2, 4])
      assert.throws(
        (): unknown => PlaygroundAddress.decode(saved(composition(version, []))),
        { message: `The address carries a composition of version ${version}; this page reads version 3` },
      );
    for (const hash of ["#c=%%%", saved(7), saved(null)])
      assert.throws((): unknown => PlaygroundAddress.decode(hash), { message: "The address carries a composition that cannot be read" }, hash);
    const refused: Record<string, unknown>[] = [
      { ...composition(3, []), seed: 1 },
      composition(3, [{ name: "walk" }]),
      composition(3, [{ name: "walk", params: {}, over: [{ params: {} }] }]),
      composition(3, [], { objects: [{ subject: "crate", producer: "box", seed: "12", x: 0, z: 0, yaw: 0 }] }),
      composition(3, [], { objects: [{ subject: "helm", producer: "createCostumeHelmet", x: 0, z: 0, yaw: 0, worn: { subject: "ana", slot: "head" } }] }),
      composition(3, [], { objects: [{ subject: "fish", producer: "createFish", params: { widths: ["bad"] }, x: 0, z: 0, yaw: 0 }] }),
      composition(3, [], { objects: [{ subject: "scull", producer: "createDoubleScull", x: 0, z: 0, yaw: 0, trajectory: { cruise: 1, legs: [], row: { stroke: 2.4, driveEnd: 0.7, recoveryStart: 0.25, bladeClearance: 0.04 } } }] }),
      composition(3, [], { objects: [{ subject: "cart", producer: "cart", x: 0, z: 0, yaw: 0, tow: { leader: "horse", site: "hitch" }, trajectory: { cruise: 1, legs: [] } }] }),
      composition(3, [], { water: [], entityMotion: { end: 1, laws: [] } }),
    ];
    for (const value of refused)
      assert.throws((): unknown => PlaygroundAddress.decode(saved(value)), { message: "The address carries a composition that cannot be read" });
  });

  test("round-trips a garment and refuses one without a wearer or an unsupported cloth law", (): void => {
    const trousers = { subject: "trousers", kind: "trousers", wearer: "ana" };
    const worn: Record<string, unknown> = composition(3, [], { garments: [trousers] });
    assert.deepEqual(PlaygroundAddress.decode(saved(worn)), worn);
    assert.throws(
      (): unknown => PlaygroundAddress.decode(saved(composition(3, [], { garments: [{ ...trousers, wearer: "" }] }))),
      { message: "The address carries a composition that cannot be read" },
    );
    assert.throws(
      (): unknown => PlaygroundAddress.decode(saved({
        ...composition(3, []), performers: [],
        entityMotion: { end: 1, laws: [], cloth: { name: "AutoMovieMotionGarmentPose.carry", subject: "trousers", lift: 0.3 } },
      })),
      { message: "The address carries a composition that cannot be read" },
    );
  });

  test("round-trips tagged cuts through nested overlays and refuses untagged cut shapes", (): void => {
    const proximity = {
      effector: "palmRight",
      target: { kind: "point", at: { x: 0, y: 1, z: 2 }, frame: "world" },
      distance: 0,
    } as const;
    const action: IPlaygroundComposition.IAction = firstAction(saved(composition(3, [
      {
        name: "walk",
        params: {},
        until: { type: "share", ratio: 0.5 },
        over: [
          { name: "stand", params: { hold: 2 }, until: { type: "event", event: "impact" } },
          { name: "stand", params: { hold: 1 }, until: { type: "anchor-event", of: "ana", event: "contact" } },
          { name: "stand", params: { hold: 3 }, until: { type: "proximity", proximity } },
        ],
      },
    ])));
    assert.deepEqual(action.until, AutoMovieKinematicsScheduleCut.normalize({ type: "share", ratio: 0.5 }));
    assert.deepEqual(action.over!.map((over) => [over.params, over.until]), [
      [{ hold: 2 }, AutoMovieKinematicsScheduleCut.normalize({ type: "event", event: "impact" })],
      [{ hold: 1 }, AutoMovieKinematicsScheduleCut.normalize({ type: "anchor-event", of: "ana", event: "contact" })],
      [{ hold: 3 }, { type: "proximity", proximity }],
    ]);
    for (const untagged of [
      { share: 0.5 },
      { event: "impact" },
      { of: "ana", event: "contact" },
      { proximity },
      { type: "share", share: 0.25 },
      { type: "unknown", value: 1 },
    ])
      assert.throws(
        (): unknown => PlaygroundAddress.decode(saved(composition(3, [{ name: "walk", params: {}, until: untagged }]))),
      );
  });

  test("opens an address saved under an earlier gesture name with the present one", (): void => {
    const { name, params, over }: IPlaygroundComposition.IAction = firstAction(saved(composition(3, [
      { name: "gestureBow", params: { depth: 20 }, over: [{ name: "gestureNod", params: {} }] },
    ])));
    assert.equal(name, "bow");
    assert.equal(params.degrees, 20);
    assert.equal(over![0]!.name, "nod");
  });

  test("round-trips tagged authored impulses and refuses untagged, damaged or unowned ones", (): void => {
    const region = { kind: "impulse", subject: "ana", time: 1, at: { type: "region", region: "chest" }, impulse: { x: 1, y: 0, z: 0 } };
    const point = { kind: "impulse", subject: "ana", time: 2, at: { type: "bone", bone: "head", point: { x: 0, y: 0.1, z: 0 } }, impulse: { x: 0, y: 0, z: 1 } };
    const decoded: IPlaygroundComposition | null = PlaygroundAddress.decode(saved(composition(3, [], { forces: [region, point] })));
    assert.deepEqual(decoded!.forces, [region, point]);
    for (const force of [
      { ...region, subject: "ben" },
      { kind: "impulse", subject: "ana", seconds: 1, at: { type: "region", region: "chest" }, impulse: { x: 1, y: 0, z: 0 } },
      { ...region, at: "chest" },
      { ...point, at: { bone: "head", point: { x: 0, y: 0.1, z: 0 } } },
      { ...region, at: { type: "bone", bone: "head" } },
      { ...region, impulse: { x: 1, y: 0 } },
    ])
      assert.throws(
        (): unknown => PlaygroundAddress.decode(saved(composition(3, [], { forces: [force] }))),
        { message: "The address carries an authored impulse that cannot be read" },
      );
  });
});
