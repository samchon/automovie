import {
  AutoMovieCompiler,
  type IAutoMovieCompilerGenerator,
} from "@automovie/compiler";
import type {
  IAutoMovieCompilerSharedStore,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { restoreHumanSkin } from "../../skin-rig/restoreHumanSkin";
import type { IHumanTestPerson } from "../people/IHumanTestPerson";
import { HUMAN_TEST_MASTER_GENERATOR } from "./HUMAN_TEST_MASTER_GENERATOR";
import { humanTestSharedStore } from "./humanTestSharedStore";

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
    // The default master generator registers non-opaque, non-frozen compiler
    // queries, so `compiler.model.product` already returns an answer of the caller's own.
    // Custom injected generators may bypass query registration and still need cloning.
    const isolated =
      generator === HUMAN_TEST_MASTER_GENERATOR ? data : structuredClone(data);
    return restoreHumanSkin(isolated);
  } finally {
    compiler.close();
  }
}
