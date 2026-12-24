import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieEntity, IAutoMovieMotionEntityPlan, IAutoMoviePhysicalShape } from "@automovie/interface";

import { prepareEntityReader } from "./prepareEntityReader";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareEntityReader", (): void => {
  const entity: IAutoMovieEntity<"upper" | "lower", "grip"> = {
    id: "crane",
    profile: null,
    rig: {
      id: "crane",
      bones: [
        {
          bone: "upper",
          parent: null,
          rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          joint: { type: "fixed" },
        },
        {
          bone: "lower",
          parent: "upper",
          rest: { translation: { x: 0, y: 0, z: 2 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          joint: { type: "fixed" },
        },
      ],
    },
    bodies: [
      {
        link: "upper",
        body: { mass: 10, centerOfMass: null },
        shapes: [
          {
            kind: "box",
            id: "boom",
            material: "steel",
            halfExtents: { x: 0.2, y: 0.2, z: 1 },
            transform: { position: { x: 0, y: 0, z: 1 }, rotation: IDENTITY },
          },
        ],
        parts: [],
      },
    ],
    sites: [
      {
        id: "grip",
        link: "lower",
        affordance: {
          id: "grip",
          kind: "handle",
          frame: { translation: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
        },
      },
    ],
    slots: [],
    effectors: [],
  };

  const plan: IAutoMovieMotionEntityPlan<"upper" | "lower"> = {
    entity,
    start: 1,
    end: 5,
    pose: (t: number) => ({
      root: { position: { x: t, y: 0, z: 0 }, rotation: IDENTITY },
      links: {},
      travels: {},
    }),
    rate: (t: number) => ({
      transform: { position: { x: t, y: 0, z: 0 }, rotation: IDENTITY },
      velocity: { x: 1, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    }),
    cycles: [
      {
        name: "swing",
        phase: (t: number) => t / 4,
        count: () => 1,
        period: () => 4,
        footfalls: () => [],
      },
    ],
    instants: [{ name: "lock", time: 3 }],
  };

  test("reads root, links, sites, segment axis/collider faces, rates, cycles, instants, and rest horizon", (): void => {
    const reader = prepareEntityReader(plan);
    assert.equal(reader.entity, "crane");
    assert.deepEqual(reader.root(2).position, { x: 2, y: 0, z: 0 });
    assert.deepEqual(reader.link("lower")(2).position, { x: 2, y: 0, z: 2 });
    assert.deepEqual(reader.site("grip")(2).position, { x: 2, y: 0.5, z: 2 });

    // Segment center at share 0.5 along 2 m boom -> (t, 0, 1); "left" (+X) collider face -> (t + 0.2, 0, 1)!
    assert.deepEqual(reader.segment("upper", 0.5, undefined)(2).position, { x: 2, y: 0, z: 1 });
    const leftSurface = reader.segment("upper", 0.5, "left")(2);
    assert.ok(Math.abs(leftSurface.position.x - 2.2) <= 1e-9 && Math.abs(leftSurface.position.z - 1) <= 1e-9);

    assert.deepEqual(reader.rate({ type: "root" })(2)!.velocity, { x: 1, y: 0, z: 0 });
    assert.equal(reader.rate({ type: "link", link: "upper" })(2), null);
    assert.equal(reader.cycle("swing")?.count(2), 1);
    assert.equal(reader.instant("lock"), 3);
    assert.equal(reader.restsThrough(1), true);
    assert.equal(reader.restsThrough(1.1), false);
  });

  test("refuses unknown links/sites and segments on leaf links without a single child", (): void => {
    const reader = prepareEntityReader(plan);
    assert.throws((): unknown => reader.link("missing"), /no link missing/);
    assert.throws((): unknown => reader.site("missing"), /no site missing/);
    assert.throws((): unknown => reader.segment("lower", 0.5, undefined), /0 children/);
  });

  test("reads a side beside a shape without a surface, and names it where nothing is read", (): void => {
    const [body] = entity.bodies;
    const burred = (own: readonly IAutoMoviePhysicalShape[]) => prepareEntityReader({
      ...plan,
      entity: {
        ...entity,
        bodies: [{
          ...body!,
          shapes: [
            ...own,
            {
              kind: "sphere",
              id: "burr",
              material: "steel",
              radius: -1,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
            },
          ],
        }],
      },
    });
    const reader = burred(body!.shapes);
    assert.deepEqual(reader.segment("upper", 0.5, undefined)(2).position, { x: 2, y: 0, z: 1 });
    assert.ok(Math.abs(reader.segment("upper", 0.5, "left")(2).position.x - 2.2) <= 1e-9);
    // Five lengths along the axis no shape lies beside it.
    assert.throws((): unknown => reader.segment("upper", 5, "left")(2), /burr/);
    // The axis stays readable where the only shape has no surface.
    const bare = burred([]);
    assert.deepEqual(bare.segment("upper", 0.5, undefined)(2).position, { x: 2, y: 0, z: 1 });
    assert.throws((): unknown => bare.segment("upper", 0.5, "left")(2), /burr/);
  });

  test("uses plan.root directly for root, fixed links, fixed sites, and fixed segments without calling plan.pose", (): void => {
    let poseCalls: number = 0;
    let rootCalls: number = 0;
    const fastPlan: IAutoMovieMotionEntityPlan<"upper" | "lower"> = {
      ...plan,
      pose: (t: number) => {
        ++poseCalls;
        return plan.pose(t);
      },
      root: (t: number) => {
        ++rootCalls;
        return { position: { x: t, y: 0, z: 0 }, rotation: IDENTITY };
      },
    };
    const reader = prepareEntityReader(fastPlan);
    assert.deepEqual(reader.root(2).position, { x: 2, y: 0, z: 0 });
    assert.deepEqual(reader.link("lower")(2).position, { x: 2, y: 0, z: 2 });
    assert.deepEqual(reader.site("grip")(2).position, { x: 2, y: 0.5, z: 2 });
    assert.deepEqual(reader.segment("upper", 0.5, undefined)(2).position, { x: 2, y: 0, z: 1 });
    assert.equal(poseCalls, 0);
    assert.equal(rootCalls, 4);
  });
});
