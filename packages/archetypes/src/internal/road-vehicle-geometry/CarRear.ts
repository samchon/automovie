import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { CarBody } from "./CarBody";
import { CarRecipe } from "./CarRecipe";

/*
 * What a car carries behind its cabin, built on `CarBody`'s layout: a sedan's
 * or a hatchback's boot, a van's cargo body, a pickup's bed.
 */
export namespace CarRear {
  /*
   * The class's rear: the boot of a sedan or a hatchback, the van's cargo body,
   * the pickup's bed.
   * Parameter builder: The car under construction.
   * Parameter l: The layout.
   */
  export function build(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeCar.Affordance,
      AutoMovieArchetypeCar.Dimension
    >,
    l: CarBody.ILayout,
  ): void {
    if (l.kind === "sedan" || l.kind === "hatchback") boot(builder, l);
    else if (l.kind === "van") van(builder, l);
    else bed(builder, l);
  }
  /*
   * A sedan's or a hatchback's boot: its floor, walls and lid on a hinge, and
   * the `load` surface on its floor.
   */
  function boot(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeCar.Affordance,
      AutoMovieArchetypeCar.Dimension
    >,
    l: CarBody.ILayout,
  ): void {
    const width: number = l.d.width!;
    const length: number = l.back - l.rear;
    const middle: number = (l.back + l.rear) / 2;
    const rim: number = l.kind === "sedan" ? l.belt : l.top - 0.04;
    builder.box(
      "boot",
      AutoMovieEngineVector3.create(width, 0.1, length),
      AutoMovieEngineVector3.create(0, l.floor + 0.05, middle),
      {
        color: BODY,
      },
    );
    for (const [name, x] of [
      ["boot-left", l.half - 0.02],
      ["boot-right", -l.half + 0.02],
    ] as const)
      builder.box(
        name,
        AutoMovieEngineVector3.create(0.04, rim - l.floor - 0.1, length),
        AutoMovieEngineVector3.create(x, (rim + l.floor + 0.1) / 2, middle),
        { color: BODY },
      );

    // A sedan's lid lies on the boot and lifts at its rear edge; a hatchback's tailgate stands at the back and swings up from the roof.
    if (l.kind === "sedan") {
      builder.box(
        "boot-back",
        AutoMovieEngineVector3.create(width, l.belt - l.floor - 0.1, 0.04),
        AutoMovieEngineVector3.create(
          0,
          (l.belt + l.floor + 0.1) / 2,
          l.rear + 0.02,
        ),
        { color: BODY },
      );
      builder.box(
        "boot-lid",
        AutoMovieEngineVector3.create(width - 0.04, 0.03, length),
        AutoMovieEngineVector3.create(0, l.belt + 0.015, middle),
        { color: BODY },
      );
    } else {
      builder.box(
        "boot-roof",
        AutoMovieEngineVector3.create(width, 0.04, length),
        AutoMovieEngineVector3.create(0, l.top - 0.02, middle),
        {
          color: BODY,
        },
      );
      builder.box(
        "boot-lid",
        AutoMovieEngineVector3.create(
          width - 0.04,
          l.top - 0.04 - (l.floor + 0.1),
          0.04,
        ),
        AutoMovieEngineVector3.create(
          0,
          (l.top - 0.04 + l.floor + 0.1) / 2,
          l.rear + 0.02,
        ),
        { color: BODY },
      );
    }
    builder.affordance({
      id: "boot",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        l.kind === "sedan"
          ? AutoMovieEngineVector3.create(0, l.belt + 0.03, l.back)
          : AutoMovieEngineVector3.create(0, l.top - 0.04, l.rear + 0.02),
        AutoMovieEngineVector3.create(1, 0, 0),
        l.kind === "sedan"
          ? AutoMovieEngineVector3.create(0, 0, -1)
          : AutoMovieEngineVector3.create(0, -1, 0),
      ),
      extent: null,
      travel: l.d.bootSwing!,
      parts: ["boot-lid"],
    });
    builder.affordance({
      id: "load",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, l.floor + 0.1, middle),
      ),
      extent: null,
      width: width - 0.08,
      depth: length - 0.04,
    });
  }

  /*
   * A van's body behind its front doors: a bulkhead behind the seats, the cargo
   * floor, the side walls with the sliding door's opening on the kerb side, and
   * the rear doors.
   */
  function van(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeCar.Affordance,
      AutoMovieArchetypeCar.Dimension
    >,
    l: CarBody.ILayout,
  ): void {
    const width: number = l.d.width!;
    const bulkhead: number = CarBody.bulkhead(l);
    const opening: number = l.d.sideDoorWidth!;
    const cargo: number = l.d.cargoFloor!;
    builder.box(
      "bulkhead",
      AutoMovieEngineVector3.create(width, l.top - l.floor, 0.04),
      AutoMovieEngineVector3.create(0, (l.top + l.floor) / 2, bulkhead + 0.02),
      {
        color: BODY,
      },
    );
    builder.box(
      "cargo-floor",
      AutoMovieEngineVector3.create(width, cargo - l.floor, bulkhead - l.rear),
      AutoMovieEngineVector3.create(
        0,
        (cargo + l.floor) / 2,
        (bulkhead + l.rear) / 2,
      ),
      { color: BODY },
    );
    builder.box(
      "rear-doors",
      AutoMovieEngineVector3.create(width, l.top - cargo, 0.04),
      AutoMovieEngineVector3.create(0, (l.top + cargo) / 2, l.rear + 0.02),
      { color: BODY },
    );

    // The kerb side's wall leaves the sliding door's opening behind the bulkhead, the middle pillar; the driver's side is closed from the middle pillar back.
    const kerb: number = -l.side;
    for (const [name, x, from, to] of [
      ["side-driver", l.side * (l.half - 0.02), l.pillar, l.rear],
      ["side-kerb-rear", kerb * (l.half - 0.02), bulkhead - opening, l.rear],
    ] as const)
      builder.box(
        name,
        AutoMovieEngineVector3.create(0.04, l.top - l.floor, from - to),
        AutoMovieEngineVector3.create(
          x,
          (l.top + l.floor) / 2,
          (from + to) / 2,
        ),
        { color: BODY },
      );
    builder.affordance({
      id: "cargo",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, cargo, (bulkhead + l.rear) / 2),
      ),
      extent: null,
      width: width - 0.08,
      depth: bulkhead - l.rear - 0.04,
    });
  }

  /*
   * A pickup's bed behind its cab: the floor at the lift-in height, the sides
   * and front, the tailgate on a hinge at its foot, and the `bed` surface.
   */
  function bed(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeCar.Affordance,
      AutoMovieArchetypeCar.Dimension
    >,
    l: CarBody.ILayout,
  ): void {
    const inner: number = l.d.bedWidth!;
    const floor: number = l.d.bedFloor!;
    const length: number = l.d.bedLength!;
    const middle: number = (l.back + l.rear) / 2;
    const rail: number = l.belt;
    builder.box(
      "cab-back",
      AutoMovieEngineVector3.create(l.d.width!, l.top - l.floor, 0.04),
      AutoMovieEngineVector3.create(0, (l.top + l.floor) / 2, l.back + 0.02),
      { color: BODY },
    );
    builder.box(
      "bed-floor",
      AutoMovieEngineVector3.create(inner, 0.06, length),
      AutoMovieEngineVector3.create(0, floor - 0.03, middle),
      {
        color: BODY,
      },
    );
    for (const [name, x] of [
      ["bed-left", (inner + l.d.width!) / 4],
      ["bed-right", -(inner + l.d.width!) / 4],
    ] as const)
      builder.box(
        name,
        AutoMovieEngineVector3.create(
          (l.d.width! - inner) / 2,
          rail - floor + 0.06,
          length,
        ),
        AutoMovieEngineVector3.create(x, (rail + floor - 0.06) / 2, middle),
        { color: BODY },
      );
    builder.box(
      "tailgate",
      AutoMovieEngineVector3.create(inner, rail - floor, 0.04),
      AutoMovieEngineVector3.create(0, (rail + floor) / 2, l.rear + 0.02),
      { color: BODY },
    );

    // The tailgate's hinge lies along its foot with `+Y` along `-X`, so a positive turn lowers its top toward `-Z`, out of the bed; it opens to level.
    builder.affordance({
      id: "tailgate",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, floor, l.rear + 0.02),
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      travel: CarRecipe.TAILGATE,
      parts: ["tailgate"],
    });
    builder.affordance({
      id: "bed",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, floor, middle),
      ),
      extent: null,
      width: inner,
      depth: length,
    });
  }
}

/*
 * The body's colour.
 */
const BODY: string = "#3f6c8f";
