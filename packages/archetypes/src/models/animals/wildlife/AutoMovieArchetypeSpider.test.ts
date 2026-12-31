import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeSpider } from "./AutoMovieArchetypeSpider";

test("Spider selects a detailed abdomen without changing physical parts", () => {
  const spider = AutoMovieArchetypeSpider.part({ length: 0.06, massKg: AutoMovieArchetypeSpider.REFERENCE.mass });
  assertPartDualDetail({ spider });
  assertPartDetail(spider, {
    ports: ["base"],
    state: { abdomenJoint1: 20 },
    label: "Spider(+20)",
  });
  assertPartDetail(spider, {
    ports: ["base"],
    state: { abdomenJoint1: -20 },
    label: "Spider(-20)",
  });
});
