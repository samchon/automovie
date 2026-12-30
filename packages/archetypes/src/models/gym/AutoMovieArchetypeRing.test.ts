import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeRing } from "./AutoMovieArchetypeRing";

const gym = GYM_INPUTS.ring;
/** An author's own low training ring of three thin ropes, the highest named first. */
const training = {
  size: 4.2,
  platform: 0.3,
  apron: 0.45,
  postInset: 0.45,
  rope: 0.03,
  postDiameter: 0.14,
  massKg: 640,
  levels: [0.95, 0.35, 0.65],
} as const satisfies AutoMovieArchetypeRing.IPartParams;

describe("AutoMovieArchetypeRing", (): void => {
  test("stands at regulation and authored sizes with ropes, posts and optional rope give", (): void => {
    const parts = {
      guide: AutoMovieArchetypeRing.part({
        postDiameter: gym.postDiameter,
        massKg: gym.mass,
      }),
      tall: AutoMovieArchetypeRing.part({
        postDiameter: gym.postDiameter,
        massKg: gym.mass,
        topRope: 1.56,
      }),
      training: AutoMovieArchetypeRing.part(training),
      yielding: AutoMovieArchetypeRing.part({
        postDiameter: gym.postDiameter,
        massKg: gym.mass,
        give: 0.12,
      }),
    };
    const fixture = openPartFixture(parts);
    try {
      const guideExtent = fixture.extent("guide");
      assertNear(guideExtent.min.y, 0, "guide floor");
      assertNear(guideExtent.max.x - guideExtent.min.x, 7.8, "guide deck width");
      assertNear(guideExtent.max.z - guideExtent.min.z, 7.8, "guide deck depth");
      assertNear(fixture.port("guide", "canvas").at[1], 1, "guide canvas");
      assertNear(fixture.port("guide", "northRope").at[1], 2.3, "guide top rope");
      assertNear(fixture.port("guide", "northRope").at[2], 3.05, "guide north rope line");
      assertNear(fixture.port("guide", "westRope").at[0], -3.05, "guide west rope line");
      assertNear(fixture.port("guide", "corner1").at[0], 3.55, "guide corner1 x");
      assertNear(fixture.port("guide", "corner1").at[2], 3.55, "guide corner1 z");
      assertNear(fixture.port("guide", "corner3").at[0], -3.55, "guide corner3 x");
      assertNear(fixture.port("guide", "corner3").at[2], -3.55, "guide corner3 z");
      assertNear(fixture.weigh("guide").mass, gym.mass, "guide mass");

      assertNear(fixture.port("tall", "northRope").at[1], 1 + 1.56, "stated top rope");

      const ownExtent = fixture.extent("training");
      assertNear(ownExtent.max.x - ownExtent.min.x, 4.2 + 2 * 0.45, "training deck with aprons");
      assertNear(fixture.port("training", "canvas").at[1], 0.3, "training canvas");
      for (const side of ["northRope", "southRope", "eastRope", "westRope"] as const) {
        assertNear(fixture.port("training", side).at[1], 0.3 + 0.95, `${side} is the highest`);
      }
      assertNear(fixture.port("training", "corner1").at[0], 2.1, "training post at rope corner");
      assertNear(fixture.weigh("training").mass, 640, "training mass");

      const rest = fixture.port("yielding", "northRope").at[2];
      const bowed = fixture.port("yielding", "northRope", { northRope4Sag: 0.12 }).at[2];
      assertNear(bowed - rest, 0.12, "yielding rope bows outward");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ guide: parts.guide, training: parts.training });
  });
});

test("the highest of three unordered ropes carries the public contact through its full give", () => {
  const levels = [0.4, 1.1, 0.7];
  const give = 0.12;
  for (const topRope of [undefined, 1.32]) {
    const model = prepareArchetype(AutoMovieArchetypeRing.create({ ...gym, levels, give, topRope }));
    const fixture = openPartFixture({
      ring: AutoMovieArchetypeRing.part({ levels, give, topRope }),
    });
    try {
      const north = model.site("northRope");
      assertNear(north.y, 1 + (topRope ?? 1.1), "top level above the canvas");
      for (const sag of [0, 0.06, give, 0]) {
        const shifted = model.site("northRope", { northRope2Sag: [sag] });
        const placed = fixture.port("ring", "northRope", { northRope2Sag: sag });
        assertNear(shifted.y, placed.at[1], "grip height on both models");
        assertNear(shifted.z, placed.at[2], "grip depth on both models");
        assertNear(shifted.z - north.z, sag, "outward movement at the top rope");
      }
      assertNear(model.site("northRope", { northRope1Sag: [give] }).z, north.z, "lower rope alone");
    } finally {
      fixture.close();
    }
  }
});
