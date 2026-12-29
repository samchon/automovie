import type { IAutoMovieRigMaterial, IAutoMovieStagedMotion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pairMotion } from "../test/staged/pairMotion";
import { postMotion } from "../test/staged/postMotion";
import { slides } from "./slides";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A post that passes a wall with a speed while it touches it from 1 s to 3 s. */
function pass(speed: number, material: Partial<IAutoMovieRigMaterial>): IAutoMovieStagedMotion {
  const coming: IAutoMovieStagedMotion = postMotion(ORIGIN, { x: speed, y: 0, z: 0 });
  const [body] = coming.bodies as readonly [IAutoMovieStagedMotion["bodies"][number]];
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({ rig: { ...body.rig.rig, materials: [{ id: "wood", ...material }] } });
  assert.ok(rig.success);
  function side(number: number): IAutoMovieStagedMotion["relations"][number]["a"] {
    return { type: "fixed", body: number, link: 0, site: -1, transform: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } } };
  }
  return { ...pairMotion({ ...coming, bodies: [{ ...body, rig: rig.value }] }, postMotion(ORIGIN, ORIGIN), "wall"),
    relations: [{ statement: { path: ["scrape"], passes: [] }, interval: { start: 1, end: 3 }, a: side(0), b: side(1),
      lead: -1 }] };
}

function heard(motion: IAutoMovieStagedMotion): ReturnType<typeof slides> {
  return slides({ motion, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 } }, { start: 0, end: 2 }, 1 / 24);
}

test("what slides is heard with its speed, as long as it slides in the shot", (): void => {
  const [slide, ...others] = heard(pass(2, { scraping: -1 }));
  assert.ok(slide && slide.unread === null && !others.length);
  assert.deepEqual([slide.second, slide.power, slide.speeds.length, slide.speeds.at(-1)!.at], [1, -1, 25, 1]);
  for (const { value } of slide.speeds) assert.ok(Math.abs(value - 2) < 1e-9);
});

/** The same motion, which notes the body each time that its coordinates are laid out for reading. */
function noted(motion: IAutoMovieStagedMotion): { readonly motion: IAutoMovieStagedMotion; readonly read: readonly string[] } {
  const read: string[] = [];
  return { read, motion: { ...motion, bodies: motion.bodies.map((body) => ({ ...body, get coordinates(): Int32Array {
    read.push(body.id);
    return body.coordinates;
  } })) } };
}

test("only the bodies that slide on each other are read", (): void => {
  const motion: IAutoMovieStagedMotion = pass(2, { scraping: -1 });
  const [post, wall] = motion.bodies;
  const beside: ReturnType<typeof noted> = noted({ ...motion, bodies: [...motion.bodies, { ...wall!, id: "beside" }],
    orders: motion.orders.map((order) => ({ ...order, bodies: Int32Array.of(0, 1, 2) })) });
  assert.deepEqual(heard(beside.motion), heard(motion));
  assert.deepEqual(beside.read, [post!.id, wall!.id]);
});

test("a slide that nothing can hear reads no body", (): void => {
  const silent: ReturnType<typeof noted> = noted(pass(2, {}));
  assert.deepEqual(heard(silent.motion), []);
  assert.deepEqual(silent.read, []);
});

test("what rests, and matter that does not say how it scrapes, is silent", (): void => {
  assert.deepEqual(heard(pass(0, { scraping: -1 })), []);
  assert.deepEqual(heard(pass(2, {})), []);
});

test("shares one player and one sample series across repeated scraping relations of the same bodies", (): void => {
  const base: IAutoMovieStagedMotion = pass(2, { scraping: -1 });
  const rel = base.relations[0]!;
  const four: IAutoMovieStagedMotion = {
    ...base,
    relations: [0, 1, 2, 3].map((i) => ({
      ...rel,
      statement: { path: [`scrape-${i}`], passes: [] },
    })),
  };
  const tracked = noted(four);
  const result = heard(tracked.motion);
  assert.equal(result.length, 4);
  // Four identical-body relations prepare only ONE player (2 body reads, not 8).
  assert.deepEqual(tracked.read, [base.bodies[0]!.id, base.bodies[1]!.id]);

  // Positive control: adding a relation on a distinct body prepares a second player.
  const thirdBody = { ...base.bodies[1]!, id: "curb" };
  const withThird: IAutoMovieStagedMotion = {
    ...four,
    bodies: [...base.bodies, thirdBody],
    orders: base.orders.map((order) => ({ ...order, bodies: Int32Array.of(0, 1, 2) })),
    relations: [
      ...four.relations,
      {
        ...rel,
        statement: { path: ["scrape-curb"], passes: [] },
        b: {
          type: "fixed",
          body: 2,
          link: 0,
          site: -1,
          transform: { position: ORIGIN, rotation: { ...ORIGIN, w: 1 } },
        },
      },
    ],
  };
  const trackedThird = noted(withThird);
  const thirdResult = heard(trackedThird.motion);
  assert.equal(thirdResult.length, 5);
  assert.ok(trackedThird.read.includes("curb"));
  assert.equal(trackedThird.read.length, 4);
});

test("shares prepared solid search across slides and stops sampling at the first decisive unread sample (#8296)", (): void => {
  const base: IAutoMovieStagedMotion = pass(2, { scraping: -1 });
  const rel = base.relations[0]!;
  const multi: IAutoMovieStagedMotion = {
    ...base,
    relations: [0, 1, 2, 3].map((i) => ({
      ...rel,
      statement: { path: [`scrape-${i}`], passes: [] },
    })),
  };

  let solidPreparations: number = 0;
  const preparedByRig = new WeakMap<
    object,
    ReturnType<typeof AutoMovieKinematicsRigAdmission.admit>
  >();
  const sharedSearch = (rig: Parameters<NonNullable<Parameters<typeof slides>[3]>>[0]) => {
    if (!preparedByRig.has(rig)) {
      ++solidPreparations;
      preparedByRig.set(rig, {} as never);
    }
    return () => ({ solid: { material: "wood" } } as never);
  };

  const results = slides(
    { motion: multi, tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 } },
    { start: 0, end: 2 },
    1 / 24,
    sharedSearch,
  );
  assert.equal(results.length, 4);
  // Only body 0 has scraping material, and its solids are prepared ONCE across all 4 scraping relations!
  assert.equal(solidPreparations, 1);

  // When a sample is unreadable at i=0 (absent body), lazy sampling stops immediately at sample 0 instead of reading all 25 samples!
  let sampleReads: number = 0;
  const unreadResult = slides(
    {
      motion: base,
      tolerance: { distance: 5e-3, angle: 0.1, time: 1e-4 },
      playerFor: () => ({
        key: "absent-player",
        read: (at) => {
          ++sampleReads;
          return {
            second: at.second,
            side: at.side ?? "right",
            bodies: [{ type: "absent" as const }, { type: "absent" as const }],
          } as unknown as ReturnType<
            ReturnType<NonNullable<Parameters<typeof slides>[0]["playerFor"]>>["read"]
          >;
        },
      }),
    },
    { start: 0, end: 2 },
    1 / 24,
    sharedSearch,
  );
  assert.equal(unreadResult.length, 1);
  assert.ok(unreadResult[0]!.unread !== null);
  assert.equal(sampleReads, 1);
});
