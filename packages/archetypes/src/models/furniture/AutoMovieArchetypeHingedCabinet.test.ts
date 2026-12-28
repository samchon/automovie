import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";

for (const [model, width, height, swing] of [
  ["CLIP top 95", 0.94, 1.8, 95],
  ["CLIP top 110", 1.2, 2, 110],
] as const)
  test(`high detail meets both wardrobe leaves at the centre on ${model} hinges`, () => {
    const part = AutoMovieArchetypeHingedCabinet.part({
      kind: "wardrobe",
      mass: 70,
      model,
      width,
      height,
      leaf: 0.02,
      depth: 0.6,
    });
    assertPartDetail(part, {
      ports: ["leftPull", "rightPull"],
      state: { leftDoor: swing },
      label: `wardrobe-${model}-left`,
    });
    assertPartDetail(part, {
      ports: ["leftPull", "rightPull"],
      state: { rightDoor: swing, leftDoor: 45 },
      label: `wardrobe-${model}-both`,
    });
    readPart(part, (wardrobe) => {
      for (const [id, sign] of [
        ["leftPull", 1],
        ["rightPull", -1],
      ] as const) {
        const rest = wardrobe.port(id).at;
        assertNear(rest[0], sign * 0.04, id);
        assertNear(rest[1], 1.0425, id);
        assertNear(
          wardrobe.port(id, { leftDoor: 90, rightDoor: 90 }).at[2],
          0.3 + width / 2 - 0.04,
          id,
        );
      }
    });
  });

for (const [model, width, depth] of [
  ["12x15", 0.3048, 0.381],
  ["18x21", 0.4572, 0.5334],
] as const)
  test(`the ${model} locker draws the hat shelf inside the closed louvred door`, () => {
    const part = AutoMovieArchetypeHingedCabinet.part({
      kind: "locker",
      mass: 35,
      model,
      legs: 0.15,
      shelfHeight: 1.25,
    });
    assertPartDetail(part, {
      ports: ["doorPull", "shelf1"],
      state: { door: 60 },
      label: `locker-${model}-60`,
    });
    assertPartDetail(part, {
      ports: ["doorPull", "shelf1"],
      state: { door: 120 },
      label: `locker-${model}-120`,
    });
    readPart(part, (locker) => {
      assertNear(locker.port("shelf1").at[1], 1.4, model);
      assertNear(locker.port("doorPull").at[0], width / 2 - 0.04, `${model} pull x`);
      assertNear(locker.port("doorPull").at[2], depth / 2 + 0.036, `${model} pull z`);
    });
  });
