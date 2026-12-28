import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeSquid as Squid } from "./AutoMovieArchetypeSquid";

test("Squid selects a detailed mantle without changing physical parts", () => {
  const squid = Squid.part({ mantleDiameter: 0.07, finBeat: 45 });
  assertPartDualDetail({ squid });
  assertPartDetail(squid, {
    ports: ["base"],
    state: { leftFin: -45, contraction: 1, rightFin: 45 },
    label: "Squid",
  });
});
