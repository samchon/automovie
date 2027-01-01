import type { IAutoMovieCompilerRequest } from "@automovie/interface";

import type { IDeclarationRows } from "../records/inputs/IDeclarationRows";
import { readEnvironmentRig } from "../rig-reading/readEnvironmentRig";
import { OPTION } from "./OPTION";
import type { RegisteredKinds } from "./RegisteredKinds";

/** Each occurrence owns its inline layout, even when many children reuse the same plan. */
const SPACE: IDeclarationRows = {
  rows: {
    children: {
      type: "space",
      nameField: "name",
      rows: {
        get space(): IDeclarationRows { return SPACE; },
        repeat: {
          rows: {
            byKey: {
              keyed: {
                type: "space-member",
                fields: { rows: { get space(): IDeclarationRows { return SPACE; } } },
              },
            },
          },
        },
      },
    },
  },
};

interface IEnvironmentBinding {
  rig: (
    request: IAutoMovieCompilerRequest,
    key: Parameters<typeof readEnvironmentRig>[1],
  ) => ReturnType<typeof readEnvironmentRig>;
}

export const ENVIRONMENT_KINDS = {
  environment: {
    durability: 1,
    rows: {
      space: SPACE,
      entries: { type: ["place", "connect"], choice: OPTION },
      controlLimits: null,
      sights: null,
      openings: null,
      links: null,
      lightSets: { type: "light-set" },
    },
    bind: (open): IEnvironmentBinding => ({
      rig: (request, key) => readEnvironmentRig(request, key, open),
    }),
  },
} satisfies Partial<RegisteredKinds>;
