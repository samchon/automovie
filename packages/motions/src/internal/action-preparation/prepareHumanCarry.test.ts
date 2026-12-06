import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "./prepareHumanPart";
import { prepareHumanCarry } from "../human-contact-windows/prepareHumanCarry";

test("an earlier riding hold blocks only its own hand through the fade", () => {
  const holds: IAutoMovieMotionHumanSegment.IHeld[] = [
    { prop: "cloth", side: "left", fingers: {}, start: 0, end: 5 },
    {
      prop: "basket",
      side: "left",
      fingers: {},
      start: 1,
      end: 2,
      riding: true,
    },
    { prop: "cup", side: "right", fingers: {}, start: 0, end: 5 },
    { prop: "box", side: "left", fingers: {}, start: 0, end: 5 },
    { prop: "plate", side: "right", fingers: {}, start: 0, end: 5 },
  ];
  const read = prepareHumanCarry(holds, {
    entry: 1,
    entryTime: 0.5,
    end: 4.5,
    motion: { ...prepareHumanPart({}), end: 4, interrupts: {} },
  });
  assert.deepEqual(
    [2.199, 2.2, 0.9, 1, 2.2].map((time) =>
      read(time).map(({ prop }) => prop),
    ),
    [
      ["cloth", "basket", "cup", "plate"],
      ["cloth", "cup", "box", "plate"],
      ["cloth", "cup", "box", "plate"],
      ["cloth", "basket", "cup", "plate"],
      ["cloth", "cup", "box", "plate"],
    ],
  );
});
