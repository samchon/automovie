import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type { IAutoMovieEnvironmentWay, IAutoMovieRoutePlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeWayPassage } from "./AutoMovieArchetypeWayPassage";

const REST = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
} as const;

function walkingBody(manners?: IAutoMovieRoutePlan.IBody["manners"]): IAutoMovieRoutePlan.IBody {
  return {
    shapes: [{
      id: "body",
      kind: "box",
      material: "wood",
      halfExtents: { x: 0.1, y: 0.2, z: 0.1 },
      transform: { position: REST.translation, rotation: REST.rotation },
    }],
    contacts: [{ x: 0, z: 0 }],
    slope: 0.5,
    step: 0.25,
    gap: 0.2,
    turning: { radius: 0, courses: [0] },
    ...(manners === undefined ? {} : { manners }),
  };
}

test("way passage declares ordered points, direction and gating joints for the environment", () => {
  const way = AutoMovieArchetypeWayPassage.way({
    id: "ascent",
    from: ["lower"],
    to: ["upper"],
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0.25, z: 0.5 },
      { x: 0, y: 1, z: 1.5 },
    ],
    support: "floor",
    width: 1.1,
    height: 2.2,
    direction: "from-to",
    joints: ["gate", "leaf"],
  });
  assert.deepEqual(way, {
    id: "ascent",
    from: ["lower"],
    to: ["upper"],
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0.25, z: 0.5 },
      { x: 0, y: 1, z: 1.5 },
    ],
    support: "floor",
    width: 1.1,
    height: 2.2,
    direction: "from-to",
    joints: ["gate", "leaf"],
  } satisfies IAutoMovieEnvironmentWay);
});

test("way passage omits unstated optional fields and keeps invalid authored values", () => {
  const way = AutoMovieArchetypeWayPassage.way({
    id: "gap",
    from: ["near"],
    to: ["far"],
    points: ["heel", "toe"],
    width: -1,
    joints: ["missing"],
  });
  assert.deepEqual(way, {
    id: "gap",
    from: ["near"],
    to: ["far"],
    points: ["heel", "toe"],
    width: -1,
    joints: ["missing"],
  });
  assert.equal("support" in way, false);
  assert.equal("height" in way, false);
  assert.equal("direction" in way, false);
});

test("way passage permits travel in both directions when open and restricts one-way declarations", () => {
  const both = AutoMovieArchetypeWayPassage.way({
    id: "bridge",
    from: ["near"],
    to: ["far"],
    points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }],
    width: 1.4,
    direction: "both",
    joints: ["gate", "latch"],
  });
  assert.equal(both.direction, "both");
  assert.deepEqual(both.joints, ["gate", "latch"]);

  const portals = [
    { id: "near", spaceId: "yard/near", kind: "landing" as const, frame: { position: REST.translation, rotation: REST.rotation }, width: 1.4, height: null },
    { id: "far", spaceId: "yard/far", kind: "landing" as const, frame: { position: { x: 0, y: 0, z: 4 }, rotation: REST.rotation }, width: 1.4, height: null },
  ];
  const section = (fromZ: number, toZ: number) => ({
    kind: "level" as const,
    points: [{ x: 0, y: 0, z: fromZ }, { x: 0, y: 0, z: toZ }] as const,
    spaceId: "yard/bridge",
    surfaceId: null,
    width: 1.4,
    height: null,
    availableStart: null,
    support: "floor" as const,
  });
  const openLinks = [
    { connectorId: both.id, from: "near", to: "far", length: 4, fixtureId: "yard/bridge", sections: [section(0, 4)] },
    { connectorId: both.id, from: "far", to: "near", length: 4, fixtureId: "yard/bridge", sections: [section(4, 0)] },
  ];
  const body = walkingBody();

  const forward = AutoMovieGeometryEnvironment.planLinkRoute({
    graph: { portals, links: openLinks },
    from: "yard/near",
    to: "yard/far",
    body,
  });
  assert.equal(forward.success, true);

  const reverse = AutoMovieGeometryEnvironment.planLinkRoute({
    graph: { portals, links: openLinks },
    from: "yard/far",
    to: "yard/near",
    body,
  });
  assert.equal(reverse.success, true);

  const closed = AutoMovieGeometryEnvironment.planLinkRoute({
    graph: { portals, links: [] },
    from: "yard/near",
    to: "yard/far",
    body,
  });
  assert.equal(closed.success, false);

  const oneWay = AutoMovieArchetypeWayPassage.way({
    id: "chute",
    from: ["near"],
    to: ["far"],
    points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }],
    width: 1.4,
    direction: "from-to",
    support: "holds",
  });
  assert.equal(oneWay.direction, "from-to");
  assert.equal(oneWay.support, "holds");
  const blockedBack = AutoMovieGeometryEnvironment.planLinkRoute({
    graph: { portals, links: [openLinks[0]!] },
    from: "yard/far",
    to: "yard/near",
    body,
  });
  assert.equal(blockedBack.success, false);
});
