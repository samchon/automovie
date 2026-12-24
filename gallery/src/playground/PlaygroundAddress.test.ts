import { AutoMovieKinematicsScheduleCut } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import LZString from "lz-string";

import { sewnTrousers } from "../scenes/data/sewnTrousers";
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

/** The composition of a fragment that reads whole. */
function whole(hash: string): IPlaygroundComposition {
  const read = PlaygroundAddress.decode(hash);
  assert.ok(read.success, read.success ? undefined : read.errors.map(({ reason }) => reason).join("\n"));
  assert.ok(read.value !== null);
  return read.value;
}

/** The first action of the decoded composition's only performer. */
function firstAction(hash: string): IPlaygroundComposition.IAction {
  return whole(hash).performers[0]!.actions[0]!;
}

/** What is left of a saved value, and the places that a finding names as lost. */
function rest(value: unknown): { value: IPlaygroundComposition; lost: (string | undefined)[] } {
  const read = PlaygroundAddress.decode(saved(value));
  assert.ok(!read.success && read.value !== null);
  return { value: read.value, lost: read.errors.map(({ path }) => path) };
}

describe("PlaygroundAddress", (): void => {
  test("reads no composition from a fragment without one and round-trips a current composition with or without #", (): void => {
    for (const hash of ["", "#", "#view=front", "#c="])
      assert.deepEqual(PlaygroundAddress.decode(hash), { success: true, value: null }, hash);
    const current: IPlaygroundComposition = composition(3, [
      { name: "walk", params: { distance: 2 } },
    ], {
      objects: [
        {
          subject: "crate",
          producer: "box",
          seed: 4,
          params: { length: 1, widths: [0.2, 0.4, 0.3], fittings: { radii: [0.01, 0.02] }, lid: true },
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
    assert.deepEqual(whole(hash), current);
    assert.deepEqual(whole(hash.slice(1)), current);
  });

  test("names the version it needs and says when a text is no composition", (): void => {
    const reasons = (hash: string): string[] => {
      const read = PlaygroundAddress.decode(hash);
      assert.ok(!read.success && read.value === null);
      return read.errors.map(({ reason }) => reason);
    };
    for (const version of [1, 2, 4])
      assert.deepEqual(reasons(saved(composition(version, []))),
        [`The address carries a composition of version ${version}; this page reads version 3.`]);
    for (const hash of ["#c=%%%", saved(7), saved(null)])
      assert.deepEqual(reasons(hash), ["The address carries a composition that cannot be read."], hash);
  });

  test("leaves out only the part that cannot be read, and names it", (): void => {
    const walk = { name: "walk", params: {} };
    const placed = { x: 0, z: 0, yaw: 0 };
    const crate = { subject: "crate", producer: "box", ...placed };
    const helm = { subject: "helm", producer: "createCostumeHelmet", ...placed };
    const fish = { subject: "fish", producer: "createFish", ...placed };
    const scull = { subject: "scull", producer: "createDoubleScull", ...placed };
    const cart = { subject: "cart", producer: "cart", ...placed };
    const path = { cruise: 1, legs: [] };
    const cases: [value: Record<string, unknown>, kept: Record<string, unknown>, lost: string][] = [
      [{ ...composition(3, []), seed: 1 }, { ...composition(3, []), seed: "" }, "seed"],
      [composition(3, [{ name: "walk" }, walk]), composition(3, [walk]), "performers[0].actions[0]"],
      [composition(3, [{ ...walk, over: [{ params: {} }] }]), composition(3, [{ ...walk, over: [] }]), "performers[0].actions[0].over[0]"],
      [composition(3, [], { mutuals: {} }), composition(3, []), "mutuals"],
      [composition(3, [], { objects: [{ ...crate, x: "left" }, fish] }), composition(3, [], { objects: [fish] }), "objects[0]"],
      [composition(3, [], { objects: [{ ...crate, seed: "12" }] }), composition(3, [], { objects: [crate] }), "objects[0].seed"],
      [composition(3, [], { objects: [{ ...helm, worn: { subject: "ana", slot: "head" } }] }), composition(3, [], { objects: [helm] }), "objects[0].worn"],
      [composition(3, [], { objects: [{ ...fish, params: { length: 1, widths: ["bad"] } }] }), composition(3, [], { objects: [{ ...fish, params: { length: 1 } }] }), "objects[0].params.widths"],
      [composition(3, [], { objects: [{ ...scull, trajectory: { ...path, row: { stroke: 2.4, driveEnd: 0.7, recoveryStart: 0.25, bladeClearance: 0.04 } } }] }), composition(3, [], { objects: [scull] }), "objects[0].trajectory"],
      [composition(3, [], { objects: [{ ...cart, tow: { leader: "horse", site: "hitch" }, trajectory: path }] }), composition(3, [], { objects: [{ ...cart, trajectory: path }] }), "objects[0].tow"],
      [composition(3, [], { water: [], entityMotion: { end: 1, movements: [] } }), composition(3, [], { entityMotion: { end: 1, movements: [] } }), "water"],
      [composition(3, [], { entityMotion: { end: 1, movements: [{ name: "swim", subjects: ["fish"] }] } }), composition(3, [], { entityMotion: { end: 1, movements: [] } }), "entityMotion.movements[0]"],
      [composition(3, [], { entityMotion: { end: 1, movements: [], fractures: [{ name: "break" }] } }), composition(3, [], { entityMotion: { end: 1, movements: [], fractures: [] } }), "entityMotion.fractures[0]"],
    ];
    for (const [value, kept, lost] of cases) assert.deepEqual(rest(value), { value: kept, lost: [lost] });
  });

  test("round-trips a performer who is declared, and leaves out one whose body is neither a name nor a declaration", (): void => {
    const location = { file: "scene.ts", line: 1, column: 1 };
    const visitor = { type: "human", id: "visitor", location, massKg: 70, parameters: { body: {} } };
    const declared = { ...composition(3, []), performers: [{ ...performer([]), body: visitor }] };
    assert.deepEqual(whole(saved(declared)), declared);
    const wrong = rest({ ...declared, performers: [
      performer([]),
      { ...performer([]), subject: "ben", body: { type: "garment", id: "coat", location } },
    ] });
    assert.deepEqual(wrong.value.performers.map(({ subject }) => subject), ["ana"]);
    assert.deepEqual(wrong.lost, ["performers[1]"]);
  });

  test("round-trips a declared garment and leaves out one without a wearer or a pattern, or an unsupported cloth law", (): void => {
    const trousers: Record<string, unknown> = JSON.parse(JSON.stringify(sewnTrousers("trousers", "ana", {
      waist: 0.8, waistHeight: 1.05, hip: 1, waistToSeat: 0.2, crotchFront: 0.32, crotchBack: 0.38,
      glutealFurrow: 0.8, inseam: 0.76, thigh: 0.56, knee: 0.38, kneeHeight: 0.47, heel: 0.33,
    })));
    const worn: Record<string, unknown> = composition(3, [], { garments: [trousers] });
    assert.deepEqual(whole(saved(worn)), worn);
    assert.deepEqual(
      rest(composition(3, [], { garments: [
        { ...trousers, wearer: "" }, trousers, { ...trousers, layer: { at: { x: 0, y: 1, z: 0 } } },
      ] })),
      { value: worn, lost: ["garments[0]", "garments[2]"] },
    );
    const still = { ...composition(3, []), performers: [], entityMotion: { end: 1, movements: [] } };
    assert.deepEqual(
      rest({ ...still, entityMotion: {
        ...still.entityMotion, cloth: { name: "AutoMovieMotionGarmentPose.carry", subject: "trousers", lift: 0.3 },
      } }),
      { value: still, lost: ["entityMotion.cloth"] },
    );
  });

  test("cuts trousers saved by their kind to their wearer, and names those whose wearer has no installed body", (): void => {
    const trousers = { subject: "trousers", kind: "trousers", wearer: "ana" };
    const [cut, ...others] = whole(saved({
      ...composition(3, []), performers: [{ ...performer([]), body: "f1" }], garments: [trousers],
    })).garments!;
    assert.equal(others.length, 0);
    assert.equal(cut!.subject, "trousers");
    assert.equal(cut!.wearer, "ana");
    assert.equal(cut!.layer.garment.type, "garment");
    assert.deepEqual(cut!.band, { joint: "hips" });
    assert.deepEqual(
      rest(composition(3, [], { garments: [trousers] })),
      { value: composition(3, [], { garments: [] }), lost: ["garments[0]"] },
    );
  });

  test("round-trips tagged cuts through nested overlays and plays an act without an untagged one", (): void => {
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
      assert.deepEqual(rest(composition(3, [{ name: "walk", params: {}, until: untagged }])), {
        value: composition(3, [{ name: "walk", params: {} }]), lost: ["performers[0].actions[0].until"],
      });
  });

  test("opens an address saved under an earlier gesture name with the present one", (): void => {
    const { name, params, over }: IPlaygroundComposition.IAction = firstAction(saved(composition(3, [
      { name: "gestureBow", params: { depth: 20 }, over: [{ name: "gestureNod", params: {} }] },
    ])));
    assert.equal(name, "bow");
    assert.equal(params.degrees, 20);
    assert.equal(over![0]!.name, "nod");
  });

  test("round-trips tagged authored impulses and leaves out untagged, damaged or unowned ones", (): void => {
    const region = { kind: "impulse", subject: "ana", time: 1, at: { type: "region", region: "chest" }, impulse: { x: 1, y: 0, z: 0 } };
    const point = { kind: "impulse", subject: "ana", time: 2, at: { type: "bone", bone: "head", point: { x: 0, y: 0.1, z: 0 } }, impulse: { x: 0, y: 0, z: 1 } };
    assert.deepEqual(whole(saved(composition(3, [], { forces: [region, point] }))).forces, [region, point]);
    for (const force of [
      { ...region, subject: "ben" },
      { kind: "impulse", subject: "ana", seconds: 1, at: { type: "region", region: "chest" }, impulse: { x: 1, y: 0, z: 0 } },
      { ...region, at: "chest" },
      { ...point, at: { bone: "head", point: { x: 0, y: 0.1, z: 0 } } },
      { ...region, at: { type: "bone", bone: "head" } },
      { ...region, impulse: { x: 1, y: 0 } },
    ])
      assert.deepEqual(rest(composition(3, [], { forces: [force, point] })), {
        value: composition(3, [], { forces: [point] }), lost: ["forces[0]"],
      });
  });
});
