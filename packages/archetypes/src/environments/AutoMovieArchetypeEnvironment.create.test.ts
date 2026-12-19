import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreBuiltEnvironment,
  AutoMovieCoreFraming,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieComputeModelRestExtent,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentModelSourceDeclared,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieOpeningClearance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

/** A crate a hand's width across and as high as a shin. */
const CRATE: IAutoMovieModelDeclaration = {
  id: "crate",
  name: "crate",
  dimensions: {
    family: "box",
    values: {},
    choices: {},
    bands: {},
    figures: {},
    units: {},
  },
  parts: [
    {
      id: "body",
      shape: { type: "box", width: 0.1, height: 0.3, depth: 0.1 },
    },
  ],
  physics: null,
};

const crate: IAutoMovieEnvironmentModelSourceDeclared = {
  type: "declared",
  declaration: CRATE,
};

/** The crate's rest box, read off the model the compiler publishes for it. */
const rest = ((): NonNullable<IAutoMovieComputeModelRestExtent.IResult> => {
  const environment: IAutoMovieEnvironment = requireArchetypeFixture(
    AutoMovieArchetypeEnvironment.create({
      id: "yard",
      entries: [
        {
          id: "crate",
          content: requireArchetypeFixture(
            AutoMovieArchetypeEnvironment.model({ model: crate }),
          ),
        },
      ],
    }),
  );
  const model: IAutoMovieModel = environment.runtime.models.find(
    ({ id }) => id === environment.stage.set[0]!.model,
  )!;
  return AutoMovieCoreFraming.computeModelRestExtent(model)!;
})();

/** The crate as an entry whose underside stands on the floor at a plan point. */
function standCrate(
  id: string,
  at: { x: number; z: number },
): IAutoMovieEnvironmentEntry {
  return {
    id,
    content: requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.model({ model: crate }),
    ),
    place: { offset: { x: at.x, y: -rest.min.y, z: at.z } },
  };
}

/** Two rooms and the door between them. */
function house(): IAutoMovieEnvironmentContent {
  return requireArchetypeFixture(
    AutoMovieArchetypeEnvironment.building(
      {
        type: "levels",
        levels: [
          {
            id: "ground",
            rooms: {
              hall: {
                type: "rectangle",
                value: { x: 0, z: 0, width: 4, depth: 4 },
              },
              study: {
                type: "rectangle",
                value: { x: 4, z: 0, width: 4, depth: 4 },
              },
            },
            openings: [
              {
                id: "door",
                kind: "door",
                between: { from: "hall", to: "study" },
                open: 90,
              },
            ],
          },
        ],
      },
      5,
    ),
  );
}

/** A plan point, as `x` and `z`. */
interface IPlan {
  x: number;
  z: number;
}

function plan({ x, z }: IAutoMovieVector3): IPlan {
  return { x, z };
}

/** `point` turned about `pivot` by `angle` about world +Y. */
function turn(point: IPlan, pivot: IPlan, angle: number): IPlan {
  const x: number = point.x - pivot.x;
  const z: number = point.z - pivot.z;
  return {
    x: pivot.x + x * Math.cos(angle) + z * Math.sin(angle),
    z: pivot.z - x * Math.sin(angle) + z * Math.cos(angle),
  };
}

/** Distance from a plan point to a segment. */
function toSegment(point: IPlan, a: IPlan, b: IPlan): number {
  const dx: number = b.x - a.x;
  const dz: number = b.z - a.z;
  const along: number = Math.min(
    1,
    Math.max(0, ((point.x - a.x) * dx + (point.z - a.z) * dz) / (dx * dx + dz * dz)),
  );
  return Math.hypot(point.x - a.x - along * dx, point.z - a.z - along * dz);
}

/** Distance from a plan point to an axis-aligned rectangle; zero inside. */
function toRectangle(point: IPlan, low: IPlan, high: IPlan): number {
  return Math.hypot(
    Math.max(low.x - point.x, 0, point.x - high.x),
    Math.max(low.z - point.z, 0, point.z - high.z),
  );
}

