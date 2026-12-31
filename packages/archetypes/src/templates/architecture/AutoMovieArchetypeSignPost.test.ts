import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeSignPost } from "./AutoMovieArchetypeSignPost";

test("declares a sign post with face and post sites", () => {
  readPart(AutoMovieArchetypeSignPost.part({ mass: 12, head: 0.762, height: 2.13 }), (post) => {
    assert.ok(Math.abs(post.weigh().mass - 12) <= 1e-6);
    assert.deepEqual(post.sites(), ["face", "post"]);
  });
});

test("supports published models and custom blank outlines", () => {
  readPart(
    AutoMovieArchetypeSignPost.part({
      model: "STOP 36 in",
      outline: [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: 0, y: 0.5 }],
      colors: { post: "#333333", sign: "#ffcc00" },
    }),
    (post) => {
      assert.deepEqual(post.sites(), ["face", "post"]);
    },
  );
});

test("refuses nonpositive mass", () => {
  refusePart(AutoMovieArchetypeSignPost.part({ mass: 0 }), /positive|mass/i);
});

test("keeps physical dimensions, sites and ports in high detail", () => {
  assertPartDetail(AutoMovieArchetypeSignPost.part(), {
    ports: ["face", "post"],
    label: "sign-post",
  });
});
