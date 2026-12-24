import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { DeclarationKinds } from "../records/inputs/DeclarationKinds";
import type { IDeclarationKind } from "../records/inputs/IDeclarationKind";

const KINDS: Readonly<Record<IAutoMovieDeclaration["type"], IDeclarationKind>> = {
  model: { rows: { parts: { type: "part", choice: "when" } } },
  "supplied-model": { space: "model", rows: { parts: { type: "part" } } },
  human: {},
  skin: {},
  garment: {},
  dressing: { rows: { layers: { type: "layer" } } },
  environment: { rows: { entries: {} } },
  program: { rows: { commands: {} } },
  performance: {
    rows: {
      performers: { type: "performer", ids: "subjects" },
      props: { type: "prop", ids: "subjects" },
      actions: { type: "action" },
      layers: { type: "layer" },
    },
  },
  rig: {},
  staging: {},
  scene: {},
  shot: {},
  sequence: { rows: { entries: {}, layers: { type: "layer" } } },
};

/** The kinds of declaration of the compiler. A new kind states here what it is made of. */
export const DECLARATION_KINDS: DeclarationKinds = new Map(
  Object.entries(KINDS),
);