/** Whether segments `ab` and `cd` cross or touch. */
function crosses(a: IPlan, b: IPlan, c: IPlan, d: IPlan): boolean {
  const side = (p: IPlan, q: IPlan, r: IPlan): number =>
    (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  return (
    side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0
  );
}

/** Plan distance between a segment and an axis-aligned rectangle. */
function gap(a: IPlan, b: IPlan, low: IPlan, high: IPlan): number {
  const corners: IPlan[] = [
    low,
    { x: high.x, z: low.z },
    high,
    { x: low.x, z: high.z },
  ];
  if (
    corners.some((corner, i): boolean =>
      crosses(a, b, corner, corners[(i + 1) % 4]!),
    )
  )
    return 0;
  return Math.min(
    toRectangle(a, low, high),
    toRectangle(b, low, high),
    ...corners.map((corner): number => toSegment(corner, a, b)),
  );
}

describe("AutoMovieArchetypeEnvironment.create clearance", (): void => {
  const probe: IAutoMovieEnvironment = requireArchetypeFixture(
    AutoMovieArchetypeEnvironment.create({
      id: "town",
      entries: [{ id: "house", content: house() }],
    }),
  );
  const building = probe.builtEnvironments[0]!;
  const door = building.openings.find(({ id }) => id === "ground/door")!;
  const panel = door.operation!.panels[0]!;
  const motion = panel.motion;
  assert.ok(motion.kind === "revolute");
  const [closed] = AutoMovieCoreBuiltEnvironment.openingPanelPlacements(
    building,
    door.id,
    "closed",
  );
  const [open] = AutoMovieCoreBuiltEnvironment.openingPanelPlacements(
    building,
    door.id,
    "open",
  );
  const at = (
    placement: typeof closed,
    local: IAutoMovieVector3,
  ): IPlan =>
    plan(
      AutoMovieCoreVector3.add(
        placement!.position,
        AutoMovieCoreQuaternion.rotateVector(placement!.rotation, local),
      ),
    );
  const pivot: IPlan = at(closed, motion.pivot);
  const reach = (point: IPlan): number =>
    Math.hypot(point.x - pivot.x, point.z - pivot.z);
  // The leaf's two upright edges in plan, the free one farther from the pivot.
  const [hinged, free] = [0, panel.width]
    .map((x): IAutoMovieVector3 => ({ x, y: 0, z: 0 }))
    .sort((a, b): number => reach(at(closed, a)) - reach(at(closed, b)));
  const hinge: IPlan = at(closed, hinged!);
  const edge: IPlan = at(closed, free!);
  const swung: IPlan = at(open, free!);
  const opened: number = door.operation!.states.find(({ id }) => id === "open")!
    .panels[0]!.value;
  // The sense in which travel turns the leaf about world +Y, read off the
  // closed and open records.
  const sense: number = [1, -1].find(
    (sign): boolean =>
      Math.hypot(
        turn(edge, pivot, sign * opened).x - swung.x,
        turn(edge, pivot, sign * opened).z - swung.z,
      ) <= 1e-9,
  )!;
  const unit = (to: IPlan): IPlan => ({
    x: (to.x - pivot.x) / reach(to),
    z: (to.z - pivot.z) / reach(to),
  });
  const from: IPlan = unit(edge);
  const toward: IPlan = unit(swung);
  /** A plan point `reach` from the pivot, `angle` of the way to open. */
  const inSwing = (reach: number, angle: number): IPlan => ({
    x: pivot.x + reach * (Math.cos(angle) * from.x + Math.sin(angle) * toward.x),
    z: pivot.z + reach * (Math.cos(angle) * from.z + Math.sin(angle) * toward.z),
  });
  const placed = {
    near: inSwing(panel.width / 2, 0.5),
    far: inSwing(panel.width / 2, 1),
    beyond: inSwing(panel.width + 0.5, 0.75),
  };
  const environment: IAutoMovieEnvironment = requireArchetypeFixture(
    AutoMovieArchetypeEnvironment.create({
      id: "town",
      entries: [
        { id: "house", content: house() },
        ...Object.entries(placed).map(([id, point]) => standCrate(id, point)),
      ],
    }),
  );
  const finding = (node: string): IAutoMovieOpeningClearance | undefined =>
    environment.clearance.find((entry) => entry.node === node);
  /** The plan gap between the leaf turned by `travel` and a crate. */
  const leafGap = (travel: number, crateAt: IPlan): number =>
    gap(
      turn(hinge, pivot, sense * travel),
      turn(edge, pivot, sense * travel),
      { x: crateAt.x + rest.min.x, z: crateAt.z + rest.min.z },
      { x: crateAt.x + rest.max.x, z: crateAt.z + rest.max.z },
    );

  test("meets a crate in the leaf's swing exactly where the turned leaf first touches it", (): void => {
    for (const id of ["near", "far"] as const) {
      const met = finding(`town/${id}`);
      assert.ok(met !== undefined, JSON.stringify(environment.clearance));
      assert.deepEqual(
        [met.building, met.opening, met.panel, met.basis],
        ["town/house", "ground/door", "leaf", "exact"],
      );
      const travel: number = met.blockedAt!;
      assert.ok(motion.min < travel && travel <= motion.max, `${travel}`);
      assert.ok(nclose(leafGap(travel, placed[id]), 0, 1e-9), `${id} at ${travel}`);
      assert.ok(leafGap(travel - 1e-4, placed[id]) > 1e-9, `${id} before ${travel}`);
    }
    assert.ok(
      finding("town/near")!.blockedAt! < finding("town/far")!.blockedAt!,
      JSON.stringify(environment.clearance),
    );
  });

  test("reports no crate beyond the leaf's reach", (): void => {
    assert.equal(finding("town/beyond"), undefined);
    assert.deepEqual(
      environment.clearance.map(({ node }) => node),
      ["town/far", "town/near"],
    );
  });
});

describe("AutoMovieArchetypeEnvironment.create references", (): void => {
  const table = (): IAutoMovieEnvironmentContent =>
    requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.model({
        model: crate,
        anchors: {
          top: {
            translation: { x: 0.02, y: 0.3, z: -0.01 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      }),
    );
  const cup = (): IAutoMovieEnvironmentContent =>
    requireArchetypeFixture(AutoMovieArchetypeEnvironment.model({ model: crate }));

  test("places an entry on the anchor of one declared after it, and keeps the source order", (): void => {
    const environment: IAutoMovieEnvironment = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.create({
        id: "site",
        entries: [
          { id: "cup", content: cup(), place: { on: "table/top" } },
          {
            id: "table",
            content: table(),
            place: { offset: { x: 2, y: 0, z: 3 } },
          },
        ],
      }),
    );
    assert.deepEqual(
      environment.stage.set.map(({ node }) => node),
      ["site/cup", "site/table"],
    );
    const top = environment.anchors["table/top"]!.translation;
    assert.ok(
      vclose(environment.stage.set[0]!.position, top, 1e-9),
      JSON.stringify([environment.stage.set[0]!.position, top]),
    );
    assert.ok(
      vclose(
        top,
        AutoMovieCoreVector3.add(environment.stage.set[1]!.position, {
          x: 0.02,
          y: 0.3,
          z: -0.01,
        }),
        1e-9,
      ),
      JSON.stringify(top),
    );
  });

  test("refuses an anchor no entry has, naming the anchors there are", (): void => {
    const result = AutoMovieArchetypeEnvironment.create({
      id: "site",
      entries: [
        { id: "table", content: table() },
        { id: "cup", content: cup(), place: { on: "table/side" } },
      ],
    });
    assert.ok(!result.success);
    const refused = result.errors.find(
      ({ path }) => path === "entries.cup.place.on",
    );
    assert.ok(refused !== undefined, JSON.stringify(result.errors));
    assert.equal(refused.value, "table/side");
    assert.ok(
      "feasible" in refused &&
        refused.feasible?.kind === "alternatives" &&
        refused.feasible.values.includes("table/top"),
      JSON.stringify(refused),
    );
  });

  test("refuses entries that stand on each other, naming the circle once", (): void => {
    const result = AutoMovieArchetypeEnvironment.create({
      id: "site",
      entries: [
        { id: "a", content: cup(), place: { on: "b" } },
        { id: "b", content: cup(), place: { on: "a" } },
        { id: "c", content: cup() },
      ],
    });
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1, JSON.stringify(result.errors));
    assert.match(result.errors[0]!.path, /^entries\.(a|b)\.place\.on$/);
    assert.match(result.errors[0]!.reason, /wait for each other/);
  });
});
