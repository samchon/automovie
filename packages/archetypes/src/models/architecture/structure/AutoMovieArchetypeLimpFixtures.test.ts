import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";

describe("fixtures that hang or give", (): void => {
  test("a sandbag sags by its control only where its author states how far", (): void => {
    const bag = { length: 0.55, height: 0.14, width: 0.33, edge: 0.04, mass: 22 };
    readPart(AutoMovieArchetypeSandbag.part(bag), (rigid) => {
      rigid.refuses({ sandbagSag: 0.05 });
    });
    readPart(AutoMovieArchetypeSandbag.part({ ...bag, sag: 0.1 }), (limp) => {
      assert.ok(Math.abs(limp.port("top").at[1] - 0.14) < 1e-6, "straight at rest");
      limp.port("top", { sandbagSag: 0.05 });
    });
  });

  test("a rope between stanchions anchors at both posts with its stated sag", (): void => {
    const set = {
      length: 1.8,
      height: 1,
      post: 0.07,
      base: 0.37,
      ropeDiameter: 0.04,
      plate: 0.03,
      mass: 20,
      sag: 0.25,
    };
    readPart(AutoMovieArchetypeRopeStanchions.part(set), (stanchions) => {
      for (const [id, x] of [
        ["leftEnd", 0.9 - 0.035],
        ["rightEnd", 0.035 - 0.9],
      ] as const) {
        const end = stanchions.port(id).at;
        assert.ok(Math.abs(end[0] - x) < 1e-3 && Math.abs(end[1] - 0.98) < 1e-6, id);
      }
    });
  });

  test("a strap's loop hangs straight at rest below its overhead rail", (): void => {
    readPart(
      AutoMovieArchetypeHandhold.part({
        kind: "strap",
        sizes: "specimen",
        height: 1.9,
        diameter: 0.035,
        length: 0.5,
        mass: 0.12,
        run: 0.4,
        tape: 0.025,
      }),
      (strap) => {
        assert.ok(Math.abs(strap.port("strap").at[1] - 1.4) < 1e-6, "straight at rest");
      },
    );
  });
});
