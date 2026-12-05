import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGymnasticsWheel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { readGymnasticsWheelContacts } from "./readGymnasticsWheelContacts";

test("joins a foot through adjacent spokes and keeps a later plant separate", () => {
  const root: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const support: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" };
  const wheel: IAutoMovieMotionHumanGymnasticsWheel.IWheel = {
    rows: [
      { angle: 0, root, bears: 0 },
      { angle: 30, root, bears: 1 },
      { angle: 60, root, bears: 2 },
      { angle: 90, root, bears: 2 },
      { angle: 120, root, bears: 0 },
    ],
    root: () => root,
  };
  const spokes: readonly IAutoMovieMotionHumanGymnasticsWheel.ISpoke[] = [
    { height: 0, bones: ["leftFoot"], support },
    { height: 0, bones: ["leftFoot", "rightFoot"], support },
    { height: 0, bones: ["rightFoot"], support },
  ];
  const reads: number[] = [];
  const contacts: IAutoMovieMotionHumanContactWindow[] =
    readGymnasticsWheelContacts(wheel, spokes, (angle: number): number => {
      reads.push(angle);
      return angle / 120;
    });
  assert.deepEqual(
    contacts.map(({ part, kind, start, end }) => [part, kind, start, end]),
    [
      ["leftFoot", "plant", 0, 0.25],
      ["rightFoot", "plant", 0.25, 0.75],
      ["leftFoot", "plant", 1, 1],
    ],
  );
  assert.deepEqual(reads, [0, 30, 90, 120]);
});
