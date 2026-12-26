import {
  AutoMovieCompiler,
  type IAutoMovieCompilerGenerator,
} from "@automovie/compiler";
import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IRegisteredHumanConstruction } from "../../skin-rig/IRegisteredHumanConstruction";
import type { IHumanTestPerson } from "../people/IHumanTestPerson";
import { HUMAN_TEST_MASTER_GENERATOR } from "./HUMAN_TEST_MASTER_GENERATOR";
import { humanTestSharedStore } from "./humanTestSharedStore";

/** The packed neutral surface registered for one person, shared when a suite holds a store lease. */
export function prepareHumanMasterPackedSurface(
  person: Pick<IHumanTestPerson, "params">,
  options?: {
    readonly shared?: IAutoMovieCompilerSharedStore;
    readonly generator?: IAutoMovieCompilerGenerator;
    readonly observe?: AutoMovieCompiler.IProps["observe"];
  },
): IRegisteredHumanConstruction.IPacked {
  const shared: IAutoMovieCompilerSharedStore | undefined =
    options?.shared ?? humanTestSharedStore.current();
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    ...(shared && { shared }),
    ...(options?.observe && { observe: options.observe }),
    generators: [options?.generator ?? HUMAN_TEST_MASTER_GENERATOR],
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
    return structuredClone(
      result.value as unknown as IRegisteredHumanConstruction.IPacked,
    );
  } finally {
    compiler.close();
  }
}
