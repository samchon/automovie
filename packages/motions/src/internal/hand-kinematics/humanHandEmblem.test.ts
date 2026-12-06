import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanHandEmblem } from "./humanHandEmblem";

const FINGERS = ["Index", "Middle", "Ring", "Little"];
const SEGMENTS = ["Proximal", "Intermediate", "Distal"];

function straight(shape: ReturnType<typeof humanHandEmblem>, side: string): number {
  return FINGERS.filter((digit) =>
    SEGMENTS.every((segment) => (shape as Record<string, readonly number[]>)[`${side}${digit}${segment}`]![0] === 0),
  ).length;
}

test("straightens as many fingers as a count shows, from the forefinger on", () => {
  for (const n of [1, 2, 3, 4]) {
    const shape = humanHandEmblem("left", `count${n}` as never);
    assert.equal(straight(shape, "left"), n);
    // The straight fingers are the first n.
    assert.equal((shape as Record<string, readonly number[]>)["leftIndexProximal"]![0], 0);
  }
  // A five also straightens the thumb.
  const five = humanHandEmblem("right", "count5" as never) as Record<string, readonly number[]>;
  assert.equal(straight(five, "right"), 4);
  assert.equal(five["rightThumbProximal"]![0], 0);
});

test("spreads a victory's two fingers apart and crosses a crossed pair", () => {
  const victory = humanHandEmblem("left", "victory" as never) as Record<string, readonly number[]>;
  // Opposite knuckle abductions on the forefinger and the middle finger.
  assert.ok(victory["leftIndexProximal"]![1]! * victory["leftMiddleProximal"]![1]! < 0);
  const crossed = humanHandEmblem("left", "crossed" as never) as Record<string, readonly number[]>;
  assert.ok(Math.sign(crossed["leftIndexProximal"]![1]!) === -Math.sign(victory["leftIndexProximal"]![1]!));
  // A thumbs up keeps every finger folded and the thumb straight.
  const up = humanHandEmblem("left", "thumbUp" as never) as Record<string, readonly number[]>;
  assert.equal(straight(up, "left"), 0);
  assert.equal(up["leftThumbDistal"]![0], 0);
});
