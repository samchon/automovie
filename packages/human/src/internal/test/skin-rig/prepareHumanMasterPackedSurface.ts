import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import type { IHumanTestPerson } from "../people/IHumanTestPerson";
import { HUMAN_TEST_MASTER_GENERATOR } from "./HUMAN_TEST_MASTER_GENERATOR";
import { humanTestSharedStore } from "./humanTestSharedStore";

/** The packed neutral surface registered for one person, shared when a suite holds a store lease. */
export function prepareHumanMasterPackedSurface(
  person: Pick<IHumanTestPerson, "params">,
): IRegisteredHumanConstruction.IPacked {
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
      { type: "skinPreparation" },
    );
    if (!result.success) assert.fail(result.errors.map(({ reason }) => reason).join("\n"));
    return result.value as unknown as IRegisteredHumanConstruction.IPacked;
  } finally {
    compiler.close();
  }
}
