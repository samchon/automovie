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
    assert.throws(
      (): unknown => PlaygroundAddress.decode(saved(composition(4, []))),
      { message: "The address carries a composition of version 4; this page reads versions 1 and 2 and 3" },
    );
    for (const hash of ["#c=%%%", saved(7), saved(null)])
      assert.throws((): unknown => PlaygroundAddress.decode(hash), { message: "The address carries a composition that cannot be read" }, hash);
    const refused: Record<string, unknown>[] = [
      { ...composition(3, []), seed: 1 },
      composition(3, [{ name: "walk" }]),
      composition(3, [{ name: "walk", params: {}, over: [{ params: {} }] }]),
      composition(3, [], { objects: [{ subject: "fish", producer: "createFish", params: { widths: ["bad"] }, x: 0, z: 0, yaw: 0 }] }),
      composition(3, [], { objects: [{ subject: "scull", producer: "createDoubleScull", x: 0, z: 0, yaw: 0, trajectory: { cruise: 1, legs: [], row: { stroke: 2.4, driveEnd: 0.7, recoveryStart: 0.25, bladeClearance: 0.04 } } }] }),
      composition(3, [], { objects: [{ subject: "cart", producer: "cart", x: 0, z: 0, yaw: 0, tow: { leader: "horse", site: "hitch" }, trajectory: { cruise: 1, legs: [] } }] }),
      composition(3, [], { water: [], entityMotion: { end: 1, laws: [] } }),
    ];
    for (const value of refused)
      assert.throws((): unknown => PlaygroundAddress.decode(saved(value)), { message: "The address carries a composition that cannot be read" });
  });

  test("round-trips a garment, refuses one without a wearer and names what replaces trousers on a rig", (): void => {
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
      /name the trousers in garments/,
    );
  });

  test("reads a saved text seed as the number the former producer received", (): void => {
    const decoded: IPlaygroundComposition | null = PlaygroundAddress.decode(saved(composition(1, [], {
      objects: [{ subject: "crate", producer: "box", seed: "12", x: 0, z: 0, yaw: 0 }],
    })));
    assert.equal(decoded!.objects![0]!.seed, 12);
  });

  test("moves a stand's seconds into its hold and tags every untagged cut, through nested overlays", (): void => {
    const action: IPlaygroundComposition.IAction = firstAction(saved(composition(2, [
      {
        name: "walk",
        params: {},
        until: { share: 0.5 },
        over: [
          { name: "stand", params: { seconds: 2 }, until: { type: "share", share: 0.25 } },
          { name: "stand", params: { seconds: 2, hold: 1 }, until: { of: "ana", event: "contact" } },
        ],
      },
    ])));
    assert.deepEqual(action.until, AutoMovieKinematicsScheduleCut.normalize({ type: "share", ratio: 0.5 }));
    assert.deepEqual(action.over!.map((over) => [over.params, over.until]), [
      [{ hold: 2 }, AutoMovieKinematicsScheduleCut.normalize({ type: "share", ratio: 0.25 })],
      [{ seconds: 2, hold: 1 }, AutoMovieKinematicsScheduleCut.normalize({ type: "anchor-event", of: "ana", event: "contact" })],
    ]);
  });

  test("turns a saved face contact into the current task with its hand, dwell and mirrored region", (): void => {
    const contact = (params: Record<string, unknown>): IPlaygroundComposition.IAction["params"] =>
      firstAction(saved(composition(2, [{ name: "handToFace", params }]))).params;
    assert.deepEqual(contact({ contact: { type: "drink" } }), { kind: "drink", hand: "right", strokeSeconds: 1.71, hold: 0 });
    assert.deepEqual(contact({ contact: { type: "phone", prop: "phone" }, hold: 2 }), {
      kind: "phone", prop: "phone", strokeSeconds: 0, hold: 2,
    });
    assert.deepEqual(contact({ hand: "left", contact: { type: "touch", region: "cheekLeft" } }), {
      hand: "left",
      strokeSeconds: 0,
      kind: {
        type: "row",
        row: {
          region: "cheekRight",
          effector: { surface: "indexTip", shape: "point" },
          kind: "hold",
          count: 1,
          hold: 1,
          tangent: "across",
          head: 0,
          at: "atFace",
        },
      },
    });
    const wipe = contact({ contact: { type: "wipe", region: "foreheadCentre" } }) as Record<string, unknown>;
    assert.deepEqual([wipe.strokeSeconds, (wipe.kind as { row: { kind: string; hold: number } }).row.kind], [0.6, "rub"]);
    for (const [params, message] of [
      [{ contact: "drink" }, "The address carries a face contact that cannot be read"],
      [{ contact: { type: "drink" }, hold: "1" }, "The address carries a face contact that cannot be read"],
      [{ contact: { type: "phone", prop: " " } }, "The address carries a face prop that cannot be read"],
      [{ contact: { type: "pat", region: "cheekLeft" } }, "The address carries a face contact that cannot be read"],
      [{ contact: { type: "touch", region: "" } }, "The address carries a face contact that cannot be read"],
    ] as const)
      assert.throws((): unknown => contact(params), { message });
  });

  test("keeps authored impulses to version 3, tags their saved sites and refuses a damaged or unowned one", (): void => {
    const impulse = { kind: "impulse", subject: "ana", seconds: 1, at: "chest", impulse: { x: 1, y: 0, z: 0 } };
    const point = { kind: "impulse", subject: "ana", time: 2, at: { bone: "head", point: { x: 0, y: 0.1, z: 0 } }, impulse: { x: 0, y: 0, z: 1 } };
    const decoded: IPlaygroundComposition | null = PlaygroundAddress.decode(saved(composition(3, [], { forces: [impulse, point] })));
    assert.deepEqual(decoded!.forces, [
      { kind: "impulse", subject: "ana", time: 1, at: { type: "region", region: "chest" }, impulse: { x: 1, y: 0, z: 0 } },
      { kind: "impulse", subject: "ana", time: 2, at: { type: "bone", bone: "head", point: { x: 0, y: 0.1, z: 0 } }, impulse: { x: 0, y: 0, z: 1 } },
    ]);
    assert.throws(
      (): unknown => PlaygroundAddress.decode(saved(composition(2, [], { forces: [impulse] }))),
      { message: "Authored impulses require composition version 3" },
    );
    assert.throws(
      (): unknown => PlaygroundAddress.encode(composition(2, [], { forces: [] }) as unknown as IPlaygroundComposition),
      { message: "Authored impulses require composition version 3" },
    );
    for (const force of [
      { ...impulse, subject: "ben" },
      { ...impulse, time: 1 },
      { ...impulse, at: { type: "bone", bone: "head" } },
      { ...impulse, impulse: { x: 1, y: 0 } },
    ])
      assert.throws(
        (): unknown => PlaygroundAddress.decode(saved(composition(3, [], { forces: [force] }))),
        { message: "The address carries an authored impulse that cannot be read" },
      );
  });
});
