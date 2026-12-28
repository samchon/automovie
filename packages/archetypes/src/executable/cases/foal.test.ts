import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeFoal } from "../../models/animals/equid/AutoMovieArchetypeFoal";

// Semina Ciências Agrárias 47(1), 2026, Table 6. Male means at birth
// and months one through three. A month stands as thirty days.
const AGES = [
  [0, 0.9235, 0.7504, 34.31],
  [30, 1.0642, 1.0121, 85.83],
  [60, 1.1006, 1.0754, 103.27],
  [90, 1.1433, 1.1475, 120],
] as const;

test("grows monotonically across the measured foal ages and matches newborn reference by default", () => {
  const parts = Object.fromEntries([
    ["default", AutoMovieArchetypeFoal.part()],
    ...AGES.map(([age, withersHeight, girth, massKg]) => [
      `day${age}`,
      AutoMovieArchetypeFoal.part({ withersHeight, girth, massKg }),
    ]),
  ]);
  const fixture = openPartFixture(parts);
  try {
    let previous = 0;
    for (const [age, _withersHeight, _girth, mass] of AGES) {
      const key = `day${age}`;
      const extent = fixture.extent(key);
      assertNear(extent.min.y, 0, `${key} floor`, );
      const height = extent.max.y - extent.min.y;
      assert.ok(height > previous, `${key} taller than previous`);
      previous = height;
      assertNear(fixture.weigh(key).mass, mass, `${key} mass`);
    }
    const birth = fixture.extent("day0");
    const stock = fixture.extent("default");
    assertNear(stock.max.y - stock.min.y, birth.max.y - birth.min.y, "default matches newborn height");
    assertNear(fixture.weigh("default").mass, 34.31, "default matches newborn mass");
  } finally {
    fixture.close();
  }
});
