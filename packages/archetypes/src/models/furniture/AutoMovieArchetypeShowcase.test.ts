import { AutoMovieGeometryMath } from "@automovie/geometry";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeShowcase } from "./AutoMovieArchetypeShowcase";

for (const [model, length, height, depth, shelfDepth, shelves] of [
  ["PW/SC482", 48 * 0.0254, 0.9652, 0.508, 0.35, 2],
  ["PW/SC702", 70 * 0.0254, 1.12, 0.6, 0.48, 4],
] as const)
  test(`the ${model} showcase leaves every glass shelf behind the front and ahead of both moving panes`, () => {
    const half = length / 2 - 0.025;
    const travel = 0.5 * length - 0.05;
    const params = { model, height, depth, shelfDepth, shelves };
    const part = AutoMovieArchetypeShowcase.part(params);
    const shelfSites = Array.from({ length: shelves }, (_, i) => `shelf${i + 1}`);
    assertPartDetail(part, {
      ports: ["top", "leftPull", "rightPull", ...shelfSites],
      state: { leftDoor: travel },
      label: `showcase-${model}-left`,
    });
    assertPartDetail(part, {
      ports: ["top", "leftPull", "rightPull", ...shelfSites],
      state: { rightDoor: travel },
      label: `showcase-${model}-right`,
    });
    const front = depth / 2;
    const inside = front - 0.006;
    readPart(part, (showcase) => {
      showcase.spans([-length / 2, 0, -front], [length / 2, height, front]);
      for (let i = 1; i <= shelves; ++i) {
        const y = 0.1 + (i * (height - 0.106)) / (shelves + 1);
        const surface = showcase.port(`shelf${i}`).at;
        assertNear(surface[1], y + 0.003, "display height");
        assertNear(surface[2], inside - shelfDepth / 2, "usable depth centre");
      }
      for (const [pull, joint, sign] of [
        ["leftPull", "leftDoor", 1],
        ["rightPull", "rightDoor", -1],
      ] as const) {
        showcase.refuses({ [joint]: AutoMovieGeometryMath.adjacentFloat64(travel, true) });
        assertNear(showcase.port(pull).at[0], sign * (half - 0.04), "finger slot");
        assertNear(
          showcase.port(pull, { [joint]: travel }).at[0],
          sign * (half - 0.04 - travel),
          "open slot",
        );
      }
    });
  });
