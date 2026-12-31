import { nclose, qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationMembers,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { populationRoom } from "../population-runtime/populationRoom";
import { preparePopulationSlot } from "../population-runtime/preparePopulationSlot";
import { INSTANCE_SLOT_TEST_ROAD } from "../test/population/INSTANCE_SLOT_TEST_ROAD";
import { watchPlaces } from "../test/population/watchPlaces";
import { prepareFormationSlotPosition } from "./prepareFormationSlotPosition";
import { prepareFormationSlotRotation } from "./prepareFormationSlotRotation";
import { prepareReformSlots } from "./prepareReformSlots";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Ground from a line of constant x, 80 m to the right and to both sides, climbing along +X. */
function hill(slopeX: number, from: number): IAutoMovieWorldSurface {
  return {
    id: "hill",
    polygon: [{ x: from, z: -40 }, { x: from + 80, z: -40 }, { x: from + 80, z: 40 }, { x: from, z: 40 }],
    height: { kind: "plane", originHeight: 0, slopeX, slopeZ: 0 },
    walkable: true,
  };
}

// Two files 2 m apart; slot 1 rests 1 m right of the anchor.
const LINE: IAutoMoviePopulationLayout = { kind: "grid", rows: 1, columns: 2, spacing: { x: 2, z: 1 } };
// One file of two ranks 3 m apart; slot 1 stands 3 m in front of the anchor.
const COLUMN: IAutoMoviePopulationLayout = { kind: "grid", order: "columns", rows: 2, columns: 1, spacing: { x: 1, z: 3 } };

const FORMATION: IAutoMoviePopulationPlacement = {
  id: "unit",
  count: 2,
  layout: LINE,
  seed: 1,
  anchor: { x: 10, y: 2, z: 0 },
  facingDeg: 0,
};

describe("prepareReformSlots", () => {
  test("places members at rest and leaves them there without reforms", () => {
    const slots = prepareReformSlots(FORMATION, []);
    const rest = slots.rest(1);
    assert.deepEqual(rest, { x: 11, y: 2, z: 0 });
    assert.equal(slots.prepareMember(1, rest)({ index: 0, progress: 0.5 }), rest);
  });

  test("moves a member between the two layouts' slots by reform progress", () => {
    const slots = prepareReformSlots(FORMATION, [{ layout: COLUMN }]);
    const resting = slots.rest(1);
    const member = slots.prepareMember(1, resting);
    assert.equal(member(null), resting);
    assert.deepEqual(member({ index: 0, progress: 0 }), { x: 11, y: 2, z: 0 });
    assert.deepEqual(member({ index: 0, progress: 0.5 }), { x: 10.5, y: 2, z: 1.5 });
    assert.deepEqual(member({ index: 0, progress: 1 }), { x: 10, y: 2, z: 3 });
  });

  test("starts a chained reform from its named layout", () => {
    const slots = prepareReformSlots(FORMATION, [{ layout: COLUMN }, { fromLayout: COLUMN, layout: LINE }]);
    const member = slots.prepareMember(1, slots.rest(1));
    assert.deepEqual(member({ index: 1, progress: 0 }), { x: 10, y: 2, z: 3 });
    assert.deepEqual(member({ index: 1, progress: 1 }), { x: 11, y: 2, z: 0 });
  });

  test("holds a member where it is when the next layout has no place for it", () => {
    const [first, last] = [
      watchPlaces([ORIGIN, { x: 0, y: 0, z: 4 }]), watchPlaces([ORIGIN, { x: 2, y: 0, z: 6 }]),
    ];
    const short = watchPlaces([ORIGIN]);
    const reforms = [{ layout: first }, { fromLayout: first, layout: short }, { fromLayout: short, layout: last }];
    const slots = prepareReformSlots(FORMATION, reforms);
    const member = slots.prepareMember(1, slots.rest(1));
    for (const [index, progress, want] of [
      [0, 1, { x: 10, y: 2, z: 4 }],
      [1, 0.5, { x: 10, y: 2, z: 4 }],
      [1, 1, { x: 10, y: 2, z: 4 }],
      // Out of a layout without its place a member comes from the design.
      [2, 0, { x: 11, y: 2, z: 0 }],
      [2, 0.5, { x: 11.5, y: 2, z: 3 }],
      [2, 1, { x: 12, y: 2, z: 6 }],
    ] as const) {
      assert.deepEqual(member({ index, progress }), want, `reform ${index} at ${progress}`);
      assert.deepEqual(slots.rest(1, { ...reforms[index]!, progress }), want);
    }
  });

  test("lays out no end of a reform that a direct read does not stand on", () => {
    const reads: [number, number, number] = [0, 0, 0];
    const watched = (at: 0 | 1 | 2, x: number): IAutoMoviePopulationLayout =>
      watchPlaces([ORIGIN, { x, y: 0, z: 0 }], (): void => void ++reads[at]);
    const [design, source, target] = [watched(0, 1), watched(1, 3), watched(2, 7)];
    const slots = prepareReformSlots({ ...FORMATION, layout: design }, []);
    for (const [fromLayout, layout, progress, x, want] of [
      [source, target, 0, 13, [1, 1, 0]],
      [source, target, 1, 17, [1, 0, 1]],
      [source, target, 0.5, 15, [1, 1, 1]],
      [source, source, 0.5, 13, [1, 1, 0]],
      [design, target, 0.5, 14, [1, 0, 1]],
      [source, design, 1, 11, [1, 0, 0]],
    ] as const) {
      reads.fill(0);
      assert.deepEqual(slots.rest(1, { fromLayout, layout, progress }), { x, y: 2, z: 0 });
      assert.deepEqual(reads, want, `at ${progress} of the way to ${x}`);
    }
  });

  test("lays out each place of a member once, in any order of samples", () => {
    const reads: Map<string, number> = new Map();
    const count = (name: string) => (): void => void reads.set(name, (reads.get(name) ?? 0) + 1);
    const total = (): number => [...reads.values()].reduce((sum, one) => sum + one, 0);
    const near = watchPlaces([ORIGIN, { x: 3, y: 0, z: 4 }], count("near"));
    const far = watchPlaces([ORIGIN, { x: -6, y: 1, z: 9 }], count("far"));
    const uphill: IAutoMoviePopulationPlacement = { ...FORMATION, facingDeg: 30, ground: [hill(0.5, -40)] };
    for (const length of [4, 8]) {
      const reforms = Array.from({ length }, (_, i) => ({
        ...(i > 0 && { fromLayout: i % 2 === 0 ? far : near }),
        layout: i % 2 === 0 ? near : far,
      }));
      const samples = reforms.flatMap((_, index) => [0, 0.25, 0.5, 1].map((progress) => ({ index, progress })));
      const slots = prepareReformSlots(uphill, reforms);
      const resting: IAutoMovieVector3 = slots.rest(1);

      reads.clear();
      const direct = samples.map(({ index, progress }) => slots.rest(1, { ...reforms[index]!, progress }));
      // A direct read lays out both ends of its blend anew.
      assert.ok(total() >= 2 * length, `${total()} places`);

      for (const step of [1, samples.length - 1, 5]) {
        reads.clear();
        const member = slots.prepareMember(1, resting);
        assert.equal(total(), 0);
        for (let i: number = 0; i < samples.length; ++i) {
          const at: number = ((i + 1) * step) % samples.length;
          assert.deepEqual(member(samples[at]!), direct[at], JSON.stringify(samples[at]));
        }
        assert.deepEqual([...reads.values()], [1, 1]);
      }

      // Only the layouts of the first reform are reached.
      reads.clear();
      slots.prepareMember(1, resting)({ index: 0, progress: 0.5 });
      assert.deepEqual([...reads], [["near", 1]]);
    }
  });

  test("strews a dressed member alike in every layout and through both readers", () => {
    const dressing = { x: 0.4, z: 0.2 };
    const grids = [LINE, COLUMN].map((layout) => ({ ...layout, dressing }) as IAutoMoviePopulationLayout);
    const reforms = [{ layout: grids[0]! }, { fromLayout: grids[0]!, layout: grids[1]! }];
    const slots = prepareReformSlots({ ...FORMATION, ground: [hill(0.5, -40)] }, reforms);
    const member = slots.prepareMember(1, slots.rest(1));
    for (const [index, reform] of reforms.entries())
      for (const progress of [0, 0.3, 1])
        assert.deepEqual(member({ index, progress }), slots.rest(1, { ...reform, progress }));
    // The two places differ from their exact ones by one deviation.
    const [line, column] = [member({ index: 0, progress: 1 }), member({ index: 1, progress: 1 })];
    assert.ok(nclose(line.x - 11, column.x - 10, 1e-12) && nclose(line.z, column.z - 3, 1e-12));
    assert.ok(line.x !== 11 && Math.abs(line.x - 11) <= dressing.x);
  });

  describe("the room of a layout", () => {
    const MEMBERS: number = 12;
    const ring = (x: number, z: number, side: number) =>
      [{ x, z }, { x: x + side, z }, { x: x + side, z: z + side }, { x, z: z + side }];

    test("is the number of members that find a place in it", () => {
      const cases: readonly (readonly [IAutoMoviePopulationLayout, number, number])[] = [
        // The outline holds the last two of three columns and of three rows.
        [{ kind: "grid", rows: 3, columns: 3, spacing: { x: 1, z: 1 }, outline: ring(-0.5, 0.5, 2) }, 4, 4],
        // A grid without an outline goes on past its own places.
        [{ kind: "grid", rows: 2, columns: 3, spacing: { x: 1, z: 1 } }, 6, MEMBERS],
        // Every 4 m of a road of 30 m, from 0 through 28.
        [{ kind: "path", along: { route: "road" }, spacing: 4 }, 8, 8],
        [{ kind: "path", along: { route: "road" } }, Infinity, MEMBERS],
        [{ kind: "path", along: { route: "nowhere" } }, 0, 0],
        [{ kind: "scatter", over: { radius: 5 } }, Infinity, MEMBERS],
        [watchPlaces([ORIGIN, ORIGIN, ORIGIN]), 3, 3],
      ];
      for (const [layout, room, places] of cases) {
        const slots = prepareReformSlots({ ...FORMATION, count: MEMBERS, layout, routes: [INSTANCE_SLOT_TEST_ROAD] }, []);
        assert.equal(slots.room(layout), room, JSON.stringify(layout));
        let placed: number = 0;
        for (let slot: number = 0; slot < MEMBERS; ++slot)
          try {
            slots.rest(slot);
            ++placed;
          } catch (error) {
            assert.ok(error instanceof RangeError);
          }
        assert.equal(placed, places, JSON.stringify(layout));
      }
    });

    test("is counted from the outline that places the members", () => {
      let reads: number = 0;
      const outlined = (): IAutoMoviePopulationLayout => ({
        kind: "grid", rows: 4, columns: 4, spacing: { x: 1, z: 1 },
        get outline() {
          ++reads;
          return ring(-2, -1, 5);
        },
      });
      for (const length of [4, 8]) {
        const layouts = [outlined(), outlined()];
        const reforms = Array.from({ length }, (_, i) => ({
          ...(i > 0 && { fromLayout: layouts[(i + 1) % 2]! }), layout: layouts[i % 2]!,
        }));
        reads = 0;
        assert.equal(populationRoom(layouts[0]!, []), 16);
        const one: number = reads;
        assert.ok(one > 0);
        reads = 0;
        const slots = prepareReformSlots(FORMATION, reforms);
        const member = slots.prepareMember(1, slots.rest(1));
        const together = reforms.map(({ layout }, index) => [slots.room(layout), member({ index, progress: 1 })]);
        assert.equal(reads, layouts.length * one);

        reads = 0;
        const apart = reforms.map((reform) => [
          populationRoom(reform.layout, []), prepareReformSlots(FORMATION, []).rest(1, { ...reform, progress: 1 }),
        ]);
        assert.equal(reads, 2 * length * one);
        assert.deepEqual(together, apart);
      }
    });
  });

  describe("the stand of a leaning member", () => {
    // Level up to x = 0 and climbing 45 degrees to the right from there.
    const ground: IAutoMovieWorldSurface[] = [
      { ...hill(0, -10), id: "level", height: { kind: "constant", value: 0 } }, hill(1, 0),
    ];
    // It rests at x = -2 on the level and is sent to x = 4 on the slope.
    const target = watchPlaces([{ x: 5, y: 0, z: 0 }]);
    const members: IAutoMoviePopulationMembers = {
      ...FORMATION, count: 1, lean: 1, layout: watchPlaces([{ x: -1, y: 0, z: 0 }]),
      anchor: { x: -1, y: 2, z: 0 }, ground,
      variation: { scale: { min: 1, max: 1 }, palette: ["#ffffff"], traits: [] },
      prototypes: [{ id: "default", model: "car", weight: 1 }],
    };

    test("rises with the slope and rolls onto it", () => {
      const slots = prepareReformSlots(members, [{ layout: target }]);
      const resting: IAutoMovieVector3 = slots.rest(0);
      assert.deepEqual(resting, { x: -2, y: 2, z: 0 });
      const { stand } = slots.prepareMember(0, resting);
      for (const still of [null, { index: 0, progress: 0 }])
        assert.deepEqual(stand(still), { position: resting, turn: null });
      const roll = { x: 0, y: 0, z: Math.sin(Math.PI / 8), w: Math.cos(Math.PI / 8) };
      for (const [progress, want] of [
        [0.5, { x: 1, y: 3, z: 0 }], [1, { x: 4, y: 6, z: 0 }],
      ] as const) {
        const { position, turn } = stand({ index: 0, progress });
        assert.ok(vclose(position, want, 1e-12), JSON.stringify(position));
        assert.ok(qclose(turn!, roll, 1e-12), JSON.stringify(turn));
      }
    });

    test("agrees with a height and a normal that are asked apart", () => {
      const turned: IAutoMoviePopulationMembers = { ...members, facingDeg: 30, lean: 0.6 };
      const slots = prepareReformSlots(turned, [{ layout: target }]);
      const resting: IAutoMovieVector3 = slots.rest(0);
      const { stand } = slots.prepareMember(0, resting);
      const height = prepareFormationSlotPosition(turned);
      const rotation = prepareFormationSlotRotation(turned);
      for (const progress of [0.1, 0.4, 0.75, 1]) {
        const { position, turn } = stand({ index: 0, progress });
        assert.ok(vclose(position, height(0, { layout: target, progress }), 1e-12), JSON.stringify(position));
        assert.ok(qclose(AutoMovieGeometryQuaternion.multiply(turn!, rotation(resting)), rotation(position), 1e-12));
      }
    });

    test("is the same whether the reader of the slots has met its ground or not", () => {
      const reforms = [{ layout: target }];
      const [met, alone] = [prepareReformSlots(members, reforms), prepareReformSlots(members, reforms)];
      const slot = preparePopulationSlot(members, met.rest)(0);
      const sample = { index: 0, progress: 0.5 };
      assert.deepEqual(
        met.prepareMember(0, slot.position).stand(sample),
        alone.prepareMember(0, alone.rest(0)).stand(sample),
      );
    });
  });
});
