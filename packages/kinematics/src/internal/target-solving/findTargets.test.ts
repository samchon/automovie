import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieStagingApproach } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { findTargets } from "./findTargets";

/** A post on one hinged foot. */
const createPostRig = (): IAutoMovieRig => {
  const bar = (id: string, from: number, to: number, mass: number): ReturnType<typeof createBarLink> =>
    createBarLink({
      id, from: { x: 0, y: from, z: 0 }, to: { x: 0, y: to, z: 0 }, radius: 0.05, material: "surface", mass, centre: 0.5, gyration: 0.3,
    });
  const patch = (id: string, link: string, y: number): NonNullable<IAutoMovieRig["sites"]>[number] => ({
    id, material: "surface",
    surface: { type: "patch", outline: [{ x: -0.1, z: -0.1 }, { x: 0.1, z: -0.1 }, { x: 0.1, z: 0.1 }, { x: -0.1, z: 0.1 }] },
    on: { type: "link", id: link, frame: { position: { x: 0, y, z: 0 }, rotation: turnBy("x", 180) } },
  });
  return {
    type: "rig", id: "post",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("trunk", 0, 1, 9), bar("foot", -0.1, 0, 1)],
    joints: [{
      id: "ankle", parent: "trunk", child: "foot", frame: TRIAL_ORIGIN,
      motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 40 }, rest: 0 }] },
    }],
    sites: [patch("sole", "foot", -0.1), patch("seat", "trunk", 0)],
  };
};

/** The seconds at which a pose of the post is solved with its root, while a second contact holds a part of it. */
const rootedAt = (part: "sole" | "seat"): readonly number[] => {
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "seated", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("post", createPostRig(), { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("sits", 1), momentAt("end", 2),
      meetAt("stands", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("post", "sole")),
      meetAt("rests", spanOf(atMoment("sits")), onBody("ground", "floor"), onBody("post", part), { hold: { turnX: { type: "open" } } }),
    ],
  });
  const post: number = timed.staging.bodies.findIndex(({ id }) => id === "post");
  return [
    ...new Set(
      timed.steps.flatMap((_, step) =>
        findTargets(timed, step).flatMap(({ second, roots }) => (roots.includes(post) ? [second] : [])),
      ),
    ),
  ];
};

test("a contact that no joint can meet asks for a pose with the root, and one below a joint leaves it to the mass", (): void => {
  assert.deepEqual(rootedAt("seat"), [1, 2]);
  assert.deepEqual(rootedAt("sole"), []);
});

test.each<readonly [string, IAutoMovieFrameReference]>([
  ["a stated place", onBody("ground", "floor")],
  ["the place below it", { type: "projected", from: onBody("pad"), onto: ["ground"] }],
])("a thing without joints that is led to %s asks for a pose with its root, and one that only comes to lie there does not", (_name, place): void => {
  const rootsAt = (approach: { readonly approach?: IAutoMovieStagingApproach }, hold: IAutoMovieDirections = { x: { type: "bounded", least: -0.027, most: 0.027 } }): readonly (readonly [number, readonly number[]])[] => {
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "landing", end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("pad", createBlockRig({
          id: "pad", half: { x: 0.06, y: 0.5, z: 0.1 }, mass: 1,
          sites: [{ id: "bottom", frame: { position: { x: 0, y: -0.5, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: 0.06, z: 0.1 } }],
        }), { place: { position: { x: 0.4, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0), momentAt("lands", 1), momentAt("end", 1.5),
        meetAt("rests", spanOf(atMoment("lands")), place, onBody("pad", "bottom"), {
          hold, begin: { over: 0, ...approach },
        }),
      ],
    });
    return timed.steps.flatMap((_, step) => findTargets(timed, step).map(({ second, roots }) => [second, roots] as const));
  };
  assert.deepEqual(rootsAt({ approach: { from: atMoment("begin") } })[0], [1, [1]]);
  assert.deepEqual(rootsAt({ approach: { from: atMoment("begin") } }, {})[0], [1, [1]]);
  assert.deepEqual(rootsAt({}), []);
});

test("an open-turn grip takes the load where it is and carries its position until release", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "grip", end: atMoment("end"),
    bodies: [
      placeBody("post", createPostRig(), { place: TRIAL_ORIGIN }, true),
      placeBody("load", createBlockRig({
        id: "load", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1,
        sites: [{ id: "top", frame: TRIAL_ORIGIN, patch: { x: 0.05, z: 0.05 } }],
      }), { place: TRIAL_ORIGIN }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("takes", 1), momentAt("lets", 2), momentAt("end", 3),
      meetAt("holds", spanOf(atMoment("takes"), atMoment("lets")), onBody("post", "sole"), onBody("load", "top"), {
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        begin: { over: 0, approach: { from: atMoment("begin") } },
      }),
    ],
  });
  const targets = timed.steps.flatMap((_, step) => findTargets(timed, step));
  assert.deepEqual(targets.map(({ second, open, roots }) => [
    second, open.some(({ body, root }) => body === 1 && root), roots.includes(1),
  ]), [[1, false, false], [2, true, false]]);
});

test("findTargets event sweep matches prepareActivity and basesAt across shared boundaries at N and 2N", (): void => {
  for (const count of [12, 24]) {
    const rig = createPostRig();
    const moments = Array.from({ length: count + 1 }, (_, i) => momentAt(`m${i}`, i * 0.25));
    const goals = Array.from({ length: count }, (_, i) => ({
      type: "goal" as const,
      id: `g${i}`,
      when: { type: "moment" as const, at: atMoment(`m${i + 1}`) },
      aim: {
        type: "frame" as const,
        frame: onBody("post", "sole"),
        in: onBody("ground", "floor"),
        hold: { y: { type: "held" as const, value: 0.01 * (i % 3) } },
      },
    }));
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING,
      id: `sweep-${count}`,
      end: atMoment(`m${count}`),
      bodies: [
        placeGround(),
        placeBody("post", rig, { place: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        ...moments,
        // Adjacent relations sharing exact boundaries (m0->m_{count/2}, m_{count/2}->m_{count})
        meetAt("stand-a", spanOf(atMoment("m0"), atMoment(`m${count / 2}`)), onBody("ground", "floor"), onBody("post", "sole")),
        meetAt("stand-b", spanOf(atMoment(`m${count / 2}`), atMoment(`m${count}`)), onBody("ground", "floor"), onBody("post", "sole")),
        ...goals,
      ],
    });
    const targets = timed.steps.flatMap((_, step) => findTargets(timed, step));
    const seconds = targets.map(({ second }) => second);
    // Every goal instant m1..m{count} is discovered in ascending order without duplicates per step.
    for (let i = 1; i <= count; ++i) {
      assert.ok(seconds.includes(i * 0.25), `missing target at ${i * 0.25}`);
    }
    const boundary = targets.find(({ second }) => second === (count / 2) * 0.25);
    assert.ok(boundary !== undefined, "shared boundary instant must be present");
  }
});
