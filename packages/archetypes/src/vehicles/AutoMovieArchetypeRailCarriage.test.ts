import type { IAutoMovieAffordance } from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeRailCarriage as Carriage } from "../index";

test("separates carriage dimensions from the numeric seed", (): void => {
  const defaults: ReturnType<typeof Carriage.create> = Carriage.create();
  const fixed: ReturnType<typeof Carriage.create> = Carriage.create({
    id: "shuttle",
    seatHeight: 0.44,
  });
  assert.deepEqual(fixed.id, "shuttle", "authored scene id");
  assert.equal(
    nclose(defaults.dimensions.seatHeight!, 0.45, 1e-12) &&
      nclose(
        fixed.affordance("seat").frame.translation.y -
          fixed.affordance("aisle").frame.translation.y,
        0.44,
        1e-12,
      ),
    true,
    "literal cabin-relative seat heights",
  );

  const seeded: ReturnType<typeof Carriage.create> = Carriage.create({}, 31);
  const repeated: ReturnType<typeof Carriage.create> = Carriage.create({}, 31);
  const height: number = seeded.dimensions.seatHeight!;
  assert.equal(
    Number.isFinite(height) &&
      height >= 17 * 0.0254 &&
      height <= 19 * 0.0254 &&
      nclose(height, repeated.dimensions.seatHeight!, 0),
    true,
    "seeded height is repeatable within its band",
  );
  assert.deepEqual(
    seeded.affordances.map(
      (contact: IAutoMovieAffordance): string => contact.id,
    ),
    defaults.affordances.map(
      (contact: IAutoMovieAffordance): string => contact.id,
    ),
    "seed does not change the contact vocabulary",
  );
  // The old signature admitted a seat-height bag here, so this fails to compile on it.
  const optionsAsSeed: Pick<Carriage.IParams, "seatHeight"> extends Parameters<
    typeof Carriage.create
  >[1]
    ? true
    : false = false;
  assert.deepEqual(
    optionsAsSeed,
    false,
    "a second options object cannot occupy the seed",
  );
});
