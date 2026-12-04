import {
  AutoMovieArchetypeBag as Bag,
  AutoMovieArchetypeBin as Bin,
  AutoMovieArchetypeCar as Car,
  AutoMovieArchetypeControl as Control,
  AutoMovieArchetypeDoor as Door,
  AutoMovieArchetypeMotorcycle as Motorcycle,
  AutoMovieArchetypeSeat as Seat,
} from "../index";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * Keeps selecting fields on the asset modes that can admit them.
 *
 * Scenarios:
 *
 * 1. Accepted options draw the actual hinges or slider, fitting models,
 *    seated widths, bin handle and vehicle contact geometry.
 */
export function test_archetypes_catalogue_variant_options(): void {
  const lever: ReturnType<typeof Control.create> = Control.create(
    { kind: "lever", lever: "80" },
    31,
  );
  TestValidator.equals(
    "lever retains its turning shaft and carried grip",
    [lever.affordance("shaft").kind, lever.affordance("knob").rides],
    ["knob", "shaft"],
  );

  const sliding: ReturnType<typeof Door.create> = Door.create(
    { kind: "sliding", latchBackset: "2-3/4in" },
    31,
  );
  TestValidator.equals(
    "sliding leaf",
    sliding.affordance("slide").kind,
    "slider",
  );
  TestValidator.equals(
    "hinged knob retains its hinge",
    Door.create({ hardware: "knob" }, 31).affordance("hinge").kind,
    "hinge",
  );

  const dining: ReturnType<typeof Seat.create> = Seat.create(
    { kind: "dining", places: 1 },
    31,
  );
  const bench: ReturnType<typeof Seat.create> = Seat.create(
    { kind: "bench", places: 3 },
    31,
  );
  TestValidator.predicate(
    "single seat and three-place bench widths",
    nclose(
      dining.affordance("seat").width!,
      dining.dimensions.seatWidth!,
      1e-12,
    ) &&
      nclose(
        bench.affordance("seat").width!,
        3 * bench.dimensions.seatWidth!,
        1e-12,
      ),
  );
  TestValidator.equals(
    "PCX125 riding pose has both feet forward",
    Motorcycle.create({ kind: "scooter", model: "pcx125" }, 31).affordance(
      "seat",
    ).astride,
    false,
  );
  TestValidator.equals(
    "Transit uses the requested tyre",
    Car.create({ kind: "van", model: "transitL1", tyre: "r17c" }, 31).provenance
      .models.tyre,
    "r17c",
  );
  TestValidator.equals(
    "wheelie bin retains its handle",
    Bin.create({ kind: "wheelieBin", model: "240L" }, 31).affordance("handle")
      .kind,
    "bar",
  );
  TestValidator.predicate(
    "suitcase uses its named pull height",
    nclose(
      Bag.create({ kind: "suitcase", model: "iata", pull: "pull110" }, 31)
        .dimensions.pullHeight!,
      1.1,
      1e-12,
    ),
  );
}
