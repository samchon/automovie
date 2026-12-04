import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeOval as Oval } from "../index";

describe("Oval track", (): void => {
  test("fits two half circles and two straights to the lap length", (): void => {
    const track: Oval.IOval = Oval.lapped(400, 36.5);
    const straight: number = 200 - Math.PI * 36.5;
    assert.ok(Math.abs(track.straight - straight) <= 1e-9);
    assert.ok(Math.abs(Oval.length(track) - 400) <= 1e-9);
  });
});
