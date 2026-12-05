import type { IAutoMovieHumanTrunkProfileBack } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkProfileBackApexes } from "./humanTrunkProfileBackApexes";

test("Back apexes are the lordosis' forward and the kyphosis' backward extremes", () => {
  // A wave whose crest is at 1040 mm and trough at 1300 mm.
  const profile: IAutoMovieHumanTrunkProfileBack.IProfile = {
    at: (y: number): number => -100 + 20 * Math.cos((Math.PI * (y - 1040)) / 260),
    marks: [],
  };
  assert.deepEqual(humanTrunkProfileBackApexes(profile, [960, 1160], [1200, 1400]), [1040, 1300]);
});

test("Back apexes stay on the 2 mm grid from each span's start", () => {
  const profile: IAutoMovieHumanTrunkProfileBack.IProfile = {
    at: (y: number): number => -((y - 1001) ** 2),
    marks: [],
  };
  const [lumbar] = humanTrunkProfileBackApexes(profile, [990, 1010], [1100, 1110]);
  assert.ok(lumbar === 1000 || lumbar === 1002);
});

test("Back apexes of a monotone back are the spans' ends", () => {
  const profile: IAutoMovieHumanTrunkProfileBack.IProfile = {
    at: (y: number): number => y / 10,
    marks: [],
  };
  assert.deepEqual(humanTrunkProfileBackApexes(profile, [900, 1000], [1200, 1300]), [1000, 1200]);
});
