import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSaloonDoor } from "../../../architecture/AutoMovieArchetypeSaloonDoor";

/** Build two independently hinged leaves across a selected opening. */
export function createSaloonDoorArchetype(
  params: AutoMovieArchetypeSaloonDoor.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSaloonDoor.Affordance,
  AutoMovieArchetypeSaloonDoor.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSaloonDoor.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSaloonDoor.Dimension>(
      "saloonDoor",
      AutoMovieArchetypeSaloonDoor.UNITS,
      seed,
      params,
    );
  const opening: ICreateOpening =
    draw.model<AutoMovieArchetypeSaloonDoor.Opening>(
      "size",
      params.size,
      AutoMovieArchetypeSaloonDoor.OPENINGS,
    );
  const d: Record<AutoMovieArchetypeSaloonDoor.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeSaloonDoor.BANDS),
    opening: opening.figures.opening!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSaloonDoor.Affordance,
    AutoMovieArchetypeSaloonDoor.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "wood",
    id: params.id,
    name: `saloon doors for a ${opening.name} opening`,
    draw,
  });
  const half: number = d.opening / 2;
  const middle: number = d.gap + d.height / 2;
  for (const [hinge, push, part, sign] of [
    ["leftLeaf", "leftPush", "leaf-left", 1],
    ["rightLeaf", "rightPush", "leaf-right", -1],
  ] as const) {
    builder.box(
      part,
      AutoMovieEngineVector3.create(half, d.height, d.thickness),
      AutoMovieEngineVector3.create((sign * half) / 2, middle, 0),
      {
        color: "#8a5a2b",
      },
    );
    builder.affordance({
      id: hinge,
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(sign * half, middle, d.thickness / 2),
        AutoMovieEngineVector3.create(0, sign, 0),
        AutoMovieEngineVector3.create(-sign, 0, 0),
      ),
      extent: null,
      travel: SWING,
      reverse: SWING,
      parts: [part],
    });
    builder.affordance({
      id: push,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          (sign * half) / 2,
          middle,
          d.thickness / 2,
        ),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: half,
      depth: d.height,
      rides: hinge,
    });
  }
  builder.affordance({
    id: "passage",
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
    width: d.opening,
    height: d.gap + d.height,
  });
  return builder.build(d.mass);
}

interface ICreateOpening {
  name: AutoMovieArchetypeSaloonDoor.Opening | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeSaloonDoor.Dimension, number>>
  >;
}

/*
 * A leaf's opening on its gravity hinge, degrees: Swinging Cafe Doors' standard
 * gravity hinge, which "can be locked open in either direction" at 125 degrees
 * (https://swingingcafedoors.com/hardware-info).
 */
const SWING: number = 125;
