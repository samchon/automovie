import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { assertRoundLink } from "../../../internal/test/archetypes/assertRoundLink";
import { AutoMovieArchetypeJellyfish as Jellyfish } from "./AutoMovieArchetypeJellyfish";

test("a jellyfish without mouth arms keeps its detailed tentacles as the bell contracts", () => {
  const build = { arms: 0, tentacles: 24, tentacleLinks: 2 };
  const pair = assertDetailSelection(
    (options) => Jellyfish.create({ ...Jellyfish.REFERENCE, build, ...options }, 1),
    "thread7",
    [{ contraction: [1] }],
  );
  assertLinkWidths(pair);
});

for (const seed of [1, 7])
  test(`Jellyfish selects a detailed mouthArm1 at seed ${seed} without changing physical parts`, () => {
    const params: Jellyfish.IParams = { ...Jellyfish.REFERENCE, tentacleLength: seed === 1 ? 0.3 : 0.42 };
    const pair = assertDetailSelection(
      (options) => Jellyfish.create({ ...params, ...options }, seed),
      "mouthArm1",
      [{ contraction: [0.5] }, { contraction: [1] }],
    );
    assertLinkWidths(pair);
  });

/** Short rounded tips must not widen the shaft between them. */
function assertLinkWidths({ base, detailed }: ReturnType<typeof assertDetailSelection>): void {
  for (const [index, part] of detailed.entries())
    if (base[index]!.name !== "bell") assertRoundLink(base[index]!, part);
}
