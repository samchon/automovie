import {
  AutoMovieCompiler,
  type IAutoMovieCompilerGenerator,
} from "@automovie/compiler";
import type {
  IAutoMovieCompilerSharedStore,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IHumanTestPerson } from "../people/IHumanTestPerson";
import { HUMAN_TEST_MASTER_GENERATOR } from "./HUMAN_TEST_MASTER_GENERATOR";
import { humanTestSharedStore } from "./humanTestSharedStore";
import { restoreHumanMasterSkin } from "./restoreHumanMasterSkin";

/** The finished skin that the package delivers for one person, shared when a suite holds a store lease. */
export function prepareHumanMasterSkin(
  person: Pick<IHumanTestPerson, "params">,
  options?: {
    readonly shared?: IAutoMovieCompilerSharedStore;
    readonly generator?: IAutoMovieCompilerGenerator;
    readonly observe?: AutoMovieCompiler.IProps["observe"];
  },
): IAutoMovieHumanPreparedSkin {
  const shared: IAutoMovieCompilerSharedStore | undefined =
    options?.shared ?? humanTestSharedStore.current();
  const generator: IAutoMovieCompilerGenerator =
    options?.generator ?? HUMAN_TEST_MASTER_GENERATOR;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    ...(shared && { shared }),
    ...(options?.observe && { observe: options.observe }),
    generators: [generator],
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
    const data = result.value as unknown as Omit<
      IAutoMovieHumanPreparedSkin,
      "coordinate" | "locate" | "instantiate"
    >;
    return restoreHumanMasterSkin(data, generator);
  } finally {
    compiler.close();
  }
}
