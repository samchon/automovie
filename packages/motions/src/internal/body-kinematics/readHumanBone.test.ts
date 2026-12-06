import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieBone } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanBone } from "./readHumanBone";

test("reads the record at the bone's engine index and nothing for an absent bone", () => {
  const neck = { name: "neck" } as unknown as IAutoMovieBone;
  const bones: (IAutoMovieBone | undefined)[] = [];
  bones[AutoMovieEngineBoneIndex.neck] = neck;
  assert.equal(readHumanBone({ bones }, "neck"), neck);
  assert.equal(readHumanBone({ bones }, "head"), undefined);
});
