import { AutoMovieEnginePopulationRuntime } from "@automovie/engine";
import type {
  IAutoMovieInstanceSlot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { INSTANCE_SLOT_TEST_ROAD as road } from "../../../../tooling/test-runner/src/support/engine/INSTANCE_SLOT_TEST_ROAD";
import { instanceSlotTestExplicit } from "../../../../tooling/test-runner/src/support/engine/instanceSlotTestExplicit";
import { instanceSlotTestLattice } from "../../../../tooling/test-runner/src/support/engine/instanceSlotTestLattice";
import { instanceSlotTestOnRoad as onRoad } from "../../../../tooling/test-runner/src/support/engine/instanceSlotTestOnRoad";
import { instanceSlotTestPlacement as placement } from "../../../../tooling/test-runner/src/support/engine/instanceSlotTestPlacement";
import { instanceSlotTestScatter as scatter } from "../../../../tooling/test-runner/src/support/engine/instanceSlotTestScatter";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * One instance member stands where its layout law puts it, from the compiled
 * shape alone.
 *
 * The member regenerator is the one law the compiled instance-set kernel and
 * the shot-source oracle share, so every placement below is read against hand
 * geometry rather than against another implementation. A local layout is laid
 * out in the set frame, turned by the heading about the anchor, and raised by
 * the anchor's height; a route member walks the route snapshot by arc length,
 * ignores the heading, and stands at the anchor's height.
 *
 * Scenarios:
 *
 * 1. A grid member at a quarter turn: column -1 of row 0 lands two metres toward
 *    +z of the anchor, and the middle column of row 1 lands three metres toward
 *    +x, which pins the rotation sense of the heading.
 * 2. A lattice member takes its layer, row and column from the slot index, with
 *    the layer rising along local Y.
 * 3. A scatter member stays inside its radius, and turning the heading rotates it
 *    about the anchor without changing its distance.
 * 4. An explicit member takes its authored translation, rotation, scale, palette,
 *    trait value and visibility, while a sibling that states none keeps the
 *    set's own values; a block missing a declared slot refuses that slot and
 *    only that slot.
 * 5. A route member is spaced by arc length on the leg that contains it: the first
 *    leg, the second leg reached after skipping the first, and the final leg
 *    reached after skipping both. The heading changes none of them, and a
 *    lateral jitter pushes a member only across its own leg, never along it.
 * 6. Refusals, each against a twin that is accepted: a slot outside the set, a
 *    missing, renamed or one-point route, a route without positive length, and
 *    an empty palette that an explicit colour then satisfies.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual instance member regenerator over original grid/lattice/scatter/explicit/route laws, observing world placement, carried variation, prototype/default values and named slot/route/palette refusals.
 * @evidence contracts/development/testing.md#independent-expectations Hand-authored grid/lattice indices, quarter turns, explicit fields and thirty-metre route midpoints determine expected values independently. Scatter containment/rotation and trait intervals constrain generated values without independently reconstructing the seeded distribution; no rendered model or native scene is observed.
 * @evidence contracts/development/common.md#meaningful-documentation Grid, lattice, scatter, explicit and route slots use their own coordinate rules. Invalid slots and incomplete layout inputs exercise their refusal cases.
 */
export function test_engine_instance_slot_layouts(): void {
  // 1. Grid at a quarter turn.
  const gridAt =
    AutoMovieEnginePopulationRuntime.prepareInstanceSlot(placement());
  const firstColumn: IAutoMovieInstanceSlot = gridAt(0);
  const secondRowMiddle: IAutoMovieInstanceSlot = gridAt(4);
  TestValidator.equals(
    "a grid member is laid out in the set frame and turned about the anchor",
    namedFacts([
      [
        "firstColumn",
        (): boolean =>
          vclose(firstColumn.position, { x: 10, y: 1, z: -3 }, 1e-12),
      ],
      [
        "secondRowMiddle",
        (): boolean =>
          vclose(secondRowMiddle.position, { x: 13, y: 1, z: -5 }, 1e-12),
      ],
      [
        "node",
        (): boolean =>
          secondRowMiddle.slot === 4 &&
          secondRowMiddle.node === "instance:trees:slot:000004",
      ],
    ]),
    { firstColumn: true, secondRowMiddle: true, node: true },
  );

  // 2. Lattice layers rise along local Y.
  const latticeAt = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
    instanceSlotTestLattice(),
  );
  TestValidator.equals(
    "a lattice member takes its layer, row and column from the slot",
    namedFacts([
      [
        "first",
        (): boolean =>
          vclose(latticeAt(0).position, { x: -0.5, y: 0, z: 0 }, 1e-12),
      ],
      [
        "last",
        (): boolean =>
          vclose(latticeAt(7).position, { x: 0.5, y: 2, z: 3 }, 1e-12),
      ],
    ]),
    { first: true, last: true },
  );

  // 3. Scatter stays in its disk; the heading only rotates it.
  const levelAt = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
    scatter(0),
  );
  const turnedAt = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
    scatter(90),
  );
  const level: IAutoMovieVector3[] = Array.from(
    { length: 64 },
    (_: unknown, slot: number): IAutoMovieVector3 => levelAt(slot).position,
  );
  const turned: IAutoMovieVector3[] = Array.from(
    { length: 64 },
    (_: unknown, slot: number): IAutoMovieVector3 => turnedAt(slot).position,
  );
  TestValidator.equals(
    "a scatter member stays inside its radius and turns about the anchor",
    namedFacts([
      [
        "insideRadius",
        (): boolean =>
          level.every(
            (point: IAutoMovieVector3): boolean =>
              Math.hypot(point.x - 3, point.z - 4) <= 5 + 1e-12,
          ),
      ],
      [
        "quarterTurn",
        (): boolean =>
          level.every((point: IAutoMovieVector3, slot: number): boolean =>
            vclose(
              turned[slot]!,
              { x: 3 + (point.z - 4), y: 0, z: 4 - (point.x - 3) },
              1e-9,
            ),
          ),
      ],
    ]),
    { insideRadius: true, quarterTurn: true },
  );

  // 4. Explicit members.
  const quarterAboutX: IAutoMovieQuaternion = {
    x: Math.SQRT1_2,
    y: 0,
    z: 0,
    w: Math.SQRT1_2,
  };
  const explicitAt = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
    instanceSlotTestExplicit(quarterAboutX),
  );
  const oak: IAutoMovieInstanceSlot = explicitAt(0);
  const elm: IAutoMovieInstanceSlot = explicitAt(1);
  TestValidator.equals(
    "an explicit member keeps what it states and a sibling keeps the set's values",
    namedFacts([
      ["node", (): boolean => oak.node === "instance:trees:oak"],
      [
        "position",
        (): boolean => vclose(oak.position, { x: 11, y: 2, z: 3 }, 1e-12),
      ],
      ["rotation", (): boolean => qclose(oak.rotation!, quarterAboutX, 1e-12)],
      ["scale", (): boolean => vclose(oak.scale3!, { x: 2, y: 3, z: 4 }, 0)],
      ["palette", (): boolean => oak.palette === "#aa0000"],
      ["trait", (): boolean => nclose(oak.traits.height!, 9, 0)],
      ["hidden", (): boolean => oak.visible === false],
      ["defaultPrototype", (): boolean => oak.prototype === "default"],
      ["siblingPalette", (): boolean => elm.palette === "#336633"],
      [
        "siblingTrait",
        (): boolean => elm.traits.height! >= 1 && elm.traits.height! <= 2,
      ],
      ["siblingVisible", (): boolean => elm.visible === true],
      [
        "siblingIdentity",
        (): boolean => qclose(elm.rotation!, { x: 0, y: 0, z: 0, w: 1 }, 1e-12),
      ],
      [
        "missingSlot",
        (): boolean =>
          throwsError(
            (): IAutoMovieInstanceSlot => explicitAt(2),
            "slot 2 has no explicit transform",
          ),
      ],
    ]),
    {
      node: true,
      position: true,
      rotation: true,
      scale: true,
      palette: true,
      trait: true,
      hidden: true,
      defaultPrototype: true,
      siblingPalette: true,
      siblingTrait: true,
      siblingVisible: true,
      siblingIdentity: true,
      missingSlot: true,
    },
  );

  // 5. Route members by arc length. Total 30 m, four members at 3.75 m, 11.25
  // m, 18.75 m and 26.25 m along it.
  const routeAt =
    AutoMovieEnginePopulationRuntime.prepareInstanceSlot(onRoad());
  const turnedRouteAt = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
    onRoad({ facingDeg: 45 }),
  );
  const jitteredAt = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
    onRoad({
      layout: { kind: "along-route", route: "road", lateralJitter: 1 },
    }),
  );
  TestValidator.equals(
    "a route member is spaced by arc length on the leg that contains it",
    namedFacts([
      [
        "firstLeg",
        (): boolean =>
          vclose(routeAt(0).position, { x: 3.75, y: 2, z: 0 }, 1e-12),
      ],
      [
        "secondLeg",
        (): boolean =>
          vclose(routeAt(1).position, { x: 10, y: 2, z: 1.25 }, 1e-12),
      ],
      [
        "secondLegLater",
        (): boolean =>
          vclose(routeAt(2).position, { x: 10, y: 2, z: 8.75 }, 1e-12),
      ],
      [
        "finalLeg",
        (): boolean =>
          vclose(routeAt(3).position, { x: 3.75, y: 2, z: 10 }, 1e-12),
      ],
      [
        "headingIgnored",
        (): boolean =>
          [0, 1, 2, 3].every((slot: number): boolean =>
            vclose(turnedRouteAt(slot).position, routeAt(slot).position, 0),
          ),
      ],
      [
        "jitterAcrossFirstLeg",
        (): boolean => {
          const point: IAutoMovieVector3 = jitteredAt(0).position;
          return nclose(point.x, 3.75, 1e-12) && Math.abs(point.z) <= 1;
        },
      ],
      [
        "jitterAcrossSecondLeg",
        (): boolean => {
          const point: IAutoMovieVector3 = jitteredAt(1).position;
          return nclose(point.z, 1.25, 1e-12) && Math.abs(point.x - 10) <= 1;
        },
      ],
    ]),
    {
      firstLeg: true,
      secondLeg: true,
      secondLegLater: true,
      finalLeg: true,
      headingIgnored: true,
      jitterAcrossFirstLeg: true,
      jitterAcrossSecondLeg: true,
    },
  );

  // 6. Refusals against accepted twins.
  const unavailable: string = 'references unavailable route "road"';
  const noLength: string = 'route "road" must have non-zero length';
  const noPalette: string = "has an empty palette";
  TestValidator.equals(
    "an instance member refuses what it cannot place and accepts its twin",
    namedFacts([
      ["lastSlotAccepted", (): boolean => gridAt(5).slot === 5],
      [
        "pastCount",
        (): boolean =>
          throwsError(
            (): IAutoMovieInstanceSlot => gridAt(6),
            "slot 6 is outside 0..5",
          ),
      ],
      [
        "negative",
        (): boolean =>
          throwsError(
            (): IAutoMovieInstanceSlot => gridAt(-1),
            "slot -1 is outside 0..5",
          ),
      ],
      ["routeAccepted", (): boolean => routeAt(0).slot === 0],
      [
        "routeMissing",
        (): boolean => {
          const read = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
            onRoad({ route: null }),
          );
          return throwsError(
            (): IAutoMovieInstanceSlot => read(0),
            unavailable,
          );
        },
      ],
      [
        "routeRenamed",
        (): boolean => {
          const read = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
            onRoad({ route: { ...road, id: "lane" } }),
          );
          return throwsError(
            (): IAutoMovieInstanceSlot => read(0),
            unavailable,
          );
        },
      ],
      [
        "routeOnePoint",
        (): boolean => {
          const read = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
            onRoad({ route: { ...road, waypoints: [{ x: 0, z: 0 }] } }),
          );
          return throwsError(
            (): IAutoMovieInstanceSlot => read(0),
            unavailable,
          );
        },
      ],
      [
        "routeZeroLength",
        (): boolean => {
          const read = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
            onRoad({
              route: {
                ...road,
                waypoints: [
                  { x: 1, z: 1 },
                  { x: 1, z: 1 },
                ],
              },
            }),
          );
          return throwsError((): IAutoMovieInstanceSlot => read(0), noLength);
        },
      ],
      [
        "emptyPalette",
        (): boolean => {
          const read = AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
            placement({
              variation: {
                scale: { min: 1, max: 1 },
                palette: [],
                traits: [],
              },
            }),
          );
          return throwsError((): IAutoMovieInstanceSlot => read(0), noPalette);
        },
      ],
      [
        "explicitColourSatisfiesEmptyPalette",
        (): boolean =>
          AutoMovieEnginePopulationRuntime.prepareInstanceSlot(
            placement({
              count: 1,
              variation: { scale: { min: 1, max: 1 }, palette: [], traits: [] },
              layout: {
                kind: "explicit",
                transforms: [
                  {
                    id: "only",
                    translation: { x: 0, y: 0, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                    scale: { x: 1, y: 1, z: 1 },
                    palette: "#123456",
                  },
                ],
              },
            }),
          )(0).palette === "#123456",
      ],
    ]),
    {
      lastSlotAccepted: true,
      pastCount: true,
      negative: true,
      routeAccepted: true,
      routeMissing: true,
      routeRenamed: true,
      routeOnePoint: true,
      routeZeroLength: true,
      emptyPalette: true,
      explicitColourSatisfiesEmptyPalette: true,
    },
  );
}
