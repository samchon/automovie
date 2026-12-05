import { assert, test } from "../../../../../test/src/support/unit";
import { createSeat } from "./createSeat";

test("emits an upright seat disc at both ends of the Blackler stool and NKBA bar stool bands", (): void => {
  // NKBA's 42 in counter less 12 or 10 in of knee room.
  for (const [kind, height, diameter] of [
    ["stool", 0.43, 0.3],
    ["stool", 0.457, 0.35],
    ["barStool", 1.067 - 12 * 0.0254, 0.3],
    ["barStool", 1.067 - 10 * 0.0254, 0.35],
  ] as const) {
    const seat = createSeat({ kind, seatHeight: height, seatWidth: diameter })
      .shapes()
      .find((shape): boolean => shape.id === "seat");
    assert.ok(seat?.kind === "hull", `${kind} has a seat disc`);
    const { x, y, z, w } = seat.transform.rotation;
    assert.ok(Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(Math.abs(w) - 1)) <= 1e-9, `${kind} is upright`);
    const top: number = seat.transform.position.y + Math.max(...seat.points.map((point): number => point.y));
    const across: number[] = seat.points.map((point): number => point.x);
    assert.ok(Math.abs(top - height) <= 1e-9, `${kind}: top ${top}, ${height} expected`);
    assert.ok(Math.abs(Math.max(...across) - Math.min(...across) - diameter) <= 1e-9, `${kind}: ${diameter} m wide`);
  }
});
