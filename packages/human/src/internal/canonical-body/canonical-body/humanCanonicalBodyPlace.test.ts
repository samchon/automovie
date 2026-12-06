import type { IAutoMovieHumanCanonicalBody, IAutoMoviePose } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../test/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanCanonicalBodyPlace } from "./humanCanonicalBodyPlace";
import { humanCanonicalBodyPlacer } from "./humanCanonicalBodyPlacer";
import { humanCanonicalBodyPrepare } from "./humanCanonicalBodyPrepare";

describe("humanCanonicalBodyPlace", () => {
  test("places one pose as the body's placer does", () => {
    const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass });
    const pose: IAutoMoviePose = {
      skeleton: body.skeleton.name,
      root: null,
      joints: [{ bone: "head", flexion: 20, abduction: null, twist: 15 }],
    };
    assert.deepEqual(humanCanonicalBodyPlace(body, pose), humanCanonicalBodyPlacer(body)(pose));
  });
});
