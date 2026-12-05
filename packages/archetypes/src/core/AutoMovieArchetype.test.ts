import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../test/src/support/unit";
import {
  type AutoMovieArchetype,
  AutoMovieArchetypeBuilder as Builder,
  AutoMovieArchetypeDrawSession as Draw,
  AutoMovieArchetypeFrame as Frame,
} from "../index";

const AT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("Archetype model", (): void => {
  test("reads a material site on its displayed part at every travel", (): void => {
    const model = hinged();
    const narrow = model.prepareArticulateSite();
    assert.ok(narrow);
    // Revisiting 10 degrees after other travels shows no stale pose.
    for (const pivot of [90, 10, 0, 60, 10]) {
      const moved = model.articulate({ pivot });
      const owner: IAutoMovieTransform = moved.parts.find(
        (part): boolean => part.id === "carrier",
      )!.transform!;
      near(narrow("tread", { pivot })!.frame.translation, owner.translation);
      for (const v of [0, 1])
        near(
          moved.site("tread", 0.5, v).translation,
          Frame.point(owner, { x: 0, y: 0, z: (v - 0.5) * 0.05 }),
        );
    }
  });

  test("carries a material site with its independently reposed part", (): void => {
    const model = hinged();
    const shifted: IAutoMovieTransform = Frame.upright({ x: 2, y: 1, z: -3 });
    const reposed = model.reposed(
      model.parts.map((part) =>
        part.id === "carrier" ? { ...part, transform: shifted } : part,
      ),
    );
    near(
      reposed.site("tread", 0.5, 1).translation,
      Frame.point(shifted, { x: 0, y: 0, z: 0.025 }),
    );
  });
});

/*
 * A hinged carrier with a stirrup tread on it and an identical part beside it,
 * so a site that read the wrong part would stay put.
 */
function hinged(): AutoMovieArchetype<"pivot" | "tread", never> {
  const builder = new Builder<"pivot" | "tread", never>({
    material: "steel",
    name: "stirrup fixture",
    draw: new Draw<never>("stirrup fixture", {}, undefined, {}),
  });
  const size: IAutoMovieVector3 = { x: 0.2, y: 0.01, z: 0.05 };
  builder.box("carrier", size, AT);
  builder.box("decoy", size, AT);
  builder.affordance({
    id: "pivot",
    kind: "hinge",
    frame: Frame.upright({ x: 0, y: 0, z: 0 }),
    extent: null,
    travel: 90,
    parts: ["carrier"],
  });
  builder.affordance({
    id: "tread",
    kind: "stirrup",
    materialPart: "carrier",
    frame: Frame.upright(AT),
    extent: null,
    width: 0.2,
    depth: 0.05,
  });
  return builder.build(1);
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
