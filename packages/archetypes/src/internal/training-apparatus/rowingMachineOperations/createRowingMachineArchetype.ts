import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeRowingMachine } from "../../../gym/AutoMovieArchetypeRowingMachine";

/**
 * A rowing machine (an ergometer): a monorail with a sliding seat, a flywheel
 * at the front, two foot stretchers and a handle on its chain.
 */
export function createRowingMachineArchetype(
  params: AutoMovieArchetypeRowingMachine.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRowingMachine.Affordance,
  AutoMovieArchetypeRowingMachine.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeRowingMachine.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeRowingMachine.Dimension>(
      "rowingMachine",
      AutoMovieArchetypeRowingMachine.UNITS,
      seed,
      params,
    );
  const legs: ICreateLegs = draw.model<AutoMovieArchetypeRowingMachine.Legs>(
    "legs",
    params.legs,
    AutoMovieArchetypeRowingMachine.LEGS,
  );
  const d: Record<AutoMovieArchetypeRowingMachine.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeRowingMachine.BANDS),
    seatHeight: legs.figures.seatHeight!,
    mass: legs.figures.mass!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeRowingMachine.Affordance,
    AutoMovieArchetypeRowingMachine.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: `rowing machine on ${legs.name} legs`,
    draw,
  });
  const front: number = d.length / 2;
  const top: number =
    d.seatHeight - AutoMovieArchetypeRowingMachine.SEAT.thick;
  // The rail at the seat's underside, on a foot at each end.
  builder.box(
    "rail",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeRowingMachine.RAIL,
      AutoMovieArchetypeRowingMachine.RAIL,
      d.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      top - AutoMovieArchetypeRowingMachine.RAIL / 2,
      0,
    ),
    {
      color: "#2c2f33",
    },
  );
  builder.box(
    "rearFoot",
    AutoMovieEngineVector3.create(
      d.width,
      top - AutoMovieArchetypeRowingMachine.RAIL,
      0.06,
    ),
    AutoMovieEngineVector3.create(
      0,
      (top - AutoMovieArchetypeRowingMachine.RAIL) / 2,
      -front + 0.03,
    ),
    {
      color: "#2c2f33",
    },
  );
  builder.box(
    "frontFoot",
    AutoMovieEngineVector3.create(
      d.width,
      top - AutoMovieArchetypeRowingMachine.RAIL,
      0.06,
    ),
    AutoMovieEngineVector3.create(
      0,
      (top - AutoMovieArchetypeRowingMachine.RAIL) / 2,
      front - 0.03,
    ),
    {
      color: "#2c2f33",
    },
  );
  // The seat at its place nearest the feet.
  const sit: number = front - AutoMovieArchetypeRowingMachine.REACH;
  builder.box(
    "seat",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeRowingMachine.SEAT.width,
      AutoMovieArchetypeRowingMachine.SEAT.thick,
      AutoMovieArchetypeRowingMachine.SEAT.depth,
    ),
    AutoMovieEngineVector3.create(
      0,
      top + AutoMovieArchetypeRowingMachine.SEAT.thick / 2,
      sit - AutoMovieArchetypeRowingMachine.SEAT.depth / 2,
    ),
    {
      color: "#1d1f22",
    },
  );
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.seatHeight, sit),
    ),
    extent: null,
    depth: AutoMovieArchetypeRowingMachine.SEAT.depth,
    width: AutoMovieArchetypeRowingMachine.SEAT.width,
    // The rower's feet rest on the two stretcher plates.
    footrests: { left: "leftFoot", right: "rightFoot" },
  });
  // The flywheel's housing over the front foot.
  builder.box(
    "flywheel",
    AutoMovieEngineVector3.create(0.5, 0.5, 0.3),
    AutoMovieEngineVector3.create(0, top + 0.25, front - 0.15),
    {
      color: "#3a3d42",
    },
  );
  const stretch: number = front - 0.35;
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    Math.sin(
      AutoMovieArchetypeRowingMachine.TILT * AutoMovieArchetypeUnits.DEGREE,
    ),
    -Math.cos(
      AutoMovieArchetypeRowingMachine.TILT * AutoMovieArchetypeUnits.DEGREE,
    ),
  );
  for (const [id, sign] of [
    ["leftFoot", 1],
    ["rightFoot", -1],
  ] as const) {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      (sign * AutoMovieArchetypeRowingMachine.PLATE.width) / 2 + sign * 0.02,
      top +
        (AutoMovieArchetypeRowingMachine.PLATE.height / 2) *
          Math.cos(
            AutoMovieArchetypeRowingMachine.TILT *
              AutoMovieArchetypeUnits.DEGREE,
          ),
      stretch +
        (AutoMovieArchetypeRowingMachine.PLATE.height / 2) *
          Math.sin(
            AutoMovieArchetypeRowingMachine.TILT *
              AutoMovieArchetypeUnits.DEGREE,
          ),
    );
    builder.box(
      `${id}Plate`,
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeRowingMachine.PLATE.width,
        AutoMovieArchetypeRowingMachine.PLATE.height,
        0.02,
      ),
      centre,
      {
        color: "#55595f",
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.create(1, 0, 0),
)(
          AutoMovieArchetypeRowingMachine.TILT,
        ),
      },
    );
    builder.affordance({
      id,
      kind: "pedal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.scale(normal, 0.01),
        ),
        normal,
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: AutoMovieArchetypeRowingMachine.PLATE.width,
      depth: AutoMovieArchetypeRowingMachine.PLATE.height,
    });
  }
  const held: number = top + 0.35;
  builder.rod(
    "handle",
    AutoMovieArchetypeRowingMachine.GRIP / 2,
    AutoMovieEngineVector3.create(-d.handleWidth / 2, held, front - 0.32),
    AutoMovieEngineVector3.create(d.handleWidth / 2, held, front - 0.32),
    {
      color: "#1d1f22",
    },
  );
  builder.affordance({
    id: "handle",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, held, front - 0.32),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "power",
    aperture: AutoMovieArchetypeRowingMachine.GRIP,
    length: d.handleWidth,
  });
  return builder.build(d.mass);
}

interface ICreateLegs {
  name: AutoMovieArchetypeRowingMachine.Legs | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeRowingMachine.Dimension, number>>
  >;
}
