import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";

import { restoreHumanSkin } from "../../skin-rig/restoreHumanSkin";
import type { IHumanTestPerson } from "../people/IHumanTestPerson";
import { HUMAN_TEST_MASTER_GENERATOR } from "./HUMAN_TEST_MASTER_GENERATOR";
import { humanTestSharedStore } from "./humanTestSharedStore";

/** The finished skin that the package delivers for one person, shared when a suite holds a store lease. */
export function prepareHumanMasterSkin(
  person: Pick<IHumanTestPerson, "params">,
): IAutoMovieHumanPreparedSkin {
  const shared = humanTestSharedStore.current();
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    ...(shared && { shared }),
    generators: [HUMAN_TEST_MASTER_GENERATOR],
  });
  try {
    const result = compiler.model.product(
      {
        type: "humanTestMaster",
        id: "master",
        params: person.params,
      } as never,
      { type: "skin" },
    );
    if (!result.success) assert.fail(result.errors.map(({ reason }) => reason).join("\n"));
    return restoreHumanSkin(
      result.value as unknown as Omit<
        IAutoMovieHumanPreparedSkin,
        "coordinate" | "locate" | "instantiate"
      >,
    );
  } finally {
    compiler.close();
  }
}
