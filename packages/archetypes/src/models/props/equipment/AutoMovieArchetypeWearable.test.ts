import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { WEARABLE_INPUTS } from "../../../executable/cases/internal/WEARABLE_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeWatch } from "../instrument/AutoMovieArchetypeWatch";
import { AutoMovieArchetypeCyclingHelmet } from "./AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeHat } from "./AutoMovieArchetypeHat";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";
import { AutoMovieArchetypeWearable } from "./AutoMovieArchetypeWearable";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeWearable.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  watch: (seed) => AutoMovieArchetypeWatch.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeWearable.test.ts", line: 23, column: 20 },  ...WEARABLE_INPUTS.watch }, seed),
  hat: (seed) => AutoMovieArchetypeHat.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeWearable.test.ts", line: 24, column: 18 },  ...WEARABLE_INPUTS.hat }, seed),
  spectacles: (seed) => AutoMovieArchetypeSpectacles.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeWearable.test.ts", line: 25, column: 25 },  ...WEARABLE_INPUTS.spectacles }, seed),
  helmet: (seed) => AutoMovieArchetypeCyclingHelmet.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeWearable.test.ts", line: 26, column: 21 },  ...WEARABLE_INPUTS.helmet }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeWearable.KINDS,
      (kind, seed) => AutoMovieArchetypeWearable.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeWearable.test.ts", line: 33, column: 23 },  ...WEARABLE_INPUTS[kind] }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeWearable.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeWearable.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeWearable.test.ts", line: 43, column: 7 },  ...WEARABLE_INPUTS[kind], ...dimensions },
        1,
      ),
    ),
    [],
  );
});

test("uses the dial length along the strap and the crown interior for seating", () => {
  const watch = prepareStationery(AutoMovieArchetypeWatch.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeWearable.test.ts", line: 52, column: 35 },  ...WEARABLE_INPUTS.watch }, 1));
  const face = stationerySite(watch.model, "face");
  assert.equal(face.width, 0.0352);
  assert.equal(face.depth, 0.0382);
  assert.ok(Math.abs(archetypeExtent(watch.reader, "z", ["case"]).size - 0.0382) < 1e-12);
  const hat = prepareStationery(AutoMovieArchetypeHat.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeWearable.test.ts", line: 57, column: 33 },  ...WEARABLE_INPUTS.hat }, 1));
  const seat = stationerySite(hat.model, "wear").frame.translation;
  assert.ok(Math.abs(seat.y - 0.107) < 1e-12);
  assert.ok(Math.abs(archetypeExtent(hat.reader, "y", ["top"]).low - seat.y) < 1e-12);
});
