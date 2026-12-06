import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeFracture } from "../../core/AutoMovieArchetypeFracture";
import { admitBuilderFractures } from "./admitBuilderFractures";

const parts: readonly IAutoMovieModelPart[] = ["panel", "fitting"].map(
  (id): IAutoMovieModelPart => ({
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "sphere", radius: 1 } },
    material: null,
    attachedBone: null,
    transform: null,
  }),
);
const contacts: readonly IAutoMovieAffordance[] = [
  {
    id: "handle",
    kind: "handle",
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  },
];
const panel: AutoMovieArchetypeFracture.ISet = {
  id: "front",
  parts: ["panel"],
  affordances: ["handle"],
};
const fitting: AutoMovieArchetypeFracture.ISet = {
  id: "connector",
  parts: ["fitting"],
};

test("admits distinct owners repeatedly without editing their declarations", (): void => {
  const existing = [panel];
  const incoming = [fitting];
  const before = structuredClone({ existing, incoming, parts, contacts });

  admitBuilderFractures(incoming, existing, parts, contacts);
  admitBuilderFractures(existing, incoming, parts, contacts);
  assert.deepEqual({ existing, incoming, parts, contacts }, before);
});

const refusals: readonly {
  description: string;
  incoming: readonly AutoMovieArchetypeFracture.ISet[];
  existing?: readonly AutoMovieArchetypeFracture.ISet[];
  message: RegExp;
}[] = [
  {
    description: "a part absent from the builder",
    incoming: [{ id: "connector", parts: ["missing"] }],
    message: /names the unrecorded part missing/,
  },
  {
    description: "one part owned by two new sets",
    incoming: [panel, { id: "connector", parts: ["panel", "fitting"] }],
    message: /names panel, which a set already carries/,
  },
  {
    description: "one part repeated in a single set",
    incoming: [{ id: "front", parts: ["panel", "panel"] }],
    message: /names panel, which a set already carries/,
  },
  {
    description: "a duplicate fragment id for distinct parts",
    incoming: [panel, { id: "front", parts: ["fitting"] }],
    message: /fracture set front is declared twice/,
  },
  {
    description: "a fragment without a part",
    incoming: [{ id: "connector", parts: [] }],
    message: /fracture set connector carries no part/,
  },
  {
    description: "an absent affordance",
    incoming: [{ ...panel, affordances: ["missing"] }],
    message: /carries the undeclared affordance missing/,
  },
  {
    description: "an affordance requested by two fragments",
    incoming: [panel, { ...fitting, affordances: ["handle"] }],
    message: /carries handle, which a set already carries/,
  },
  {
    description: "an affordance already committed to an earlier set",
    incoming: [{ ...fitting, affordances: ["handle"] }],
    existing: [panel],
    message: /carries handle, which a set already carries/,
  },
];
for (const refusal of refusals) {
  test("refuses " + refusal.description, (): void => {
    assert.throws(
      () => admitBuilderFractures(refusal.incoming, refusal.existing ?? [], parts, contacts),
      refusal.message,
    );
  });
}
