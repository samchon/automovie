import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPadelCourtArchetype } from "./createPadelCourtArchetype";

/** The International Padel Federation's court, metres: 20 by 10, the net 0.88 at its centre, walls 3 high and the side step 2 high. */
const LENGTH: number = 20;
const WIDTH: number = 10;
const NET: number = 0.88;
const WALL: number = 3;
const STEP: number = 2;

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createPadelCourtArchetype", (): void => {
  test("encloses the 20 by 10 m playing area between the walls' inner faces", (): void => {
    const court = createPadelCourtArchetype({}, 1);
    near(archetypeExtent(court, "z", ["nearBackWall"]).high, -LENGTH / 2, "near back wall");
    near(archetypeExtent(court, "z", ["farBackWall"]).low, LENGTH / 2, "far back wall");
    near(archetypeExtent(court, "x", ["nearLeftHigh"]).high, -WIDTH / 2, "left side");
    near(archetypeExtent(court, "x", ["farRightLow"]).low, WIDTH / 2, "right side");
  });

  test("spans the net across the width at its centre height over the middle", (): void => {
    const court = createPadelCourtArchetype({}, 1);
    near(archetypeExtent(court, "x", ["net"]).size, WIDTH, "net width");
    near(archetypeExtent(court, "y", ["net"]).high, NET, "net height");
    near(archetypeExtent(court, "z", ["net"]).low + archetypeExtent(court, "z", ["net"]).high, 0, "net centred");
    near(court.affordance("net").frame.translation.y, NET, "net socket");
  });

  test("stands each side wall 3 m high for the first 2 m from the back wall, then 2 m high for the next 2 m", (): void => {
    const court = createPadelCourtArchetype({}, 1);
    for (const [end, sign] of [
      ["near", -1],
      ["far", 1],
    ] satisfies ["near" | "far", number][])
      for (const side of ["Left", "Right"]) {
        const high = archetypeExtent(court, "z", [`${end}${side}High`]);
        const low = archetypeExtent(court, "z", [`${end}${side}Low`]);
        near(archetypeExtent(court, "y", [`${end}${side}High`]).high, WALL, `${end}${side} high`);
        near(archetypeExtent(court, "y", [`${end}${side}Low`]).high, STEP, `${end}${side} low`);
        near(sign > 0 ? LENGTH / 2 - high.low : high.high + LENGTH / 2, 2, `${end}${side} high run`);
        near(sign > 0 ? high.low - low.low : low.high - high.high, 2, `${end}${side} low run`);
      }
    for (const end of ["near", "far"]) near(archetypeExtent(court, "y", [`${end}BackWall`]).high, WALL, `${end} back wall`);
  });

  test("marks both ends on the floor and builds the same court for every seed", (): void => {
    assert.deepEqual(createPadelCourtArchetype({}, 1).affordance("end").frame.translation, { x: 0, y: 0, z: -LENGTH / 2 });
    assert.deepEqual(createPadelCourtArchetype({}, 1).affordance("far").frame.translation, { x: 0, y: 0, z: LENGTH / 2 });
    assert.equal(JSON.stringify(createPadelCourtArchetype({}, 1).shapes()), JSON.stringify(createPadelCourtArchetype({}, 8).shapes()));
  });
});
