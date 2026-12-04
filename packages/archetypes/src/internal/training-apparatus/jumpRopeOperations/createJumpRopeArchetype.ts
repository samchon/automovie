import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeJumpRope } from "../../../gym/AutoMovieArchetypeJumpRope";

/** A skipping rope:two handles joined by a cord, laid straight on the floor. */
export function createJumpRopeArchetype(
  params: AutoMovieArchetypeJumpRope.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeJumpRope.Affordance,
  AutoMovieArchetypeJumpRope.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeJumpRope.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeJumpRope.Dimension>(
      "jumpRope",
      AutoMovieArchetypeJumpRope.UNITS,
      seed,
      params,
    );
  /*
   * One of Rogue's lists, given or picked whole.
   */
  function pick<Name extends string>(
    axis: string,
    given: Name | undefined,
    models: Readonly<Record<Name, Figures>>,
  ): ICreatePickResult<Name> {
    return draw.model<Name>(axis, given, models);
  }
  const cable: ICreateCable = pick(
    "cable",
    params.cable,
    AutoMovieArchetypeJumpRope.CABLES,
  );
  const handle: ICreateHandle = pick(
    "handle",
    params.handle,
    AutoMovieArchetypeJumpRope.HANDLES,
  );
  const d: Record<AutoMovieArchetypeJumpRope.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeJumpRope.BANDS),
    length: cable.figures.length!,
    handleLength: handle.figures.handleLength!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeJumpRope.Affordance,
    AutoMovieArchetypeJumpRope.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "plastic",
    id: params.id,
    name: `skipping rope ${handle.name}, ${cable.name} cable`,
    draw,
  });
  const r: number = d.gripDiameter / 2;
  const inner: number = d.length / 2;
  const end: number = inner + d.handleLength;
  builder.rod(
    "cord",
    AutoMovieArchetypeJumpRope.CORD / 2,
    AutoMovieEngineVector3.create(-inner, r, 0),
    AutoMovieEngineVector3.create(inner, r, 0),
    {
      color: "#d4a017",
    },
  );
  for (const [id, part, sign] of [
    ["leftGrip", "leftHandle", 1],
    ["rightGrip", "rightHandle", -1],
  ] as const) {
    builder.rod(
      part,
      r,
      AutoMovieEngineVector3.create(sign * inner, r, 0),
      AutoMovieEngineVector3.create(sign * end, r, 0),
      {
        color: "#2c2f33",
      },
    );
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create((sign * (inner + end)) / 2, r, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.gripDiameter,
      length: d.handleLength,
    });
  }
  return builder.build(d.mass);
}

interface ICreatePickResult<Name extends string> {
  name: Name | undefined;
  figures: Figures;
}

interface ICreateCable {
  name: AutoMovieArchetypeJumpRope.Cable | undefined;
  figures: Figures;
}

interface ICreateHandle {
  name: AutoMovieArchetypeJumpRope.Handle | undefined;
  figures: Figures;
}

/*
 * One read cable's or handle's figures, metres.
 */
type Figures = Readonly<
  Partial<Record<AutoMovieArchetypeJumpRope.Dimension, number>>
>;
