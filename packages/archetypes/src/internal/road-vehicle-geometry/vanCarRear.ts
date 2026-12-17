import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_BODY_PAINT } from "./CAR_BODY_PAINT";
import { CAR_BRIGHT_METAL } from "./CAR_BRIGHT_METAL";
import { CAR_DOOR_PAINT } from "./CAR_DOOR_PAINT";
import { CAR_RECIPE_CARGO_DOORS } from "./CAR_RECIPE_CARGO_DOORS";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { bulkheadCarBody } from "./bulkheadCarBody";

/**
 * A van's body behind its front doors: a bulkhead behind the seats, the cargo
 * floor, the side walls with the sliding door's opening on the kerb side, and
 * the two rear doors on their hinges, each with its handle.
 */
export function vanCarRear(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "d" | "half" | "back" | "rear" | "floor" | "belt" | "top" | "side" | "pillar">,
  emission: CarEmission = "both",
): void {
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const width: number = l.d.width!;
  const bulkhead: number = bulkheadCarBody(l);
  const opening: number = l.d.sideDoorWidth!;
  const cargo: number = l.d.cargoFloor!;
  const kerb: number = -l.side;
  const wall: number = CAR_RECIPE_VAN_WALL;
  parts?.box(
    "bulkhead",
    AutoMovieCoreVector3.create(width, l.top - l.floor, CAR_RECIPE_PARTITION),
    AutoMovieCoreVector3.create(
      0,
      (l.top + l.floor) / 2,
      bulkhead + CAR_RECIPE_PARTITION / 2,
    ),
    {
      color: CAR_BODY_PAINT,
    },
  );
  // Leave the chassis floor exposed at the sliding threshold. The raised
  // deck still supports the entire clear width between the walls.
  parts?.box(
    "cargo-floor",
    AutoMovieCoreVector3.create(
      width - wall,
      cargo - l.floor,
      bulkhead - l.rear,
    ),
    AutoMovieCoreVector3.create(
      l.side * wall / 2,
      (cargo + l.floor) / 2,
      (bulkhead + l.rear) / 2,
    ),
    { color: CAR_BODY_PAINT },
  );
  parts?.box(
    "cargo-floor-kerb",
    AutoMovieCoreVector3.create(
      wall,
      cargo - l.floor,
      bulkhead - opening - l.rear,
    ),
    AutoMovieCoreVector3.create(
      kerb * (l.half - wall / 2),
      (cargo + l.floor) / 2,
      (bulkhead - opening + l.rear) / 2,
    ),
    { color: CAR_BODY_PAINT },
  );
  // Hinge the inner face at the outer jamb. Panel thickness then swings
  // away from the centre seam on both leaves, even on the first degree.
  for (const [side, sign] of [
    ["Left", 1],
    ["Right", -1],
  ] as const) {
    const leaf: string = `rear-door-${side.toLowerCase()}`;
    const grip: string = `rear-door-handle-${side.toLowerCase()}`;
    const mounts: string[] = [];
    parts?.box(
      leaf,
      AutoMovieCoreVector3.create(
        width / 2,
        l.top - cargo,
        CAR_RECIPE_REAR_PANEL,
      ),
      AutoMovieCoreVector3.create(
        (sign * width) / 4,
        (l.top + cargo) / 2,
        (l.rear + l.back) / 2,
      ),
      { color: CAR_DOOR_PAINT },
    );
    const handle: IAutoMovieVector3 = AutoMovieCoreVector3.create(
      sign * CAR_RECIPE_HANDLE.aft,
      l.belt - CAR_RECIPE_HANDLE.drop,
      l.rear - 0.03,
    );
    parts?.rod(
      grip,
      0.01,
      AutoMovieCoreVector3.create(
        handle.x - CAR_RECIPE_HANDLE.length / 2,
        handle.y,
        handle.z,
      ),
      AutoMovieCoreVector3.create(
        handle.x + CAR_RECIPE_HANDLE.length / 2,
        handle.y,
        handle.z,
      ),
      { color: CAR_BRIGHT_METAL },
    );
    // Keep the whole grip length clear between the end mounts. Their
    // inside faces bear on the ends of the rod, their backs on the leaf.
    for (const end of [-1, 1] as const) {
      const id: string = `${grip}-${end < 0 ? "right" : "left"}`;
      const stand: number = l.rear - handle.z + 0.01;
      parts?.box(
        id,
        AutoMovieCoreVector3.create(0.02, 0.02, stand),
        AutoMovieCoreVector3.create(
          handle.x + end * (CAR_RECIPE_HANDLE.length / 2 + 0.01),
          handle.y,
          l.rear - stand / 2,
        ),
        { color: CAR_BRIGHT_METAL },
      );
      mounts.push(id);
    }
    if (emission === "parts") continue;
    builder.affordance({
      id: `cargo${side}Door`,
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieCoreVector3.create(
          (sign * width) / 2,
          (l.top + cargo) / 2,
          l.back,
        ),
        AutoMovieCoreVector3.create(0, -sign, 0),
        AutoMovieCoreVector3.create(-sign, 0, 0),
      ),
      extent: null,
      travel: CAR_RECIPE_CARGO_DOORS,
      parts: [leaf, grip, ...mounts],
    });
    builder.affordance({
      id: `cargo${side}DoorHandle`,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        handle,
        AutoMovieCoreVector3.create(0, 0, -1),
        AutoMovieCoreVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "hook",
      aperture: 0.02,
      length: CAR_RECIPE_HANDLE.length,
      rides: `cargo${side}Door`,
    });
  }

  // The kerb side's wall leaves the sliding door's opening behind the bulkhead, the middle pillar; the driver's side is closed from the middle pillar back. Both walls end at the rear doors' inner face.
  for (const [name, x, from, to] of [
    ["side-driver", l.side * (l.half - wall / 2), bulkhead, l.back],
    ["side-kerb-rear", kerb * (l.half - wall / 2), bulkhead - opening, l.back],
  ] as const)
    parts?.box(
      name,
      AutoMovieCoreVector3.create(wall, l.top - cargo, from - to),
      AutoMovieCoreVector3.create(
        x,
        (l.top + cargo) / 2,
        (from + to) / 2,
      ),
      { color: CAR_BODY_PAINT },
    );
  if (emission === "parts") return;
  builder.affordance({
    id: "cargo",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, cargo, (bulkhead + l.back) / 2),
    ),
    extent: null,
    width: width - 2 * wall,
    depth: bulkhead - l.back,
  });
}
