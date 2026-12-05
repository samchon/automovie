import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_TRUNK_SHAPES_CROTCH_WIDTH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH_WIDTH";
import { humanTrunkGroinWidth } from "./humanTrunkGroinWidth";

test("Groin width is the crotch share of the buttock without a thigh tape", () => {
  const girth = (): number => {
    throw new Error("unread");
  };
  assert.equal(
    humanTrunkGroinWidth({ buttock: 180, girth }),
    HUMAN_TRUNK_SHAPES_CROTCH_WIDTH * 180,
  );
  assert.equal(
    humanTrunkGroinWidth({ buttock: 180, thigh: 600, girth }),
    HUMAN_TRUNK_SHAPES_CROTCH_WIDTH * 180,
  );
});

test("Groin width closes the ring's girth on twice the thigh share", () => {
  // A ring whose girth is a circle on its half width: 2 pi w.
  const girth = (w: number): number => 2 * Math.PI * w;
  const thigh: number = 560;
  const ratio: number = 0.4;
  const w: number = humanTrunkGroinWidth({
    buttock: 2 * ratio * thigh / (2 * Math.PI) / HUMAN_TRUNK_SHAPES_CROTCH_WIDTH,
    thigh,
    ratio,
    girth,
  });
  assert.ok(Math.abs(girth(w) - 2 * ratio * thigh) < 1e-4);
});
